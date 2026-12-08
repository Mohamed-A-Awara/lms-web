import type {
  Attempt,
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

/**
 * An in-browser stand-in for the lms-api backend.
 *
 * It exists so the public demo can run on static hosting with no server, while
 * the rest of the app talks to the same client interface it uses against the
 * real API. State lives in memory and resets on reload.
 */

const iso = (daysAgo: number): string =>
  new Date(Date.now() - daysAgo * 86_400_000).toISOString();

const students: User[] = [
  { id: 'u-yara', name: 'Yara Mansour', email: 'yara@example.com', role: 'student' },
  { id: 'u-tarek', name: 'Tarek Halim', email: 'tarek@example.com', role: 'student' },
  { id: 'u-nada', name: 'Nada Fouad', email: 'nada@example.com', role: 'student' },
];

const instructors: User[] = [
  { id: 'u-sara', name: 'Sara Haddad', email: 'sara@example.com', role: 'instructor' },
  { id: 'u-omar', name: 'Omar Faruk', email: 'omar@example.com', role: 'instructor' },
  { id: 'u-layla', name: 'Layla Nour', email: 'layla@example.com', role: 'instructor' },
];

interface SeedLesson {
  title: string;
  content: string;
}

function buildCourse(
  id: string,
  title: string,
  description: string,
  instructorName: string,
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
        content:
          'One schema per endpoint, parsed once, and the handler receives data it can trust.',
      },
      {
        title: 'One error format for everything',
        content:
          'A single error shape means the client writes one handler instead of thirty.',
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
        content:
          'Containers, health checks, environment handling, and the logs you will want at 2am.',
      },
    ],
  ),
  buildCourse(
    'c-design',
    'Designing interfaces people trust',
    'Spacing, hierarchy, colour and the small decisions that make an interface feel considered rather than assembled.',
    'Layla Nour',
    21,
    [
      {
        title: 'Hierarchy before decoration',
        content:
          'One thing should be obviously first. We take a busy screen and remove until that is true.',
      },
      {
        title: 'A spacing scale you can keep',
        content:
          'Four, eight, sixteen, twenty-four. A small scale used consistently reads as craft.',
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
    15,
    [
      {
        title: 'Model for the query',
        content:
          'Documents are shaped by how you read them. We start from five real screens and derive the schema.',
      },
      {
        title: 'Embed, reference, or both',
        content:
          'The decision rule, and the two cases where the rule is wrong.',
      },
      {
        title: 'Indexes that pay for themselves',
        content:
          'Compound order matters. We read three explain plans and fix one slow query.',
      },
      {
        title: 'Counters and the drift problem',
        content:
          'Denormalised counts are fast until they are wrong. Where to keep them and how to repair them.',
      },
      {
        title: 'Transactions and when you need them',
        content:
          'Most multi-document writes do not need a transaction. The ones that do really do.',
      },
      {
        title: 'Migrations without downtime',
        content:
          'Additive changes, backfills, and removing a field in three deploys.',
      },
    ],
  ),
  buildCourse(
    'c-testing',
    'Testing what actually breaks',
    'A test suite is a bet about where bugs live. This course is about placing that bet well.',
    'Layla Nour',
    9,
    [
      {
        title: 'The shape of a useful test',
        content:
          'Arrange, act, assert, and the one-line name that tells you what broke at 3am.',
      },
      {
        title: 'Test behaviour, not implementation',
        content:
          'If a refactor that changes nothing breaks your test, the test was measuring the wrong thing.',
      },
      {
        title: 'The integration sweet spot',
        content:
          'Fewer, bigger tests over real boundaries catch more than a hundred mocks.',
      },
      {
        title: 'Test data you can reason about',
        content:
          'Builders and factories, so a test states only what matters to it.',
      },
      {
        title: 'Flaky tests are broken tests',
        content:
          'Time, order and shared state. Three causes, three fixes.',
      },
    ],
  ),
];

const lessonsByCourse = new Map<string, Lesson[]>(
  seed.map((entry) => [entry.course.id, entry.lessons]),
);

const courses: Course[] = seed.map((entry) => entry.course);

const enrollments: Array<{
  id: string;
  courseId: string;
  studentId: string;
  completedLessonIds: string[];
  enrolledAt: string;
}> = [
  {
    id: 'e-1',
    courseId: 'c-react',
    studentId: 'u-yara',
    completedLessonIds: ['c-react-l1', 'c-react-l2'],
    enrolledAt: iso(12),
  },
  {
    id: 'e-2',
    courseId: 'c-node',
    studentId: 'u-yara',
    completedLessonIds: [
      'c-node-l1',
      'c-node-l2',
      'c-node-l3',
      'c-node-l4',
      'c-node-l5',
      'c-node-l6',
      'c-node-l7',
    ],
    enrolledAt: iso(30),
  },
  {
    id: 'e-3',
    courseId: 'c-design',
    studentId: 'u-yara',
    completedLessonIds: [],
    enrolledAt: iso(2),
  },
  {
    id: 'e-4',
    courseId: 'c-react',
    studentId: 'u-tarek',
    completedLessonIds: ['c-react-l1'],
    enrolledAt: iso(9),
  },
  {
    id: 'e-5',
    courseId: 'c-react',
    studentId: 'u-nada',
    completedLessonIds: ['c-react-l1', 'c-react-l2', 'c-react-l3', 'c-react-l4'],
    enrolledAt: iso(7),
  },
];

const quizzes: Quiz[] = [
  {
    id: 'q-react',
    courseId: 'c-react',
    title: 'React fundamentals check',
    description: 'Four questions on state, effects and data fetching.',
    passingScore: 70,
    questions: [
      {
        id: 'q-react-1',
        text: 'Reading a state variable twice inside one event handler gives you…',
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
        text: 'What is an effect really for?',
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
        text: 'Which set of states does a data fetch actually have?',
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
        text: 'A component with twelve boolean props is usually telling you…',
        options: [
          'It needs memoisation',
          'It should be split into components with children slots',
          'It needs a reducer',
          'It should be a class component',
        ],
        points: 1,
        correctIndex: 1,
      },
    ],
  },
  {
    id: 'q-ts',
    courseId: 'c-ts',
    title: 'TypeScript narrowing',
    description: 'Three questions on unions, narrowing and modelling state.',
    passingScore: 60,
    questions: [
      {
        id: 'q-ts-1',
        text: 'What does a discriminated union give you that two booleans do not?',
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
        text: 'Data coming from the network is, until you check it…',
        options: ['Typed', 'Unknown', 'Any', 'Never'],
        points: 1,
        correctIndex: 1,
      },
      {
        id: 'q-ts-3',
        text: 'When is a generic worth writing?',
        options: [
          'Whenever the function takes an object',
          'When the type is a real parameter of the function',
          'Always, for consistency',
          'Only in libraries',
        ],
        points: 1,
        correctIndex: 1,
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
    createdAt: iso(1),
  },
];

let session: User | null = null;

const delay = (ms = 260): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

function progressOf(courseId: string, completed: string[]): number {
  const total = lessonsByCourse.get(courseId)?.length ?? 0;
  if (total === 0) return 0;
  return Math.round((completed.length / total) * 100);
}

function courseWithLessons(course: Course): Course {
  return { ...course, lessons: lessonsByCourse.get(course.id) ?? [] };
}

export const demo = {
  async signInAs(role: 'student' | 'instructor'): Promise<User> {
    await delay(180);
    session = role === 'instructor' ? instructors[0] : students[0];
    return session;
  },

  async signIn(email: string): Promise<User> {
    await delay(320);
    const lower = email.toLowerCase();
    session =
      instructors.find((person) => person.email === lower) ??
      (lower.includes('instructor') ? instructors[0] : students[0]);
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
    const course = courses.find((item) => item.id === id);
    if (!course) throw new Error('Course not found');
    return courseWithLessons(course);
  },

  async myEnrollments(): Promise<Enrollment[]> {
    await delay();
    if (!session) throw new Error('Not signed in');
    return enrollments
      .filter((row) => row.studentId === session?.id)
      .map((row) => {
        const course = courses.find((item) => item.id === row.courseId)!;
        return {
          id: row.id,
          course,
          completedLessonIds: row.completedLessonIds,
          progress: progressOf(row.courseId, row.completedLessonIds),
          enrolledAt: row.enrolledAt,
        };
      });
  },

  async enroll(courseId: string): Promise<void> {
    await delay();
    if (!session) throw new Error('Not signed in');
    const exists = enrollments.some(
      (row) => row.courseId === courseId && row.studentId === session?.id,
    );
    if (exists) return;
    enrollments.push({
      id: `e-${enrollments.length + 1}`,
      courseId,
      studentId: session.id,
      completedLessonIds: [],
      enrolledAt: new Date().toISOString(),
    });
  },

  async toggleLesson(courseId: string, lessonId: string): Promise<void> {
    await delay(160);
    if (!session) throw new Error('Not signed in');
    const row = enrollments.find(
      (item) => item.courseId === courseId && item.studentId === session?.id,
    );
    if (!row) throw new Error('Enroll first');
    row.completedLessonIds = row.completedLessonIds.includes(lessonId)
      ? row.completedLessonIds.filter((id) => id !== lessonId)
      : [...row.completedLessonIds, lessonId];
  },

  async courseRoster(courseId: string): Promise<RosterRow[]> {
    await delay();
    return enrollments
      .filter((row) => row.courseId === courseId)
      .map((row) => ({
        student: students.find((person) => person.id === row.studentId)!,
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
        questionsCount: quiz.questions.length,
      }));
  },

  async getQuiz(id: string): Promise<Quiz> {
    await delay(220);
    const quiz = quizzes.find((item) => item.id === id);
    if (!quiz) throw new Error('Quiz not found');
    const viewerIsOwner =
      session?.role === 'instructor' || session?.role === 'admin';
    return {
      ...quiz,
      questions: quiz.questions.map((question) =>
        viewerIsOwner
          ? question
          : { ...question, correctIndex: undefined },
      ),
    };
  },

  async submitAttempt(
    quizId: string,
    answers: Array<{ questionId: string; selectedIndex: number }>,
  ): Promise<Attempt> {
    await delay(420);
    const quiz = quizzes.find((item) => item.id === quizId);
    if (!quiz) throw new Error('Quiz not found');
    let score = 0;
    let totalPoints = 0;
    for (const question of quiz.questions) {
      totalPoints += question.points;
      const answer = answers.find((item) => item.questionId === question.id);
      if (answer && answer.selectedIndex === question.correctIndex) {
        score += question.points;
      }
    }
    const percentage = totalPoints === 0 ? 0 : Math.round((score / totalPoints) * 100);
    const attempt: Attempt & { studentId: string } = {
      id: `a-${attempts.length + 1}`,
      quizId,
      studentId: session?.id ?? 'u-yara',
      score,
      totalPoints,
      percentage,
      passed: percentage >= quiz.passingScore,
      createdAt: new Date().toISOString(),
    };
    attempts.push(attempt);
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
    if (!session) throw new Error('Not signed in');
    const mine = session.name;
    return courses
      .filter((course) => course.instructorName === mine)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async createCourse(input: { title: string; description: string }): Promise<Course> {
    await delay(320);
    if (!session) throw new Error('Not signed in');
    const course: Course = {
      id: `c-new-${courses.length + 1}`,
      title: input.title,
      description: input.description,
      status: 'draft',
      instructorName: session.name,
      lessonsCount: 0,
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

  async createQuiz(
    courseId: string,
    payload: { title: string; description: string; passingScore: number; questions: NewQuestion[] },
  ): Promise<Quiz> {
    await delay(300);
    const quiz: Quiz = {
      id: `q-${quizzes.length + 1}`,
      courseId,
      title: payload.title,
      description: payload.description,
      passingScore: payload.passingScore,
      questions: payload.questions.map((question, index) => ({
        id: `q-${quizzes.length + 1}-${index + 1}`,
        ...question,
      })),
    };
    quizzes.push(quiz);
    return quiz;
  },
};
