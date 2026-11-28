import React, { useState, useEffect, useMemo } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';
import HeroBanner from '../components/HeroBanner';
import EventThumbnail, { getCategoryTheme } from '../components/EventThumbnail';
import {
  IconVolunteer,
  IconCheckCircle,
  IconClock,
  IconCalendar,
  IconSearch,
  IconFilter,
  IconDownload,
  IconParticipants,
} from '../components/Icons';

const Volunteers = () => {
  const { token, user } = useSelector((state) => state.auth);
  const [events, setEvents] = useState([]);
  const [allEventsCount, setAllEventsCount] = useState({ completed: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [showFilterMenu, setShowFilterMenu] = useState(false);

  useEffect(() => {
    const fetchEventsAndVolunteers = async () => {
      try {
        const authToken = token || localStorage.getItem('eventflow_token');
        const config = { headers: { Authorization: `Bearer ${authToken}` } };
        const endpoint =
          user?.role === 'admin'
            ? 'http://localhost:5000/api/events?status=all'
            : `http://localhost:5000/api/events?organizer=${user?._id || user?.id}`;

        const res = await axios.get(endpoint, config);
        const allFetched = res.data.data || [];
        const completed = allFetched.filter((e) => e.status === 'ended').length;
        setAllEventsCount({ completed, total: allFetched.length });

        const activeEvents = allFetched.filter(
          (e) => e.status === 'accepted' || e.status === 'completed' || e.status === 'ended'
        );

        const enriched = await Promise.all(
          activeEvents.map(async (ev) => {
            const [volsRes, scansRes] = await Promise.all([
              axios
                .get(`http://localhost:5000/api/volunteers/event/${ev._id}`, config)
                .catch(() => ({ data: { data: [] } })),
              axios
                .get(`http://localhost:5000/api/volunteers/event/${ev._id}/scans`, config)
                .catch(() => ({ data: { data: [] } })),
            ]);

            const volunteerList = volsRes.data.data || [];
            const scansList = scansRes.data.data || [];
            return {
              ...ev,
              volunteerCount: volunteerList.length,
              scanCount: scansList.length,
            };
          })
        );

        setEvents(enriched);
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    };

    if (user) {
      fetchEventsAndVolunteers();
    }
  }, [token, user]);

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(events.map((e) => e.category).filter(Boolean)))],
    [events]
  );

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      const matchesCat = categoryFilter === 'all' || ev.category === categoryFilter;
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        ev.title?.toLowerCase().includes(q) ||
        ev.category?.toLowerCase().includes(q) ||
        ev.venue?.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [events, categoryFilter, searchTerm]);

  const totalVolunteers = useMemo(
    () => events.reduce((sum, e) => sum + (e.volunteerCount || 0), 0),
    [events]
  );
  const staffedEvents = useMemo(
    () => events.filter((e) => (e.volunteerCount || 0) > 0).length,
    [events]
  );
  const totalScans = useMemo(
    () => events.reduce((sum, e) => sum + (e.scanCount || 0), 0),
    [events]
  );

  const handleExportCSV = () => {
    const headers = ['Event Title', 'Date', 'Venue', 'Category', 'Status', 'Volunteers Assigned', 'QR Scans'];
    const rows = filteredEvents.map((ev) => [
      `"${(ev.title || '').replace(/"/g, '""')}"`,
      new Date(ev.date).toLocaleDateString(),
      `"${(ev.venue || '').replace(/"/g, '""')}"`,
      ev.category || '',
      ev.status || '',
      ev.volunteerCount || 0,
      ev.scanCount || 0,
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `evanger-volunteers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardLayout>
      <div className="max-w-[1380px] mx-auto">
        <HeroBanner
          icon={<IconVolunteer className="w-6 h-6" />}
          titlePrefix="Volunteer"
          titleHighlight="Management"
          subtitle="Assign, track and manage volunteers across your events."
        />

        {/* 4 Real KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-2xl border border-[#ebe9e1] p-5 shadow-[0_2px_10px_rgba(11,33,19,0.03)] flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#edf6df] text-[#2c5c19] flex items-center justify-center">
                <IconParticipants className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-[#111c14] leading-none">{totalVolunteers}</p>
                <p className="text-xs font-medium text-[#68756b] mt-1">Total Volunteers</p>
              </div>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#e6f5d5] text-[#286313]">
              Assigned
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-[#ebe9e1] p-5 shadow-[0_2px_10px_rgba(11,33,19,0.03)] flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#edf6df] text-[#2c5c19] flex items-center justify-center">
                <IconCheckCircle className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-[#111c14] leading-none">{staffedEvents}</p>
                <p className="text-xs font-medium text-[#68756b] mt-1">Staffed Events</p>
              </div>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#e6f5d5] text-[#286313]">
              of {events.length}
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-[#ebe9e1] p-5 shadow-[0_2px_10px_rgba(11,33,19,0.03)] flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#edf6df] text-[#2c5c19] flex items-center justify-center">
                <IconClock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-[#111c14] leading-none">{totalScans}</p>
                <p className="text-xs font-medium text-[#68756b] mt-1">QR Scans Logged</p>
              </div>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-700">
              Live Logs
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-[#ebe9e1] p-5 shadow-[0_2px_10px_rgba(11,33,19,0.03)] flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#edf6df] text-[#2c5c19] flex items-center justify-center">
                <IconCalendar className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-[#111c14] leading-none">
                  {allEventsCount.completed}
                </p>
                <p className="text-xs font-medium text-[#68756b] mt-1">Completed Events</p>
              </div>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#e6f5d5] text-[#286313]">
              Total {allEventsCount.total}
            </span>
          </div>
        </div>

        {/* Volunteer Assignment Table Card */}
        <div className="bg-white rounded-2xl border border-[#ebe9e1] shadow-[0_2px_12px_rgba(11,33,19,0.04)] overflow-visible">
          <div className="p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-[#f0eee6]">
            <div>
              <h2 className="text-lg font-extrabold text-[#111c14]">Volunteer Assignment</h2>
              <p className="text-xs text-[#6c776e] mt-0.5">
                Manage volunteer teams and their assignments for each event.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <IconSearch className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search events..."
                  className="bg-[#faf9f5] border border-[#e5e3da] rounded-xl py-2 pl-9 pr-4 text-xs font-medium text-[#111c14] placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#a8e86b] w-56"
                />
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowFilterMenu((v) => !v)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors ${
                    categoryFilter !== 'all'
                      ? 'bg-[#e6f5d5] border-[#a8e86b] text-[#1c4b14]'
                      : 'bg-white border-[#e5e3da] text-[#2a3b2e] hover:bg-[#f7f6f1]'
                  }`}
                >
                  <IconFilter className="w-3.5 h-3.5" />
                  <span>{categoryFilter === 'all' ? 'Filter' : categoryFilter}</span>
                </button>
                {showFilterMenu && (
                  <div className="absolute right-0 mt-2 w-44 bg-white rounded-xl border border-[#e5e3da] shadow-xl py-1.5 z-30">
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

              <button
                type="button"
                onClick={handleExportCSV}
                disabled={filteredEvents.length === 0}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0b2113] hover:bg-[#143520] text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-50"
              >
                <IconDownload className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center text-sm text-gray-500">Loading volunteer assignments...</div>
          ) : filteredEvents.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm text-gray-500">
                {events.length === 0
                  ? 'No accepted or completed events found yet.'
                  : 'No events match your current search or filter.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f9f8f4] border-b border-[#efede6] text-[10.5px] font-extrabold uppercase tracking-wider text-[#6f7b72]">
                    <th className="py-3.5 px-6">Event</th>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Volunteers</th>
                    <th className="py-3.5 px-4">Registration Fill</th>
                    <th className="py-3.5 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f2f0e9] text-sm">
                  {filteredEvents.map((event) => {
                    const catTheme = getCategoryTheme(event.category);
                    const capPercent =
                      event.capacity > 0
                        ? Math.min(100, Math.round(((event.registeredCount || 0) / event.capacity) * 100))
                        : 0;

                    return (
                      <tr key={event._id} className="hover:bg-[#faf9f5] transition-colors">
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3.5">
                            <EventThumbnail event={event} className="w-16 h-11 rounded-xl" />
                            <div className="min-w-0">
                              <p className="font-bold text-[#111c14] truncate max-w-[210px]">
                                {event.title}
                              </p>
                              <p className="text-[11px] text-[#78837a] truncate max-w-[210px]">
                                {event.venue} • {event.scanCount} scans
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-xs font-medium text-[#536056] whitespace-nowrap">
                          {new Date(event.date).toLocaleDateString()}
                        </td>
                        <td className="py-4 px-4">
                          <span className={`text-[11px] font-bold px-3 py-1 rounded-full ${catTheme.tagBg}`}>
                            {event.category}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-xs font-bold text-[#111c14] whitespace-nowrap">
                          {event.volunteerCount} Assigned
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3 min-w-[150px]">
                            <div className="flex-1 h-2 bg-[#eceae2] rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#5db62c] to-[#9be259]"
                                style={{ width: `${capPercent}%` }}
                              />
                            </div>
                            <span className="text-xs font-bold text-[#111c14] w-9 text-right">
                              {capPercent}%
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <Link
                            to={`/events/${event._id}/operations`}
                            className="inline-flex items-center gap-2 bg-[#0b2113] hover:bg-[#143520] text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm transition-all"
                          >
                            <IconParticipants className="w-3.5 h-3.5 text-[#a8e86b]" />
                            <span>Manage Volunteers</span>
                            <span>→</span>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Volunteers;
