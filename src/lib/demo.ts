import type {
  AdminCourseRow,
  AdminOverview,
  AdminUserRow,
  Assignment,
  AppNotification,
  Certificate,
  CertificateVerification,
  AssignmentFile,
  AssignmentView,
  Attempt,
  AttemptAnswer,
  Course,
  Enrollment,
  Lesson,
  Order,
  PaymentMethod,
  PaymentMethodOption,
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

/**
 * An in-browser stand-in for the lms-api backend.
 *
 * It exists so the public demo can run on static hosting with no server, while
 * the rest of the app talks to the same client interface it uses against the
 * real API. State lives in memory and resets on reload, which is why the demo
 * banner says nothing is saved.
 */

const iso = (daysAgo: number): string => new Date(Date.now() - daysAgo * 86_400_000).toISOString();
const fromNow = (days: number): string => new Date(Date.now() + days * 86_400_000).toISOString();

const students: User[] = [
  { id: 'u-yara', name: 'Yara Mansour', email: 'yara@example.com', role: 'student' },
  { id: 'u-tarek', name: 'Tarek Halim', email: 'tarek@example.com', role: 'student' },
  { id: 'u-nada', name: 'Nada Fouad', email: 'nada@example.com', role: 'student' },
  { id: 'u-hana', name: 'Hana Sabry', email: 'hana@example.com', role: 'student' },
  { id: 'u-ziad', name: 'Ziad Adel', email: 'ziad@example.com', role: 'student' },
  { id: 'u-mariam', name: 'Mariam Kamal', email: 'mariam@example.com', role: 'student' },
];

const instructors: User[] = [
  { id: 'u-sara', name: 'Sara Haddad', email: 'sara@example.com', role: 'instructor' },
  { id: 'u-omar', name: 'Omar Faruk', email: 'omar@example.com', role: 'instructor' },
  { id: 'u-layla', name: 'Layla Nour', email: 'layla@example.com', role: 'instructor' },
];

const admin: User = { id: 'u-dina', name: 'Dina Rashad', email: 'admin@example.com', role: 'admin' };

const allUsers: User[] = [...students, ...instructors, admin];

interface SeedLesson {
  title: string;
  content: string;
}

function buildCourse(
  id: string,
  title: string,
  description: string,
  instructorName: string,
  price: number,
  daysAgo: number,
  lessons: SeedLesson[],
): { course: Course; lessons: Lesson[] } {
  const built = lessons.map((lesson, index) => ({
    id: `${id}-l${index + 1}`,
    title: lesson.title,
    content: lesson.content,
    order: index + 1,
  }));

  return {
    course: {
      id,
      title,
      description,
      status: 'published',
      instructorName,
      lessonsCount: built.length,
      price,
      currency: 'EGP',
      createdAt: iso(daysAgo),
    },
    lessons: built,
  };
}

const seed = [
  buildCourse(
    'c-react',
    'Modern React, from the ground up',
    'Components, state, effects and data fetching, built the way a real product is built. You finish with a working app, not a set of notes.',
    'Sara Haddad',
    1200,
    41,
    [
      {
        title: 'Why components, really',
        content:
          'A component is a function that returns UI. The interesting part is not the markup, it is the boundary: what a component owns, what it receives, and what it promises back.\n\nIn this lesson we build three components that each hold exactly one piece of state, then look at what breaks when we lift that state one level up.',
      },
      {
        title: 'State and the rules that keep it honest',
        content:
          'State is a snapshot, not a variable. Reading it twice in one render gives you the same value, which is why so many bugs come from expecting it to change mid-handler.\n\nWe trace a form through four renders and mark exactly where each value is captured.',
      },
      {
        title: 'Effects without the mess',
        content:
          'Most effects are really about synchronising with something outside React: a socket, a timer, the document title. Naming that thing is the first step to writing an effect you can delete later.',
      },
      {
        title: 'Fetching data you can trust',
        content:
          'Loading, error, empty, success. Four states, and a fifth you will meet in production: stale-but-fine. We build a small hook that handles all five and cancels in flight work on unmount.',
      },
      {
        title: 'Forms that do not fight the user',
        content:
          'Validation timing matters more than validation rules. We build a form that waits until the field is blurred, then keeps quiet until submit.',
      },
      {
        title: 'Routing and the shape of a URL',
        content:
          'A URL is a public interface. Nested routes, params and redirects, and the one rule that saves you later: the URL should describe what the user sees.',
      },
      {
        title: 'Composition over configuration',
        content:
          'When a component grows a twelfth boolean prop, it is telling you it wants to be two components and a children slot.',
      },
      {
        title: 'Shipping it',
        content:
          'Build size, code splitting, and the checks worth running on every push. We take the app from dev server to a deployed URL.',
      },
    ],
  ),
  buildCourse(
    'c-ts',
    'TypeScript for people who ship',
    'Types that earn their keep: narrowing, generics, and the handful of patterns that remove whole categories of bugs from a codebase.',
    'Omar Faruk',
    900,
    34,
    [
      {
        title: 'Types are documentation that runs',
        content:
          'A good type answers a question a reader would otherwise have to ask. We start by rewriting three vague types into ones that name the actual domain.',
      },
      {
        title: 'Narrowing, the core skill',
        content:
          'Every union is a decision. Narrowing is how you make the decision explicit so the compiler can hold you to it.',
      },
      {
        title: 'Generics without fear',
        content:
          'A generic is a parameter for types. If you can write the function without it, you should.',
      },
      {
        title: 'Modelling state so bugs cannot compile',
        content:
          'The classic: loading and error as two booleans allows four states, one of which is nonsense. A discriminated union allows exactly three.',
      },
      {
        title: 'Types at the edges',
        content:
          'Everything crossing the network boundary is unknown until you check it. We validate a response once and hand the rest of the app a type it can trust.',
      },
      {
        title: 'When to reach for `any`',
        content:
          'Almost never, and when you do, you put it in one place and give it a name so it can be found later.',
      },
    ],
  ),
  buildCourse(
    'c-node',
    'Node.js APIs that hold up in production',
    'Auth, validation, error handling and tests: the parts that decide whether an API survives its first real user.',
    'Omar Faruk',
    1500,
    28,
    [
      {
        title: 'The request lifecycle, end to end',
        content:
          'From socket to handler and back. Knowing where each piece of middleware sits is what makes the rest of this course obvious.',
      },
      {
        title: 'Access tokens and refresh tokens',
        content:
          'Short-lived access, rotating refresh, stored hashed. We build it and then break it on purpose to see what each part protects.',
      },
      {
        title: 'Validation at the boundary',
        content: 'One schema per endpoint, parsed once, and the handler receives data it can trust.',
      },
      {
        title: 'One error format for everything',
        content: 'A single error shape means the client writes one handler instead of thirty.',
      },
      {
        title: 'Authorization belongs next to the data',
        content:
          'Ownership checks in the service, not the route, so a new endpoint cannot forget them.',
      },
      {
        title: 'Tests that catch real regressions',
        content:
          'Integration tests against a real database engine, aimed at the paths that actually break.',
      },
      {
        title: 'Deploying without drama',
        content: 'Containers, health checks, environment handling, and the logs you will want at 2am.',
      },
    ],
  ),
  buildCourse(
    'c-design',
    'Designing interfaces people trust',
    'Spacing, hierarchy, colour and the small decisions that make an interface feel considered rather than assembled.',
    'Layla Nour',
    750,
    21,
    [
      {
        title: 'Hierarchy before decoration',
        content: 'One thing should be obviously first. We take a busy screen and remove until that is true.',
      },
      {
        title: 'A spacing scale you can keep',
        content: 'Four, eight, sixteen, twenty-four. A small scale used consistently reads as craft.',
      },
      {
        title: 'Colour with one job',
        content:
          'One accent, used only where you want the eye to go. Everything else is ink, surface and line.',
      },
      {
        title: 'Type that sets the tone',
        content:
          'Size, weight, tracking and measure. Why a 65-character line is easier to read than a 110-character one.',
      },
      {
        title: 'States people forget',
        content:
          'Empty, loading, error, too-much-data. The screens that decide whether an app feels finished.',
      },
    ],
  ),
  buildCourse(
    'c-mongo',
    'MongoDB data modelling in practice',
    'Embed or reference, index or scan, and how to model for the queries you actually run.',
    'Sara Haddad',
    1100,
    15,
    [
      {
        title: 'Model for the query',
        content:
          'Documents are shaped by how you read them. We start from five real screens and derive the schema.',
      },
      { title: 'Embed, reference, or both', content: 'The decision rule, and the two cases where the rule is wrong.' },
      {
        title: 'Indexes that pay for themselves',
        content: 'Compound order matters. We read three explain plans and fix one slow query.',
      },
      {
        title: 'Counters and the drift problem',
        content:
          'Denormalised counts are fast until they are wrong. Where to keep them and how to repair them.',
      },
      {
        title: 'Transactions and when you need them',
        content: 'Most multi-document writes do not need a transaction. The ones that do really do.',
      },
      {
        title: 'Migrations without downtime',
        content: 'Additive changes, backfills, and removing a field in three deploys.',
      },
    ],
  ),
  buildCourse(
    'c-testing',
    'Testing what actually breaks',
    'A test suite is a bet about where bugs live. This course is about placing that bet well. Free, so you can start in one click.',
    'Layla Nour',
    0,
    9,
    [
      {
        title: 'The shape of a useful test',
        content: 'Arrange, act, assert, and the one-line name that tells you what broke at 3am.',
      },
      {
        title: 'Test behaviour, not implementation',
        content:
          'If a refactor that changes nothing breaks your test, the test was measuring the wrong thing.',
      },
      {
        title: 'The integration sweet spot',
        content: 'Fewer, bigger tests over real boundaries catch more than a hundred mocks.',
      },
      {
        title: 'Test data you can reason about',
        content: 'Builders and factories, so a test states only what matters to it.',
      },
      { title: 'Flaky tests are broken tests', content: 'Time, order and shared state. Three causes, three fixes.' },
    ],
  ),
];

const lessonsByCourse = new Map<string, Lesson[]>(seed.map((entry) => [entry.course.id, entry.lessons]));
const courses: Course[] = seed.map((entry) => entry.course);

interface EnrollmentRow {
  id: string;
  courseId: string;
  studentId: string;
  completedLessonIds: string[];
  enrolledAt: string;
  passedQuizIds: string[];
}

const enrollments: EnrollmentRow[] = [
  {
    id: 'e-1',
    courseId: 'c-react',
    studentId: 'u-yara',
    completedLessonIds: ['c-react-l1', 'c-react-l2'],
    enrolledAt: iso(12),
    passedQuizIds: [],
  },
  {
    id: 'e-2',
    courseId: 'c-node',
    studentId: 'u-yara',
    completedLessonIds: ['c-node-l1', 'c-node-l2', 'c-node-l3', 'c-node-l4', 'c-node-l5'],
    enrolledAt: iso(30),
    passedQuizIds: [],
  },
  {
    id: 'e-3',
    courseId: 'c-testing',
    studentId: 'u-yara',
    completedLessonIds: ['c-testing-l1', 'c-testing-l2', 'c-testing-l3', 'c-testing-l4', 'c-testing-l5'],
    enrolledAt: iso(4),
    passedQuizIds: [],
  },
  {
    id: 'e-9',
    courseId: 'c-design',
    studentId: 'u-yara',
    completedLessonIds: ['c-design-l1', 'c-design-l2', 'c-design-l3', 'c-design-l4', 'c-design-l5'],
    enrolledAt: iso(40),
    passedQuizIds: [],
  },
  {
    id: 'e-4',
    courseId: 'c-react',
    studentId: 'u-tarek',
    completedLessonIds: ['c-react-l1'],
    enrolledAt: iso(9),
    passedQuizIds: [],
  },
  {
    id: 'e-5',
    courseId: 'c-react',
    studentId: 'u-nada',
    completedLessonIds: ['c-react-l1', 'c-react-l2', 'c-react-l3', 'c-react-l4'],
    enrolledAt: iso(7),
    passedQuizIds: [],
  },
  {
    id: 'e-6',
    courseId: 'c-design',
    studentId: 'u-mariam',
    completedLessonIds: ['c-design-l1', 'c-design-l2', 'c-design-l3'],
    enrolledAt: iso(5),
    passedQuizIds: [],
  },
  {
    id: 'e-7',
    courseId: 'c-testing',
    studentId: 'u-hana',
    completedLessonIds: [],
    enrolledAt: iso(1),
    passedQuizIds: [],
  },
  {
    id: 'e-8',
    courseId: 'c-testing',
    studentId: 'u-ziad',
    completedLessonIds: ['c-testing-l1', 'c-testing-l2', 'c-testing-l3'],
    enrolledAt: iso(6),
    passedQuizIds: [],
  },
];

const orders: Order[] = [
  {
    id: 'o-1',
    reference: 'NL-4K7P2M',
    courseId: 'c-react',
    courseTitle: 'Modern React, from the ground up',
    studentId: 'u-yara',
    studentName: 'Yara Mansour',
    amount: 1200,
    currency: 'EGP',
    method: 'vodafone_cash',
    status: 'paid',
    note: 'Sent from my wallet.',
    createdAt: iso(14),
    paidAt: iso(13),
  },
  {
    id: 'o-2',
    reference: 'NL-9QW3XD',
    courseId: 'c-node',
    courseTitle: 'Node.js APIs that hold up in production',
    studentId: 'u-yara',
    studentName: 'Yara Mansour',
    amount: 1500,
    currency: 'EGP',
    method: 'instapay',
    status: 'paid',
    note: '',
    createdAt: iso(31),
    paidAt: iso(31),
  },
  {
    id: 'o-3',
    reference: 'NL-2H8RTV',
    courseId: 'c-react',
    courseTitle: 'Modern React, from the ground up',
    studentId: 'u-tarek',
    studentName: 'Tarek Halim',
    amount: 1200,
    currency: 'EGP',
    method: 'bank_transfer',
    status: 'paid',
    note: 'Transfer from CIB.',
    createdAt: iso(9),
    paidAt: iso(8),
  },
  {
    id: 'o-4',
    reference: 'NL-6TY4BN',
    courseId: 'c-react',
    courseTitle: 'Modern React, from the ground up',
    studentId: 'u-nada',
    studentName: 'Nada Fouad',
    amount: 1200,
    currency: 'EGP',
    method: 'cash',
    status: 'paid',
    note: '',
    createdAt: iso(7),
    paidAt: iso(7),
  },
  {
    id: 'o-5',
    reference: 'NL-8MZ5KC',
    courseId: 'c-design',
    courseTitle: 'Designing interfaces people trust',
    studentId: 'u-mariam',
    studentName: 'Mariam Kamal',
    amount: 750,
    currency: 'EGP',
    method: 'cash',
    status: 'paid',
    note: '',
    createdAt: iso(5),
    paidAt: iso(5),
  },
  {
    id: 'o-6',
    reference: 'NL-3PJ7VR',
    courseId: 'c-mongo',
    courseTitle: 'MongoDB data modelling in practice',
    studentId: 'u-hana',
    studentName: 'Hana Sabry',
    amount: 1100,
    currency: 'EGP',
    method: 'vodafone_cash',
    status: 'pending',
    note: 'Will send tonight.',
    createdAt: iso(2),
    paidAt: null,
  },
  {
    id: 'o-7',
    reference: 'NL-5RB9WN',
    courseId: 'c-ts',
    courseTitle: 'TypeScript for people who ship',
    studentId: 'u-ziad',
    studentName: 'Ziad Adel',
    amount: 900,
    currency: 'EGP',
    method: 'instapay',
    status: 'pending',
    note: '',
    createdAt: iso(1),
    paidAt: null,
  },
  {
    id: 'o-9',
    reference: 'NL-6HV2QP',
    courseId: 'c-design',
    courseTitle: 'Designing interfaces people trust',
    studentId: 'u-yara',
    studentName: 'Yara Mansour',
    amount: 750,
    currency: 'EGP',
    method: 'bank_transfer',
    status: 'pending',
    note: 'Transferring from my bank tomorrow morning.',
    createdAt: iso(1),
    paidAt: null,
  },
  {
    id: 'o-8',
    reference: 'NL-7CD2FQ',
    courseId: 'c-node',
    courseTitle: 'Node.js APIs that hold up in production',
    studentId: 'u-tarek',
    studentName: 'Tarek Halim',
    amount: 1500,
    currency: 'EGP',
    method: 'other',
    status: 'cancelled',
    note: 'Changed my mind.',
    createdAt: iso(6),
    paidAt: null,
  },
];

const assignments: Assignment[] = [
  {
    id: 'as-1',
    courseId: 'c-react',
    title: 'Component boundaries',
    instructions:
      'Take the course app and split one screen into three components. Send a short note on what each one owns and what it receives.',
    dueAt: fromNow(2),
    points: 10,
    createdAt: iso(6),
  },
  {
    id: 'as-2',
    courseId: 'c-react',
    title: 'A fetch hook with cancellation',
    instructions:
      'Write a useAsync-style hook that handles loading, error, empty and success, and cancels in-flight work on unmount. Include the test you wrote for the cancel path.',
    dueAt: fromNow(9),
    points: 20,
    createdAt: iso(3),
  },
  {
    id: 'as-3',
    courseId: 'c-react',
    title: 'Ship the app',
    instructions: 'Deploy the finished app and send the URL plus a screenshot of the production build.',
    dueAt: fromNow(-5),
    points: 20,
    createdAt: iso(18),
  },
  {
    id: 'as-4',
    courseId: 'c-node',
    title: 'One error format',
    instructions:
      'Refactor three endpoints so every failure comes back in the same shape. Paste the before and after response.',
    dueAt: fromNow(4),
    points: 15,
    createdAt: iso(2),
  },
  {
    id: 'as-5',
    courseId: 'c-design',
    title: 'Rebuild one screen',
    instructions: 'Pick any screen you use daily and rebuild it with a four-step spacing scale.',
    dueAt: fromNow(12),
    points: 25,
    createdAt: iso(4),
  },
  {
    id: 'as-6',
    courseId: 'c-testing',
    title: 'Find the flaky test',
    instructions: 'Break one of your own tests on purpose, then fix it and explain what made it flaky.',
    dueAt: fromNow(6),
    points: 10,
    createdAt: iso(1),
  },
];

const submissions: Submission[] = [
  {
    id: 'sub-1',
    assignmentId: 'as-1',
    studentId: 'u-yara',
    studentName: 'Yara Mansour',
    fileName: 'component-boundaries.pdf',
    fileSize: 248_320,
    fileType: 'application/pdf',
    note: 'Split the checkout screen. The third component is only presentational.',
    submittedAt: iso(2),
    grade: 9,
    feedback: 'Clean split. The prop names could say more about what they mean.',
    gradedAt: iso(1),
  },
  {
    id: 'sub-2',
    assignmentId: 'as-3',
    studentId: 'u-yara',
    studentName: 'Yara Mansour',
    fileName: 'deployed-app.png',
    fileSize: 1_284_000,
    fileType: 'image/png',
    note: 'Live at the Pages URL in the README.',
    submittedAt: iso(6),
    grade: null,
    feedback: null,
    gradedAt: null,
  },
  {
    id: 'sub-3',
    assignmentId: 'as-1',
    studentId: 'u-tarek',
    studentName: 'Tarek Halim',
    fileName: 'boundaries-notes.docx',
    fileSize: 42_118,
    fileType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    note: '',
    submittedAt: iso(1),
    grade: null,
    feedback: null,
    gradedAt: null,
  },
];

const quizzes: Quiz[] = [
  {
    id: 'q-react',
    courseId: 'c-react',
    title: 'React fundamentals check',
    passingScore: 70,
    timeLimitMinutes: 15,
    questions: [
      {
        id: 'q-react-1',
        type: 'multiple_choice',
        prompt: 'Reading a state variable twice inside one event handler gives you…',
        options: [
          'Two different values if it changed in between',
          'The same value both times',
          'A compile error',
          'The value from the previous render only',
        ],
        points: 1,
        correctIndex: 1,
      },
      {
        id: 'q-react-2',
        type: 'multiple_choice',
        prompt: 'What is an effect really for?',
        options: [
          'Running code after render, for its own sake',
          'Synchronising with something outside React',
          'Replacing derived state',
          'Caching expensive calculations',
        ],
        points: 1,
        correctIndex: 1,
      },
      {
        id: 'q-react-3',
        type: 'multiple_choice',
        prompt: 'Which set of states does a data fetch actually have?',
        options: [
          'Loading and error',
          'Loading, error, empty, success',
          'Success and failure',
          'Mounted and unmounted',
        ],
        points: 1,
        correctIndex: 1,
      },
      {
        id: 'q-react-4',
        type: 'true_false',
        prompt: 'A component with twelve boolean props is usually telling you to split it up.',
        options: ['True', 'False'],
        points: 1,
        correctIndex: 0,
      },
    ],
  },
  {
    id: 'q-ts',
    courseId: 'c-ts',
    title: 'TypeScript narrowing',
    passingScore: 60,
    timeLimitMinutes: 10,
    questions: [
      {
        id: 'q-ts-1',
        type: 'multiple_choice',
        prompt: 'What does a discriminated union give you that two booleans do not?',
        options: [
          'Smaller bundle size',
          'Only the states that actually exist',
          'Faster rendering',
          'Automatic validation',
        ],
        points: 1,
        correctIndex: 1,
      },
      {
        id: 'q-ts-2',
        type: 'multiple_choice',
        prompt: 'Data coming from the network is, until you check it…',
        options: ['Typed', 'Unknown', 'Any', 'Never'],
        points: 1,
        correctIndex: 1,
      },
      {
        id: 'q-ts-3',
        type: 'true_false',
        prompt: 'A generic is worth writing when the type is a real parameter of the function.',
        options: ['True', 'False'],
        points: 1,
        correctIndex: 0,
      },
    ],
  },
];

const attempts: Array<Attempt & { studentId: string }> = [
  {
    id: 'a-1',
    quizId: 'q-react',
    studentId: 'u-yara',
    score: 3,
    totalPoints: 4,
    percentage: 75,
    passed: true,
    startedAt: iso(3),
    submittedAt: iso(3),
    createdAt: iso(3),
  },
  {
    id: 'a-2',
    quizId: 'q-react',
    studentId: 'u-tarek',
    score: 2,
    totalPoints: 4,
    percentage: 50,
    passed: false,
    startedAt: iso(2),
    submittedAt: iso(2),
    createdAt: iso(2),
  },
  {
    id: 'a-3',
    quizId: 'q-react',
    studentId: 'u-nada',
    score: 4,
    totalPoints: 4,
    percentage: 100,
    passed: true,
    startedAt: iso(1),
    submittedAt: iso(1),
    createdAt: iso(1),
  },
];

/* An attempt the student has started but not submitted. The deadline lives
   here, the way it lives on the server, so leaving the page does not reset it. */
const openAttempts: Array<QuizAttempt & { studentId: string }> = [];

let session: User | null = null;

const delay = (ms = 260): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

function progressOf(courseId: string, completed: string[]): number {
  const total = lessonsByCourse.get(courseId)?.length ?? 0;
  if (total === 0) return 0;
  return Math.round((completed.length / total) * 100);
}

function courseWithLessons(course: Course): Course {
  return { ...course, lessons: lessonsByCourse.get(course.id) ?? [] };
}

function courseById(id: string): Course {
  const course = courses.find((item) => item.id === id);
  if (!course) throw new Error('Course not found');
  return course;
}

function nextReference(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let index = 0; index < 6; index += 1) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `NL-${code}`;
}

