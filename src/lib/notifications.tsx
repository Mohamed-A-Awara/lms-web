import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { io, type Socket } from 'socket.io-client';
import { api, apiBaseUrl, isDemo } from './api';
import { useAuth } from './auth';
import { subscribeDemoNotifications } from './demo';
import type { AppNotification } from './types';

const MAX_ITEMS = 40;
const TOAST_MS = 6000;

interface NotificationsValue {
  items: AppNotification[];
  unread: number;
  loading: boolean;
  /** True once the socket has handshaken. Always false in demo mode. */
  live: boolean;
  open: boolean;
  setOpen(open: boolean): void;
  markRead(id: string): void;
  markAllRead(): void;
  toast: AppNotification | null;
  dismissToast(): void;
}

const NotificationsContext = createContext<NotificationsValue | null>(null);

function newestFirst(list: AppNotification[]): AppNotification[] {
  return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, MAX_ITEMS);
}

/**
 * Holds the notification list and the one socket connection. Components read
 * from here; none of them touches the transport.
 */
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { status, user } = useAuth();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const [live, setLive] = useState(false);
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<AppNotification | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const signedIn = status === 'signed-in';
  const userId = user?.id ?? null;

  const receive = useCallback((incoming: AppNotification) => {
    setItems((previous) => {
      if (previous.some((row) => row.id === incoming.id)) return previous;
      return newestFirst([incoming, ...previous]);
    });
    setUnread((previous) => previous + 1);
    setToast(incoming);
  }, []);

  useEffect(() => {
    if (!signedIn) {
      setItems([]);
      setUnread(0);
      setLive(false);
      setOpen(false);
      setToast(null);
      return;
    }

    let alive = true;
    setLoading(true);

    api
      .notifications(20)
      .then((result) => {
        if (!alive) return;
        setItems(newestFirst(result.items));
        setUnread(result.unread);
      })
      .catch(() => {
        /* the bell stays empty rather than blocking the page */
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    /* Demo mode has no server: the demo actions push into the same list. */
    if (isDemo) {
      const unsubscribe = subscribeDemoNotifications(receive);
      return () => {
        alive = false;
        unsubscribe();
      };
    }

    const socket = io(apiBaseUrl || window.location.origin, {
      auth: { token: api.accessToken() ?? '' },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10_000,
    });
    socketRef.current = socket;

    socket.on('connect', () => setLive(true));
    socket.on('disconnect', () => setLive(false));
    socket.on('notification', (payload: AppNotification) => {
      if (payload && payload.id) receive(payload);
    });

    /* A rejected handshake is usually an expired token: swap in the current
       one and try again instead of leaving the bell dead. */
    socket.on('connect_error', () => {
      setLive(false);
      const token = api.accessToken();
      const current = (socket.auth as { token?: string } | undefined)?.token;
      if (token && token !== current) {
        socket.auth = { token };
        socket.connect();
      }
    });
    socket.io.on('reconnect_attempt', () => {
      socket.auth = { token: api.accessToken() ?? '' };
    });

    return () => {
      alive = false;
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
      setLive(false);
    };
  }, [signedIn, userId, receive]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const markRead = useCallback((id: string) => {
    setItems((previous) =>
      previous.map((row) => (row.id === id && !row.read ? { ...row, read: true } : row)),
    );
    setUnread((previous) => {
      const target = items.find((row) => row.id === id);
      return target && !target.read ? Math.max(0, previous - 1) : previous;
    });
    void api.markNotificationRead(id).catch(() => undefined);
  }, [items]);

  const markAllRead = useCallback(() => {
    setItems((previous) => previous.map((row) => ({ ...row, read: true })));
    setUnread(0);
    void api.markAllNotificationsRead().catch(() => undefined);
  }, []);

  const value = useMemo<NotificationsValue>(
    () => ({
      items,
      unread,
      loading,
      live,
      open,
      setOpen,
      markRead,
      markAllRead,
      toast,
      dismissToast: () => setToast(null),
    }),
    [items, unread, loading, live, open, markRead, markAllRead, toast],
  );

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

export function useNotifications(): NotificationsValue {
  const context = useContext(NotificationsContext);
  if (!context) throw new Error('useNotifications must be used inside NotificationsProvider');
  return context;
}

/** Where a row takes the reader. */
export async function notificationDestination(notification: AppNotification): Promise<string> {
  switch (notification.type) {
    case 'assignment.created':
      return `/courses/${notification.data.courseId}?tab=assignments`;
    case 'submission.received':
      return notification.data.courseId
        ? `/courses/${notification.data.courseId}?tab=assignments`
        : '/teach';
    case 'submission.graded': {
      const mine = await api.upcomingAssignments().catch(() => []);
      const hit = mine.find((row) => row.id === notification.data.assignmentId);
      return hit ? `/courses/${hit.courseId}?tab=assignments` : '/dashboard';
    }
    case 'order.confirmed':
      return '/orders';
  }
}
