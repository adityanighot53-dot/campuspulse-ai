import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell, ProtectedRoute } from '@/components';
import { AuthProvider, getDefaultRouteForRole, useAuth } from '@/hooks';
import {
  AdminDashboardPage,
  CampusIntelligencePage,
  LoginPage,
  MyComplaintsPage,
  NotFoundPage,
  ReportIssuePage,
  StudentDashboardPage,
} from '@/pages';
import { APP_ROUTES } from '@/utils';

function HomeRedirect() {
  const { user, isAuthenticated, isLoading, isConfigured } = useAuth();

  if (isLoading) {
    return null;
  }

  if (!isConfigured) {
    return <Navigate to={APP_ROUTES.STUDENT_DASHBOARD} replace />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to={APP_ROUTES.LOGIN} replace />;
  }

  return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route path={APP_ROUTES.HOME} element={<HomeRedirect />} />
            <Route path={APP_ROUTES.LOGIN} element={<LoginPage />} />

            <Route
              path={APP_ROUTES.STUDENT_DASHBOARD}
              element={
                <ProtectedRoute allowedRoles={['student', 'staff', 'admin']}>
                  <StudentDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path={APP_ROUTES.REPORT_ISSUE}
              element={
                <ProtectedRoute allowedRoles={['student', 'staff', 'admin']}>
                  <ReportIssuePage />
                </ProtectedRoute>
              }
            />
            <Route
              path={APP_ROUTES.MY_COMPLAINTS}
              element={
                <ProtectedRoute allowedRoles={['student', 'staff', 'admin']}>
                  <MyComplaintsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path={APP_ROUTES.ADMIN_DASHBOARD}
              element={
                <ProtectedRoute allowedRoles={['staff', 'admin']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path={APP_ROUTES.CAMPUS_INTELLIGENCE}
              element={
                <ProtectedRoute allowedRoles={['staff', 'admin']}>
                  <CampusIntelligencePage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
