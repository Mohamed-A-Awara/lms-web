import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { Layout } from './components/Layout';
import { Loading } from './components/ui/States';
import { useAuth } from './lib/auth';
import { useI18n } from './lib/i18n';
import { Admin, AdminForbidden } from './pages/Admin';
import { CourseDetail } from './pages/CourseDetail';
import { Courses } from './pages/Courses';
import { Dashboard } from './pages/Dashboard';
import { Landing } from './pages/Landing';
import { Login } from './pages/Login';
import { MyOrders } from './pages/MyOrders';
import { NotFound } from './pages/NotFound';
import { QuizPage } from './pages/QuizPage';
import { Register } from './pages/Register';
import { Teach } from './pages/Teach';
import { TeachCourse } from './pages/TeachCourse';
import { TeachNew } from './pages/TeachNew';
import { VerifyCertificate } from './pages/VerifyCertificate';

function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const { t } = useI18n();
  const location = useLocation();

  if (status === 'loading') {
    return (
      <div className="shell">
        <Loading label={t('common.loading')} />
      </div>
    );
  }

  if (status === 'signed-out') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <>{children}</>;
}

function RequireAdmin({ children }: { children: ReactNode }) {
  const { user, status } = useAuth();

  if (status === 'signed-in' && user?.role !== 'admin') {
    return <AdminForbidden />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Landing />} />
        <Route path="courses" element={<Courses />} />
        <Route path="courses/:courseId" element={<CourseDetail />} />
        <Route path="quizzes/:quizId" element={<QuizPage />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="verify/:code" element={<VerifyCertificate />} />
        <Route
          path="dashboard"
          element={
            <RequireAuth>
              <Dashboard />
            </RequireAuth>
          }
        />
        <Route
          path="orders"
          element={
            <RequireAuth>
              <MyOrders />
            </RequireAuth>
          }
        />
        <Route
          path="teach"
          element={
            <RequireAuth>
              <Teach />
            </RequireAuth>
          }
        />
        <Route
          path="teach/new"
          element={
            <RequireAuth>
              <TeachNew />
            </RequireAuth>
          }
        />
        <Route
          path="teach/:courseId"
          element={
            <RequireAuth>
              <TeachCourse />
            </RequireAuth>
          }
        />
        <Route
          path="admin"
          element={
            <RequireAuth>
              <RequireAdmin>
                <Admin />
              </RequireAdmin>
            </RequireAuth>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
