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
import Certificates from './pages/Certificates';
import MyTeamDashboard from './pages/MyTeamDashboard';
import TeamApproval from './pages/TeamApproval';

function ProtectedRoute({ children, allowedRoles }) {
  const { user } = useSelector((state) => state.auth);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Redirect to their respective dashboard if they try to access an unauthorized route
    switch(user.role) {
      case 'student': return <Navigate to="/dashboard/student" replace />;
      case 'organizer': return <Navigate to="/dashboard/organizer" replace />;
      case 'admin': return <Navigate to="/dashboard/admin" replace />;
      default: return <Navigate to="/login" replace />;
    }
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
            <Navigate to={`/dashboard/${user.role}`} replace />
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
            <ProtectedRoute allowedRoles={['student']}>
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
        
        <Route path="/community" element={<ProtectedRoute><Community /></ProtectedRoute>} />
        <Route path="/analytics" element={<ProtectedRoute allowedRoles={['organizer', 'admin']}><AnalyticsDashboard /></ProtectedRoute>} />
        <Route path="/create-event" element={<ProtectedRoute allowedRoles={['organizer', 'admin']}><CreateEvent /></ProtectedRoute>} />
        <Route path="/events/:id/edit" element={<ProtectedRoute allowedRoles={['organizer', 'admin']}><EditEvent /></ProtectedRoute>} />
        
        
        {/* Fallback route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
