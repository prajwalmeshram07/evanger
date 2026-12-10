import React, { useEffect, useState, useMemo } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import HeroBanner from '../components/HeroBanner';
import EventThumbnail, { getCategoryTheme } from '../components/EventThumbnail';
import {
  IconCalendar,
  IconParticipants,
  IconVolunteer,
  IconAnalytics,
  IconFilter,
  IconEdit,
  IconQR,
  IconBus,
  IconLostFound,
} from '../components/Icons';
import { API_BASE_URL } from '../utils/api';
import { Tilt3DCard, AnimatedCounter } from '../components/Interactive3D';

const OrganizerDashboard = () => {
  const { user, token } = useSelector((state) => state.auth);
  const navigate = useNavigate();

  const [myEvents, setMyEvents] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [totalVolunteers, setTotalVolunteers] = useState(0);
  const [staffedEventsCount, setStaffedEventsCount] = useState(0);
  const [transportSummary, setTransportSummary] = useState({
    totalBuses: 0,
    activeBuses: 0,
    notStartedBuses: 0,
    assignedVolunteers: 0,
  });
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  const [openMenuEventId, setOpenMenuEventId] = useState(null);

  // Publish Modal State
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [eventToPublish, setEventToPublish] = useState(null);
  const [formConfig, setFormConfig] = useState({
    requireName: true,
    requireEnrollment: true,
    requireBranch: true,
    allowSolo: true,
    allowTeam: true,
    maxTeamSize: 4,
  });
  const [publishing, setPublishing] = useState(false);

  const authHeaders = () => ({
    headers: {
      Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}`,
    },
  });

  const fetchDashboardData = async () => {
    try {
      const organizerId = user?._id || user?.id;
      const [eventsRes, analyticsRes, transportRes] = await Promise.all([
        axios.get(`http://localhost:5000/api/events?organizer=${organizerId}`),
        axios.get('http://localhost:5000/api/analytics/overview', authHeaders()).catch(() => ({ data: { data: null } })),
        axios.get(`${API_BASE_URL}/api/transport/organizer/summary`, authHeaders()).catch(() => ({ data: { data: null } })),
      ]);

      const fetchedEvents = eventsRes.data.data || [];
      setMyEvents(fetchedEvents);
      setAnalytics(analyticsRes.data.data || null);
      if (transportRes.data?.data) {
        setTransportSummary(transportRes.data.data);
      }

      // Fetch real volunteer counts per event
      if (fetchedEvents.length > 0) {
        const volResults = await Promise.all(
          fetchedEvents.map((ev) =>
            axios
              .get(`http://localhost:5000/api/volunteers/event/${ev._id}`, authHeaders())
              .then((r) => r.data.count || (r.data.data ? r.data.data.length : 0))
              .catch(() => 0)
          )
        );
        const volSum = volResults.reduce((a, b) => a + b, 0);
        const staffed = volResults.filter((c) => c > 0).length;
        setTotalVolunteers(volSum);
        setStaffedEventsCount(staffed);
      } else {
        setTotalVolunteers(0);
        setStaffedEventsCount(0);
      }
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  const openPublishModal = (event, isEdit = false) => {
    setOpenMenuEventId(null);
    setEventToPublish(event);
    if (isEdit && event.registrationFormConfig) {
      setFormConfig(event.registrationFormConfig);
    } else {
      setFormConfig({
        requireName: true,
        requireEnrollment: true,
        requireBranch: true,
        allowSolo: true,
        allowTeam: true,
        maxTeamSize: 4,
      });
    }
    setPublishModalOpen(true);
  };

  const handlePublish = async () => {
    setPublishing(true);
    try {
      await axios.put(
        `http://localhost:5000/api/events/${eventToPublish._id}/publish`,
        { registrationFormConfig: formConfig },
        authHeaders()
      );
      setPublishModalOpen(false);
      fetchDashboardData();
    } catch (err) {
      console.error(err);
      alert('Error publishing form');
    }
    setPublishing(false);
  };

  const handleToggleRegistration = async (eventId) => {
    setOpenMenuEventId(null);
    try {
      await axios.put(
        `http://localhost:5000/api/events/${eventId}/toggle-registration`,
        {},
        authHeaders()
      );
      fetchDashboardData();
    } catch (err) {
      console.error(err);
      alert('Error toggling registration');
    }
  };

  const handleEndEvent = async (eventId) => {
    setOpenMenuEventId(null);
    if (
      !window.confirm(
        'Are you sure you want to end this event? This will permanently close registration and mark the event as completed.'
      )
    )
      return;
    try {
      await axios.put(`http://localhost:5000/api/events/${eventId}/end`, {}, authHeaders());
      fetchDashboardData();
    } catch (err) {
      console.error(err);
      alert('Error ending event');
    }
  };

  // Derived real metrics
  const ongoingEvents = useMemo(
    () =>
      myEvents.filter(
        (e) => e.status === 'accepted' && e.isRegistrationPublished && !e.isRegistrationClosed
      ),
    [myEvents]
  );
  const upcomingEvents = useMemo(
    () => myEvents.filter((e) => e.status === 'accepted'),
    [myEvents]
  );
  const completedEvents = useMemo(
    () => myEvents.filter((e) => e.status === 'ended'),
    [myEvents]
  );
  const draftOrPendingEvents = useMemo(
    () => myEvents.filter((e) => e.status === 'pending' || e.status === 'rejected'),
    [myEvents]
  );

  const totalRegistered = useMemo(
    () => myEvents.reduce((sum, e) => sum + (e.registeredCount || 0), 0),
    [myEvents]
  );
  const totalCapacity = useMemo(
    () => myEvents.reduce((sum, e) => sum + (e.capacity || 0), 0),
    [myEvents]
  );
  const fillPercent = totalCapacity > 0 ? Math.round((totalRegistered / totalCapacity) * 100) : 0;

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(myEvents.map((e) => e.category).filter(Boolean)))],
    [myEvents]
  );

  const filteredEvents = useMemo(() => {
    let list = myEvents;
    if (activeTab === 'ongoing') list = ongoingEvents;
    else if (activeTab === 'upcoming') list = upcomingEvents;
    else if (activeTab === 'completed') list = completedEvents;
    else if (activeTab === 'drafts') list = draftOrPendingEvents;

    if (categoryFilter !== 'all') {
      list = list.filter((e) => e.category === categoryFilter);
    }
    return list;
  }, [myEvents, activeTab, categoryFilter, ongoingEvents, upcomingEvents, completedEvents, draftOrPendingEvents]);

  const upcomingSchedule = useMemo(() => {
    return [...myEvents]
      .filter((e) => e.status !== 'ended' && e.status !== 'rejected')
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .slice(0, 4);
  }, [myEvents]);

  const renderStatusPill = (event) => {
    if (event.status === 'ended') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-gray-100 text-gray-600">
          <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
          Completed
        </span>
      );
    }
    if (event.status === 'rejected') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-red-50 text-red-700">
          <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
          Rejected
        </span>
      );
    }
    if (event.status === 'pending') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          Pending
        </span>
      );
    }
    if (event.isRegistrationPublished && !event.isRegistrationClosed) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#e6f5d5] text-[#286313]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#47a426]" />
          Ongoing
        </span>
      );
    }
    if (event.isRegistrationClosed) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-orange-50 text-orange-700">
          <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
          Paused
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700">
        <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
        Accepted
      </span>
    );
  };

  return (
    <DashboardLayout>
      <div className="max-w-[1380px] mx-auto">
        <HeroBanner
          icon={<IconCalendar className="w-6 h-6" />}
          titlePrefix="Organizer"
          titleHighlight="Dashboard"
          subtitle="Plan, manage and grow your college events with Evanger."
        />

        {/* 4 Real KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
          <Tilt3DCard
            as="button"
            type="button"
            maxTilt={7}
            scale={1.02}
            onClick={() => setActiveTab('all')}
            className="text-left bg-white rounded-2xl border border-[#ebe9e1] p-5 shadow-[0_4px_14px_rgba(11,33,19,0.04)] hover:border-[#a8e86b] hover:shadow-lg transition-shadow flex items-center justify-between animate-ev-rise ev-stagger-1"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#edf6df] text-[#2c5c19] flex items-center justify-center">
                <IconCalendar className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-[#111c14] leading-none">
                  <AnimatedCounter value={myEvents.length} />
                </p>
                <p className="text-xs font-medium text-[#68756b] mt-1">Total Events</p>
              </div>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#e6f5d5] text-[#286313]">
              {upcomingEvents.length} Live
            </span>
          </Tilt3DCard>

          <Tilt3DCard
            as="button"
            type="button"
            maxTilt={7}
            scale={1.02}
            onClick={() => navigate('/participants')}
            className="text-left bg-white rounded-2xl border border-[#ebe9e1] p-5 shadow-[0_4px_14px_rgba(11,33,19,0.04)] hover:border-[#a8e86b] hover:shadow-lg transition-shadow flex items-center justify-between animate-ev-rise ev-stagger-2"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#edf6df] text-[#2c5c19] flex items-center justify-center">
                <IconParticipants className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-[#111c14] leading-none">
                  <AnimatedCounter value={totalRegistered} />
                </p>
                <p className="text-xs font-medium text-[#68756b] mt-1">Total Registrations</p>
              </div>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#e6f5d5] text-[#286313]">
              {fillPercent}% Cap
            </span>
          </Tilt3DCard>

          <Tilt3DCard
            as="button"
            type="button"
            maxTilt={7}
            scale={1.02}
            onClick={() => navigate('/volunteers')}
            className="text-left bg-white rounded-2xl border border-[#ebe9e1] p-5 shadow-[0_4px_14px_rgba(11,33,19,0.04)] hover:border-[#a8e86b] hover:shadow-lg transition-shadow flex items-center justify-between animate-ev-rise ev-stagger-3"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#edf6df] text-[#2c5c19] flex items-center justify-center">
                <IconVolunteer className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-[#111c14] leading-none">
                  <AnimatedCounter value={totalVolunteers} />
                </p>
                <p className="text-xs font-medium text-[#68756b] mt-1">Active Volunteers</p>
              </div>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#e6f5d5] text-[#286313]">
              {staffedEventsCount} Events
            </span>
          </Tilt3DCard>

          <Tilt3DCard
            as="button"
            type="button"
            maxTilt={7}
            scale={1.02}
            onClick={() => navigate('/analytics')}
            className="text-left bg-white rounded-2xl border border-[#ebe9e1] p-5 shadow-[0_4px_14px_rgba(11,33,19,0.04)] hover:border-[#a8e86b] hover:shadow-lg transition-shadow flex items-center justify-between animate-ev-rise ev-stagger-4"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#edf6df] text-[#2c5c19] flex items-center justify-center">
                <IconAnalytics className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-[#111c14] leading-none">
                  <AnimatedCounter value={analytics?.attendancePercentage ?? 0} suffix="%" />
                </p>
                <p className="text-xs font-medium text-[#68756b] mt-1">Avg. Attendance</p>
              </div>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#e6f5d5] text-[#286313]">
              {analytics?.totalAttendance ?? 0} Scans
            </span>
          </Tilt3DCard>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          {/* Left 2/3: My Events Table */}
          <div className="xl:col-span-2 bg-white rounded-2xl border border-[#ebe9e1] shadow-[0_2px_12px_rgba(11,33,19,0.04)] overflow-visible">
            <div className="p-6 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#f3f5ee] text-[#2c5c19] flex items-center justify-center shrink-0 mt-0.5">
                  <IconCalendar className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-[#111c14]">My Events</h2>
                  <p className="text-xs text-[#6c776e] mt-0.5">
                    Manage your created events, registrations and live activities.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 relative">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowFilterMenu((v) => !v)}
                    className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                      categoryFilter !== 'all'
                        ? 'bg-[#e6f5d5] border-[#a8e86b] text-[#1c4b14]'
                        : 'bg-white border-[#e5e3da] text-[#3a493e] hover:bg-[#f7f6f1]'
                    }`}
                    title="Filter by category"
                  >
                    <IconFilter className="w-4 h-4" />
                    {categoryFilter !== 'all' && <span>{categoryFilter}</span>}
                  </button>
                  {showFilterMenu && (
                    <div className="absolute right-0 mt-2 w-44 bg-white rounded-xl border border-[#e5e3da] shadow-lg py-1.5 z-30">
                      {categories.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            setCategoryFilter(cat);
                            setShowFilterMenu(false);
                          }}
                          className={`w-full text-left px-3.5 py-2 text-xs font-semibold capitalize hover:bg-[#f7f6f1] ${
                            categoryFilter === cat ? 'text-[#286313] bg-[#f1f8e9]' : 'text-[#263329]'
                          }`}
                        >
                          {cat === 'all' ? 'All Categories' : cat}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <Link
                  to="/create-event"
                  className="bg-[#3d7a22] hover:bg-[#31631a] text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-sm flex items-center gap-1.5 transition-colors"
                >
                  <span>+</span> Create Event Proposal
                </Link>
              </div>
            </div>

            {/* Filter Tabs */}
            <div className="px-6 pb-4 flex flex-wrap items-center gap-2 border-b border-[#f0eee6]">
              {[
                { key: 'all', label: 'All Events', count: myEvents.length },
                { key: 'ongoing', label: 'Ongoing', count: ongoingEvents.length },
                { key: 'upcoming', label: 'Accepted', count: upcomingEvents.length },
                { key: 'completed', label: 'Completed', count: completedEvents.length },
                { key: 'drafts', label: 'Pending / Review', count: draftOrPendingEvents.length },
              ].map((tab) => {
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                      active
                        ? 'bg-[#0b2113] text-white shadow-sm'
                        : 'bg-[#f5f4ef] text-[#556258] hover:bg-[#eae8df]'
                    }`}
                  >
                    {tab.label} ({tab.count})
                  </button>
                );
              })}
            </div>

            {loading ? (
              <div className="p-10 text-center text-sm text-gray-500">Loading your events...</div>
            ) : filteredEvents.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm text-gray-500 mb-3">
                  {myEvents.length === 0
                    ? "You haven't submitted any event proposals yet."
                    : 'No events match this filter.'}
                </p>
                {myEvents.length === 0 ? (
                  <Link
                    to="/create-event"
                    className="inline-block bg-[#0b2113] text-white px-5 py-2.5 rounded-xl text-xs font-bold"
                  >
                    Submit your first proposal
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('all');
                      setCategoryFilter('all');
                    }}
                    className="text-xs font-bold text-[#286313] hover:underline"
                  >
                    Reset filters
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#f9f8f4] border-b border-[#efede6] text-[10.5px] font-extrabold uppercase tracking-wider text-[#6f7b72]">
                      <th className="py-3.5 px-6">Event</th>
                      <th className="py-3.5 px-4">Date</th>
                      <th className="py-3.5 px-4">Category</th>
                      <th className="py-3.5 px-4">Registrations</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f2f0e9] text-sm">
                    {filteredEvents.map((event) => {
                      const catTheme = getCategoryTheme(event.category);
                      return (
                        <tr key={event._id} className="hover:bg-[#faf9f5] transition-colors">
                          <td className="py-4 px-6">
                            <Link
                              to={`/events/${event._id}/operations`}
                              className="flex items-center gap-3 group"
                            >
                              <EventThumbnail event={event} className="w-12 h-9 rounded-lg" />
                              <div className="min-w-0">
                                <p className="font-bold text-[#111c14] group-hover:text-[#3d7a22] transition-colors truncate max-w-[180px]">
                                  {event.title}
                                </p>
                                <p className="text-[11px] text-[#78837a] truncate max-w-[180px]">
                                  {event.venue}
                                </p>
                              </div>
                            </Link>
                          </td>
                          <td className="py-4 px-4 text-xs font-medium text-[#536056] whitespace-nowrap">
                            {new Date(event.date).toLocaleDateString()}
                          </td>
                          <td className="py-4 px-4">
                            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-md ${catTheme.tagBg}`}>
                              {event.category}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-xs font-bold text-[#111c14] whitespace-nowrap">
                            {(event.registeredCount || 0).toLocaleString()} / {event.capacity?.toLocaleString()}
                          </td>
                          <td className="py-4 px-4 whitespace-nowrap">{renderStatusPill(event)}</td>
                          <td className="py-4 px-6">
                            <div className="flex items-center justify-end gap-1.5 relative">
                              <Link
                                to={`/events/${event._id}/edit`}
                                title="Edit Event"
                                className="w-8 h-8 rounded-lg bg-[#f5f4ef] hover:bg-[#e7e5dc] text-[#2a3b2e] flex items-center justify-center transition-colors"
                              >
                                <IconEdit className="w-3.5 h-3.5" />
                              </Link>
                              <Link
                                to={`/events/${event._id}/scanner`}
                                title="QR Scanner"
                                className="w-8 h-8 rounded-lg bg-[#f5f4ef] hover:bg-[#e7e5dc] text-[#2a3b2e] flex items-center justify-center transition-colors"
                              >
                                <IconQR className="w-3.5 h-3.5" />
                              </Link>
                              <Link
                                to={`/events/${event._id}/live`}
                                title="Live Dashboard"
                                className="w-8 h-8 rounded-lg bg-[#f5f4ef] hover:bg-[#e7e5dc] text-[#2a3b2e] flex items-center justify-center transition-colors"
                              >
                                <IconAnalytics className="w-3.5 h-3.5" />
                              </Link>

                              {/* More Actions Menu */}
                              <div className="relative">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setOpenMenuEventId(openMenuEventId === event._id ? null : event._id)
                                  }
                                  title="Event Actions"
                                  className="w-8 h-8 rounded-lg bg-[#f5f4ef] hover:bg-[#0b2113] hover:text-white text-[#2a3b2e] flex items-center justify-center font-bold text-xs transition-colors"
                                >
                                  •••
                                </button>

                                {openMenuEventId === event._id && (
                                  <div className="absolute right-0 mt-1.5 w-48 bg-white rounded-xl border border-[#e5e3da] shadow-xl py-1.5 z-40 text-left">
                                    <Link
                                      to={`/events/${event._id}/operations`}
                                      onClick={() => setOpenMenuEventId(null)}
                                      className="block px-3.5 py-2 text-xs font-semibold text-[#111c14] hover:bg-[#f7f6f1]"
                                    >
                                      ⚙ Event Operations
                                    </Link>
                                    <Link
                                      to={`/events/${event._id}/transport`}
                                      onClick={() => setOpenMenuEventId(null)}
                                      className="block px-3.5 py-2 text-xs font-semibold text-[#286313] hover:bg-[#f1f8e9]"
                                    >
                                      🚌 Transport & Buses
                                    </Link>
                                    <Link
                                      to={`/events/${event._id}/participants`}
                                      onClick={() => setOpenMenuEventId(null)}
                                      className="block px-3.5 py-2 text-xs font-semibold text-[#111c14] hover:bg-[#f7f6f1]"
                                    >
                                      👥 Manage Participants
                                    </Link>
                                    {event.status === 'accepted' && !event.isRegistrationPublished && (
                                      <button
                                        type="button"
                                        onClick={() => openPublishModal(event)}
                                        className="w-full text-left px-3.5 py-2 text-xs font-bold text-[#286313] hover:bg-[#f1f8e9]"
                                      >
                                        🚀 Publish Reg Form
                                      </button>
                                    )}
                                    {event.status === 'accepted' && event.isRegistrationPublished && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => handleToggleRegistration(event._id)}
                                          className="w-full text-left px-3.5 py-2 text-xs font-semibold text-[#111c14] hover:bg-[#f7f6f1]"
                                        >
                                          {event.isRegistrationClosed ? '▶ Resume Registration' : '⏸ Pause Registration'}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => openPublishModal(event, true)}
                                          className="w-full text-left px-3.5 py-2 text-xs font-semibold text-[#111c14] hover:bg-[#f7f6f1]"
                                        >
                                          📝 Edit Reg Form
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleEndEvent(event._id)}
                                          className="w-full text-left px-3.5 py-2 text-xs font-bold text-red-600 hover:bg-red-50"
                                        >
                                          ⏹ End Event
                                        </button>
                                      </>
                                    )}
                                  </div>
                                )}
                              </div>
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

          {/* Right 1/3 Column */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <div className="bg-white rounded-2xl border border-[#ebe9e1] p-6 shadow-[0_2px_12px_rgba(11,33,19,0.04)]">
              <h2 className="text-base font-extrabold text-[#111c14] mb-4 flex items-center gap-2">
                <span className="text-[#47a426]">⚡</span> Quick Actions
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 gap-3">
                <Link
                  to="/create-event"
                  className="rounded-xl bg-[#f7f8f3] hover:bg-[#eaf4dc] border border-[#ebe9e1] p-3.5 flex flex-col items-center text-center transition-colors group"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#e3f2ce] text-[#286313] flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                    <IconCalendar className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold text-[#111c14]">Create Event</span>
                </Link>

                <Link
                  to="/participants"
                  className="rounded-xl bg-[#f7f8f3] hover:bg-[#eaf4dc] border border-[#ebe9e1] p-3.5 flex flex-col items-center text-center transition-colors group"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#e3f2ce] text-[#286313] flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                    <IconParticipants className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold text-[#111c14]">Manage Teams</span>
                </Link>

                <Link
                  to="/volunteers"
                  className="rounded-xl bg-[#f7f8f3] hover:bg-[#eaf4dc] border border-[#ebe9e1] p-3.5 flex flex-col items-center text-center transition-colors group"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#e3f2ce] text-[#286313] flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                    <IconVolunteer className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold text-[#111c14]">Assign Volunteers</span>
                </Link>

                <Link
                  to="/analytics"
                  className="rounded-xl bg-[#f7f8f3] hover:bg-[#eaf4dc] border border-[#ebe9e1] p-3.5 flex flex-col items-center text-center transition-colors group"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#e3f2ce] text-[#286313] flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                    <IconAnalytics className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold text-[#111c14]">View Analytics</span>
                </Link>

                <Link
                  to="/organizer/found-items"
                  className="col-span-2 rounded-xl bg-[#edf6df] hover:bg-[#dff0c8] border border-[#cde7b0] p-3 flex items-center justify-center gap-2 text-center transition-colors group"
                >
                  <IconLostFound className="w-4 h-4 text-[#286313]" />
                  <span className="text-xs font-bold text-[#1B2820]">Upload Event Found Item (Lost &amp; Found)</span>
                </Link>
              </div>
            </div>

            {/* Dedicated Transport Management Section */}
            <div className="bg-[#0b2113] dark:bg-[#142019] rounded-2xl border border-[#1d3c28] dark:border-[#26352B] p-6 text-white shadow-[0_10px_28px_rgba(8,15,11,0.18)]">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#B6F500]/15 border border-[#B6F500]/35 text-[#B6F500] flex items-center justify-center">
                    <IconBus className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold text-[#F5F7F4]">Transport Management</h2>
                    <p className="text-[11px] text-[#A4B0A7]">Multi-bus GPS fleet & permissions</p>
                  </div>
                </div>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#B6F500]/15 text-[#B6F500]">
                  LIVE
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 mb-4">
                <div className="bg-[#101A13] border border-[#26352B] rounded-xl p-2.5 text-center">
                  <p className="text-lg font-extrabold text-[#F5F7F4]">{transportSummary.totalBuses}</p>
                  <p className="text-[10px] text-[#A4B0A7]">Total Buses</p>
                </div>
                <div className="bg-[#101A13] border border-[#26352B] rounded-xl p-2.5 text-center">
                  <p className="text-lg font-extrabold text-[#B6F500]">{transportSummary.activeBuses}</p>
                  <p className="text-[10px] text-[#A4B0A7]">Active</p>
                </div>
                <div className="bg-[#101A13] border border-[#26352B] rounded-xl p-2.5 text-center">
                  <p className="text-lg font-extrabold text-[#F5F7F4]">{transportSummary.assignedVolunteers}</p>
                  <p className="text-[10px] text-[#A4B0A7]">Volunteers</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/transport"
                  className="py-2.5 px-3 rounded-xl bg-[#B6F500] hover:bg-[#c8ff29] text-[#080F0B] text-xs font-extrabold text-center transition-colors"
                >
                  Open Transport Hub
                </Link>
                <Link
                  to="/transport?tab=permissions"
                  className="py-2.5 px-3 rounded-xl bg-[#101A13] hover:bg-[#192b20] border border-[#26352B] text-[#F5F7F4] text-xs font-bold text-center transition-colors"
                >
                  GPS Permissions
                </Link>
              </div>
            </div>

            {/* Upcoming Schedule (Real Events) */}
            <div className="bg-white rounded-2xl border border-[#ebe9e1] p-6 shadow-[0_2px_12px_rgba(11,33,19,0.04)]">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-extrabold text-[#111c14] flex items-center gap-2">
                  <IconCalendar className="w-4 h-4 text-[#286313]" /> Upcoming Schedule
                </h2>
                <Link to="/events" className="text-xs font-bold text-[#286313] hover:underline">
                  View All →
                </Link>
              </div>

              {upcomingSchedule.length === 0 ? (
                <p className="text-xs text-gray-500 py-4">No upcoming scheduled events.</p>
              ) : (
                <div className="space-y-3">
                  {upcomingSchedule.map((ev) => (
                    <Link
                      key={ev._id}
                      to={`/events/${ev._id}/operations`}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl hover:bg-[#f7f6f1] border border-transparent hover:border-[#ebe9e1] transition-all"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span className="w-2 h-2 rounded-full bg-[#47a426] mt-1.5 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#111c14] truncate">{ev.title}</p>
                          <p className="text-[11px] text-[#758077] truncate mt-0.5">
                            {ev.venue} • {ev.time}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 text-[10.5px] font-bold px-2.5 py-1 rounded-md bg-[#edf6df] text-[#286313]">
                        {new Date(ev.date).toLocaleDateString()}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Publish Modal (preserved functionality) */}
      {publishModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-8 max-w-lg w-full border border-[#ebe9e1] shadow-2xl">
            <h2 className="text-2xl font-extrabold text-[#111c14] mb-1.5">Configure Registration Form</h2>
            <p className="text-sm text-gray-500 mb-6">
              Choose which fields are required for "{eventToPublish?.title}".
            </p>

            <div className="space-y-3.5 mb-8">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formConfig.requireName}
                  onChange={(e) => setFormConfig({ ...formConfig, requireName: e.target.checked })}
                  className="rounded text-[#286313] focus:ring-[#a8e86b] h-5 w-5"
                />
                <span className="text-sm font-bold text-gray-700">Require Student Name</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formConfig.requireEnrollment}
                  onChange={(e) => setFormConfig({ ...formConfig, requireEnrollment: e.target.checked })}
                  className="rounded text-[#286313] focus:ring-[#a8e86b] h-5 w-5"
                />
                <span className="text-sm font-bold text-gray-700">Require Enrollment / Roll Number</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formConfig.requireBranch}
                  onChange={(e) => setFormConfig({ ...formConfig, requireBranch: e.target.checked })}
                  className="rounded text-[#286313] focus:ring-[#a8e86b] h-5 w-5"
                />
                <span className="text-sm font-bold text-gray-700">Require Branch</span>
              </label>

              <div className="border-t border-gray-100 my-4 pt-2" />

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formConfig.allowSolo}
                  onChange={(e) => setFormConfig({ ...formConfig, allowSolo: e.target.checked })}
                  className="rounded text-[#286313] focus:ring-[#a8e86b] h-5 w-5"
                />
                <span className="text-sm font-bold text-gray-700">Allow Solo Participation</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formConfig.allowTeam}
                  onChange={(e) => setFormConfig({ ...formConfig, allowTeam: e.target.checked })}
                  className="rounded text-[#286313] focus:ring-[#a8e86b] h-5 w-5"
                />
                <span className="text-sm font-bold text-gray-700">Allow Team Participation</span>
              </label>

              {formConfig.allowTeam && (
                <div className="pl-8 pt-1">
                  <label className="block text-xs font-bold text-gray-500 mb-1">Max Team Size</label>
                  <input
                    type="number"
                    min="2"
                    max="10"
                    value={formConfig.maxTeamSize}
                    onChange={(e) =>
                      setFormConfig({ ...formConfig, maxTeamSize: parseInt(e.target.value, 10) || 2 })
                    }
                    className="px-3 py-2 border border-gray-200 rounded-xl text-sm w-full max-w-[110px] focus:ring-[#a8e86b]"
                  />
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setPublishModalOpen(false)}
                className="px-4 py-2.5 text-sm font-bold text-gray-500 hover:text-gray-800 rounded-xl hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handlePublish}
                disabled={publishing || (!formConfig.allowSolo && !formConfig.allowTeam)}
                className="px-6 py-2.5 bg-[#0b2113] text-white text-sm font-bold rounded-xl hover:bg-[#143520] disabled:opacity-50"
              >
                {publishing ? 'Publishing...' : 'Save & Publish'}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default OrganizerDashboard;
