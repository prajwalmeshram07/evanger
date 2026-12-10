import React, { useEffect, useState, useMemo } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import axios from 'axios';
import HeroBanner from '../components/HeroBanner';
import EventThumbnail, { getCategoryTheme } from '../components/EventThumbnail';
import {
  IconCalendar,
  IconParticipants,
  IconCheckCircle,
  IconAnalytics,
  IconVolunteer,
  IconLostFound,
} from '../components/Icons';
import { Tilt3DCard, AnimatedCounter } from '../components/Interactive3D';
import AdminLostFoundSection from '../components/AdminLostFoundSection';

const AdminDashboard = () => {
  const { token } = useSelector((state) => state.auth);
  const [pendingEvents, setPendingEvents] = useState([]);
  const [allEvents, setAllEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('pending');

  const fetchEvents = async () => {
    try {
      const [pendingRes, allRes] = await Promise.all([
        axios.get('http://localhost:5000/api/events?status=pending'),
        axios.get('http://localhost:5000/api/events?status=all'),
      ]);
      setPendingEvents(pendingRes.data.data || []);
      setAllEvents(allRes.data.data || []);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handleStatusUpdate = async (id, status) => {
    try {
      const config = {
        headers: {
          Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}`,
        },
      };
      await axios.put(`http://localhost:5000/api/events/${id}/status`, { status }, config);
      fetchEvents();
    } catch (err) {
      console.error(err);
      alert(
        'Error updating status: ' +
          (err.response?.data?.error || err.response?.data?.message || err.message)
      );
    }
  };

  const uniqueOrganizersCount = useMemo(() => {
    const ids = new Set(
      allEvents
        .map((e) => e.organizer?._id || e.organizer)
        .filter(Boolean)
        .map(String)
    );
    return ids.size;
  }, [allEvents]);

  const totalRegistered = useMemo(
    () => allEvents.reduce((s, e) => s + (e.registeredCount || 0), 0),
    [allEvents]
  );

  const displayedEvents = activeTab === 'pending' ? pendingEvents : allEvents;

  return (
    <DashboardLayout>
      <div className="max-w-[1380px] mx-auto">
        <HeroBanner
          icon={<IconCheckCircle className="w-6 h-6" />}
          titlePrefix="Admin"
          titleHighlight="Dashboard"
          subtitle="Review and manage event proposals, organizers and overall platform activity."
        />

        {/* 4 Real KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
          <Tilt3DCard
            as="button"
            type="button"
            maxTilt={7}
            scale={1.02}
            onClick={() => setActiveTab('pending')}
            className="text-left bg-white rounded-2xl border border-[#ebe9e1] p-5 shadow-[0_4px_14px_rgba(11,33,19,0.04)] hover:border-[#a8e86b] hover:shadow-lg transition-shadow flex items-center gap-3.5 animate-ev-rise ev-stagger-1"
          >
            <div className="w-11 h-11 rounded-xl bg-[#edf6df] text-[#2c5c19] flex items-center justify-center shrink-0">
              <IconCheckCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-[#68756b]">Pending Proposals</p>
              <p className="text-2xl font-extrabold text-[#111c14] leading-none mt-1">
                <AnimatedCounter value={pendingEvents.length} />
              </p>
            </div>
          </Tilt3DCard>

          <Tilt3DCard
            as="button"
            type="button"
            maxTilt={7}
            scale={1.02}
            onClick={() => setActiveTab('all')}
            className="text-left bg-white rounded-2xl border border-[#ebe9e1] p-5 shadow-[0_4px_14px_rgba(11,33,19,0.04)] hover:border-[#a8e86b] hover:shadow-lg transition-shadow flex items-center gap-3.5 animate-ev-rise ev-stagger-2"
          >
            <div className="w-11 h-11 rounded-xl bg-[#edf6df] text-[#2c5c19] flex items-center justify-center shrink-0">
              <IconCalendar className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-[#68756b]">Total Events</p>
              <p className="text-2xl font-extrabold text-[#111c14] leading-none mt-1">
                <AnimatedCounter value={allEvents.length} />
              </p>
            </div>
          </Tilt3DCard>

          <Tilt3DCard maxTilt={7} scale={1.02} className="rounded-2xl animate-ev-rise ev-stagger-3">
            <Link
              to="/volunteers"
              className="bg-white rounded-2xl border border-[#ebe9e1] p-5 shadow-[0_4px_14px_rgba(11,33,19,0.04)] hover:border-[#a8e86b] hover:shadow-lg transition-shadow flex items-center gap-3.5 h-full"
            >
              <div className="w-11 h-11 rounded-xl bg-[#edf6df] text-[#2c5c19] flex items-center justify-center shrink-0">
                <IconVolunteer className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-[#68756b]">Active Organizers</p>
                <p className="text-2xl font-extrabold text-[#111c14] leading-none mt-1">
                  <AnimatedCounter value={uniqueOrganizersCount} />
                </p>
              </div>
            </Link>
          </Tilt3DCard>

          <Tilt3DCard maxTilt={7} scale={1.02} className="rounded-2xl animate-ev-rise ev-stagger-4">
            <Link
              to="/participants"
              className="bg-white rounded-2xl border border-[#ebe9e1] p-5 shadow-[0_4px_14px_rgba(11,33,19,0.04)] hover:border-[#a8e86b] hover:shadow-lg transition-shadow flex items-center gap-3.5 h-full"
            >
              <div className="w-11 h-11 rounded-xl bg-[#edf6df] text-[#2c5c19] flex items-center justify-center shrink-0">
                <IconParticipants className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-[#68756b]">Participants</p>
                <p className="text-2xl font-extrabold text-[#111c14] leading-none mt-1">
                  <AnimatedCounter value={totalRegistered} />
                </p>
              </div>
            </Link>
          </Tilt3DCard>
        </div>

        {/* Main 2-Column Area: Proposals Card (2/3) + Quick Actions (1/3) */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          {/* Left 2/3: Pending Proposals / All Proposals */}
          <div className="xl:col-span-2 bg-white rounded-2xl border border-[#ebe9e1] shadow-[0_2px_12px_rgba(11,33,19,0.04)] overflow-hidden">
            <div className="p-6 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#f0eee6]">
              <div>
                <h2 className="text-lg font-extrabold text-[#111c14] flex items-center gap-2">
                  <IconCheckCircle className="w-4 h-4 text-[#3e8c22]" />
                  {activeTab === 'pending' ? 'Pending Proposals' : 'All Event Proposals'}
                </h2>
                <p className="text-xs text-[#6c776e] mt-0.5">
                  Review and take action on new event proposals.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('pending')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
                    activeTab === 'pending'
                      ? 'bg-[#0b2113] text-white'
                      : 'bg-[#f5f4ef] text-[#556258] hover:bg-[#eae8df]'
                  }`}
                >
                  Pending ({pendingEvents.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('all')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
                    activeTab === 'all'
                      ? 'bg-[#0b2113] text-white'
                      : 'bg-[#f5f4ef] text-[#556258] hover:bg-[#eae8df]'
                  }`}
                >
                  All ({allEvents.length})
                </button>
              </div>
            </div>

            {loading ? (
              <p className="p-10 text-center text-sm text-gray-500">Loading proposals...</p>
            ) : displayedEvents.length === 0 ? (
              <div className="m-6 rounded-2xl bg-[#faf9f5] border border-[#efede6] py-14 px-6 text-center">
                <div className="w-14 h-14 rounded-2xl bg-[#e9ece3] text-[#4b5b4e] flex items-center justify-center mx-auto mb-3">
                  <IconCheckCircle className="w-7 h-7" />
                </div>
                <h3 className="text-base font-extrabold text-[#111c14] mb-1">
                  No Pending Proposals
                </h3>
                <p className="text-xs text-[#6c776e] mb-5">
                  There are no event proposals to review at the moment.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('all')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#286313]/30 bg-white hover:bg-[#edf6df] text-xs font-bold text-[#286313] transition-colors"
                >
                  View All Proposals ({allEvents.length})
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#f9f8f4] border-b border-[#efede6] text-[10.5px] font-extrabold uppercase tracking-wider text-[#6f7b72]">
                      <th className="py-3.5 px-6">Event</th>
                      <th className="py-3.5 px-4">Organizer</th>
                      <th className="py-3.5 px-4">Date</th>
                      <th className="py-3.5 px-4">Category</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f2f0e9] text-sm">
                    {displayedEvents.map((event) => {
                      const catTheme = getCategoryTheme(event.category);
                      return (
                        <tr key={event._id} className="hover:bg-[#faf9f5] transition-colors">
                          <td className="py-4 px-6">
                            <Link to={`/events/${event._id}/operations`} className="flex items-center gap-3 group">
                              <EventThumbnail event={event} className="w-12 h-9 rounded-lg" />
                              <div>
                                <p className="font-bold text-[#111c14] group-hover:text-[#3d7a22]">
                                  {event.title}
                                </p>
                                <p className="text-[11px] text-[#78837a]">{event.venue}</p>
                              </div>
                            </Link>
                          </td>
                          <td className="py-4 px-4 text-xs font-medium text-[#536056]">
                            {event.organizer?.name || 'Unknown'}
                          </td>
                          <td className="py-4 px-4 text-xs font-medium text-[#536056]">
                            {new Date(event.date).toLocaleDateString()}
                          </td>
                          <td className="py-4 px-4">
                            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-md ${catTheme.tagBg}`}>
                              {event.category}
                            </span>
                          </td>
                          <td className="py-4 px-4">
                            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#edf6df] text-[#286313] capitalize">
                              {event.status}
                            </span>
                          </td>
                          <td className="py-4 px-6 text-right">
                            <div className="flex justify-end gap-2">
                              {event.status === 'pending' ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleStatusUpdate(event._id, 'accepted')}
                                    className="px-3.5 py-1.5 bg-[#0b2113] text-white text-xs font-bold rounded-lg hover:bg-[#163a22]"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleStatusUpdate(event._id, 'rejected')}
                                    className="px-3.5 py-1.5 bg-red-50 text-red-700 border border-red-200 text-xs font-bold rounded-lg hover:bg-red-100"
                                  >
                                    Reject
                                  </button>
                                </>
                              ) : (
                                <Link
                                  to={`/events/${event._id}/operations`}
                                  className="px-3.5 py-1.5 bg-[#f5f4ef] text-[#111c14] text-xs font-bold rounded-lg hover:bg-[#e7e5dc]"
                                >
                                  Manage →
                                </Link>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Right 1/3: Quick Actions */}
          <div className="bg-white rounded-2xl border border-[#ebe9e1] p-6 shadow-[0_2px_12px_rgba(11,33,19,0.04)]">
            <h2 className="text-base font-extrabold text-[#111c14] mb-4 flex items-center gap-2">
              <span className="text-[#47a426]">⚡</span> Quick Actions
            </h2>
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setActiveTab('pending')}
                className="w-full flex items-center justify-between px-4 py-3.5 rounded-xl bg-[#faf9f5] hover:bg-[#edf6df] border border-[#ebe9e1] text-xs font-bold text-[#111c14] transition-colors"
              >
                <span className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-lg bg-[#e6f5d5] text-[#286313] flex items-center justify-center">
                    <IconCheckCircle className="w-4 h-4" />
                  </span>
                  Review Proposals
                </span>
                <span>›</span>
              </button>

              <Link
                to="/events"
                className="w-full flex items-center justify-between px-4 py-3.5 rounded-xl bg-[#faf9f5] hover:bg-[#edf6df] border border-[#ebe9e1] text-xs font-bold text-[#111c14] transition-colors"
              >
                <span className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-lg bg-[#e6f5d5] text-[#286313] flex items-center justify-center">
                    <IconCalendar className="w-4 h-4" />
                  </span>
                  Manage Events
                </span>
                <span>›</span>
              </Link>

              <Link
                to="/volunteers"
                className="w-full flex items-center justify-between px-4 py-3.5 rounded-xl bg-[#faf9f5] hover:bg-[#edf6df] border border-[#ebe9e1] text-xs font-bold text-[#111c14] transition-colors"
              >
                <span className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-lg bg-[#e6f5d5] text-[#286313] flex items-center justify-center">
                    <IconVolunteer className="w-4 h-4" />
                  </span>
                  View Volunteers
                </span>
                <span>›</span>
              </Link>

              <Link
                to="/analytics"
                className="w-full flex items-center justify-between px-4 py-3.5 rounded-xl bg-[#faf9f5] hover:bg-[#edf6df] border border-[#ebe9e1] text-xs font-bold text-[#111c14] transition-colors"
              >
                <span className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-lg bg-[#e6f5d5] text-[#286313] flex items-center justify-center">
                    <IconAnalytics className="w-4 h-4" />
                  </span>
                  View Reports
                </span>
                <span>›</span>
              </Link>

              <Link
                to="/admin/lost-found"
                className="w-full flex items-center justify-between px-4 py-3.5 rounded-xl bg-[#faf9f5] hover:bg-[#edf6df] border border-[#ebe9e1] text-xs font-bold text-[#111c14] transition-colors"
              >
                <span className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-lg bg-[#e6f5d5] text-[#286313] flex items-center justify-center">
                    <IconLostFound className="w-4 h-4" />
                  </span>
                  Lost &amp; Found Admins
                </span>
                <span>›</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Integrated Read-Only Lost & Found Overview + Account Management */}
        <div className="mt-8">
          <AdminLostFoundSection showAdminManager={true} />
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
