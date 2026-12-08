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
  createdAt: string;
}

export interface Enrollment {
  id: string;
  course: Course;
  completedLessonIds: string[];
  progress: number;
  enrolledAt: string;
}

export interface RosterRow {
  student: User;
  completedLessonIds: string[];
  progress: number;
}

export interface Question {
  id: string;
  text: string;
  options: string[];
  points: number;
  correctIndex?: number;
}

export interface Quiz {
  id: string;
  courseId: string;
  title: string;
  description: string;
  passingScore: number;
  questions: Question[];
}

export interface QuizSummary {
  id: string;
  title: string;
  passingScore: number;
  questionsCount: number;
}

export interface Attempt {
  id: string;
  quizId: string;
  score: number;
  totalPoints: number;
  percentage: number;
  passed: boolean;
  createdAt: string;
  student?: Pick<User, 'id' | 'name' | 'email'>;
}

export interface QuizStats {
  quizzes: number;
  attempts: number;
  passed: number;
  averagePercentage: number;
}

export interface NewQuestion {
  text: string;
  options: string[];
  correctIndex: number;
  points: number;
}
