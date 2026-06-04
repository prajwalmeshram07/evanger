import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import EventsList from './pages/EventsList';
import QAForum from './pages/QAForum';
import TicketsList from './pages/TicketsList';
import PracticeZone from './pages/PracticeZone';
import OrganizerPanel from './pages/OrganizerPanel';
import AdminPanel from './pages/AdminPanel';
import CommunityChat from './pages/CommunityChat';
import Chatbot from './components/Chatbot/Chatbot';

function AppContent() {
  const { user, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState('dashboard');

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        minHeight: '100vh',
        width: '100vw',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FAF9F6',
        fontFamily: 'var(--font-headings)',
        color: '#2C362B'
      }}>
        <h2>Loading Evanger Hub...</h2>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard setCurrentPage={setCurrentPage} />;
      case 'events':
        return <EventsList />;
      case 'chat':
        return <CommunityChat />;
      case 'qa':
        return <QAForum />;
      case 'tickets':
        return <TicketsList setCurrentPage={setCurrentPage} />;
      case 'placement':
        return <PracticeZone />;
      case 'organizer':
        return <OrganizerPanel />;
      case 'admin':
        return <AdminPanel />;
      default:
        return <Dashboard setCurrentPage={setCurrentPage} />;
    }
  };

  return (
    <div className="app-container">
      <Navbar currentPage={currentPage} setCurrentPage={setCurrentPage} />
      <main className="main-content">
        {renderPage()}
      </main>
      <Chatbot />
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <AppContent />
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;
