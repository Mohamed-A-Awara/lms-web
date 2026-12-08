import { demo } from './demo';
import type {
  Attempt,
  AuthResult,
  Course,
  Enrollment,
  Lesson,
  NewQuestion,
  Quiz,
  QuizStats,
  QuizSummary,
  RosterRow,
  User,
} from './types';

export const isDemo = import.meta.env.VITE_DEMO_MODE === 'true';

const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

const TOKEN_KEY = 'northlight.token';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

function readToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function writeToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage can be unavailable in private modes */
  }
}

type Json = Record<string, unknown>;

async function request<T>(
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  const token = readToken();
  const response = await fetch(`${API_URL}/api${path}`, {
    method: options.method ?? 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  const payload = text ? (JSON.parse(text) as unknown) : undefined;

  if (!response.ok) {
    const data = (payload ?? {}) as Json;
    const message =
      (typeof data.message === 'string' && data.message) ||
      (typeof data.error === 'string' && data.error) ||
      `Request failed (${response.status})`;
    throw new ApiError(message, response.status);
  }

  return payload as T;
}

/* The API returns Mongo documents. Normalise once, here, so no component has to
   know about `_id` or a populated-vs-id instructor field. */

const idOf = (value: unknown): string => {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object' && '_id' in value) {
    return String((value as { _id: unknown })._id);
  }
  if (value && typeof value === 'object' && 'id' in value) {
    return String((value as { id: unknown }).id);
  }
  return '';
};

function toUser(raw: Json): User {
  return {
    id: idOf(raw.id ?? raw._id),
    name: String(raw.name ?? ''),
    email: String(raw.email ?? ''),
    role: (raw.role as User['role']) ?? 'student',
  };
}

function toLesson(raw: Json): Lesson {
  return {
    id: idOf(raw.id ?? raw._id),
    title: String(raw.title ?? ''),
    content: String(raw.content ?? ''),
    order: Number(raw.order ?? 0),
  };
}

function toCourse(raw: Json): Course {
  const instructor = raw.instructor;
  const instructorName =
    instructor && typeof instructor === 'object'
      ? String((instructor as Json).name ?? '')
      : String(raw.instructorName ?? 'Instructor');
  const lessons = Array.isArray(raw.lessons) ? raw.lessons.map((item) => toLesson(item as Json)) : undefined;

  return {
    id: idOf(raw.id ?? raw._id),
    title: String(raw.title ?? ''),
    description: String(raw.description ?? ''),
    status: (raw.status as Course['status']) ?? 'draft',
    instructorName,
    lessonsCount: Number(raw.lessonsCount ?? lessons?.length ?? 0),
    lessons,
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
  };
}

function toEnrollment(raw: Json): Enrollment {
  const completed = (raw.completedLessons ?? raw.completedLessonIds ?? []) as unknown[];
  return {
    id: idOf(raw.id ?? raw._id),
    course: toCourse((raw.course ?? {}) as Json),
    completedLessonIds: completed.map((item) => idOf(item)),
    progress: Number(raw.progress ?? 0),
    enrolledAt: String(raw.enrolledAt ?? raw.createdAt ?? new Date().toISOString()),
  };
}

function toAttempt(raw: Json): Attempt {
  const student = raw.student as Json | undefined;
  return {
    id: idOf(raw.id ?? raw._id),
    quizId: idOf(raw.quiz ?? raw.quizId),
    score: Number(raw.score ?? 0),
    totalPoints: Number(raw.totalPoints ?? 0),
    percentage: Number(raw.percentage ?? 0),
    passed: Boolean(raw.passed),
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
    student: student ? { id: idOf(student.id ?? student._id), name: String(student.name ?? ''), email: String(student.email ?? '') } : undefined,
  };
}

function toQuiz(raw: Json): Quiz {
  const questions = Array.isArray(raw.questions) ? raw.questions : [];
  return {
    id: idOf(raw.id ?? raw._id),
    courseId: idOf(raw.course ?? raw.courseId),
    title: String(raw.title ?? ''),
    description: String(raw.description ?? ''),
    passingScore: Number(raw.passingScore ?? 70),
    questions: questions.map((item) => {
      const question = item as Json;
      return {
        id: idOf(question.id ?? question._id),
        text: String(question.text ?? ''),
        options: (question.options as string[]) ?? [],
        points: Number(question.points ?? 1),
        correctIndex:
          typeof question.correctIndex === 'number' ? question.correctIndex : undefined,
      };
    }),
  };
}

export interface Client {
  register(input: { name: string; email: string; password: string; role: 'student' | 'instructor' }): Promise<AuthResult>;
  login(input: { email: string; password: string }): Promise<AuthResult>;
  me(): Promise<User>;
  logout(): Promise<void>;
  listCourses(search?: string): Promise<Course[]>;
  listMyCourses(): Promise<Course[]>;
  createCourse(input: { title: string; description: string }): Promise<Course>;
  updateCourseStatus(courseId: string, status: Course['status']): Promise<void>;
  addLesson(courseId: string, input: { title: string; content: string }): Promise<void>;
  createQuiz(
    courseId: string,
    payload: { title: string; description: string; passingScore: number; questions: NewQuestion[] },
  ): Promise<void>;
  getCourse(id: string): Promise<Course>;
  myEnrollments(): Promise<Enrollment[]>;
  enroll(courseId: string): Promise<void>;
  toggleLesson(courseId: string, lessonId: string): Promise<void>;
  courseRoster(courseId: string): Promise<RosterRow[]>;
  listCourseQuizzes(courseId: string): Promise<QuizSummary[]>;
  getQuiz(id: string): Promise<Quiz>;
  submitAttempt(quizId: string, answers: Array<{ questionId: string; selectedIndex: number }>): Promise<Attempt>;
  myAttempts(quizId: string): Promise<Attempt[]>;
  quizAttempts(quizId: string): Promise<Attempt[]>;
  quizStats(courseId: string): Promise<QuizStats>;
  demoSignInAs?(role: 'student' | 'instructor'): Promise<User>;
}

const httpClient: Client = {
  async register(input) {
    const raw = await request<Json>('/auth/register', { method: 'POST', body: input });
    const token = String(raw.accessToken ?? '');
    writeToken(token);
    return { accessToken: token, user: toUser((raw.user ?? {}) as Json) };
  },

  async login(input) {
    const raw = await request<Json>('/auth/login', { method: 'POST', body: input });
    const token = String(raw.accessToken ?? '');
    writeToken(token);
    return { accessToken: token, user: toUser((raw.user ?? {}) as Json) };
  },

  async me() {
    const raw = await request<Json>('/auth/me');
    return toUser(((raw.user ?? raw) as Json));
  },

  async logout() {
    try {
      await request('/auth/logout', { method: 'POST' });
    } finally {
      writeToken(null);
    }
  },

  async listCourses(search) {
    const query = search ? `?search=${encodeURIComponent(search)}` : '';
    const raw = await request<Json | Json[]>(`/courses${query}`);
    const list = Array.isArray(raw) ? raw : ((raw.items ?? raw.courses ?? []) as Json[]);
    return list.map(toCourse);
  },

  async listMyCourses() {
    const raw = await request<Json | Json[]>('/courses?mine=true');
    const list = Array.isArray(raw) ? raw : ((raw.items ?? raw.courses ?? []) as Json[]);
    return list.map(toCourse);
  },

  async createCourse(input) {
    return toCourse(await request<Json>('/courses', { method: 'POST', body: input }));
  },

  async updateCourseStatus(courseId, status) {
    await request(`/courses/${courseId}/status`, { method: 'PATCH', body: { status } });
  },

  async addLesson(courseId, input) {
    await request(`/courses/${courseId}/lessons`, { method: 'POST', body: input });
  },

  async createQuiz(courseId, payload) {
    await request(`/courses/${courseId}/quizzes`, { method: 'POST', body: payload });
  },

  async getCourse(id) {
    return toCourse(await request<Json>(`/courses/${id}`));
  },

  async myEnrollments() {
    const raw = await request<Json[] | Json>('/enrollments/me');
    const list = Array.isArray(raw) ? raw : ((raw.items ?? []) as Json[]);
    return list.map(toEnrollment);
  },

  async enroll(courseId) {
    await request(`/courses/${courseId}/enroll`, { method: 'POST' });
  },

  async toggleLesson(courseId, lessonId) {
    const path = `/courses/${courseId}/lessons/${lessonId}/complete`;
    try {
      await request(path, { method: 'POST' });
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        await request(path, { method: 'DELETE' });
        return;
      }
      throw error;
    }
  },

  async courseRoster(courseId) {
    const raw = await request<Json[] | Json>(`/courses/${courseId}/students`);
    const list = Array.isArray(raw) ? raw : ((raw.students ?? raw.items ?? []) as Json[]);
    return list.map((row) => ({
      student: toUser((row.student ?? {}) as Json),
      completedLessonIds: ((row.completedLessons ?? row.completedLessonIds ?? []) as unknown[]).map(idOf),
      progress: Number(row.progress ?? 0),
    }));
  },

  async listCourseQuizzes(courseId) {
    const raw = await request<Json[]>(`/courses/${courseId}/quizzes`);
    return raw.map((row) => ({
      id: idOf(row.id ?? row._id),
      title: String(row.title ?? ''),
      passingScore: Number(row.passingScore ?? 70),
      questionsCount: Number(row.questionsCount ?? (row.questions as unknown[] | undefined)?.length ?? 0),
    }));
  },

  async getQuiz(id) {
    return toQuiz(await request<Json>(`/quizzes/${id}`));
  },

  async submitAttempt(quizId, answers) {
    return toAttempt(await request<Json>(`/quizzes/${quizId}/attempts`, { method: 'POST', body: { answers } }));
  },

  async myAttempts(quizId) {
    const raw = await request<Json[]>(`/quizzes/${quizId}/attempts/me`);
    return raw.map(toAttempt);
  },

  async quizAttempts(quizId) {
    const raw = await request<Json[]>(`/quizzes/${quizId}/attempts`);
    return raw.map(toAttempt);
  },

  async quizStats(courseId) {
    const raw = await request<Json>(`/courses/${courseId}/quiz-stats`);
    return {
      quizzes: Number(raw.quizzes ?? 0),
      attempts: Number(raw.attempts ?? 0),
      passed: Number(raw.passed ?? 0),
      averagePercentage: Number(raw.averagePercentage ?? 0),
    };
  },
};

