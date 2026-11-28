import React, { useState, useEffect, useMemo } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';
import HeroBanner from '../components/HeroBanner';
import EventThumbnail, { getCategoryTheme } from '../components/EventThumbnail';
import {
  IconParticipants,
  IconCalendar,
  IconSearch,
  IconFilter,
} from '../components/Icons';

const PAGE_SIZE = 6;

const ParticipantsHub = () => {
  const { token, user } = useSelector((state) => state.auth);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All Events');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('date');
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [starredIds, setStarredIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('evanger_starred_events') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const authToken = token || localStorage.getItem('eventflow_token');
        const config = { headers: { Authorization: `Bearer ${authToken}` } };
        const endpoint =
          user?.role === 'admin'
            ? 'http://localhost:5000/api/events?status=all'
            : `http://localhost:5000/api/events?organizer=${user?._id || user?.id}`;

        const res = await axios.get(endpoint, config);
        const activeEvents = (res.data.data || []).filter(
          (e) => e.status === 'accepted' || e.status === 'completed' || e.status === 'ended'
        );
        setEvents(activeEvents);
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    };

    if (user) {
      fetchEvents();
    }
  }, [token, user]);

  const toggleStar = (eventId) => {
    setStarredIds((prev) => {
      const next = prev.includes(eventId)
        ? prev.filter((id) => id !== eventId)
        : [...prev, eventId];
      localStorage.setItem('evanger_starred_events', JSON.stringify(next));
      return next;
    });
  };

  const categories = useMemo(
    () => ['All Events', ...Array.from(new Set(events.map((e) => e.category).filter(Boolean)))],
    [events]
  );

  const filteredEvents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = events.filter((ev) => {
      const matchesCat =
        selectedCategory === 'All Events' || ev.category === selectedCategory;
      const matchesQuery =
        !q ||
        ev.title?.toLowerCase().includes(q) ||
        ev.venue?.toLowerCase().includes(q) ||
        ev.category?.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });

    if (sortBy === 'registrations') {
      return [...list].sort((a, b) => (b.registeredCount || 0) - (a.registeredCount || 0));
    }
    if (sortBy === 'starred') {
      return [...list].sort(
        (a, b) => Number(starredIds.includes(b._id)) - Number(starredIds.includes(a._id))
      );
    }
    return [...list].sort((a, b) => new Date(a.date) - new Date(b.date));
  }, [events, selectedCategory, searchTerm, sortBy, starredIds]);

  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedEvents = filteredEvents.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, searchTerm, sortBy]);

  return (
    <DashboardLayout>
      <div className="max-w-[1380px] mx-auto">
        <HeroBanner
          icon={<IconParticipants className="w-6 h-6" />}
          titlePrefix="Select"
          titleHighlight="Event"
          subtitle="Choose an event to manage its registered participants and attendance."
        />

        {/* Filter Pills & Search Row */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${
                    active
                      ? 'bg-[#0b2113] text-white shadow-sm'
                      : 'bg-white border border-[#e6e4db] text-[#3c4a3f] hover:bg-[#f2f0e8]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative flex-1 sm:w-64">
              <IconSearch className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by event name..."
                className="w-full bg-white border border-[#e6e4db] rounded-full py-2 pl-9 pr-4 text-xs font-medium text-[#111c14] placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#a8e86b]"
              />
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowSortMenu((v) => !v)}
                className="w-9 h-9 rounded-full bg-white border border-[#e6e4db] hover:bg-[#f2f0e8] flex items-center justify-center text-[#2a3b2e]"
                title="Sort events"
              >
                <IconFilter className="w-4 h-4" />
              </button>
              {showSortMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl border border-[#e5e3da] shadow-xl py-1.5 z-30">
                  {[
                    { key: 'date', label: 'Sort by Date' },
                    { key: 'registrations', label: 'Most Registered' },
                    { key: 'starred', label: 'Starred First' },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        setSortBy(opt.key);
                        setShowSortMenu(false);
                      }}
                      className={`w-full text-left px-3.5 py-2 text-xs font-semibold hover:bg-[#f7f6f1] ${
                        sortBy === opt.key ? 'text-[#286313] bg-[#f1f8e9]' : 'text-[#263329]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Cards Grid */}
        {loading ? (
          <div className="bg-white rounded-2xl border border-[#ebe9e1] p-12 text-center text-sm text-gray-500">
            Loading events...
          </div>
        ) : paginatedEvents.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-[#d8d5ca] p-12 text-center">
            <p className="text-sm text-gray-500">No active events found matching your filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {paginatedEvents.map((event) => {
              const catTheme = getCategoryTheme(event.category);
              const registered = event.registeredCount || 0;
              const capacity = event.capacity || 0;
              const pct = capacity > 0 ? Math.min(100, Math.round((registered / capacity) * 100)) : 0;
              const isStarred = starredIds.includes(event._id);

              // Circular SVG progress ring math
              const radius = 16;
              const circumference = 2 * Math.PI * radius;
              const dashOffset = circumference - (pct / 100) * circumference;

              return (
                <div
                  key={event._id}
                  className="bg-white rounded-2xl border border-[#ebe9e1] shadow-[0_2px_12px_rgba(11,33,19,0.04)] hover:shadow-[0_10px_28px_rgba(11,33,19,0.09)] transition-all overflow-hidden flex flex-col"
                >
                  {/* Cover Image */}
                  <div className="relative h-44 bg-[#0d2215] overflow-hidden">
                    <EventThumbnail event={event} className="w-full h-full rounded-none" textSize="text-xl" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/20" />
                    <span
                      className={`absolute top-3.5 left-3.5 text-[10.5px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full shadow-sm ${catTheme.accent}`}
                    >
                      {event.category}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleStar(event._id)}
                      className={`absolute top-3.5 right-3.5 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md transition-colors ${
                        isStarred
                          ? 'bg-[#a8e86b] text-[#0b2113]'
                          : 'bg-black/40 text-white hover:bg-black/60'
                      }`}
                      title={isStarred ? 'Remove star' : 'Star event'}
                    >
                      {isStarred ? '★' : '☆'}
                    </button>
                  </div>

                  {/* Body */}
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-start justify-between gap-3 mb-1">
                      <h2 className="text-lg font-extrabold text-[#111c14] line-clamp-1">
                        {event.title}
                      </h2>
                      <span className="shrink-0 text-xs font-semibold text-[#5a665d] flex items-center gap-1 mt-1">
                        <IconCalendar className="w-3.5 h-3.5 text-[#47a426]" />
                        {new Date(event.date).toLocaleDateString()}
                      </span>
                    </div>

                    <p className="text-xs text-[#6d786f] line-clamp-1 mb-4">
                      {event.venue} • {event.description}
                    </p>

                    {/* Highlighted Registration Pill + Ring */}
                    <div className="flex items-center justify-between gap-3 mb-5 mt-auto">
                      <div className="flex-1 bg-[#f1f8e7] border border-[#dcecc6] rounded-xl px-3.5 py-2.5 flex items-center justify-between">
                        <span className="text-xs font-bold text-[#142a18] flex items-center gap-1.5">
                          <IconParticipants className="w-3.5 h-3.5 text-[#3e8c22]" />
                          {registered.toLocaleString()} Registered
                        </span>
                        <span className="text-xs font-semibold text-[#6a7a6c]">
                          / {capacity.toLocaleString()}
                        </span>
                      </div>

                      <div className="relative w-11 h-11 shrink-0 flex items-center justify-center">
                        <svg className="w-11 h-11 -rotate-90" viewBox="0 0 40 40">
                          <circle
                            cx="20"
                            cy="20"
                            r={radius}
                            fill="none"
                            stroke="#e7ece0"
                            strokeWidth="3.5"
                          />
                          <circle
                            cx="20"
                            cy="20"
                            r={radius}
                            fill="none"
                            stroke="#56b22f"
                            strokeWidth="3.5"
                            strokeLinecap="round"
                            strokeDasharray={circumference}
                            strokeDashoffset={dashOffset}
                          />
                        </svg>
                        <span className="absolute text-[10px] font-extrabold text-[#111c14]">
                          {pct}%
                        </span>
                      </div>
                    </div>

                    <Link
                      to={`/events/${event._id}/participants`}
                      className="w-full bg-[#0b2113] hover:bg-[#143520] text-white text-xs font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors shadow-sm"
                    >
                      <IconParticipants className="w-4 h-4 text-[#a8e86b]" />
                      <span>Manage Participants</span>
                      <span>→</span>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination Bar */}
        {!loading && filteredEvents.length > 0 && (
          <div className="mt-6 bg-white rounded-2xl border border-[#ebe9e1] px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-[#647066]">
            <span>
              Showing {(safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, filteredEvents.length)} of {filteredEvents.length} results
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="w-8 h-8 rounded-lg border border-[#e5e3da] bg-white hover:bg-[#f7f6f1] disabled:opacity-40 font-bold"
              >
                ‹
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  className={`w-8 h-8 rounded-lg font-bold text-xs ${
                    page === safePage
                      ? 'bg-[#0b2113] text-white'
                      : 'border border-[#e5e3da] bg-white hover:bg-[#f7f6f1] text-[#111c14]'
                  }`}
                >
                  {page}
                </button>
              ))}
              <button
                type="button"
                disabled={safePage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="w-8 h-8 rounded-lg border border-[#e5e3da] bg-white hover:bg-[#f7f6f1] disabled:opacity-40 font-bold"
              >
                ›
              </button>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ParticipantsHub;
