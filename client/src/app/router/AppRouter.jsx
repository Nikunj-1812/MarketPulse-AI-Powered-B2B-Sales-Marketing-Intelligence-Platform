import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ROLES } from '@/lib/constants';
import { ProtectedRoute } from './ProtectedRoute';
import { AppLayout } from '@/components/layout/AppLayout';
import { AppErrorBoundary } from '@/components/ui/AppErrorBoundary';
import { KpiGridSkeleton } from '@/components/ui/Skeletons';
import { LoginPage } from '@/features/auth/LoginPage';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { ActivateAccountPage } from '@/features/auth/ActivateAccountPage';
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage';
import {
  AccessDeniedPage,
  NotFoundPage,
} from '@/features/shared/SystemPages';

const LandingPage = lazy(() =>
  import('@/features/landing/LandingPage').then((m) => ({
    default: m.LandingPage,
  }))
);
const DashboardPage = lazy(() =>
  import('@/features/dashboard/DashboardPage').then((m) => ({
    default: m.DashboardPage,
  }))
);
const CompaniesPage = lazy(() =>
  import('@/features/companies/CompaniesPage').then((m) => ({
    default: m.CompaniesPage,
  }))
);
const CompanyDetailsPage = lazy(() =>
  import('@/features/companies/CompanyDetailsPage').then((m) => ({
    default: m.CompanyDetailsPage,
  }))
);
const ContactsPage = lazy(() =>
  import('@/features/contacts/ContactsPage').then((m) => ({
    default: m.ContactsPage,
  }))
);
const LeadsPage = lazy(() =>
  import('@/features/leads/LeadsPage').then((m) => ({
    default: m.LeadsPage,
  }))
);
const CampaignsPage = lazy(() =>
  import('@/features/campaigns/CampaignsPage').then((m) => ({
    default: m.CampaignsPage,
  }))
);
const CampaignDetailsPage = lazy(() =>
  import('@/features/campaigns/CampaignDetailsPage').then((m) => ({
    default: m.CampaignDetailsPage,
  }))
);
const TasksPage = lazy(() =>
  import('@/features/tasks/TasksPage').then((m) => ({
    default: m.TasksPage,
  }))
);
const NotificationsPage = lazy(() =>
  import('@/features/notifications/NotificationsPage').then((m) => ({
    default: m.NotificationsPage,
  }))
);
const UsersPage = lazy(() =>
  import('@/features/users/UsersPage').then((m) => ({
    default: m.UsersPage,
  }))
);
const ProfilePage = lazy(() =>
  import('@/features/auth/ProfilePage').then((m) => ({
    default: m.ProfilePage,
  }))
);

function RouteFallback() {
  return (
    <div className="space-y-6 p-4 sm:p-6">
      <KpiGridSkeleton count={4} />
    </div>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <AppErrorBoundary>
        <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/activate" element={<ActivateAccountPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ForgotPasswordPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/companies" element={<CompaniesPage />} />
              <Route path="/companies/:id" element={<CompanyDetailsPage />} />
              <Route path="/contacts" element={<ContactsPage />} />
              <Route path="/leads" element={<LeadsPage />} />
              <Route path="/tasks" element={<TasksPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/access-denied" element={<AccessDeniedPage />} />

              <Route
                element={
                  <ProtectedRoute
                    allowedRoles={[
                      ROLES.ADMIN,
                      ROLES.MARKETING_MANAGER,
                      ROLES.SALES_MANAGER,
                    ]}
                  />
                }
              >
                <Route path="/campaigns" element={<CampaignsPage />} />
                <Route
                  path="/campaigns/:id"
                  element={<CampaignDetailsPage />}
                />
              </Route>

              <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
                <Route path="/users" element={<UsersPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
      </AppErrorBoundary>
    </BrowserRouter>
  );
}
