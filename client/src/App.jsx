import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import StudentDashboard from './pages/StudentDashboard';
import OrganizerDashboard from './pages/OrganizerDashboard';
import AdminDashboard from './pages/AdminDashboard';
import Community from './pages/Community';
import Analytics from './pages/Analytics';
import CreateEvent from './pages/CreateEvent';
import EditEvent from './pages/EditEvent';
import EventOperations from './pages/EventOperations';
import VolunteerDashboard from './pages/VolunteerDashboard';
import ParticipantsHub from './pages/ParticipantsHub';
import Volunteers from './pages/Volunteers';
import NotificationsPage from './pages/NotificationsPage';
import Events from './pages/Events';
import EventRegistrationForm from './pages/EventRegistrationForm';
import RegistrationSuccess from './pages/RegistrationSuccess';
import MyRegistrations from './pages/MyRegistrations';
import ParticipantList from './pages/ParticipantList';
import QRScanner from './pages/QRScanner';
import LiveDashboard from './pages/LiveDashboard';
import WaitlistStatus from './pages/WaitlistStatus';
import AnalyticsDashboard from './pages/AnalyticsDashboard';
import Forum from './pages/Forum';
import BusTracker from './pages/BusTracker';
import OrganizerTransport from './pages/OrganizerTransport';
import MyTransport from './pages/MyTransport';
import VolunteerTransport from './pages/VolunteerTransport';
import Certificates from './pages/Certificates';
import MyTeamDashboard from './pages/MyTeamDashboard';
import TeamApproval from './pages/TeamApproval';

// Lost & Found Pages
import LostFoundHome from './pages/lost-found/LostFoundHome';
import ReportLostItem from './pages/lost-found/ReportLostItem';
import AIMatchingResults from './pages/lost-found/AIMatchingResults';
import { MyLostReports, MyClaims, ClaimConfirmation } from './pages/lost-found/ClaimPages';
import LostFoundAdminDashboard from './pages/lost-found-admin/LostFoundAdminDashboard';
import FoundItemsManager from './pages/lost-found-admin/FoundItemsManager';
import LostReportsManager from './pages/lost-found-admin/LostReportsManager';
import ClaimsManager from './pages/lost-found-admin/ClaimsManager';
import VerifyClaimToken from './pages/lost-found-admin/VerifyClaimToken';
import LostFoundAdminProfile from './pages/lost-found-admin/LostFoundAdminProfile';
import AdminLostFoundPage from './pages/AdminLostFoundPage';

function getRoleHomePath(role) {
  switch (role) {
    case 'student':
    case 'volunteer':
      return '/dashboard/student';
    case 'organizer':
      return '/dashboard/organizer';
    case 'admin':
      return '/dashboard/admin';
    case 'LOST_FOUND_ADMIN':
      return '/lost-found-admin/overview';
    default:
      return '/login';
  }
}

function ProtectedRoute({ children, allowedRoles }) {
  const { user } = useSelector((state) => state.auth);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  return children;
}

