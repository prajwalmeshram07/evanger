import React from 'react';
import { Link } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';
import NotificationDrawer from '../components/NotificationDrawer';

const DashboardLayout = ({ children, user }) => {
  return (
    <div className="flex h-screen bg-brand-light overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        <Navbar />
        <NotificationDrawer />
        <main className="flex-1 overflow-y-auto p-8 pb-20">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
