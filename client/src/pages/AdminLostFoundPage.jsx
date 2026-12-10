import React from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import HeroBanner from '../components/HeroBanner';
import AdminLostFoundSection from '../components/AdminLostFoundSection';
import { IconLostFound } from '../components/Icons';

const AdminLostFoundPage = () => {
  return (
    <DashboardLayout>
      <div className="max-w-[1380px] mx-auto space-y-6">
        <HeroBanner
          icon={<IconLostFound className="w-6 h-6" />}
          titlePrefix="Lost & Found"
          titleHighlight="Department"
          subtitle="Read-only department analytics and Lost & Found Administrator account provisioning."
        />
        <AdminLostFoundSection showAdminManager={true} />
      </div>
    </DashboardLayout>
  );
};

export default AdminLostFoundPage;
