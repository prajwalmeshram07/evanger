import React, { useState, useEffect } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { Link } from 'react-router-dom';
import HeroBanner from '../components/HeroBanner';
import EventThumbnail, { getCategoryTheme } from '../components/EventThumbnail';
import {
  IconHome,
  IconCalendar,
  IconTicket,
  IconVolunteer,
  IconMapPin,
  IconParticipants,
  IconCommunity,
  IconAward,
  IconBus,
  IconLostFound,
} from '../components/Icons';
import { API_BASE_URL } from '../utils/api';
import { Tilt3DCard } from '../components/Interactive3D';

const StudentDashboard = () => {
  const { user, token } = useSelector((state) => state.auth);
  const [registrations, setRegistrations] = useState([]);
  const [volunteerEvents, setVolunteerEvents] = useState([]);
  const [nextBus, setNextBus] = useState(null);
  const [activeMode, setActiveMode] = useState('student');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const authToken = token || localStorage.getItem('eventflow_token');
        const config = { headers: { Authorization: `Bearer ${authToken}` } };

        const [resReg, resVol] = await Promise.all([
          axios.get('http://localhost:5000/api/registrations/me', config),
          axios.get('http://localhost:5000/api/volunteers/me', config),
        ]);

        const activeRegs = (resReg.data.data || []).filter(
          (r) => r.registrationStatus === 'registered' && r.event
        );
        setRegistrations(activeRegs);
        setVolunteerEvents(resVol.data.data || []);

        if (activeRegs.length > 0 && activeRegs[0].event?._id) {
          const busRes = await axios
            .get(`${API_BASE_URL}/api/bus/${activeRegs[0].event._id}`, config)
            .catch(() => ({ data: { data: [] } }));
          if (busRes.data.data && busRes.data.data.length > 0) {
            setNextBus(busRes.data.data[0]);
          }
        }
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    };

    if (user) fetchData();
  }, [token, user]);

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = user?.name?.split(' ')[0] || 'Student';

  const nextReg = registrations[0] || null;
  const nextEvent = nextReg?.event || null;
  const primaryVolunteer = volunteerEvents[0] || null;

  return (
    <DashboardLayout>
      <div className="max-w-[1380px] mx-auto">
        <HeroBanner
          icon={<IconHome className="w-6 h-6" />}
          titlePrefix={`${greeting},`}
          titleHighlight={`${firstName}!`}
          subtitle={`You have ${registrations.length} registered event${
            registrations.length === 1 ? '' : 's'
          } and ${volunteerEvents.length} volunteer role${
            volunteerEvents.length === 1 ? '' : 's'
          }. Here's your agenda.`}
        />

        {/* Role Pills + Quick Navigation Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveMode('student')}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeMode === 'student'
                  ? 'bg-[#0b2113] text-white shadow-sm'
                  : 'bg-[#e6f5d5] text-[#1c4b14] hover:bg-[#d7edc0]'
              }`}
            >
              <span>🎓</span> Student
            </button>
            <button
              type="button"
              onClick={() => setActiveMode('volunteer')}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeMode === 'volunteer'
                  ? 'bg-[#0b2113] text-white shadow-sm'
                  : 'bg-[#e6f5d5] text-[#1c4b14] hover:bg-[#d7edc0]'
              }`}
            >
              <IconVolunteer className="w-3.5 h-3.5" />
              <span>Volunteer ({volunteerEvents.length})</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/my-registrations"
              className="bg-white border border-[#e6e4db] hover:bg-[#f2f0e8] px-4 py-2 rounded-full text-xs font-bold text-[#111c14] flex items-center gap-1.5 transition-colors"
            >
              <IconCalendar className="w-3.5 h-3.5 text-[#3e8c22]" /> My Schedule
            </Link>
            <Link
              to="/my-teams"
              className="bg-white border border-[#e6e4db] hover:bg-[#f2f0e8] px-4 py-2 rounded-full text-xs font-bold text-[#111c14] flex items-center gap-1.5 transition-colors"
            >
              <IconParticipants className="w-3.5 h-3.5 text-[#3e8c22]" /> My Team
            </Link>
            <Link
              to="/community"
              className="bg-white border border-[#e6e4db] hover:bg-[#f2f0e8] px-4 py-2 rounded-full text-xs font-bold text-[#111c14] flex items-center gap-1.5 transition-colors"
            >
              <IconCommunity className="w-3.5 h-3.5 text-[#3e8c22]" /> Event Chat
            </Link>
            <Link
              to="/my-transport"
              className="bg-white border border-[#e6e4db] hover:bg-[#f2f0e8] px-4 py-2 rounded-full text-xs font-bold text-[#111c14] flex items-center gap-1.5 transition-colors"
            >
              <IconBus className="w-3.5 h-3.5 text-[#3e8c22]" /> My Transport
            </Link>
            <Link
              to="/certificates"
              className="bg-white border border-[#e6e4db] hover:bg-[#f2f0e8] px-4 py-2 rounded-full text-xs font-bold text-[#111c14] flex items-center gap-1.5 transition-colors"
            >
              <IconAward className="w-3.5 h-3.5 text-[#3e8c22]" /> My Certificates
            </Link>
            <Link
              to="/lost-found"
              className="bg-[#edf6df] border border-[#cde7b0] hover:bg-[#dff0c8] px-4 py-2 rounded-full text-xs font-bold text-[#1B2820] flex items-center gap-1.5 transition-colors"
            >
              <IconLostFound className="w-3.5 h-3.5 text-[#286313]" /> Lost &amp; Found
            </Link>
          </div>
        </div>

        {/* If Volunteer Mode Selected & has multiple assignments, list all cleanly */}
        {activeMode === 'volunteer' && volunteerEvents.length > 0 && (
          <div className="mb-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {volunteerEvents.map((vol) => (
              <div
                key={vol._id}
                className="bg-white rounded-2xl p-5 border border-[#cde7b0] shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-10 h-10 rounded-full bg-[#0b2113] text-[#a8e86b] font-extrabold text-sm flex items-center justify-center">
                      V
                    </div>
                    <span className="text-[10.5px] font-extrabold uppercase px-3 py-1 rounded-full bg-[#e6f5d5] text-[#286313]">
                      {vol.volunteerRole}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-[#111c14]">{vol.eventId?.title}</h3>
                  <p className="text-xs text-[#6c776e] mt-1 mb-4">
                    {vol.eventId?.date ? new Date(vol.eventId.date).toLocaleDateString() : ''} •{' '}
                    {vol.eventId?.venue}
                  </p>
                </div>
                <Link
                  to={`/volunteer/events/${vol.eventId?._id}`}
                  className="w-full bg-[#0b2113] hover:bg-[#143520] text-white text-center py-2.5 rounded-xl font-bold text-xs transition-colors"
                >
                  Open Volunteer Dashboard →
                </Link>
              </div>
            ))}
          </div>
        )}

        {/* Featured 3-Column Row: Volunteering | Live Shuttle | Up Next */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Card 1: Volunteering */}
          <Tilt3DCard
            maxTilt={6}
            scale={1.015}
            className="bg-white rounded-2xl border border-[#ebe9e1] p-5 shadow-[0_4px_16px_rgba(11,33,19,0.05)] hover:shadow-[0_14px_30px_rgba(11,33,19,0.1)] transition-shadow duration-300 flex flex-col justify-between animate-ev-rise ev-stagger-1"
          >
            <div>
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#111c14] mb-4">
                <IconVolunteer className="w-4 h-4 text-[#3e8c22]" /> Volunteering
              </div>
              {primaryVolunteer ? (
                <div className="bg-[#f7f8f3] border border-[#e5ebd9] rounded-xl p-4">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="w-9 h-9 rounded-full bg-[#0b2113] text-[#a8e86b] font-extrabold text-sm flex items-center justify-center">
                      V
                    </div>
                    <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full bg-[#dff0c8] text-[#286313]">
                      {primaryVolunteer.volunteerRole}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-[#111c14]">
                    {primaryVolunteer.eventId?.title}
                  </h3>
                  <p className="text-xs text-[#5d6960] mt-1 flex items-center gap-2">
                    <IconCalendar className="w-3.5 h-3.5 text-[#47a426]" />
                    {primaryVolunteer.eventId?.date
                      ? new Date(primaryVolunteer.eventId.date).toLocaleDateString()
                      : ''}
                    <span>•</span>
                    <IconMapPin className="w-3.5 h-3.5 text-[#47a426]" />
                    {primaryVolunteer.eventId?.venue}
                  </p>
                </div>
              ) : (
                <div className="bg-[#f7f8f3] border border-dashed border-[#d8d5ca] rounded-xl p-5 text-center">
                  <p className="text-xs text-[#6c776e] mb-2">
                    No volunteer assignments yet.
                  </p>
                  <p className="text-[11px] text-[#8a968c]">
                    Organizers can assign you to scan QR passes or assist at events.
                  </p>
                </div>
              )}
            </div>

            {primaryVolunteer ? (
              <Link
                to={`/volunteer/events/${primaryVolunteer.eventId?._id}`}
                className="ev-shimmer-hover mt-4 w-full bg-[#0b2113] hover:bg-[#143520] text-white text-center py-2.5 rounded-xl font-bold text-xs transition-all active:scale-[0.98]"
              >
                Open Volunteer Dashboard →
              </Link>
            ) : (
              <Link
                to="/events"
                className="mt-4 w-full bg-[#edf6df] hover:bg-[#dff0c8] text-[#286313] text-center py-2.5 rounded-xl font-bold text-xs transition-all active:scale-[0.98]"
              >
                Explore Events →
              </Link>
            )}
          </Tilt3DCard>

          {/* Card 2: Live Shuttle (Real Event & Bus Data) */}
          <Tilt3DCard
            maxTilt={7}
            scale={1.018}
            glareColor="rgba(168, 232, 107, 0.25)"
            className="bg-[#0b2113] rounded-2xl p-6 text-white relative overflow-hidden flex flex-col justify-between shadow-[0_10px_28px_rgba(11,33,19,0.18)] animate-ev-rise ev-stagger-2"
          >
            <img
              src="/images/hero-stage.jpg"
              alt=""
              className="absolute inset-0 w-full h-full object-cover opacity-30"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(125deg, rgba(10, 32, 18, 0.94) 0%, rgba(15, 48, 25, 0.8) 100%)',
              }}
            />

            <div className="relative z-10">
              <span className="inline-flex items-center gap-1.5 bg-red-600/90 text-white px-2.5 py-1 text-[10px] font-extrabold tracking-wider rounded-full uppercase">
                ● LIVE SHUTTLE
              </span>
              {nextEvent ? (
                <div className="mt-4">
                  <h2 className="text-xl font-extrabold">{nextEvent.title}</h2>
                  <p className="text-xs text-[#b9cbbd] mt-1 flex items-center gap-1.5">
                    <IconMapPin className="w-3.5 h-3.5 text-[#a8e86b]" />
                    {nextBus
                      ? `${nextBus.startPoint || 'Campus'} → ${nextBus.endPoint || nextEvent.venue}`
                      : `Destination: ${nextEvent.venue}`}
                  </p>
                </div>
              ) : (
                <div className="mt-4">
                  <h2 className="text-xl font-extrabold">Campus Shuttle Tracker</h2>
                  <p className="text-xs text-[#b9cbbd] mt-1">
                    Register for an event to track its dedicated bus route and ETA.
                  </p>
                </div>
              )}
            </div>

            <div className="relative z-10 mt-6 flex items-end justify-between gap-3">
              <div>
                {nextBus ? (
                  <>
                    <p className="text-2xl font-extrabold text-[#a8e86b]">
                      {nextBus.eta || 'Active'}
                    </p>
                    <p className="text-[11px] text-[#b9cbbd]">
                      Bus #{nextBus.busNumber} • {nextBus.timing || 'Live'}
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-[#b9cbbd]">
                    {nextEvent ? `${nextEvent.time} • ${new Date(nextEvent.date).toLocaleDateString()}` : 'No active route'}
                  </p>
                )}
              </div>

              {nextEvent ? (
                <Link
                  to="/my-transport"
                  className="ev-shimmer-hover bg-white hover:bg-[#e6f5d5] text-[#0b2113] px-4 py-2.5 rounded-xl font-bold text-xs transition-all active:scale-[0.97] shrink-0"
                >
                  🗺 My Transport →
                </Link>
              ) : (
                <Link
                  to="/events"
                  className="ev-shimmer-hover bg-[#a8e86b] text-[#0b2113] px-4 py-2.5 rounded-xl font-bold text-xs shrink-0 transition-all active:scale-[0.97]"
                >
                  Browse Events →
                </Link>
              )}
            </div>
          </Tilt3DCard>

          {/* Card 3: Up Next */}
          <Tilt3DCard
            maxTilt={6}
            scale={1.015}
            className="bg-white rounded-2xl border border-[#ebe9e1] p-5 shadow-[0_4px_16px_rgba(11,33,19,0.05)] hover:shadow-[0_14px_30px_rgba(11,33,19,0.1)] transition-shadow duration-300 flex flex-col justify-between animate-ev-rise ev-stagger-3"
          >
            <div>
              <p className="text-[10.5px] font-extrabold tracking-widest text-[#6b776d] uppercase flex items-center gap-1.5 mb-2">
                <IconCalendar className="w-3.5 h-3.5 text-[#3e8c22]" /> UP NEXT
              </p>
              <h3 className="text-base font-extrabold text-[#111c14] mb-3 truncate">
                {nextEvent ? nextEvent.title : 'No Upcoming Event'}
              </h3>
              {nextEvent ? (
                <Link
                  to={`/events/${nextEvent._id}/success`}
                  state={{ registration: nextReg, event: nextEvent }}
                  className="block rounded-xl overflow-hidden h-28 bg-[#0b2113] mb-3 group"
                >
                  <EventThumbnail
                    event={nextEvent}
                    className="w-full h-full rounded-none group-hover:scale-105 transition-transform duration-300"
                    textSize="text-xl"
                  />
                </Link>
              ) : (
                <div className="h-28 rounded-xl bg-[#f7f6f1] border border-dashed border-[#d8d5ca] flex items-center justify-center mb-3">
                  <IconTicket className="w-7 h-7 text-[#9ab4a2]" />
                </div>
              )}
            </div>
            <p className="text-xs font-semibold text-[#536056] flex items-center gap-1.5">
              <IconMapPin className="w-3.5 h-3.5 text-[#47a426]" />
              {nextEvent ? `${nextEvent.venue} • ${nextEvent.time}` : 'Register for an event to see it here'}
            </p>
          </Tilt3DCard>
        </div>

        {/* My Registered Events Bottom Row */}
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-extrabold text-[#111c14] flex items-center gap-2">
            <IconTicket className="w-5 h-5 text-[#3e8c22]" /> My Registered Events
          </h2>
          <Link to="/my-registrations" className="text-xs font-bold text-[#286313] hover:underline">
            View All Schedule →
          </Link>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-[#ebe9e1] p-10 text-center text-sm text-gray-500">
            Loading your schedule...
          </div>
        ) : registrations.length === 0 ? (
          <div className="bg-white p-10 rounded-2xl border border-dashed border-[#d8d5ca] text-center">
            <p className="text-sm text-gray-500 mb-4">
              You haven't registered for any upcoming events yet.
            </p>
            <Link
              to="/events"
              className="inline-block bg-[#0b2113] text-white px-5 py-2.5 rounded-xl font-bold text-xs"
            >
              Explore Events →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {registrations.map((reg, idx) => {
              const event = reg.event;
              const catTheme = getCategoryTheme(event.category);
              return (
                <Tilt3DCard
                  key={reg._id}
                  maxTilt={5}
                  scale={1.012}
                  className={`rounded-2xl animate-ev-rise ev-stagger-${(idx % 6) + 1}`}
                >
                  <Link
                    to={`/events/${event._id}/success`}
                    state={{ registration: reg, event }}
                    className="bg-white rounded-2xl p-4 shadow-[0_4px_14px_rgba(11,33,19,0.04)] border border-[#ebe9e1] hover:border-[#a8e86b] hover:shadow-lg transition-all flex items-center justify-between gap-4 h-full"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <EventThumbnail event={event} className="w-24 h-20 rounded-xl" />
                      <div className="min-w-0">
                        <h3 className="text-base font-extrabold text-[#111c14] truncate">
                          {event.title}
                        </h3>
                        <span
                          className={`inline-block mt-1 text-[10.5px] font-bold px-2.5 py-0.5 rounded-full ${catTheme.tagBg}`}
                        >
                          {event.category}
                        </span>
                        <p className="text-xs text-[#6c776e] mt-1.5 flex items-center gap-1.5">
                          <IconCalendar className="w-3.5 h-3.5 text-[#47a426]" />
                          {new Date(event.date).toLocaleDateString()}
                        </p>
                        <p className="text-xs text-[#6c776e] mt-0.5 flex items-center gap-1.5 truncate">
                          <IconMapPin className="w-3.5 h-3.5 text-[#47a426]" />
                          {event.venue}
                        </p>
                      </div>
                    </div>

                    <span className="shrink-0 text-xs font-bold px-3.5 py-1.5 rounded-full bg-[#edf6df] text-[#286313]">
                      ✓ Registered
                    </span>
                  </Link>
                </Tilt3DCard>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default StudentDashboard;