function viewFor(assignment: Assignment, viewer: User | null): AssignmentView {
  const mine = submissions.filter((row) => row.assignmentId === assignment.id);
  const own = viewer ? mine.find((row) => row.studentId === viewer.id) ?? null : null;
  return {
    ...assignment,
    courseTitle: courses.find((course) => course.id === assignment.courseId)?.title,
    submission: own,
    submissionsCount: mine.length,
    ungradedCount: mine.filter((row) => row.grade === null).length,
  };
}

function requireSession(): User {
  if (!session) throw new Error('Not signed in');
  return session;
}

/* Live notifications in demo mode. The socket does not exist here, so the demo
   actions below push into this same list and the provider renders them exactly
   as it would a real payload. */
const notifications: AppNotification[] = [
  {
    id: 'nt-1',
    type: 'assignment.created',
    data: {
      assignmentId: 'as-1',
      courseId: 'c-react',
      courseTitle: 'Modern React, from the ground up',
      title: 'Component boundaries',
      dueAt: new Date(Date.now() + 2 * 86_400_000).toISOString(),
    },
    read: false,
    createdAt: new Date(Date.now() - 4 * 60_000).toISOString(),
  },
  {
    id: 'nt-2',
    type: 'submission.received',
    data: {
      assignmentId: 'as-1',
      courseId: 'c-react',
      assignmentTitle: 'Component boundaries',
      studentName: 'Yara Mansour',
      fileName: 'component-boundaries.pdf',
    },
    read: false,
    createdAt: new Date(Date.now() - 26 * 60_000).toISOString(),
  },
  {
    id: 'nt-3',
    type: 'order.confirmed',
    data: {
      purchaseId: 'o-2',
      reference: 'NL-9QW3XD',
      courseId: 'c-node',
      courseTitle: 'Node.js APIs that hold up in production',
    },
    read: true,
    createdAt: new Date(Date.now() - 3 * 3_600_000).toISOString(),
  },
  {
    id: 'nt-4',
    type: 'submission.graded',
    data: {
      assignmentId: 'as-3',
      assignmentTitle: 'Ship the app',
      grade: 18,
      maxPoints: 20,
      feedback: 'Clean deploy, the README made it easy to check.',
    },
    read: true,
    createdAt: new Date(Date.now() - 2 * 86_400_000).toISOString(),
  },
];

