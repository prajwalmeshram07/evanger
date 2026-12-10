import React from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import HeroBanner from '../components/HeroBanner';
import VolunteerBusTrackingPanel from '../components/transport/VolunteerBusTrackingPanel';
import { IconBus } from '../components/Icons';

const VolunteerTransport = () => {
  return (
    <DashboardLayout>
      <div className="max-w-[1200px] mx-auto">
        <HeroBanner
          icon={<IconBus className="w-6 h-6" />}
          titlePrefix="Volunteer"
          titleHighlight="Bus GPS"
          subtitle="Share live shuttle coordinates from your mobile device once authorized by the organizer."
        />
        <VolunteerBusTrackingPanel />
      </div>
    </DashboardLayout>
  );
};

export default VolunteerTransport;
