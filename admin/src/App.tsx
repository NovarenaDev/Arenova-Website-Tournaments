import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { Layout, ProtectedRoute } from './components/layout/Layout';

import LoginPage        from './pages/auth/LoginPage';
import DashboardPage    from './pages/dashboard/DashboardPage';
import CustomersPage    from './pages/customers/CustomersPage';
import EnquiriesPage    from './pages/enquiries/EnquiriesPage';
import CoachesPage      from './pages/coaches/CoachesPage';
import BookingsPage     from './pages/bookings/BookingsPage';
import PaymentsPage     from './pages/payments/PaymentsPage';
import RatingsPage      from './pages/ratings/RatingsPage';
import SportsPage       from './pages/sports/SportsPage';
import AdminsPage       from './pages/admins/AdminsPage';
import AuditLogsPage    from './pages/audit/AuditLogsPage';
import SettlementsPage  from './pages/settlements/SettlementsPage';
import TournamentsPage  from './pages/tournaments/TournamentsPage';
import CommunityPage    from './pages/community/CommunityPage';
import VenuesPage       from './pages/venues/VenuesPage';
import BannersPage       from './pages/banners/BannersPage';
import NotificationsPage from './pages/notifications/NotificationsPage';
import SettingsPage      from './pages/settings/SettingsPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter basename="/admin" future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>

          <Route path="/login" element={<LoginPage />} />

          <Route element={<Layout />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />

            <Route element={<ProtectedRoute permission="customers" />}>
              <Route path="/customers" element={<CustomersPage />} />
              <Route path="/enquiries" element={<EnquiriesPage />} />
            </Route>

            <Route element={<ProtectedRoute permissions={['coaches', 'v4_base_read', 'v4_employment_read', 'v4_leave_read', 'v4_payroll_read']} />}>
              <Route path="/coaches" element={<CoachesPage />} />
            </Route>

            <Route element={<ProtectedRoute permissions={['bookings', 'v4_bookings_read', 'v4_sessions_read', 'v4_calendar_read', 'v4_attendance_read', 'v4_no_shows_read']} />}>
              <Route path="/bookings" element={<BookingsPage />} />
            </Route>

            <Route element={<ProtectedRoute permission="payments" />}>
              <Route path="/payments" element={<PaymentsPage />} />
            </Route>

            <Route element={<ProtectedRoute permissions={['payments', 'withdrawals', 'disputes', 'v4_swaps_read', 'v4_disputes_read', 'v4_refunds_read', 'v4_checkout_read', 'v4_earnings_read']} />}>
              <Route path="/settlements" element={<SettlementsPage />} />
              <Route path="/disputes" element={<SettlementsPage />} />
              <Route path="/withdrawals" element={<SettlementsPage />} />
              <Route path="/refunds" element={<SettlementsPage />} />
            </Route>

            <Route element={<ProtectedRoute permission="ratings" />}>
              <Route path="/ratings" element={<RatingsPage />} />
            </Route>

            <Route element={<ProtectedRoute permissions={['tournaments', 'sports']} />}>
              <Route path="/tournaments"   element={<TournamentsPage />} />
            </Route>

            <Route element={<ProtectedRoute permission="sports" />}>
              <Route path="/sports"        element={<SportsPage />} />
              <Route path="/banners"       element={<BannersPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/community"     element={<CommunityPage />} />
            </Route>

            <Route element={<ProtectedRoute permissions={['sports', 'v4_venues_read']} />}>
              <Route path="/venues"        element={<VenuesPage />} />
            </Route>

            <Route element={<ProtectedRoute superAdminOnly />}>
              <Route path="/admins" element={<AdminsPage />} />
            </Route>

            <Route element={<ProtectedRoute superAdminOnly />}>
              <Route path="/audit-logs" element={<AuditLogsPage />} />
            </Route>

            <Route path="/settings" element={<SettingsPage />} />

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

