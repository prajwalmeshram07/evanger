import React, { useEffect, useState } from 'react';
import { useLocation, Link, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';
import DashboardLayout from '../layouts/DashboardLayout';
import EventThumbnail from '../components/EventThumbnail';
import { IconCalendar, IconMapPin, IconDownload, IconTicket } from '../components/Icons';

const RegistrationSuccess = () => {
  const { state } = useLocation();
  const { id } = useParams();
  const { token } = useSelector((state) => state.auth);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (state && state.registration && state.event) {
      setData(state);
      setLoading(false);
    } else {
      const fetchFallback = async () => {
        try {
          const authToken = token || localStorage.getItem('eventflow_token');
          const res = await axios.get('http://localhost:5000/api/registrations/me', {
            headers: { Authorization: `Bearer ${authToken}` },
          });
          const match = (res.data.data || []).find((r) => r.event?._id === id);
          if (match) {
            setData({ registration: match, event: match.event });
          }
        } catch (err) {
          console.error(err);
        }
        setLoading(false);
      };
      fetchFallback();
    }
  }, [state, id, token]);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="p-12 text-center text-sm text-gray-500">Loading ticket...</div>
      </DashboardLayout>
    );
  }

  if (!data) {
    return (
      <DashboardLayout>
        <div className="max-w-lg mx-auto py-12 text-center bg-white rounded-3xl border border-[#ebe9e1] p-8">
          <p className="text-sm text-gray-600 mb-4">Ticket details could not be loaded.</p>
          <Link to="/my-registrations" className="px-5 py-2.5 bg-[#0b2113] text-white rounded-xl text-xs font-bold">
            Go to My Registrations
          </Link>
        </div>
      </DashboardLayout>
    );
  }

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
    const start = new Date(event.date).toISOString().replace(/-|:|\.\d\d\d/g, '');
    const end = new Date(new Date(event.date).getTime() + 2 * 60 * 60 * 1000)
      .toISOString()
      .replace(/-|:|\.\d\d\d/g, '');
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
      event.title
    )}&dates=${start}/${end}&details=${encodeURIComponent(
      'Ticket: ' + (registration.ticketNumber || '')
    )}&location=${encodeURIComponent(event.venue || '')}`;
  };

  const isPending = registration.status === 'pending';

  return (
    <DashboardLayout>
      <div className="max-w-lg mx-auto py-6 px-2">
        <div className="bg-white rounded-3xl p-7 sm:p-8 shadow-[0_8px_30px_rgba(11,33,19,0.06)] border border-[#e3ecd7] text-center">
          {/* Status Icon */}
          <div className="w-16 h-16 bg-[#e6f5d5] rounded-full flex items-center justify-center mx-auto mb-4 text-[#286313] text-2xl font-bold shadow-inner">
            {isPending ? '⏳' : '✓'}
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111c14] mb-1.5">
            {isPending ? (
              'Team Pending Approval'
            ) : (
              <>
                Registration <span className="text-[#47a426]">Successful!</span>
              </>
            )}
          </h1>
          <p className="text-xs sm:text-sm text-[#6a766d] mb-7">
            {isPending
              ? 'Your team has been created. All members must approve their invitations within 3 hours to confirm.'
              : "You're all set! A confirmation email has been sent to you."}
          </p>

          {/* Ticket Card */}
          <div className="rounded-2xl border border-[#e6e4db] overflow-hidden mb-6 bg-white relative">
            {/* Top Event Strip */}
            <div className="bg-[#f4f8ee] p-4 flex items-center gap-4 text-left border-b border-dashed border-[#d8dfc9]">
              <EventThumbnail event={event} className="w-20 h-14 rounded-xl" />
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-extrabold text-[#111c14] truncate">{event.title}</h2>
                <p className="text-xs text-[#59655c] flex items-center gap-1.5 mt-1">
                  <IconCalendar className="w-3.5 h-3.5 text-[#47a426]" />
                  {new Date(event.date).toLocaleDateString()}
                </p>
                <p className="text-xs text-[#59655c] flex items-center gap-1.5 mt-0.5 truncate">
                  <IconMapPin className="w-3.5 h-3.5 text-[#47a426]" />
                  {event.venue}
                </p>
              </div>
            </div>

            {/* Perforated Notches */}
            <div className="relative">
              <div className="w-4 h-4 rounded-full bg-[#f7f6f1] border border-[#e6e4db] absolute -left-2 -top-2" />
              <div className="w-4 h-4 rounded-full bg-[#f7f6f1] border border-[#e6e4db] absolute -right-2 -top-2" />
            </div>

            {/* QR Section */}
            <div className="p-6">
              {isPending ? (
                <div className="bg-amber-50 p-4 rounded-xl border border-amber-200">
                  <p className="font-bold text-sm text-amber-800">No QR Ticket Yet</p>
                  <p className="text-xs text-amber-600 mt-1">
                    Generated automatically after all team members approve.
                  </p>
                </div>
              ) : (
                <>
                  <div className="relative inline-block p-3 bg-white rounded-2xl">
                    {/* Lime Corner Brackets */}
                    <span className="absolute top-0 left-0 w-5 h-5 border-t-[3px] border-l-[3px] border-[#8ee04e] rounded-tl-lg" />
                    <span className="absolute top-0 right-0 w-5 h-5 border-t-[3px] border-r-[3px] border-[#8ee04e] rounded-tr-lg" />
                    <span className="absolute bottom-0 left-0 w-5 h-5 border-b-[3px] border-l-[3px] border-[#8ee04e] rounded-bl-lg" />
                    <span className="absolute bottom-0 right-0 w-5 h-5 border-b-[3px] border-r-[3px] border-[#8ee04e] rounded-br-lg" />
                    <img
                      src={registration.qrCode}
                      alt="QR Ticket"
                      className="w-44 h-44 mx-auto"
                    />
                  </div>
                  <p className="text-[10.5px] font-extrabold tracking-[0.2em] text-[#7c877e] uppercase mt-4 mb-1.5">
                    TICKET NUMBER
                  </p>
                  <span className="inline-block px-5 py-1.5 rounded-full bg-[#eaf4dc] text-[#142a18] font-mono text-sm font-extrabold">
                    {registration.ticketNumber}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 mb-5">
            {!isPending && (
              <button
                type="button"
                onClick={handleDownload}
                className="flex-1 px-5 py-3 bg-[#0b2113] hover:bg-[#143520] text-white text-xs font-bold rounded-xl shadow-sm flex items-center justify-center gap-2 transition-colors"
              >
                <IconDownload className="w-4 h-4 text-[#a8e86b]" />
                <span>Download Ticket</span>
              </button>
            )}
            <a
              href={generateGoogleCalendarLink()}
              target="_blank"
              rel="noreferrer"
              className="flex-1 px-5 py-3 bg-white text-[#111c14] border border-[#e5e3da] text-xs font-bold rounded-xl hover:bg-[#f7f6f1] flex items-center justify-center gap-2 transition-colors"
            >
              <IconCalendar className="w-4 h-4 text-[#47a426]" />
              <span>Add to Calendar</span>
            </a>
          </div>

          <div className="pt-2">
            {isPending ? (
              <Link
                to="/my-teams"
                className="inline-flex items-center gap-2 text-xs font-bold text-[#286313] hover:underline"
              >
                <span>👥</span> Go to My Teams →
              </Link>
            ) : (
              <Link
                to="/my-registrations"
                className="inline-flex items-center gap-2 text-xs font-bold text-[#286313] hover:underline"
              >
                <IconTicket className="w-4 h-4" /> View All My Tickets →
              </Link>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default RegistrationSuccess;
