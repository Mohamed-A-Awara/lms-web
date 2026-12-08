export type Role = 'admin' | 'instructor' | 'student';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface AuthResult {
  accessToken: string;
  user: User;
}

export interface Lesson {
  id: string;
  title: string;
  content: string;
  order: number;
}

export type CourseStatus = 'draft' | 'published';

export interface Course {
  id: string;
  title: string;
  description: string;
  status: CourseStatus;
  instructorName: string;
  lessonsCount: number;
  lessons?: Lesson[];
  /** 0 means the course is free and enrollment is immediate. */
  price: number;
  currency: string;
  createdAt: string;
}

export interface Enrollment {
  id: string;
  course: Course;
  completedLessonIds: string[];
  progress: number;
  enrolledAt: string;
  /** Quizzes this student has passed on this course. */
  passedQuizIds?: string[];
  /** Some servers send a single boolean instead of the list. */
  quizPassed?: boolean;
}

export interface RosterRow {
  student: User;
  completedLessonIds: string[];
  progress: number;
}

export type QuestionType = 'multiple_choice' | 'true_false';

/**
 * A quiz question as the API sends it. `correctIndex` is absent for a student
 * before they submit: the answers never leave the server early.
 */
export interface Question {
  id: string;
  type: QuestionType;
  prompt: string;
  options: string[];
  points: number;
  correctIndex?: number;
}

export interface Quiz {
  id: string;
  courseId: string;
  title: string;
  /** Legacy field the API still carries; the editor round-trips it untouched. */
  description?: string;
  passingScore: number;
  /** Minutes a single attempt is allowed. 0 means untimed. */
  timeLimitMinutes: number;
  questions: Question[];
}

export interface QuizSummary {
  id: string;
  title: string;
  passingScore: number;
  timeLimitMinutes: number;
  questionsCount: number;
}

/** One line of the marked paper, returned only after the attempt is submitted. */
export interface AttemptAnswer {
  questionId: string;
  selectedIndex: number | null;
  correctIndex: number;
  correct: boolean;
}

export interface Attempt {
  id: string;
  quizId: string;
  score: number;
  totalPoints: number;
  percentage: number;
  passed: boolean;
  startedAt: string;
  submittedAt: string | null;
  /** Kept for the older list shape; prefer submittedAt. */
  createdAt: string;
  /** True when the server graded the paper after the deadline had passed. */
  expired?: boolean;
  student?: Pick<User, 'id' | 'name' | 'email'>;
  review?: AttemptAnswer[];
}

/** An attempt that is open: the server owns the deadline. */
export interface QuizAttempt {
  id: string;
  quizId: string;
  startedAt: string;
  expiresAt: string;
  answers: Array<{ questionId: string; selectedIndex: number }>;
}

export interface QuizStats {
  quizzes: number;
  attempts: number;
  passed: number;
  averagePercentage: number;
}

export interface NewQuestion {
  type: QuestionType;
  prompt: string;
  options: string[];
  correctIndex: number;
  points: number;
}

export interface QuizInput {
  title: string;
  description?: string;
  passingScore: number;
  timeLimitMinutes: number;
  questions: NewQuestion[];
}

/* Payments: an order is created offline, then an admin confirms it. */

export type PaymentMethod =
  | 'vodafone_cash'
  | 'instapay'
  | 'bank_transfer'
  | 'cash'
  | 'other';

/** A method the API offers, with the wording it wants shown in each language. */
export interface PaymentMethodOption {
  code: PaymentMethod;
  name: { en: string; ar: string };
  instructions: { en: string; ar: string };
}

export type OrderStatus = 'pending' | 'paid' | 'cancelled';

export interface Order {
  id: string;
  /** The code the student puts in the payment note. */
  reference: string;
  courseId: string;
  courseTitle: string;
  studentId: string;
  studentName: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
  status: OrderStatus;
  note: string;
  createdAt: string;
  paidAt: string | null;
}

/* Assignments: an instructor sets the work, a student uploads a file. */

export interface Assignment {
  id: string;
  courseId: string;
  courseTitle?: string;
  title: string;
  instructions: string;
  dueAt: string;
  points: number;
  createdAt: string;
}

export interface Submission {
  id: string;
  assignmentId: string;
  studentId: string;
  studentName: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  note: string;
  submittedAt: string;
  grade: number | null;
  feedback: string | null;
  gradedAt: string | null;
}

/** An assignment as one viewer sees it: their own submission, or a count. */
export interface AssignmentView extends Assignment {
  submission: Submission | null;
  submissionsCount: number;
  ungradedCount: number;
}

export interface AssignmentFile {
  name: string;
  size: number;
  type: string;
}

/* Admin console */

export interface AdminTotals {
  students: number;
  instructors: number;
  admins: number;
  courses: number;
  publishedCourses: number;
  lessons: number;
  enrollments: number;
  assignments: number;
  submissions: number;
  quizzes: number;
  pending: { count: number; amount: number };
  paid: { count: number; amount: number };
  cancelled: { count: number; amount: number };
  refunded: { count: number; amount: number };
  revenue: number;
  currency: string;
}

export interface AdminUserRow {
  user: User;
  joinedAt: string;
  enrollments: number;
  coursesTaught: number;
  purchases: number;
}

export interface AdminCourseRow {
  course: Course;
  students: number;
  paidOrders: number;
  revenue: number;
}

export interface AdminOverview {
  totals: AdminTotals;
  users: AdminUserRow[];
  courses: AdminCourseRow[];
  orders: Order[];
}


/* Notifications: the payload of each type is fixed, so a row can build its own
   sentence without guessing at the shape. */
export interface NotificationDataMap {
  'assignment.created': {
    assignmentId: string;
    courseId: string;
    courseTitle: string;
    title: string;
    dueAt: string;
  };
  'submission.received': {
    assignmentId: string;
    /** Present on newer servers; older payloads omit it. */
    courseId?: string;
    assignmentTitle: string;
    studentName: string;
    fileName: string;
  };
  'submission.graded': {
    assignmentId: string;
    assignmentTitle: string;
    grade: number;
    maxPoints: number;
    feedback?: string;
  };
  'order.confirmed': {
    purchaseId: string;
    reference: string;
    courseId: string;
    courseTitle: string;
  };
}

export type NotificationType = keyof NotificationDataMap;

export type AppNotification = {
  [K in NotificationType]: {
    id: string;
    type: K;
    data: NotificationDataMap[K];
    read: boolean;
    createdAt: string;
  };
}[NotificationType];


export interface Certificate {
  id: string;
  code: string;
  courseId: string;
  courseTitle: string;
  issuedAt: string;
  downloadUrl?: string;
}

/** What the public page learns about a code. A 404 means the code is unknown. */
export interface CertificateVerification {
  valid: true;
  studentName: string;
  courseTitle: string;
  instructorName: string;
  issuedAt: string;
}