const notificationListeners = new Set<(notification: AppNotification) => void>();

let notificationSeq = 100;

function pushNotification(notification: AppNotification): void {
  notifications.unshift(notification);
  notificationListeners.forEach((listener) => listener(notification));
}

/** The provider subscribes here in demo mode; a no-op in a real build. */
export function subscribeDemoNotifications(
  listener: (notification: AppNotification) => void,
): () => void {
  notificationListeners.add(listener);
  return () => {
    notificationListeners.delete(listener);
  };
}

/* Certificates: one per student per course, issued the moment progress hits 100. */
const certificates: Array<Certificate & { studentId: string }> = [
  {
    id: 'cert-1',
    code: 'NL-CERT-7K2Q9M',
    courseId: 'c-testing',
    courseTitle: 'Testing what actually breaks',
    issuedAt: iso(9),
    studentId: 'u-yara',
  },
  {
    id: 'cert-2',
    code: 'NL-CERT-3H8R4T',
    courseId: 'c-design',
    courseTitle: 'Designing interfaces people trust',
    issuedAt: iso(34),
    studentId: 'u-yara',
  },
];

function issueCertificate(studentId: string, courseId: string): Certificate | null {
  const existing = certificates.find(
    (row) => row.courseId === courseId && row.studentId === studentId,
  );
  if (existing) return existing;
  const course = courses.find((item) => item.id === courseId);
  if (!course) return null;
  const issued: Certificate & { studentId: string } = {
    id: `cert-${certificates.length + 1}`,
    code: `NL-CERT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    courseId,
    courseTitle: course.title,
    issuedAt: new Date().toISOString(),
    studentId,
  };
  certificates.push(issued);
  return issued;
}

export const demo = {
  async signInAs(role: Role): Promise<User> {
    await delay(180);
    session = role === 'admin' ? admin : role === 'instructor' ? instructors[0] : students[0];
    return session;
  },

  async signIn(email: string): Promise<User> {
    await delay(320);
    const lower = email.toLowerCase();
    session =
      allUsers.find((person) => person.email === lower) ??
      (lower.includes('admin') ? admin : lower.includes('instructor') ? instructors[0] : students[0]);
    return session;
  },

  async signOut(): Promise<void> {
    session = null;
  },

  currentUser(): User | null {
    return session;
  },

  async listCourses(search?: string): Promise<Course[]> {
    await delay();
    const term = (search ?? '').trim().toLowerCase();
    return courses
      .filter((course) => course.status === 'published')
      .filter(
        (course) =>
          term.length === 0 ||
          course.title.toLowerCase().includes(term) ||
          course.description.toLowerCase().includes(term),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async getCourse(id: string): Promise<Course> {
    await delay();
    return courseWithLessons(courseById(id));
  },

  async myEnrollments(): Promise<Enrollment[]> {
    await delay();
    const me = requireSession();
    return enrollments
      .filter((row) => row.studentId === me.id)
      .map((row) => ({
        id: row.id,
        course: courseById(row.courseId),
        completedLessonIds: row.completedLessonIds,
        progress: progressOf(row.courseId, row.completedLessonIds),
        enrolledAt: row.enrolledAt,
        passedQuizIds: row.passedQuizIds,
        quizPassed: row.passedQuizIds.length > 0,
      }));
  },

  async enroll(courseId: string): Promise<void> {
    await delay();
    const me = requireSession();
    const course = courseById(courseId);
    const paid = orders.some(
      (order) => order.courseId === courseId && order.studentId === me.id && order.status === 'paid',
    );
    if (course.price > 0 && !paid) throw new Error('This course needs a confirmed payment.');
    const exists = enrollments.some((row) => row.courseId === courseId && row.studentId === me.id);
    if (exists) return;
    enrollments.push({
      id: `e-${enrollments.length + 1}`,
      courseId,
      studentId: me.id,
      completedLessonIds: [],
      enrolledAt: new Date().toISOString(),
      passedQuizIds: [],
    });
  },

  async toggleLesson(courseId: string, lessonId: string): Promise<void> {
    await delay(160);
    const me = requireSession();
    const row = enrollments.find((item) => item.courseId === courseId && item.studentId === me.id);
    if (!row) throw new Error('Enroll first');
    row.completedLessonIds = row.completedLessonIds.includes(lessonId)
      ? row.completedLessonIds.filter((id) => id !== lessonId)
      : [...row.completedLessonIds, lessonId];
    if (progressOf(courseId, row.completedLessonIds) === 100) {
      issueCertificate(me.id, courseId);
    }
  },

  async courseRoster(courseId: string): Promise<RosterRow[]> {
    await delay();
    return enrollments
      .filter((row) => row.courseId === courseId)
      .map((row) => ({
        student: allUsers.find((person) => person.id === row.studentId)!,
        completedLessonIds: row.completedLessonIds,
        progress: progressOf(courseId, row.completedLessonIds),
      }))
      .filter((row) => Boolean(row.student));
  },

  async listCourseQuizzes(courseId: string): Promise<QuizSummary[]> {
    await delay(200);
    return quizzes
      .filter((quiz) => quiz.courseId === courseId)
      .map((quiz) => ({
        id: quiz.id,
        title: quiz.title,
        passingScore: quiz.passingScore,
        timeLimitMinutes: quiz.timeLimitMinutes,
        questionsCount: quiz.questions.length,
      }));
  },

  async getQuiz(id: string): Promise<Quiz> {
    await delay(220);
    const quiz = quizzes.find((item) => item.id === id);
    if (!quiz) throw new Error('Quiz not found');
    const viewerIsOwner = session?.role === 'instructor' || session?.role === 'admin';
    return {
      ...quiz,
      questions: quiz.questions.map((question) =>
        viewerIsOwner ? question : { ...question, correctIndex: undefined },
      ),
    };
  },

  async startAttempt(quizId: string): Promise<QuizAttempt> {
    await delay(300);
    const me = requireSession();
    const quiz = quizzes.find((item) => item.id === quizId);
    if (!quiz) throw new Error('Quiz not found');
    const enrolled = enrollments.some(
      (item) => item.courseId === quiz.courseId && item.studentId === me.id,
    );
    if (!enrolled) throw new Error('Enroll in the course first.');
    const open = openAttempts.find((item) => item.quizId === quizId && item.studentId === me.id);
    if (open) return open;
    const now = Date.now();
    const minutes = quiz.timeLimitMinutes > 0 ? quiz.timeLimitMinutes : 24 * 60;
    const attempt: QuizAttempt & { studentId: string } = {
      id: `at-${openAttempts.length + attempts.length + 1}`,
      quizId,
      startedAt: new Date(now).toISOString(),
      expiresAt: new Date(now + minutes * 60_000).toISOString(),
      answers: [],
      studentId: me.id,
    };
    openAttempts.push(attempt);
    return attempt;
  },

  async submitAttempt(
    quizId: string,
    attemptId: string,
    answers: Array<{ questionId: string; selectedIndex: number }>,
  ): Promise<Attempt> {
    await delay(420);
    const me = requireSession();
    const quiz = quizzes.find((item) => item.id === quizId);
    if (!quiz) throw new Error('Quiz not found');
    const openIndex = openAttempts.findIndex(
      (item) => item.id === attemptId && item.quizId === quizId && item.studentId === me.id,
    );
    if (openIndex === -1) throw new Error('This attempt was already submitted.');
    const open = openAttempts[openIndex];
    openAttempts.splice(openIndex, 1);

    let score = 0;
    let totalPoints = 0;
    const review: AttemptAnswer[] = quiz.questions.map((question) => {
      totalPoints += question.points;
      const answer = answers.find((item) => item.questionId === question.id);
      const selectedIndex = answer ? answer.selectedIndex : null;
      const correctIndex = question.correctIndex ?? -1;
      const correct = selectedIndex === correctIndex;
      if (correct) score += question.points;
      return { questionId: question.id, selectedIndex, correctIndex, correct };
    });
    const percentage = totalPoints === 0 ? 0 : Math.round((score / totalPoints) * 100);
    const passed = percentage >= quiz.passingScore;
    const submittedAt = new Date().toISOString();
    const attempt: Attempt & { studentId: string } = {
      id: attemptId,
      quizId,
      studentId: me.id,
      score,
      totalPoints,
      percentage,
      passed,
      startedAt: open.startedAt,
      submittedAt,
      createdAt: submittedAt,
      expired: Date.now() > new Date(open.expiresAt).getTime(),
      review,
    };
    attempts.push(attempt);
    if (passed) {
      const row = enrollments.find(
        (item) => item.courseId === quiz.courseId && item.studentId === me.id,
      );
      if (row && !row.passedQuizIds.includes(quizId)) row.passedQuizIds.push(quizId);
    }
    return attempt;
  },

  async myAttempts(quizId: string): Promise<Attempt[]> {
    await delay(200);
    return attempts
      .filter((item) => item.quizId === quizId && item.studentId === session?.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async quizAttempts(quizId: string): Promise<Attempt[]> {
    await delay(220);
    return attempts
      .filter((item) => item.quizId === quizId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((item) => ({
        ...item,
        student: students.find((person) => person.id === item.studentId),
      }));
  },

  async quizStats(courseId: string): Promise<QuizStats> {
    await delay(200);
    const ids = quizzes.filter((quiz) => quiz.courseId === courseId).map((quiz) => quiz.id);
    const rows = attempts.filter((item) => ids.includes(item.quizId));
    const passed = rows.filter((item) => item.passed).length;
    return {
      quizzes: ids.length,
      attempts: rows.length,
      passed,
      averagePercentage:
        rows.length === 0
          ? 0
          : Math.round(rows.reduce((sum, item) => sum + item.percentage, 0) / rows.length),
    };
  },

  async listMyCourses(): Promise<Course[]> {
    await delay();
    const me = requireSession();
    return courses
      .filter((course) => course.instructorName === me.name)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async createCourse(input: { title: string; description: string; price?: number }): Promise<Course> {
    await delay(320);
    const me = requireSession();
    const course: Course = {
      id: `c-new-${courses.length + 1}`,
      title: input.title,
      description: input.description,
      status: 'draft',
      instructorName: me.name,
      lessonsCount: 0,
      price: input.price ?? 0,
      currency: 'EGP',
      createdAt: new Date().toISOString(),
    };
    courses.push(course);
    lessonsByCourse.set(course.id, []);
    return course;
  },

  async updateCourseStatus(courseId: string, status: 'draft' | 'published'): Promise<void> {
    await delay(220);
    const course = courses.find((item) => item.id === courseId);
    if (course) course.status = status;
  },

  async addLesson(courseId: string, input: { title: string; content: string }): Promise<void> {
    await delay(280);
    const list = lessonsByCourse.get(courseId) ?? [];
    list.push({
      id: `${courseId}-l${list.length + 1}`,
      title: input.title,
      content: input.content,
      order: list.length + 1,
    });
    lessonsByCourse.set(courseId, list);
    const course = courses.find((item) => item.id === courseId);
    if (course) course.lessonsCount = list.length;
  },

  async createQuiz(courseId: string, payload: QuizInput): Promise<Quiz> {
    await delay(300);
    const quiz: Quiz = {
      id: `q-${quizzes.length + 1}`,
      courseId,
      title: payload.title,
      description: payload.description ?? '',
      passingScore: payload.passingScore,
      timeLimitMinutes: payload.timeLimitMinutes,
      questions: payload.questions.map((question, index) => ({
        id: `q-${quizzes.length + 1}-${index + 1}`,
        ...question,
      })),
    };
    quizzes.push(quiz);
    return quiz;
  },

  async updateQuiz(quizId: string, payload: QuizInput): Promise<Quiz> {
    await delay(300);
    const quiz = quizzes.find((item) => item.id === quizId);
    if (!quiz) throw new Error('Quiz not found');
    quiz.title = payload.title;
    quiz.description = payload.description ?? quiz.description ?? '';
    quiz.passingScore = payload.passingScore;
    quiz.timeLimitMinutes = payload.timeLimitMinutes;
    quiz.questions = payload.questions.map((question, index) => ({
      id: `${quizId}-${index + 1}`,
      ...question,
    }));
    return quiz;
  },

  async deleteQuiz(quizId: string): Promise<void> {
    await delay(240);
    const index = quizzes.findIndex((item) => item.id === quizId);
    if (index === -1) throw new Error('Quiz not found');
    quizzes.splice(index, 1);
    for (let position = attempts.length - 1; position >= 0; position -= 1) {
      if (attempts[position].quizId === quizId) attempts.splice(position, 1);
    }
    for (let position = openAttempts.length - 1; position >= 0; position -= 1) {
      if (openAttempts[position].quizId === quizId) openAttempts.splice(position, 1);
    }
  },

  /* Orders: created offline, confirmed by an admin. */

  async paymentMethods(): Promise<PaymentMethodOption[]> {
    await delay(120);
    return [
      {
        code: 'vodafone_cash',
        name: { en: 'Vodafone Cash', ar: 'فودافون كاش' },
        instructions: {
          en: 'Send the amount from your Vodafone Cash wallet and keep the transfer message. An admin checks it, then the course opens.',
          ar: 'حوّل المبلغ من محفظة فودافون كاش واحتفظ برسالة التحويل. يراجعها المشرف ثم تُفتح الدورة.',
        },
      },
      {
        code: 'instapay',
        name: { en: 'InstaPay', ar: 'إنستاباي' },
        instructions: {
          en: 'Send the amount from your bank app with the reference code in the note. An admin checks it, then the course opens.',
          ar: 'حوّل المبلغ من تطبيق البنك مع كتابة كود الطلب في الملاحظة. يراجعها المشرف ثم تُفتح الدورة.',
        },
      },
      {
        code: 'bank_transfer',
        name: { en: 'Bank transfer', ar: 'تحويل بنكي' },
        instructions: {
          en: 'Transfer the amount from a branch or your bank app and write the reference code in the transfer note.',
          ar: 'حوّل المبلغ من الفرع أو تطبيق البنك واكتب كود الطلب في ملاحظة التحويل.',
        },
      },
      {
        code: 'cash',
        name: { en: 'Cash at the center', ar: 'كاش في المركز' },
        instructions: {
          en: 'Pay at the front desk and give the reference code. Keep the receipt.',
          ar: 'ادفع في الاستقبال واذكر كود الطلب. احتفظ بالإيصال.',
        },
      },
      {
        code: 'other',
        name: { en: 'Another way', ar: 'طريقة أخرى' },
        instructions: {
          en: 'Write how you would like to pay in the note and an admin will arrange it with you.',
          ar: 'اكتب في الملاحظة كيف تحب أن تدفع وسيرتّبها المشرف معك.',
        },
      },
    ];
  },

  async myOrders(): Promise<Order[]> {
    await delay(240);
    const me = requireSession();
    return orders
      .filter((order) => order.studentId === me.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async createOrder(
    courseId: string,
    input: { method: PaymentMethod; note: string },
  ): Promise<Order> {
    await delay(380);
    const me = requireSession();
    const course = courseById(courseId);
    const open = orders.find(
      (order) =>
        order.courseId === courseId && order.studentId === me.id && order.status === 'pending',
    );
    if (open) return open;

    const order: Order = {
      id: `o-${orders.length + 1}`,
      reference: nextReference(),
      courseId,
      courseTitle: course.title,
      studentId: me.id,
      studentName: me.name,
      amount: course.price,
      currency: course.currency,
      method: input.method,
      status: 'pending',
      note: input.note,
      createdAt: new Date().toISOString(),
      paidAt: null,
    };
    orders.push(order);
    return order;
  },

  async cancelOrder(orderId: string): Promise<Order> {
    await delay(240);
    const order = orders.find((item) => item.id === orderId);
    if (!order) throw new Error('Order not found');
    order.status = 'cancelled';
    return order;
  },

  /* Assignments */

  async listAssignments(courseId: string): Promise<AssignmentView[]> {
    await delay(240);
    const me = session;
    return assignments
      .filter((assignment) => assignment.courseId === courseId)
      .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
      .map((assignment) => viewFor(assignment, me));
  },

  async upcomingAssignments(): Promise<AssignmentView[]> {
    await delay(240);
    const me = requireSession();
    const mine = new Set(
      enrollments.filter((row) => row.studentId === me.id).map((row) => row.courseId),
    );
    return assignments
      .filter((assignment) => mine.has(assignment.courseId))
      .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
      .map((assignment) => viewFor(assignment, me));
  },

  async submitAssignment(
    assignmentId: string,
    input: { file: AssignmentFile; note: string },
  ): Promise<Submission> {
    await delay(420);
    const me = requireSession();
    const existing = submissions.find(
      (row) => row.assignmentId === assignmentId && row.studentId === me.id,
    );
    if (existing) {
      existing.fileName = input.file.name;
      existing.fileSize = input.file.size;
      existing.fileType = input.file.type;
      existing.note = input.note;
      existing.submittedAt = new Date().toISOString();
      existing.grade = null;
      existing.feedback = null;
      existing.gradedAt = null;
      return existing;
    }
    const created: Submission = {
      id: `sub-${submissions.length + 1}`,
      assignmentId,
      studentId: me.id,
      studentName: me.name,
      fileName: input.file.name,
      fileSize: input.file.size,
      fileType: input.file.type,
      note: input.note,
      submittedAt: new Date().toISOString(),
      grade: null,
      feedback: null,
      gradedAt: null,
    };
    submissions.push(created);
    return created;
  },

  async createAssignment(
    courseId: string,
    input: { title: string; instructions: string; dueAt: string; points: number },
  ): Promise<Assignment> {
    await delay(320);
    const course = courseById(courseId);
    const created: Assignment = {
      id: `as-${assignments.length + 1}`,
      courseId,
      courseTitle: course.title,
      title: input.title,
      instructions: input.instructions,
      dueAt: input.dueAt,
      points: input.points,
      createdAt: new Date().toISOString(),
    };
    assignments.push(created);
    pushNotification({
      id: `nt-${(notificationSeq += 1)}`,
      type: 'assignment.created',
      data: {
        assignmentId: created.id,
        courseId,
        courseTitle: course.title,
        title: created.title,
        dueAt: created.dueAt,
      },
      read: false,
      createdAt: new Date().toISOString(),
    });
    return created;
  },

  async submissionsFor(assignmentId: string): Promise<Submission[]> {
    await delay(260);
    return submissions
      .filter((row) => row.assignmentId === assignmentId)
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  },

  async gradeSubmission(
    submissionId: string,
    input: { grade: number; feedback: string },
  ): Promise<Submission> {
    await delay(300);
    const row = submissions.find((item) => item.id === submissionId);
    if (!row) throw new Error('Submission not found');
    row.grade = input.grade;
    row.feedback = input.feedback;
    row.gradedAt = new Date().toISOString();
    const assignment = assignments.find((item) => item.id === row.assignmentId);
    pushNotification({
      id: `nt-${(notificationSeq += 1)}`,
      type: 'submission.graded',
      data: {
        assignmentId: row.assignmentId,
        assignmentTitle: assignment?.title ?? '',
        grade: input.grade,
        maxPoints: assignment?.points ?? 0,
        feedback: input.feedback,
      },
      read: false,
      createdAt: new Date().toISOString(),
    });
    return row;
  },

  /* Certificates */

  async myCertificates(): Promise<Certificate[]> {
    await delay(180);
    const me = session;
    if (!me) return [];
    return certificates
      .filter((row) => row.studentId === me.id)
      .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt))
      .map((row) => ({
        id: row.id,
        code: row.code,
        courseId: row.courseId,
        courseTitle: row.courseTitle,
        issuedAt: row.issuedAt,
        downloadUrl: row.downloadUrl,
      }));
  },

  async verifyCertificate(code: string): Promise<CertificateVerification> {
    await delay(220);
    const row = certificates.find((item) => item.code.toUpperCase() === code.toUpperCase());
    if (!row) throw new Error('No certificate with that code');
    const course = courses.find((item) => item.id === row.courseId);
    const student = allUsers.find((person) => person.id === row.studentId);
    return {
      valid: true,
      studentName: student?.name ?? 'Yara Mansour',
      courseTitle: row.courseTitle,
      instructorName: course?.instructorName ?? 'Sara Haddad',
      issuedAt: row.issuedAt,
    };
  },

  async downloadCertificate(): Promise<Blob> {
    await delay(200);
    return new Blob(['The demo does not render a real PDF. The download path is wired.'], {
      type: 'text/plain',
    });
  },

  /* Notifications */

  async notifications(limit = 20): Promise<{ items: AppNotification[]; unread: number }> {
    await delay(120);
    return {
      items: notifications.slice(0, limit),
      unread: notifications.filter((row) => !row.read).length,
    };
  },

  async markNotificationRead(id: string): Promise<void> {
    await delay(60);
    const row = notifications.find((item) => item.id === id);
    if (row) row.read = true;
  },

  async markAllNotificationsRead(): Promise<void> {
    await delay(80);
    notifications.forEach((row) => {
      row.read = true;
    });
  },

  /* Admin */

  async adminOverview(): Promise<AdminOverview> {
    await delay(340);
    const byStatus = (status: Order['status']) => orders.filter((order) => order.status === status);
    const totals = {
      students: allUsers.filter((user) => user.role === 'student').length,
      instructors: allUsers.filter((user) => user.role === 'instructor').length,
      admins: allUsers.filter((user) => user.role === 'admin').length,
      courses: courses.length,
      publishedCourses: courses.filter((course) => course.status === 'published').length,
      lessons: [...lessonsByCourse.values()].reduce((sum, list) => sum + list.length, 0),
      enrollments: enrollments.length,
      assignments: assignments.length,
      submissions: submissions.length,
      quizzes: quizzes.length,
      pending: {
        count: byStatus('pending').length,
        amount: byStatus('pending').reduce((sum, order) => sum + order.amount, 0),
      },
      paid: {
        count: byStatus('paid').length,
        amount: byStatus('paid').reduce((sum, order) => sum + order.amount, 0),
      },
      cancelled: {
        count: byStatus('cancelled').length,
        amount: byStatus('cancelled').reduce((sum, order) => sum + order.amount, 0),
      },
      refunded: { count: 0, amount: 0 },
      revenue: byStatus('paid').reduce((sum, order) => sum + order.amount, 0),
      currency: 'EGP',
    };

    const users: AdminUserRow[] = allUsers.map((user, index) => ({
      user,
      joinedAt: iso(60 - index * 4),
      enrollments: enrollments.filter((row) => row.studentId === user.id).length,
      coursesTaught: courses.filter((course) => course.instructorName === user.name).length,
      purchases: orders.filter((order) => order.studentId === user.id).length,
    }));

    const courseRows: AdminCourseRow[] = courses.map((course) => ({
      course,
      students: enrollments.filter((row) => row.courseId === course.id).length,
      paidOrders: byStatus('paid').filter((order) => order.courseId === course.id).length,
      revenue: byStatus('paid')
        .filter((order) => order.courseId === course.id)
        .reduce((sum, order) => sum + order.amount, 0),
    }));

    return {
      totals,
      users,
      courses: courseRows,
      orders: [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    };
  },

  async adminUpdateRole(userId: string, role: Role): Promise<void> {
    await delay(260);
    const user = allUsers.find((item) => item.id === userId);
    if (user) user.role = role;
    if (session && session.id === userId) session = { ...session, role };
  },

  async adminConfirmOrder(orderId: string): Promise<Order> {
    await delay(320);
    const order = orders.find((item) => item.id === orderId);
    if (!order) throw new Error('Order not found');
    order.status = 'paid';
    order.paidAt = new Date().toISOString();
    const already = enrollments.some(
      (row) => row.courseId === order.courseId && row.studentId === order.studentId,
    );
    if (!already) {
      enrollments.push({
        id: `e-${enrollments.length + 1}`,
        courseId: order.courseId,
        studentId: order.studentId,
        completedLessonIds: [],
        enrolledAt: new Date().toISOString(),
        passedQuizIds: [],
      });
    }
    pushNotification({
      id: `nt-${(notificationSeq += 1)}`,
      type: 'order.confirmed',
      data: {
        purchaseId: order.id,
        reference: order.reference,
        courseId: order.courseId,
        courseTitle: order.courseTitle,
      },
      read: false,
      createdAt: new Date().toISOString(),
    });
    return order;
  },
};