const demoClient: Client = {
  async register(input) {
    const user = await demo.signIn(input.email);
    return { accessToken: 'demo', user };
  },
  async login(input) {
    const user = await demo.signIn(input.email);
    return { accessToken: 'demo', user };
  },
  async me() {
    const user = demo.currentUser();
    if (!user) throw new ApiError('Not signed in', 401);
    return user;
  },
  async logout() {
    await demo.signOut();
  },
  listCourses: (search) => demo.listCourses(search),
  listMyCourses: () => demo.listMyCourses(),
  createCourse: (input) => demo.createCourse(input),
  updateCourseStatus: (courseId, status) => demo.updateCourseStatus(courseId, status),
  addLesson: (courseId, input) => demo.addLesson(courseId, input),
  createQuiz: async (courseId, payload) => {
    await demo.createQuiz(courseId, payload);
  },
  getCourse: (id) => demo.getCourse(id),
  myEnrollments: () => demo.myEnrollments(),
  enroll: (courseId) => demo.enroll(courseId),
  toggleLesson: (courseId, lessonId) => demo.toggleLesson(courseId, lessonId),
  courseRoster: (courseId) => demo.courseRoster(courseId),
  listCourseQuizzes: (courseId) => demo.listCourseQuizzes(courseId),
  getQuiz: (id) => demo.getQuiz(id),
  submitAttempt: (quizId, answers) => demo.submitAttempt(quizId, answers),
  myAttempts: (quizId) => demo.myAttempts(quizId),
  quizAttempts: (quizId) => demo.quizAttempts(quizId),
  quizStats: (courseId) => demo.quizStats(courseId),
  demoSignInAs: (role) => demo.signInAs(role),
};

export const api: Client = isDemo ? demoClient : httpClient;
