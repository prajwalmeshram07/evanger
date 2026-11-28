import React, { useEffect, useState, useMemo } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import axios from 'axios';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  LineChart,
  Line,
  ComposedChart,
} from 'recharts';
import HeroBanner from '../components/HeroBanner';
import EventThumbnail, { getCategoryTheme } from '../components/EventThumbnail';
import {
  IconAnalytics,
  IconCalendar,
  IconParticipants,
  IconCheckCircle,
  IconDownload,
  IconVolunteer,
} from '../components/Icons';

const DONUT_COLORS = ['#0b2113', '#2e7d22', '#64c238', '#a8e86b', '#d4f2a6'];

const AnalyticsDashboard = () => {
  const { token, user } = useSelector((state) => state.auth);
  const [data, setData] = useState(null);
  const [eventsList, setEventsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateWindow, setDateWindow] = useState('all');

  const [selectedEventId, setSelectedEventId] = useState('');
  const [eventAnalytics, setEventAnalytics] = useState(null);

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const authToken = token || localStorage.getItem('eventflow_token');
        const config = { headers: { Authorization: `Bearer ${authToken}` } };
        const eventsUrl = isAdmin
          ? 'http://localhost:5000/api/events?status=all'
          : `http://localhost:5000/api/events?organizer=${user?._id || user?.id}`;

        const [analyticsRes, eventsRes] = await Promise.all([
          axios
            .get('http://localhost:5000/api/analytics/overview', config)
            .catch(() => ({ data: { data: null } })),
          axios.get(eventsUrl, config).catch(() => ({ data: { data: [] } })),
        ]);

        setData(analyticsRes.data.data);
        setEventsList(eventsRes.data.data || []);
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    };
    if (user) fetchAnalytics();
  }, [token, user, isAdmin]);

  useEffect(() => {
    const fetchEventAnalytics = async () => {
      if (!selectedEventId) {
        setEventAnalytics(null);
        return;
      }
      try {
        const authToken = token || localStorage.getItem('eventflow_token');
        const config = { headers: { Authorization: `Bearer ${authToken}` } };
        const res = await axios.get(
          `http://localhost:5000/api/analytics/event/${selectedEventId}`,
          config
        );
        setEventAnalytics(res.data.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchEventAnalytics();
  }, [selectedEventId, token]);

  // Filter events by timeframe for Admin analytics
  const windowedEvents = useMemo(() => {
    if (dateWindow === 'all') return eventsList;
    const days = dateWindow === '30d' ? 30 : 90;
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    return eventsList.filter((ev) => new Date(ev.createdAt || ev.date).getTime() >= cutoff);
  }, [eventsList, dateWindow]);

  // Admin platform-wide real metrics
  const adminMetrics = useMemo(() => {
    const totalEvents = windowedEvents.length;
    const acceptedEvents = windowedEvents.filter(
      (e) => e.status === 'accepted' || e.status === 'ended'
    ).length;
    const pendingEvents = windowedEvents.filter((e) => e.status === 'pending').length;
    const totalRegistrations = windowedEvents.reduce((s, e) => s + (e.registeredCount || 0), 0);
    const totalCapacity = windowedEvents.reduce((s, e) => s + (e.capacity || 0), 0);
    const fillRate =
      totalCapacity > 0 ? Math.round((totalRegistrations / totalCapacity) * 100) : 0;
    const uniqueOrganizers = new Set(
      windowedEvents.map((e) => e.organizer?._id || e.organizer).filter(Boolean).map(String)
    ).size;

    const categoryMap = {};
    windowedEvents.forEach((ev) => {
      const cat = ev.category || 'Other';
      categoryMap[cat] = (categoryMap[cat] || 0) + (ev.registeredCount || 0);
    });
    const byCategory = Object.entries(categoryMap).map(([name, value], idx) => ({
      name,
      value,
      percent: totalRegistrations > 0 ? Math.round((value / totalRegistrations) * 100) : 0,
      color: DONUT_COLORS[idx % DONUT_COLORS.length],
    }));

    const eventBars = windowedEvents.map((ev) => {
      const reg = ev.registeredCount || 0;
      const cap = ev.capacity || 0;
      return {
        _id: ev._id,
        name: ev.title,
        registrations: reg,
        capacity: cap,
        fillRate: cap > 0 ? Math.min(100, Math.round((reg / cap) * 100)) : 0,
        status: ev.status,
      };
    });

    const topEvents = [...eventBars].sort((a, b) => b.registrations - a.registrations).slice(0, 5);

    const timelineMap = {};
    windowedEvents.forEach((ev) => {
      const label = new Date(ev.createdAt || ev.date).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      });
      if (!timelineMap[label]) {
        timelineMap[label] = { date: label, created: 0, approved: 0 };
      }
      timelineMap[label].created += 1;
      if (ev.status === 'accepted' || ev.status === 'ended') {
        timelineMap[label].approved += 1;
      }
    });
    const creationTrend = Object.values(timelineMap);

    const recentActivity = [...windowedEvents]
      .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt))
      .slice(0, 4);

    return {
      totalEvents,
      acceptedEvents,
      pendingEvents,
      totalRegistrations,
      totalCapacity,
      fillRate,
      uniqueOrganizers,
      byCategory,
      eventBars,
      topEvents,
      creationTrend,
      recentActivity,
    };
  }, [windowedEvents]);

  // Organizer enriched trends
  const enrichedTrends = useMemo(() => {
    const eventMap = {};
    eventsList.forEach((ev) => {
      eventMap[ev._id] = ev;
    });
    return (data?.trends || []).map((t) => {
      const fullEvent = eventMap[t._id];
      const reg = t.registrations || 0;
      const cap = t.capacity || 0;
      const fillRate = cap > 0 ? Math.min(100, Math.round((reg / cap) * 100)) : 0;
      return {
        ...t,
        fullTitle: fullEvent?.title || t.name,
        category: fullEvent?.category || 'Event',
        fillRate,
        bannerImage: fullEvent?.bannerImage,
      };
    });
  }, [data, eventsList]);

  const participationShares = useMemo(() => {
    const total = data?.totalRegistered || 0;
    return enrichedTrends.map((t, idx) => ({
      name: t.fullTitle,
      value: t.registrations,
      percent: total > 0 ? Math.round((t.registrations / total) * 100) : 0,
      color: DONUT_COLORS[idx % DONUT_COLORS.length],
    }));
  }, [enrichedTrends, data]);

  const popularEventObj = useMemo(() => {
    if (!enrichedTrends.length) return null;
    return [...enrichedTrends].sort((a, b) => b.registrations - a.registrations)[0];
  }, [enrichedTrends]);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="p-12 text-center text-sm text-gray-500">Loading Analytics...</div>
      </DashboardLayout>
    );
  }

  // ADMIN ANALYTICS VIEW (Platform-wide real data)
  if (isAdmin && !selectedEventId) {
    return (
      <DashboardLayout>
        <div className="max-w-[1380px] mx-auto space-y-6">
          <HeroBanner
            icon={<IconAnalytics className="w-6 h-6" />}
            titlePrefix="Admin"
            titleHighlight="Analytics"
            subtitle="Comprehensive insights and performance metrics for your event platform."
            rightContent={
              <select
                value={dateWindow}
                onChange={(e) => setDateWindow(e.target.value)}
                className="bg-white text-[#111c14] border border-white/20 rounded-xl px-4 py-2.5 text-xs font-bold shadow-md focus:outline-none focus:ring-2 focus:ring-[#a8e86b]"
              >
                <option value="all">All Time</option>
                <option value="30d">Last 30 Days</option>
                <option value="90d">Last 90 Days</option>
              </select>
            }
          />

          {/* 5 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white rounded-2xl border border-[#ebe9e1] p-5 shadow-sm">
              <p className="text-xs font-medium text-[#68756b]">Total Events</p>
              <p className="text-2xl font-extrabold text-[#111c14] mt-1">{adminMetrics.totalEvents}</p>
              <span className="inline-block mt-2 text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-[#e6f5d5] text-[#286313]">
                {adminMetrics.acceptedEvents} Approved
              </span>
            </div>

            <div className="bg-white rounded-2xl border border-[#ebe9e1] p-5 shadow-sm">
              <p className="text-xs font-medium text-[#68756b]">Total Registrations</p>
              <p className="text-2xl font-extrabold text-[#111c14] mt-1">
                {adminMetrics.totalRegistrations}
              </p>
              <span className="inline-block mt-2 text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-[#e6f5d5] text-[#286313]">
                / {adminMetrics.totalCapacity} Cap
              </span>
            </div>

            <div className="bg-white rounded-2xl border border-[#ebe9e1] p-5 shadow-sm">
              <p className="text-xs font-medium text-[#68756b]">Pending Proposals</p>
              <p className="text-2xl font-extrabold text-[#111c14] mt-1">
                {adminMetrics.pendingEvents}
              </p>
              <span className="inline-block mt-2 text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
                In Review
              </span>
            </div>

            <div className="bg-white rounded-2xl border border-[#ebe9e1] p-5 shadow-sm">
              <p className="text-xs font-medium text-[#68756b]">Total Organizers</p>
              <p className="text-2xl font-extrabold text-[#111c14] mt-1">
                {adminMetrics.uniqueOrganizers}
              </p>
              <span className="inline-block mt-2 text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-[#e6f5d5] text-[#286313]">
                Active
              </span>
            </div>

            <div className="bg-[#0b2113] rounded-2xl p-5 shadow-sm text-white">
              <p className="text-xs font-medium text-[#a5bcae]">Platform Fill Rate</p>
              <p className="text-2xl font-extrabold text-white mt-1">{adminMetrics.fillRate}%</p>
              <span className="inline-block mt-2 text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-[#a8e86b]/20 text-[#a8e86b]">
                Seat Utilization
              </span>
            </div>
          </div>

          {/* Row 2: Creation/Approval Trends + Registrations by Category + Capacity Trend */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white border border-[#ebe9e1] rounded-2xl p-6 shadow-sm">
              <h3 className="text-sm font-extrabold text-[#111c14] mb-4">
                Event Creation & Approval Trends
              </h3>
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={adminMetrics.creationTrend}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#efede6" />
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#6c776e' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#6c776e' }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Line type="monotone" dataKey="created" stroke="#0b2113" strokeWidth={2} name="Created" />
                    <Line type="monotone" dataKey="approved" stroke="#64c238" strokeWidth={2} name="Approved" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-[#ebe9e1] rounded-2xl p-6 shadow-sm">
              <h3 className="text-sm font-extrabold text-[#111c14] mb-4">
                Registrations by Category
              </h3>
              {adminMetrics.totalRegistrations === 0 ? (
                <div className="h-[200px] flex items-center justify-center text-xs text-gray-500">
                  No registrations yet.
                </div>
              ) : (
                <div className="flex items-center gap-4">
                  <div className="relative w-40 h-40 shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={adminMetrics.byCategory}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={45}
                          outerRadius={68}
                          paddingAngle={2}
                        >
                          {adminMetrics.byCategory.map((entry, idx) => (
                            <Cell key={idx} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-lg font-extrabold text-[#111c14]">
                        {adminMetrics.totalRegistrations}
                      </span>
                      <span className="text-[10px] text-[#6c776e]">Total</span>
                    </div>
                  </div>
                  <div className="flex-1 space-y-2 text-xs">
                    {adminMetrics.byCategory.map((c, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 truncate">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                          <span className="font-semibold truncate">{c.name}</span>
                        </span>
                        <span className="font-bold text-[#111c14]">
                          {c.percent}% ({c.value})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-white border border-[#ebe9e1] rounded-2xl p-6 shadow-sm">
              <h3 className="text-sm font-extrabold text-[#111c14] mb-4">
                Event Fill Rate Trend
              </h3>
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={adminMetrics.eventBars}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#efede6" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#6c776e' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#6c776e' }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Area type="monotone" dataKey="fillRate" stroke="#2e7d22" fill="#a8e86b" fillOpacity={0.35} name="Fill Rate %" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Row 3: Registrations vs Capacity Bar Chart + Top Performing Events */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#ebe9e1] rounded-2xl p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h3 className="text-sm font-extrabold text-[#111c14]">
                  Capacity & Fill Rate Performance
                </h3>
                <div className="flex items-center gap-3 text-[11px] font-semibold text-[#556258]">
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#0b2113]" /> Registrations
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#a8e86b]" /> Capacity
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-0.5 bg-[#3e8c22]" /> Fill %
                  </span>
                </div>
              </div>
              <div className="h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={adminMetrics.eventBars}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#efede6" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#6c776e' }} axisLine={false} tickLine={false} />
                    <YAxis yAxisId="left" tick={{ fontSize: 10, fill: '#6c776e' }} axisLine={false} tickLine={false} />
                    <YAxis yAxisId="right" orientation="right" domain={[0, 100]} unit="%" tick={{ fontSize: 10, fill: '#6c776e' }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Bar yAxisId="left" dataKey="registrations" fill="#0b2113" radius={[6, 6, 0, 0]} name="Registrations" />
                    <Bar yAxisId="left" dataKey="capacity" fill="#a8e86b" radius={[6, 6, 0, 0]} name="Capacity" />
                    <Line yAxisId="right" type="monotone" dataKey="fillRate" stroke="#3e8c22" strokeWidth={2.2} name="Fill Rate %" />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-[#ebe9e1] rounded-2xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-extrabold text-[#111c14]">🏆 Top Performing Events</h3>
                <Link to="/events" className="text-xs font-bold text-[#286313] hover:underline">
                  View All →
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#efede6] text-[10.5px] font-extrabold uppercase text-[#6f7b72]">
                      <th className="py-2">#</th>
                      <th className="py-2">Event Name</th>
                      <th className="py-2">Registered</th>
                      <th className="py-2">Capacity</th>
                      <th className="py-2">Fill Rate</th>
                      <th className="py-2 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f2f0e9]">
                    {adminMetrics.topEvents.map((ev, idx) => (
                      <tr key={ev._id} className="hover:bg-[#faf9f5]">
                        <td className="py-2.5 font-bold text-[#6c776e]">{idx + 1}</td>
                        <td className="py-2.5 font-bold text-[#111c14]">{ev.name}</td>
                        <td className="py-2.5">{ev.registrations}</td>
                        <td className="py-2.5">{ev.capacity}</td>
                        <td className="py-2.5 font-bold text-[#286313]">{ev.fillRate}%</td>
                        <td className="py-2.5 text-right">
                          <span className="px-2 py-0.5 rounded-full bg-[#e6f5d5] text-[#286313] font-bold capitalize">
                            {ev.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Row 4: Recent Platform Activity + Key Insights */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#ebe9e1] rounded-2xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-extrabold text-[#111c14]">Recent Platform Activity</h3>
                <Link to="/dashboard/admin" className="text-xs font-bold text-[#286313] hover:underline">
                  View Dashboard →
                </Link>
              </div>
              <div className="space-y-3">
                {adminMetrics.recentActivity.map((ev) => (
                  <Link
                    key={ev._id}
                    to={`/events/${ev._id}/operations`}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#faf9f5] hover:bg-[#f1f8e7] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#111c14] truncate">
                        {ev.title} ({ev.status})
                      </p>
                      <p className="text-[11px] text-[#6c776e] truncate">
                        Organizer: {ev.organizer?.name || 'Organizer'} • {ev.registeredCount || 0} registered
                      </p>
                    </div>
                    <span className="text-[11px] text-[#6c776e] shrink-0">
                      {new Date(ev.updatedAt || ev.createdAt).toLocaleDateString()}
                    </span>
                  </Link>
                ))}
              </div>
            </div>

            <div className="bg-[#f1f8e7] border border-[#dcecc6] rounded-2xl p-6 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-extrabold text-[#111c14]">💡 Key Insights</h3>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 rounded-xl bg-[#0b2113] text-white text-xs font-bold"
                >
                  Export PDF
                </button>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="text-2xl font-extrabold text-[#286313]">
                    {adminMetrics.totalRegistrations}
                  </p>
                  <p className="text-xs font-bold text-[#111c14] mt-1">Registrations</p>
                  <p className="text-[11px] text-[#59655c]">Across {adminMetrics.totalEvents} events</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-[#286313]">
                    {adminMetrics.acceptedEvents}
                  </p>
                  <p className="text-xs font-bold text-[#111c14] mt-1">Approved Events</p>
                  <p className="text-[11px] text-[#59655c]">{adminMetrics.pendingEvents} awaiting review</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-[#286313]">{adminMetrics.fillRate}%</p>
                  <p className="text-xs font-bold text-[#111c14] mt-1">Avg. Seat Fill Rate</p>
                  <p className="text-[11px] text-[#59655c]">Platform-wide utilization</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!data) {
    return (
      <DashboardLayout>
        <div className="p-12 text-center text-sm text-gray-500">No analytics data available.</div>
      </DashboardLayout>
    );
  }

  // ORGANIZER ANALYTICS VIEW
  return (
    <DashboardLayout>
      <div className="max-w-[1380px] mx-auto">
        <HeroBanner
          icon={<IconAnalytics className="w-6 h-6" />}
          titlePrefix="Analytics"
          titleHighlight="Dashboard"
          subtitle="Comprehensive performance metrics for all your events."
          rightContent={
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="bg-white text-[#111c14] border border-white/20 rounded-xl px-4 py-2.5 text-xs font-bold shadow-md focus:outline-none focus:ring-2 focus:ring-[#a8e86b]"
            >
              <option value="">All Events (Overview)</option>
              {enrichedTrends.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.fullTitle}
                </option>
              ))}
            </select>
          }
        />

        {!selectedEventId ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl border border-[#ebe9e1] p-5 shadow-[0_2px_10px_rgba(11,33,19,0.03)] flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-[#edf6df] text-[#2c5c19] flex items-center justify-center">
                    <IconCalendar className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#68756b]">Total Events</p>
                    <p className="text-2xl font-extrabold text-[#111c14] mt-0.5">{data.totalEvents}</p>
                  </div>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#e6f5d5] text-[#286313]">
                  Tracked
                </span>
              </div>

              <div className="bg-white rounded-2xl border border-[#ebe9e1] p-5 shadow-[0_2px_10px_rgba(11,33,19,0.03)] flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-[#edf6df] text-[#2c5c19] flex items-center justify-center">
                    <IconParticipants className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#68756b]">Registrations</p>
                    <p className="text-2xl font-extrabold text-[#111c14] mt-0.5">
                      {data.totalRegistered}{' '}
                      <span className="text-xs font-semibold text-gray-400">
                        / {data.totalCapacity}
                      </span>
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#e6f5d5] text-[#286313]">
                  {data.totalCapacity > 0
                    ? Math.round((data.totalRegistered / data.totalCapacity) * 100)
                    : 0}
                  % Cap
                </span>
              </div>

              <div className="bg-white rounded-2xl border border-[#ebe9e1] p-5 shadow-[0_2px_10px_rgba(11,33,19,0.03)] flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-[#edf6df] text-[#2c5c19] flex items-center justify-center">
                    <IconCheckCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#68756b]">Total Attendance</p>
                    <p className="text-2xl font-extrabold text-[#111c14] mt-0.5">
                      {data.totalAttendance}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#e6f5d5] text-[#286313]">
                  Checked In
                </span>
              </div>

              <div className="bg-[#0b2113] rounded-2xl p-5 shadow-[0_6px_20px_rgba(11,33,19,0.14)] text-white flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-white/10 text-[#a8e86b] flex items-center justify-center">
                    <IconAnalytics className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#a5bcae]">Turnout Rate</p>
                    <p className="text-2xl font-extrabold text-white mt-0.5">
                      {data.attendancePercentage}%
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#a8e86b]/20 text-[#a8e86b]">
                  Live
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white border border-[#ebe9e1] rounded-2xl p-6 shadow-[0_2px_12px_rgba(11,33,19,0.04)]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                  <h3 className="text-base font-extrabold text-[#111c14] flex items-center gap-2">
                    <IconAnalytics className="w-4 h-4 text-[#3e8c22]" /> Registration vs Capacity Trends
                  </h3>
                  <div className="flex items-center gap-4 text-xs font-semibold text-[#556258]">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#0b2113]" /> Registrations
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#a8e86b]" /> Capacity
                    </span>
                  </div>
                </div>

                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={enrichedTrends} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#efede6" />
                      <XAxis dataKey="fullTitle" tick={{ fontSize: 11, fill: '#6c776e' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#6c776e' }} axisLine={false} tickLine={false} />
                      <Tooltip cursor={{ fill: '#f7f6f1' }} contentStyle={{ borderRadius: '12px', border: '1px solid #ebe9e1', fontSize: '12px' }} />
                      <Bar dataKey="registrations" fill="#0b2113" radius={[6, 6, 0, 0]} name="Registrations" />
                      <Bar dataKey="capacity" fill="#a8e86b" radius={[6, 6, 0, 0]} name="Capacity" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white border border-[#ebe9e1] rounded-2xl p-6 shadow-[0_2px_12px_rgba(11,33,19,0.04)] flex flex-col">
                <h3 className="text-base font-extrabold text-[#111c14] mb-4">
                  Event Participation Overview
                </h3>
                {data.totalRegistered === 0 ? (
                  <div className="flex-1 flex items-center justify-center text-xs text-gray-500">
                    No registrations recorded yet.
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-4">
                    <div className="relative w-44 h-44 shrink-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={participationShares}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={52}
                            outerRadius={76}
                            paddingAngle={2}
                          >
                            {participationShares.map((entry, idx) => (
                              <Cell key={idx} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className="text-2xl font-extrabold text-[#111c14]">
                          {data.totalRegistered}
                        </span>
                        <span className="text-[10px] font-semibold text-[#6c776e]">
                          Total Regs
                        </span>
                      </div>
                    </div>

                    <div className="flex-1 w-full space-y-2.5 overflow-y-auto max-h-44">
                      {participationShares.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs gap-2">
                          <span className="flex items-center gap-2 min-w-0">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                            <span className="font-semibold text-[#2a3b2e] truncate">{item.name}</span>
                          </span>
                          <span className="font-extrabold text-[#111c14] shrink-0">{item.percent}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="bg-white border border-[#ebe9e1] rounded-2xl p-6 shadow-[0_2px_12px_rgba(11,33,19,0.04)]">
                <h3 className="text-base font-extrabold text-[#111c14] mb-4">
                  🏆 Event Performance
                </h3>
                {enrichedTrends.length === 0 ? (
                  <p className="text-xs text-gray-500">No events to display.</p>
                ) : (
                  <div className="space-y-2.5">
                    {enrichedTrends.map((ev) => {
                      const catTheme = getCategoryTheme(ev.category);
                      return (
                        <button
                          key={ev._id}
                          type="button"
                          onClick={() => setSelectedEventId(ev._id)}
                          className="w-full text-left flex items-center justify-between gap-2 p-2.5 rounded-xl hover:bg-[#f7f6f1] transition-colors"
                        >
                          <div className="min-w-0 flex items-center gap-2">
                            <span className="text-xs font-bold text-[#111c14] truncate max-w-[110px]">
                              {ev.fullTitle}
                            </span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${catTheme.tagBg}`}>
                              {ev.category}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 text-xs">
                            <span className="font-semibold text-[#536056]">
                              {ev.registrations}/{ev.capacity}
                            </span>
                            <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[#e6f5d5] text-[#286313]">
                              {ev.fillRate}%
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="bg-white border border-[#ebe9e1] rounded-2xl p-6 shadow-[0_2px_12px_rgba(11,33,19,0.04)]">
                <h3 className="text-base font-extrabold text-[#111c14] mb-4">
                  📈 Event Fill Rate (%)
                </h3>
                <div className="h-[200px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={enrichedTrends} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                      <defs>
                        <linearGradient id="fillTrendGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#64c238" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#64c238" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#efede6" />
                      <XAxis dataKey="fullTitle" tick={{ fontSize: 10, fill: '#6c776e' }} axisLine={false} tickLine={false} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#6c776e' }} axisLine={false} tickLine={false} />
                      <Tooltip />
                      <Area type="monotone" dataKey="fillRate" stroke="#2e7d22" strokeWidth={2.5} fill="url(#fillTrendGrad)" name="Fill Rate %" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white border border-[#ebe9e1] rounded-2xl p-6 shadow-[0_2px_12px_rgba(11,33,19,0.04)] flex flex-col justify-between">
                <div>
                  <h3 className="text-base font-extrabold text-[#111c14] mb-4">
                    🔥 Most Popular Event
                  </h3>
                  {popularEventObj ? (
                    <div className="flex items-center gap-3.5 p-3 rounded-xl bg-[#f7f8f3] border border-[#ebe9e1] mb-5">
                      <EventThumbnail event={popularEventObj} className="w-16 h-14 rounded-xl" />
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-[#111c14] truncate">
                          {data.popularEvent}
                        </p>
                        <p className="text-xs text-[#59655c] mt-0.5">
                          👥 {popularEventObj.registrations} Registrations
                        </p>
                        <p className="text-xs font-bold text-[#286313] mt-0.5">
                          ☆ {popularEventObj.fillRate}% Fill Rate
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm font-bold text-[#111c14] mb-5">{data.popularEvent}</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="w-full bg-[#0b2113] hover:bg-[#143520] text-white px-5 py-3 rounded-xl text-xs font-bold shadow-sm transition-colors flex items-center justify-center gap-2"
                >
                  <IconDownload className="w-4 h-4 text-[#a8e86b]" />
                  <span>Export PDF Report</span>
                </button>
              </div>
            </div>
          </div>
        ) : eventAnalytics ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-white border border-[#ebe9e1] rounded-2xl p-5 shadow-sm">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">
                  Event Status
                </p>
                <p className="text-2xl font-extrabold text-[#111c14] uppercase">
                  {eventAnalytics.status}
                </p>
              </div>
              <div className="bg-white border border-[#ebe9e1] rounded-2xl p-5 shadow-sm">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">
                  Registrations
                </p>
                <p className="text-2xl font-extrabold text-[#111c14]">
                  {eventAnalytics.totalRegistrations}{' '}
                  <span className="text-xs text-gray-400">/ {eventAnalytics.capacity}</span>
                </p>
              </div>
              <div className="bg-white border border-[#ebe9e1] rounded-2xl p-5 shadow-sm">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">
                  Total Attendance
                </p>
                <p className="text-2xl font-extrabold text-[#111c14]">
                  {eventAnalytics.totalCheckedIn}
                </p>
              </div>
              <div className="bg-[#0b2113] rounded-2xl p-5 shadow-sm text-white">
                <p className="text-xs font-bold text-[#a5bcae] uppercase tracking-wider mb-1">
                  Turnout Rate
                </p>
                <p className="text-2xl font-extrabold">{eventAnalytics.turnoutRate}%</p>
              </div>
            </div>

            <div className="bg-white border border-[#ebe9e1] rounded-2xl p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <h2 className="text-lg font-extrabold text-[#111c14]">
                  {eventAnalytics.eventTitle} — Checked-In Attendees
                </h2>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl bg-[#0b2113] text-white text-xs font-bold"
                >
                  Export PDF Report
                </button>
              </div>

              {eventAnalytics.teamsPresent.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#286313] bg-[#edf6df] px-3 py-1.5 rounded-lg inline-block mb-3">
                    Teams Present ({eventAnalytics.teamsPresent.length})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {eventAnalytics.teamsPresent.map((t, idx) => (
                      <div key={idx} className="border border-[#d8e9c1] bg-[#f7faf2] rounded-xl p-4">
                        <div className="flex justify-between mb-2">
                          <span className="font-extrabold text-sm text-[#111c14]">{t.teamName}</span>
                          <span className="text-[11px] bg-[#0b2113] text-white px-2 py-0.5 rounded font-bold">
                            Size: {t.teamSize}
                          </span>
                        </div>
                        <ul className="text-xs text-[#59655c] space-y-1">
                          {t.members?.map((m, i) => (
                            <li key={i}>
                              • {m.name}{' '}
                              <span className="text-gray-400">
                                ({m.branch} - {m.rollNumber})
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {eventAnalytics.solosPresent.length > 0 && (
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#286313] bg-[#edf6df] px-3 py-1.5 rounded-lg inline-block mb-3">
                    Solo Attendees ({eventAnalytics.solosPresent.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                    {eventAnalytics.solosPresent.map((s, idx) => (
                      <div key={idx} className="border border-[#ebe9e1] rounded-xl p-3.5 bg-[#faf9f5]">
                        <p className="font-bold text-sm text-[#111c14]">{s.studentName}</p>
                        <p className="text-xs text-gray-500 truncate">{s.email}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {eventAnalytics.teamsPresent.length === 0 &&
                eventAnalytics.solosPresent.length === 0 && (
                  <p className="text-center text-sm text-gray-500 py-8">
                    No attendees have been checked in yet for this event.
                  </p>
                )}
            </div>
          </div>
        ) : (
          <div className="p-10 text-center text-sm text-gray-500">Loading Event Details...</div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AnalyticsDashboard;