function App() {
  const { user } = useSelector((state) => state.auth);

  return (
    <Router>
      <Routes>
        <Route path="/" element={
          user ? (
            <Navigate to={getRoleHomePath(user.role)} replace />
          ) : (
            <Navigate to="/login" replace />
          )
        } />
        
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected Dashboard Routes */}
        <Route 
          path="/dashboard/student" 
          element={
            <ProtectedRoute allowedRoles={['student', 'volunteer']}>
              <StudentDashboard />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/dashboard/organizer" 
          element={
            <ProtectedRoute allowedRoles={['organizer']}>
              <OrganizerDashboard />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/dashboard/admin" 
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          } 
        />

        {/* Global/Shared Dashboard Routes */}
        <Route path="/events" element={<ProtectedRoute><Events /></ProtectedRoute>} />
        <Route path="/events/:id/register" element={<ProtectedRoute allowedRoles={['student']}><EventRegistrationForm /></ProtectedRoute>} />
        <Route path="/events/:id/success" element={<ProtectedRoute allowedRoles={['student']}><RegistrationSuccess /></ProtectedRoute>} />
        <Route path="/events/:eventId/waitlist" element={<ProtectedRoute allowedRoles={['student']}><WaitlistStatus /></ProtectedRoute>} />
        <Route path="/my-registrations" element={<ProtectedRoute allowedRoles={['student']}><MyRegistrations /></ProtectedRoute>} />
        <Route path="/my-teams" element={<ProtectedRoute allowedRoles={['student']}><MyTeamDashboard /></ProtectedRoute>} />
        <Route path="/my-transport" element={<ProtectedRoute allowedRoles={['student']}><MyTransport /></ProtectedRoute>} />
        <Route path="/volunteer/transport" element={<ProtectedRoute allowedRoles={['student']}><VolunteerTransport /></ProtectedRoute>} />
        <Route path="/teams/approve/:token" element={<ProtectedRoute allowedRoles={['student']}><TeamApproval /></ProtectedRoute>} />
        <Route path="/certificates" element={<ProtectedRoute allowedRoles={['student']}><Certificates /></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
        
        <Route path="/participants" element={<ProtectedRoute allowedRoles={['organizer', 'admin']}><ParticipantsHub /></ProtectedRoute>} />
        <Route path="/volunteers" element={<ProtectedRoute allowedRoles={['organizer', 'admin']}><Volunteers /></ProtectedRoute>} />
        <Route path="/events/:eventId/participants" element={<ProtectedRoute allowedRoles={['organizer', 'admin', 'student']}><ParticipantList /></ProtectedRoute>} />
        <Route path="/events/:eventId/scanner" element={<ProtectedRoute allowedRoles={['organizer', 'admin', 'student']}><QRScanner /></ProtectedRoute>} />
        <Route path="/events/:eventId/live" element={<ProtectedRoute allowedRoles={['organizer', 'admin']}><LiveDashboard /></ProtectedRoute>} />
        <Route path="/events/:id/operations" element={<ProtectedRoute allowedRoles={['organizer', 'admin']}><EventOperations /></ProtectedRoute>} />
        <Route path="/volunteer/events/:id" element={<ProtectedRoute allowedRoles={['student']}><VolunteerDashboard /></ProtectedRoute>} />
        
        <Route path="/events/:eventId/forum" element={<ProtectedRoute><Forum /></ProtectedRoute>} />
        <Route path="/events/:eventId/bus" element={<ProtectedRoute><BusTracker /></ProtectedRoute>} />
        <Route path="/transport" element={<ProtectedRoute allowedRoles={['organizer', 'admin']}><OrganizerTransport /></ProtectedRoute>} />
        <Route path="/events/:eventId/transport" element={<ProtectedRoute allowedRoles={['organizer', 'admin']}><OrganizerTransport /></ProtectedRoute>} />
        
        <Route path="/community" element={<ProtectedRoute><Community /></ProtectedRoute>} />
        <Route path="/analytics" element={<ProtectedRoute allowedRoles={['organizer', 'admin']}><AnalyticsDashboard /></ProtectedRoute>} />
        <Route path="/create-event" element={<ProtectedRoute allowedRoles={['organizer', 'admin']}><CreateEvent /></ProtectedRoute>} />
        <Route path="/events/:id/edit" element={<ProtectedRoute allowedRoles={['organizer', 'admin']}><EditEvent /></ProtectedRoute>} />

        {/* Main Admin -> Lost & Found Overview & LF Admin Management */}
        <Route path="/admin/lost-found" element={<ProtectedRoute allowedRoles={['admin']}><AdminLostFoundPage /></ProtectedRoute>} />

        {/* Event Organizer -> Upload & Manage Own Found Items */}
        <Route path="/organizer/found-items" element={<ProtectedRoute allowedRoles={['organizer']}><FoundItemsManager /></ProtectedRoute>} />

        {/* Student & Volunteer Lost & Found Department Routes */}
        <Route path="/lost-found" element={<ProtectedRoute allowedRoles={['student', 'volunteer']}><LostFoundHome /></ProtectedRoute>} />
        <Route path="/lost-found/report" element={<ProtectedRoute allowedRoles={['student', 'volunteer']}><ReportLostItem /></ProtectedRoute>} />
        <Route path="/lost-found/matches" element={<ProtectedRoute allowedRoles={['student', 'volunteer']}><AIMatchingResults /></ProtectedRoute>} />
        <Route path="/lost-found/matches/:lostItemId" element={<ProtectedRoute allowedRoles={['student', 'volunteer']}><AIMatchingResults /></ProtectedRoute>} />
        <Route path="/lost-found/my-reports" element={<ProtectedRoute allowedRoles={['student', 'volunteer']}><MyLostReports /></ProtectedRoute>} />
        <Route path="/lost-found/my-claims" element={<ProtectedRoute allowedRoles={['student', 'volunteer']}><MyClaims /></ProtectedRoute>} />
        <Route path="/lost-found/claims/:claimId" element={<ProtectedRoute allowedRoles={['student', 'volunteer']}><ClaimConfirmation /></ProtectedRoute>} />

        {/* Independent Lost & Found Admin Department Routes */}
        <Route path="/lost-found-admin/overview" element={<ProtectedRoute allowedRoles={['LOST_FOUND_ADMIN']}><LostFoundAdminDashboard mode="overview" /></ProtectedRoute>} />
        <Route path="/lost-found-admin/found-items" element={<ProtectedRoute allowedRoles={['LOST_FOUND_ADMIN']}><FoundItemsManager /></ProtectedRoute>} />
        <Route path="/lost-found-admin/lost-reports" element={<ProtectedRoute allowedRoles={['LOST_FOUND_ADMIN']}><LostReportsManager mode="reports" /></ProtectedRoute>} />
        <Route path="/lost-found-admin/ai-matches" element={<ProtectedRoute allowedRoles={['LOST_FOUND_ADMIN']}><LostReportsManager mode="ai-matches" /></ProtectedRoute>} />
        <Route path="/lost-found-admin/pending-claims" element={<ProtectedRoute allowedRoles={['LOST_FOUND_ADMIN']}><ClaimsManager defaultStatus="CLAIM_PENDING" /></ProtectedRoute>} />
        <Route path="/lost-found-admin/verify-token" element={<ProtectedRoute allowedRoles={['LOST_FOUND_ADMIN']}><VerifyClaimToken /></ProtectedRoute>} />
        <Route path="/lost-found-admin/completed" element={<ProtectedRoute allowedRoles={['LOST_FOUND_ADMIN']}><ClaimsManager defaultStatus="COMPLETED" /></ProtectedRoute>} />
        <Route path="/lost-found-admin/rejected" element={<ProtectedRoute allowedRoles={['LOST_FOUND_ADMIN']}><ClaimsManager defaultStatus="REJECTED" /></ProtectedRoute>} />
        <Route path="/lost-found-admin/analytics" element={<ProtectedRoute allowedRoles={['LOST_FOUND_ADMIN']}><LostFoundAdminDashboard mode="analytics" /></ProtectedRoute>} />
        <Route path="/lost-found-admin/profile" element={<ProtectedRoute allowedRoles={['LOST_FOUND_ADMIN']}><LostFoundAdminProfile /></ProtectedRoute>} />
        
        
        {/* Fallback route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
