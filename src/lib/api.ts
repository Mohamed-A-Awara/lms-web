import { demo } from './demo';
import type {
  AdminCourseRow,
  AppNotification,
  Certificate,
  CertificateVerification,
  AdminOverview,
  AdminTotals,
  AdminUserRow,
  Assignment,
  AssignmentFile,
  AssignmentView,
  Attempt,
  AuthResult,
  Course,
  Enrollment,
  Lesson,
  Order,
  PaymentMethod,
  PaymentMethodOption,
  Question,
  Quiz,
  QuizAttempt,
  QuizInput,
  QuizStats,
  QuizSummary,
  Role,
  RosterRow,
  Submission,
  User,
} from './types';

export const isDemo = import.meta.env.VITE_DEMO_MODE === 'true';

const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

/** The socket connects to the same origin the REST calls use. */
export const apiBaseUrl = API_URL;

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

async function send<T>(path: string, init: RequestInit): Promise<T> {
  const token = readToken();
  const response = await fetch(`${API_URL}/api${path}`, {
    ...init,
    headers: {
      ...(init.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers ?? {}),
    },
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

async function request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  return send<T>(path, {
    method: options.method ?? 'GET',
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
}

/* The API returns Mongo documents. Normalise once, here, so no component has to
   know about `_id`, a populated-vs-id instructor field, or the API's own field
   names (`description`/`maxPoints` on an assignment, `course` on an order). */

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

const obj = (value: unknown): Json => (value && typeof value === 'object' ? (value as Json) : {});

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
  const lessons = Array.isArray(raw.lessons)
    ? raw.lessons.map((item) => toLesson(obj(item)))
    : undefined;

  return {
    id: idOf(raw.id ?? raw._id),
    title: String(raw.title ?? ''),
    description: String(raw.description ?? ''),
    status: (raw.status as Course['status']) ?? 'draft',
    instructorName,
    lessonsCount: Number(raw.lessonsCount ?? lessons?.length ?? 0),
    lessons,
    price: Number(raw.price ?? 0),
    currency: String(raw.currency ?? 'EGP'),
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
  };
}

function toEnrollment(raw: Json): Enrollment {
  const completed = (raw.completedLessons ?? raw.completedLessonIds ?? []) as unknown[];
  return {
    id: idOf(raw.id ?? raw._id),
    course: toCourse(obj(raw.course)),
    completedLessonIds: completed.map((item) => idOf(item)),
    progress: Number(raw.progress ?? 0),
    enrolledAt: String(raw.enrolledAt ?? raw.createdAt ?? new Date().toISOString()),
  };
}

function toAttemptAnswer(raw: Json) {
  return {
    questionId: idOf(raw.question ?? raw.questionId),
    selectedIndex:
      typeof raw.selectedIndex === 'number' ? raw.selectedIndex : raw.selectedIndex === null ? null : null,
    correctIndex: Number(raw.correctIndex ?? -1),
    correct: Boolean(raw.correct),
  };
}

function toAttempt(raw: Json): Attempt {
  const student = raw.student ? obj(raw.student) : null;
  const review = Array.isArray(raw.review) ? raw.review.map((item) => toAttemptAnswer(obj(item))) : undefined;
  const startedAt = String(raw.startedAt ?? raw.createdAt ?? new Date().toISOString());
  const submittedAt = raw.submittedAt ? String(raw.submittedAt) : null;
  return {
    id: idOf(raw.id ?? raw._id),
    quizId: idOf(raw.quiz ?? raw.quizId),
    score: Number(raw.score ?? 0),
    totalPoints: Number(raw.totalPoints ?? 0),
    percentage: Number(raw.percentage ?? 0),
    passed: Boolean(raw.passed),
    startedAt,
    submittedAt,
    createdAt: String(raw.createdAt ?? submittedAt ?? startedAt),
    expired: Boolean(raw.expired),
    student: student
      ? { id: idOf(student.id ?? student._id), name: String(student.name ?? ''), email: String(student.email ?? '') }
      : undefined,
    review,
  };
}

function toQuizAttempt(raw: Json): QuizAttempt {
  const startedAt = String(raw.startedAt ?? new Date().toISOString());
  const answers = Array.isArray(raw.answers)
    ? raw.answers.map((item) => {
        const answer = obj(item);
        return {
          questionId: idOf(answer.question ?? answer.questionId),
          selectedIndex: Number(answer.selectedIndex ?? 0),
        };
      })
    : [];
  return {
    id: idOf(raw.id ?? raw._id),
    quizId: idOf(raw.quiz ?? raw.quizId),
    startedAt,
    expiresAt: String(raw.expiresAt ?? startedAt),
    answers,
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
    timeLimitMinutes: Number(raw.timeLimitMinutes ?? 0),
    questions: questions.map((item) => {
      const question = obj(item);
      const type = question.type === 'true_false' ? 'true_false' : 'multiple_choice';
      return {
        id: idOf(question.id ?? question._id),
        type: type as Question['type'],
        prompt: String(question.prompt ?? question.text ?? ''),
        options: ((question.options as unknown[]) ?? []).map((option) => String(option)),
        points: Number(question.points ?? 1),
        correctIndex: typeof question.correctIndex === 'number' ? question.correctIndex : undefined,
      };
    }),
  };
}

function toPaymentMethod(raw: Json): PaymentMethodOption {
  const name = obj(raw.name);
  const instructions = obj(raw.instructions);
  return {
    code: String(raw.code ?? 'other') as PaymentMethod,
    name: { en: String(name.en ?? ''), ar: String(name.ar ?? '') },
    instructions: { en: String(instructions.en ?? ''), ar: String(instructions.ar ?? '') },
  };
}

function toOrder(raw: Json): Order {
  const course = obj(raw.course);
  const student = obj(raw.student);
  return {
    id: idOf(raw.id ?? raw._id),
    reference: String(raw.reference ?? ''),
    courseId: idOf(raw.course ?? raw.courseId),
    courseTitle: String(course.title ?? raw.courseTitle ?? ''),
    studentId: idOf(raw.student ?? raw.studentId),
    studentName: String(student.name ?? raw.studentName ?? ''),
    amount: Number(raw.amount ?? 0),
    currency: String(raw.currency ?? 'EGP'),
    method: (raw.method as PaymentMethod) ?? 'other',
    status: (raw.status as Order['status']) ?? 'pending',
    note: String(raw.note ?? ''),
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
    paidAt: raw.paidAt ? String(raw.paidAt) : null,
  };
}

function toSubmission(raw: Json): Submission {
  const student = obj(raw.student);
  const file = obj(raw.file);
  return {
    id: idOf(raw.id ?? raw._id),
    assignmentId: idOf(raw.assignment ?? raw.assignmentId),
    studentId: idOf(raw.student ?? raw.studentId),
    studentName: String(student.name ?? raw.studentName ?? ''),
    fileName: String(raw.fileName ?? file.originalName ?? file.name ?? ''),
    fileSize: Number(raw.fileSize ?? file.size ?? 0),
    fileType: String(raw.fileType ?? file.mimeType ?? file.mimetype ?? ''),
    note: String(raw.note ?? ''),
    submittedAt: String(raw.submittedAt ?? raw.createdAt ?? new Date().toISOString()),
    grade: typeof raw.grade === 'number' ? raw.grade : null,
    feedback: raw.feedback ? String(raw.feedback) : null,
    gradedAt: raw.gradedAt ? String(raw.gradedAt) : null,
  };
}

function toAssignment(raw: Json): Assignment {
  const course = obj(raw.course);
  return {
    id: idOf(raw.id ?? raw._id),
    courseId: idOf(raw.course ?? raw.courseId),
    courseTitle: String(course.title ?? raw.courseTitle ?? ''),
    title: String(raw.title ?? ''),
    instructions: String(raw.description ?? raw.instructions ?? ''),
    dueAt: String(raw.dueAt ?? raw.dueDate ?? new Date().toISOString()),
    points: Number(raw.maxPoints ?? raw.points ?? 10),
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
  };
}

function toAssignmentView(raw: Json): AssignmentView {
  const submissions = Array.isArray(raw.submissions) ? raw.submissions.map((row) => toSubmission(obj(row))) : [];
  const submissionsCount = Number(raw.submissionsCount ?? submissions.length);
  const gradedCount = Number(raw.gradedCount ?? submissions.filter((row) => row.grade !== null).length);
  return {
    ...toAssignment(raw),
    submission: raw.submission ? toSubmission(obj(raw.submission)) : null,
    submissionsCount,
    ungradedCount: Math.max(0, submissionsCount - gradedCount),
  };
}

function toCertificate(raw: Json): Certificate {
  return {
    id: idOf(raw.id ?? raw._id),
    code: String(raw.code ?? ''),
    courseId: idOf(raw.courseId ?? raw.course),
    courseTitle: String(raw.courseTitle ?? obj(raw.course).title ?? ''),
    issuedAt: String(raw.issuedAt ?? new Date().toISOString()),
    downloadUrl: raw.downloadUrl ? String(raw.downloadUrl) : undefined,
  };
}

function toNotification(raw: Json): AppNotification {
  return {
    id: idOf(raw.id ?? raw._id),
    type: raw.type,
    data: raw.data ?? {},
    read: Boolean(raw.read),
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
  } as unknown as AppNotification;
}

const sumAmount = (rows: Json[]): { count: number; amount: number } => ({
  count: Number(rows[0]?.count ?? 0),
  amount: Number(rows[0]?.amount ?? 0),
});

export interface Client {
  register(input: { name: string; email: string; password: string; role: 'student' | 'instructor' }): Promise<AuthResult>;
  login(input: { email: string; password: string }): Promise<AuthResult>;
  me(): Promise<User>;
  logout(): Promise<void>;
  listCourses(search?: string): Promise<Course[]>;
  listMyCourses(): Promise<Course[]>;
  createCourse(input: { title: string; description: string; price?: number }): Promise<Course>;
  updateCourseStatus(courseId: string, status: Course['status']): Promise<void>;
  addLesson(courseId: string, input: { title: string; content: string }): Promise<void>;
  createQuiz(courseId: string, payload: QuizInput): Promise<Quiz>;
  updateQuiz(quizId: string, payload: QuizInput): Promise<Quiz>;
  deleteQuiz(quizId: string): Promise<void>;
  getCourse(id: string): Promise<Course>;
  myEnrollments(): Promise<Enrollment[]>;
  enroll(courseId: string): Promise<void>;
  toggleLesson(courseId: string, lessonId: string): Promise<void>;
  courseRoster(courseId: string): Promise<RosterRow[]>;
  listCourseQuizzes(courseId: string): Promise<QuizSummary[]>;
  getQuiz(id: string): Promise<Quiz>;
  /** Opens an attempt, or hands back the one already open with its original deadline. */
  startAttempt(quizId: string): Promise<QuizAttempt>;
  submitAttempt(
    quizId: string,
    attemptId: string,
    answers: Array<{ questionId: string; selectedIndex: number }>,
  ): Promise<Attempt>;
  myAttempts(quizId: string): Promise<Attempt[]>;
  quizAttempts(quizId: string): Promise<Attempt[]>;
  quizStats(courseId: string): Promise<QuizStats>;
  /* Purchases */
  paymentMethods(): Promise<PaymentMethodOption[]>;
  myOrders(): Promise<Order[]>;
  createOrder(courseId: string, input: { method: PaymentMethod; note: string }): Promise<Order>;
  cancelOrder(orderId: string): Promise<Order>;
  /* Assignments */
  listAssignments(courseId: string): Promise<AssignmentView[]>;
  upcomingAssignments(): Promise<AssignmentView[]>;
  submitAssignment(assignmentId: string, input: { file: File; note: string }): Promise<Submission>;
  createAssignment(
    courseId: string,
    input: { title: string; instructions: string; dueAt: string; points: number },
  ): Promise<Assignment>;
  submissionsFor(assignmentId: string): Promise<Submission[]>;
  downloadSubmission(submissionId: string, fileName: string): Promise<Blob>;
  gradeSubmission(submissionId: string, input: { grade: number; feedback: string }): Promise<Submission>;
  /* Certificates */
  myCertificates(): Promise<Certificate[]>;
  verifyCertificate(code: string): Promise<CertificateVerification>;
  downloadCertificate(certificateId: string): Promise<Blob>;
  /* Notifications */
  accessToken(): string | null;
  notifications(limit?: number): Promise<{ items: AppNotification[]; unread: number }>;
  markNotificationRead(id: string): Promise<void>;
  markAllNotificationsRead(): Promise<void>;
  /* Admin */
  adminOverview(): Promise<AdminOverview>;
  adminUpdateRole(userId: string, role: Role): Promise<void>;
  adminConfirmOrder(orderId: string): Promise<Order>;
  demoSignInAs?(role: Role): Promise<User>;
}

const httpClient: Client = {
  accessToken: () => readToken(),

  async register(input) {
    const raw = await request<Json>('/auth/register', { method: 'POST', body: input });
    const token = String(raw.accessToken ?? '');
    writeToken(token);
    return { accessToken: token, user: toUser(obj(raw.user)) };
  },

  async login(input) {
    const raw = await request<Json>('/auth/login', { method: 'POST', body: input });
    const token = String(raw.accessToken ?? '');
    writeToken(token);
    return { accessToken: token, user: toUser(obj(raw.user)) };
  },

  async me() {
    const raw = await request<Json>('/auth/me');
    return toUser(obj(raw.user ?? raw));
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
    return toQuiz(await request<Json>(`/courses/${courseId}/quizzes`, { method: 'POST', body: payload }));
  },

  async updateQuiz(quizId, payload) {
    return toQuiz(await request<Json>(`/quizzes/${quizId}`, { method: 'PATCH', body: payload }));
  },

  async deleteQuiz(quizId) {
    await request(`/quizzes/${quizId}`, { method: 'DELETE' });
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
      student: toUser(obj(row.student)),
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
      timeLimitMinutes: Number(row.timeLimitMinutes ?? 0),
      questionsCount: Number(row.questionsCount ?? (row.questions as unknown[] | undefined)?.length ?? 0),
    }));
  },

  async getQuiz(id) {
    return toQuiz(await request<Json>(`/quizzes/${id}`));
  },

  async startAttempt(quizId) {
    return toQuizAttempt(await request<Json>(`/quizzes/${quizId}/attempts`, { method: 'POST' }));
  },

  async submitAttempt(quizId, attemptId, answers) {
    return toAttempt(
      await request<Json>(`/quizzes/${quizId}/attempts/${attemptId}/submit`, {
        method: 'POST',
        body: { answers },
      }),
    );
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

  /* Purchases: the method list comes from the API, and so does the wording of
     how to pay. The app never hard-codes a wallet number. */

  async paymentMethods() {
    const raw = await request<Json[]>('/purchases/methods');
    return raw.map(toPaymentMethod);
  },

  async myOrders() {
    const raw = await request<Json[]>('/purchases/me');
    return raw.map(toOrder);
  },

  async createOrder(courseId, input) {
    return toOrder(
      await request<Json>(`/courses/${courseId}/purchase`, {
        method: 'POST',
        body: { method: input.method, note: input.note || undefined },
      }),
    );
  },

  async cancelOrder(orderId) {
    return toOrder(await request<Json>(`/purchases/${orderId}/cancel`, { method: 'POST' }));
  },

  /* Assignments */

  async listAssignments(courseId) {
    const raw = await request<Json[]>(`/courses/${courseId}/assignments`);
    return raw.map(toAssignmentView);
  },

  async upcomingAssignments() {
    const raw = await request<Json[]>('/assignments/mine');
    return raw.map(toAssignmentView);
  },

  async submitAssignment(assignmentId, input) {
    const form = new FormData();
    form.append('file', input.file);
    if (input.note) form.append('note', input.note);
    return toSubmission(
      await send<Json>(`/assignments/${assignmentId}/submissions`, { method: 'POST', body: form }),
    );
  },

  async createAssignment(courseId, input) {
    return toAssignment(
      await request<Json>(`/courses/${courseId}/assignments`, {
        method: 'POST',
        body: {
          title: input.title,
          description: input.instructions,
          dueAt: input.dueAt,
          maxPoints: input.points,
        },
      }),
    );
  },

  async submissionsFor(assignmentId) {
    const raw = await request<Json[]>(`/assignments/${assignmentId}/submissions`);
    return raw.map(toSubmission);
  },

  async downloadSubmission(submissionId) {
    const token = readToken();
    const response = await fetch(`${API_URL}/api/submissions/${submissionId}/file`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!response.ok) throw new ApiError('Could not download the file', response.status);
    return response.blob();
  },

  async gradeSubmission(submissionId, input) {
    return toSubmission(
      await request<Json>(`/submissions/${submissionId}/grade`, {
        method: 'PATCH',
        body: { grade: input.grade, feedback: input.feedback || undefined },
      }),
    );
  },

  /* Certificates */

  async myCertificates() {
    const raw = await request<Json[]>('/certificates/me');
    return raw.map(toCertificate);
  },

  async verifyCertificate(code) {
    const raw = await request<Json>(`/certificates/${encodeURIComponent(code)}`);
    return {
      valid: true,
      studentName: String(raw.studentName ?? ''),
      courseTitle: String(raw.courseTitle ?? ''),
      instructorName: String(raw.instructorName ?? ''),
      issuedAt: String(raw.issuedAt ?? ''),
    };
  },

  async downloadCertificate(certificateId) {
    const token = readToken();
    const response = await fetch(`${API_URL}/api/certificates/${certificateId}/pdf`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!response.ok) throw new ApiError('Could not download the certificate', response.status);
    return response.blob();
  },

  /* Notifications */

  async notifications(limit = 20) {
    const raw = await request<Json>(`/notifications?limit=${limit}`);
    const items = Array.isArray(raw.items) ? (raw.items as Json[]) : [];
    return { items: items.map(toNotification), unread: Number(raw.unread ?? 0) };
  },

  async markNotificationRead(id) {
    await request(`/notifications/${id}/read`, { method: 'POST' });
  },

  async markAllNotificationsRead() {
    await request('/notifications/read-all', { method: 'POST' });
  },

  /* Admin: three reads behind one call, so a screen refresh is one action. */

  async adminOverview() {
    const [overviewRaw, usersRaw, coursesRaw, purchasesRaw] = await Promise.all([
      request<Json>('/admin/overview'),
      request<Json>('/admin/users?limit=100'),
      request<Json>('/admin/courses'),
      request<Json[]>('/purchases'),
    ]);

    const usersBlock = obj(overviewRaw.users);
    const byRole = obj(usersBlock.byRole);
    const coursesBlock = obj(overviewRaw.courses);
    const purchases = obj(overviewRaw.purchases);
    const revenueRows = Array.isArray(overviewRaw.revenue) ? (overviewRaw.revenue as Json[]) : [];

    const totals: AdminTotals = {
      students: Number(byRole.student ?? 0),
      instructors: Number(byRole.instructor ?? 0),
      admins: Number(byRole.admin ?? 0),
      courses: Number(coursesBlock.total ?? 0),
      publishedCourses: Number(coursesBlock.published ?? 0),
      lessons: Number(overviewRaw.lessons ?? 0),
      enrollments: Number(overviewRaw.enrollments ?? 0),
      assignments: Number(overviewRaw.assignments ?? 0),
      submissions: Number(overviewRaw.submissions ?? 0),
      quizzes: Number(overviewRaw.quizzes ?? 0),
      pending: sumAmount([obj(purchases.pending)]),
      paid: sumAmount([obj(purchases.paid)]),
      cancelled: sumAmount([obj(purchases.cancelled)]),
      refunded: sumAmount([obj(purchases.refunded)]),
      revenue: revenueRows.reduce((sum, row) => sum + Number(row.amount ?? 0), 0),
      currency: String(revenueRows[0]?.currency ?? 'EGP'),
    };

    const userRows = Array.isArray(usersRaw.users) ? (usersRaw.users as Json[]) : [];
    const users: AdminUserRow[] = userRows.map((row) => ({
      user: toUser(row),
      joinedAt: String(row.joinedAt ?? row.createdAt ?? new Date().toISOString()),
      enrollments: Number(row.enrollments ?? 0),
      coursesTaught: Number(row.coursesTaught ?? 0),
      purchases: Number(row.purchases ?? 0),
    }));

    const courseRows = Array.isArray(coursesRaw) ? coursesRaw : [];
    const courses: AdminCourseRow[] = courseRows.map((row) => ({
      course: toCourse(row),
      students: Number(row.students ?? 0),
      paidOrders: Number(row.paidOrders ?? 0),
      revenue: Number(row.revenue ?? 0),
    }));

    return { totals, users, courses, orders: purchasesRaw.map(toOrder) };
  },

  async adminUpdateRole(userId, role) {
    await request(`/admin/users/${userId}/role`, { method: 'PATCH', body: { role } });
  },

  async adminConfirmOrder(orderId) {
    return toOrder(await request<Json>(`/purchases/${orderId}/confirm`, { method: 'POST' }));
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
  createQuiz: (courseId, payload) => demo.createQuiz(courseId, payload),
  updateQuiz: (quizId, payload) => demo.updateQuiz(quizId, payload),
  deleteQuiz: (quizId) => demo.deleteQuiz(quizId),
  getCourse: (id) => demo.getCourse(id),
  myEnrollments: () => demo.myEnrollments(),
  enroll: (courseId) => demo.enroll(courseId),
  toggleLesson: (courseId, lessonId) => demo.toggleLesson(courseId, lessonId),
  courseRoster: (courseId) => demo.courseRoster(courseId),
  listCourseQuizzes: (courseId) => demo.listCourseQuizzes(courseId),
  getQuiz: (id) => demo.getQuiz(id),
  startAttempt: (quizId) => demo.startAttempt(quizId),
  submitAttempt: (quizId, attemptId, answers) => demo.submitAttempt(quizId, attemptId, answers),
  myAttempts: (quizId) => demo.myAttempts(quizId),
  quizAttempts: (quizId) => demo.quizAttempts(quizId),
  quizStats: (courseId) => demo.quizStats(courseId),
  paymentMethods: () => demo.paymentMethods(),
  myOrders: () => demo.myOrders(),
  createOrder: (courseId, input) => demo.createOrder(courseId, input),
  cancelOrder: (orderId) => demo.cancelOrder(orderId),
  listAssignments: (courseId) => demo.listAssignments(courseId),
  upcomingAssignments: () => demo.upcomingAssignments(),
  submitAssignment: (assignmentId, input) =>
    demo.submitAssignment(assignmentId, {
      file: { name: input.file.name, size: input.file.size, type: input.file.type } satisfies AssignmentFile,
      note: input.note,
    }),
  createAssignment: (courseId, input) => demo.createAssignment(courseId, input),
  submissionsFor: (assignmentId) => demo.submissionsFor(assignmentId),
  downloadSubmission: async (_submissionId, fileName) =>
    new Blob([`The demo does not store the uploaded file. Its name was ${fileName}.`], {
      type: 'text/plain',
    }),
  gradeSubmission: (submissionId, input) => demo.gradeSubmission(submissionId, input),
  myCertificates: () => demo.myCertificates(),
  verifyCertificate: async (code) => {
    try {
      return await demo.verifyCertificate(code);
    } catch {
      throw new ApiError('No certificate with that code', 404);
    }
  },
  downloadCertificate: () => demo.downloadCertificate(),
  accessToken: () => (isDemo ? 'demo' : readToken()),
  notifications: (limit) => demo.notifications(limit),
  markNotificationRead: (id) => demo.markNotificationRead(id),
  markAllNotificationsRead: () => demo.markAllNotificationsRead(),
  adminOverview: () => demo.adminOverview(),
  adminUpdateRole: (userId, role) => demo.adminUpdateRole(userId, role),
  adminConfirmOrder: (orderId) => demo.adminConfirmOrder(orderId),
  demoSignInAs: (role) => demo.signInAs(role),
};

export const api: Client = isDemo ? demoClient : httpClient;
