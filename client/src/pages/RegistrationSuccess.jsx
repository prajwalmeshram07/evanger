import React, { useEffect, useState } from 'react';
import { useLocation, Link, useParams } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';

const RegistrationSuccess = () => {
  const { state } = useLocation();
  const { id } = useParams();
  const [data, setData] = useState(null);

  useEffect(() => {
    if (state && state.registration && state.event) {
      setData(state);
    } else {
      // Could fetch from API if refreshed: /api/registrations/:id/ticket
    }
  }, [state]);

  if (!data) return <DashboardLayout><div className="p-8">Loading ticket...</div></DashboardLayout>;

  const { registration, event } = data;

  const handleDownload = () => {
    if (!registration.qrCode) return;
    const link = document.createElement('a');
    link.href = registration.qrCode;
    link.download = `ticket-${registration.ticketNumber || 'team'}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const generateGoogleCalendarLink = () => {
    const start = new Date(event.date).toISOString().replace(/-|:|\.\d\d\d/g, "");
    const end = new Date(new Date(event.date).getTime() + 2*60*60*1000).toISOString().replace(/-|:|\.\d\d\d/g, "");
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(event.title)}&dates=${start}/${end}&details=${encodeURIComponent('Ticket: ' + registration.ticketNumber)}&location=${encodeURIComponent(event.venue)}`;
  };

  return (
    <DashboardLayout>
      <div className="max-w-xl mx-auto py-12 px-4">
        <div className="bg-white rounded-3xl p-8 shadow-sm border border-green-100 text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <span className="text-4xl">{registration.status === 'pending' ? '⏳' : '✓'}</span>
          </div>
          <h1 className="text-3xl font-black text-brand-dark mb-2">
            {registration.status === 'pending' ? 'Team Pending Approval' : 'Registration Successful'}
          </h1>
          <p className="text-gray-500 mb-8">
            {registration.status === 'pending' 
              ? 'Your team has been created. All members must approve their invitations within 3 hours to confirm the registration.'
              : 'You\'re all set! A confirmation email has been sent to you.'}
          </p>

          <div className="bg-[#f4f3f0] p-6 rounded-2xl border border-dashed border-gray-300 mb-8">
            <h2 className="text-xl font-bold text-brand-dark mb-1">{event.title}</h2>
            <p className="text-gray-500 text-sm mb-6">{new Date(event.date).toLocaleDateString()} at {event.venue}</p>

            {registration.status === 'pending' ? (
              <div className="bg-orange-50 p-4 rounded-xl inline-block shadow-sm mb-4 border border-orange-200">
                <p className="font-bold text-orange-800">No QR Ticket Yet</p>
                <p className="text-xs text-orange-600 mt-1">Generated after all members approve.</p>
              </div>
            ) : (
              <>
                <div className="bg-white p-4 rounded-xl inline-block shadow-sm mb-4">
                  <img src={registration.qrCode} alt="QR Ticket" className="w-48 h-48 mx-auto" />
                </div>
                <p className="text-xs font-bold tracking-widest text-gray-400 uppercase mt-2">Ticket Number</p>
                <p className="font-mono text-xl font-bold text-brand-dark">{registration.ticketNumber}</p>
              </>
            )}
          </div>

          <div className="flex flex-col sm:flex-row justify-center gap-4">
            {registration.status !== 'pending' && (
              <button onClick={handleDownload} className="px-6 py-3 bg-brand-dark text-white text-sm font-bold rounded-xl hover:bg-opacity-90 shadow-sm flex-1">
                Download Ticket
              </button>
            )}
            <a href={generateGoogleCalendarLink()} target="_blank" rel="noreferrer" className="px-6 py-3 bg-white text-brand-dark border border-gray-200 text-sm font-bold rounded-xl hover:bg-gray-50 shadow-sm flex-1 block">
              Add to Calendar
            </a>
          </div>
          
          <div className="mt-8 flex justify-center gap-6">
            {registration.status === 'pending' ? (
              <Link to="/my-teams" className="text-sm font-bold text-brand-dark hover:underline flex items-center gap-2">
                <span>🤝</span> Go to My Teams
              </Link>
            ) : (
              <Link to="/my-registrations" className="text-sm font-bold text-brand-dark hover:underline flex items-center gap-2">
                <span>🎫</span> View all my tickets
              </Link>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default RegistrationSuccess;
