import React, { useEffect, useState, useMemo } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import HeroBanner from '../components/HeroBanner';
import EventThumbnail, { getCategoryTheme } from '../components/EventThumbnail';
import {
  IconCalendar,
  IconMapPin,
  IconParticipants,
  IconSearch,
} from '../components/Icons';
import { Tilt3DCard } from '../components/Interactive3D';

const Events = () => {
  const { user } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All Events');
  const [statusFilter, setStatusFilter] = useState('upcoming');
  const [searchTerm, setSearchTerm] = useState('');
  const [detailEvent, setDetailEvent] = useState(null);
  const [favoriteIds, setFavoriteIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('evanger_favorite_events') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/events');
        setEvents(res.data.data || []);
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    };
    fetchEvents();
  }, []);

  const handleRegister = (eventId) => {
    navigate(`/events/${eventId}/register`);
  };

  const toggleFavorite = (eventId) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(eventId)
        ? prev.filter((id) => id !== eventId)
        : [...prev, eventId];
      localStorage.setItem('evanger_favorite_events', JSON.stringify(next));
      return next;
    });
  };

  const categories = useMemo(
    () => ['All Events', ...Array.from(new Set(events.map((e) => e.category).filter(Boolean)))],
    [events]
  );

  const filteredEvents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return events.filter((ev) => {
      if (selectedCategory !== 'All Events' && ev.category !== selectedCategory) return false;
      if (q) {
        const hay = `${ev.title || ''} ${ev.venue || ''} ${ev.category || ''} ${ev.description || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (statusFilter === 'open') {
        return ev.isRegistrationPublished && !ev.isRegistrationClosed && ev.status !== 'ended';
      }
      if (statusFilter === 'favorites') {
        return favoriteIds.includes(ev._id);
      }
      if (statusFilter === 'upcoming') {
        return ev.status !== 'ended';
      }
      return true;
    });
  }, [events, selectedCategory, statusFilter, favoriteIds, searchTerm]);

  return (
    <DashboardLayout>
      <div className="max-w-[1380px] mx-auto">
        <HeroBanner
          icon={<IconCalendar className="w-6 h-6" />}
          titlePrefix="Upcoming"
          titleHighlight="Events"
          subtitle="Discover and register for amazing experiences happening in your college."
        />

        {/* Category Pills + Status Select */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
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

          <div className="flex items-center gap-2 shrink-0">
            <div className="relative">
              <IconSearch className="w-3.5 h-3.5 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Filter events..."
                className="bg-white border border-[#e6e4db] rounded-full pl-9 pr-3.5 py-2 text-xs font-medium text-[#111c14] placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#a8e86b] transition-all w-40 sm:w-48"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-white border border-[#e6e4db] rounded-full px-4 py-2 text-xs font-bold text-[#111c14] focus:outline-none focus:ring-2 focus:ring-[#a8e86b] cursor-pointer"
            >
              <option value="upcoming">Upcoming</option>
              <option value="open">Registration Open</option>
              <option value="favorites">Saved ({favoriteIds.length})</option>
              <option value="all">All Events</option>
            </select>
          </div>
        </div>

        {/* Events Grid */}
        {loading ? (
          <div className="bg-white rounded-2xl border border-[#ebe9e1] p-12 text-center text-sm text-gray-500">
            Loading events...
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="text-center py-14 bg-white rounded-2xl border border-dashed border-[#d8d5ca]">
            <p className="text-gray-500 text-sm mb-3">No events match your current selection.</p>
            {(selectedCategory !== 'All Events' || statusFilter !== 'upcoming') && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All Events');
                  setStatusFilter('upcoming');
                }}
                className="text-xs font-bold text-[#286313] hover:underline"
              >
                Show all upcoming events
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredEvents.map((event, idx) => {
              const catTheme = getCategoryTheme(event.category);
              const registered = event.registeredCount || 0;
              const capacity = event.capacity || 0;
              const fillPct = capacity > 0 ? Math.min(100, Math.round((registered / capacity) * 100)) : 0;
              const isFav = favoriteIds.includes(event._id);

              return (
                <Tilt3DCard
                  key={event._id}
                  maxTilt={6}
                  scale={1.015}
                  className={`group bg-white border border-[#ebe9e1] rounded-2xl shadow-[0_4px_16px_rgba(11,33,19,0.05)] hover:shadow-[0_18px_36px_rgba(11,33,19,0.12)] transition-shadow duration-300 flex flex-col h-full overflow-hidden animate-ev-rise ev-stagger-${(idx % 6) + 1}`}
                >
                  {/* Card Cover Image */}
                  <div className="relative h-44 bg-[#0d2215] overflow-hidden">
                    <EventThumbnail event={event} className="w-full h-full rounded-none transition-transform duration-500 ease-out group-hover:scale-105" textSize="text-xl" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/20" />
                    <span
                      className={`absolute top-3.5 left-3.5 text-[10.5px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full shadow-sm ${catTheme.accent}`}
                    >
                      {event.category}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(event._id);
                      }}
                      className={`absolute top-3.5 right-3.5 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md transition-all duration-200 hover:scale-110 active:scale-90 z-30 ${
                        isFav
                          ? 'bg-[#a8e86b] text-[#0b2113] shadow-[0_0_12px_rgba(168,232,107,0.5)]'
                          : 'bg-black/40 text-white hover:bg-black/60'
                      }`}
                      title={isFav ? 'Remove from saved' : 'Save event'}
                    >
                      {isFav ? '♥' : '♡'}
                    </button>
                  </div>

                  {/* Body */}
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h2 className="text-lg font-extrabold text-[#111c14] line-clamp-1">
                        {event.title}
                      </h2>
                      <span className="shrink-0 text-xs font-semibold text-[#5a665d] flex items-center gap-1 mt-1">
                        <IconCalendar className="w-3.5 h-3.5 text-[#47a426]" />
                        {new Date(event.date).toLocaleDateString()}
                      </span>
                    </div>

                    <p className="text-xs text-[#6c776e] line-clamp-2 mb-4 flex-grow">
                      {event.description}
                    </p>

                    {/* Venue & Capacity Row */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-xs font-medium text-[#536056] flex items-center gap-1.5 truncate">
                        <IconMapPin className="w-3.5 h-3.5 text-[#47a426] shrink-0" />
                        <span className="truncate">{event.venue}</span>
                      </span>
                      <span className="shrink-0 text-[11.5px] font-bold px-2.5 py-1 rounded-lg bg-[#edf6df] text-[#1c4b14] flex items-center gap-1">
                        <IconParticipants className="w-3.5 h-3.5 text-[#3e8c22]" />
                        {registered.toLocaleString()} / {capacity.toLocaleString()}
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="flex items-center gap-3 mb-4">
                      <div className="flex-1 h-2 bg-[#eceae2] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#5db62c] to-[#9be259] transition-all duration-700 ease-out"
                          style={{ width: `${fillPct}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-bold text-[#2b3b2f] whitespace-nowrap">
                        {fillPct}% Filled
                      </span>
                    </div>

                    {/* Forum & Bus Links */}
                    <div className="grid grid-cols-2 gap-2.5 mb-3">
                      <Link
                        to={`/events/${event._id}/forum`}
                        className="bg-[#f6f5f0] hover:bg-[#eae8df] border border-[#e8e6dd] text-[#111c14] text-center px-3 py-2 rounded-xl text-xs font-bold transition-all active:scale-[0.97]"
                      >
                        💬 Q&A Forum
                      </Link>
                      <Link
                        to={`/events/${event._id}/bus`}
                        className="bg-[#f6f5f0] hover:bg-[#eae8df] border border-[#e8e6dd] text-[#111c14] text-center px-3 py-2 rounded-xl text-xs font-bold transition-all active:scale-[0.97]"
                      >
                        🚌 Track Bus
                      </Link>
                    </div>

                    {/* Primary CTA */}
                    {user?.role === 'student' ? (
                      event.status === 'ended' ? (
                        <button
                          type="button"
                          onClick={() => setDetailEvent(event)}
                          className="w-full bg-gray-200 hover:bg-gray-300 text-gray-700 px-4 py-3 rounded-xl text-xs font-bold transition-all active:scale-[0.98]"
                        >
                          Event Ended • View Details
                        </button>
                      ) : event.isRegistrationClosed ? (
                        <button
                          type="button"
                          onClick={() => setDetailEvent(event)}
                          className="w-full bg-red-50 hover:bg-red-100 text-red-600 px-4 py-3 rounded-xl text-xs font-bold border border-red-200 transition-all active:scale-[0.98]"
                        >
                          Registration Closed • View Details
                        </button>
                      ) : !event.isRegistrationPublished ? (
                        <button
                          type="button"
                          onClick={() => setDetailEvent(event)}
                          className="w-full bg-[#f0efe8] hover:bg-[#e5e3da] text-[#3a493e] px-4 py-3 rounded-xl text-xs font-bold transition-all active:scale-[0.98]"
                        >
                          Coming Soon • View Details →
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleRegister(event._id)}
                          className={`ev-shimmer-hover w-full text-white px-4 py-3 rounded-xl text-xs font-bold shadow-sm transition-all active:scale-[0.98] ${
                            registered >= capacity
                              ? 'bg-orange-500 hover:bg-orange-600'
                              : 'bg-[#0b2113] hover:bg-[#143520]'
                          }`}
                        >
                          {registered >= capacity ? 'Join Waitlist →' : 'Register Now →'}
                        </button>
                      )
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDetailEvent(event)}
                        className="ev-shimmer-hover w-full bg-[#0b2113] hover:bg-[#143520] text-white px-4 py-3 rounded-xl text-xs font-bold shadow-sm transition-all active:scale-[0.98]"
                      >
                        View Details →
                      </button>
                    )}
                  </div>
                </Tilt3DCard>
              );
            })}
          </div>
        )}
      </div>

      {/* Real Event Details Modal */}
      {detailEvent && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 animate-ev-backdrop">
          <div className="bg-white rounded-3xl border border-[#ebe9e1] max-w-lg w-full overflow-hidden shadow-2xl animate-ev-modal">
            <div className="relative h-48 bg-[#0b2113]">
              <EventThumbnail event={detailEvent} className="w-full h-full rounded-none" textSize="text-2xl" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
              <button
                type="button"
                onClick={() => setDetailEvent(null)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-black/50 text-white hover:bg-black/75 flex items-center justify-center text-sm"
              >
                ✕
              </button>
              <div className="absolute bottom-4 left-5 right-5 text-white">
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#a8e86b] text-[#0b2113]">
                  {detailEvent.category}
                </span>
                <h3 className="text-xl font-extrabold mt-2">{detailEvent.title}</h3>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-[#4a574d] leading-relaxed">{detailEvent.description}</p>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-[#f7f6f1] rounded-xl p-3">
                  <p className="text-[10px] font-bold uppercase text-gray-400">Date & Time</p>
                  <p className="font-bold text-[#111c14] mt-0.5">
                    {new Date(detailEvent.date).toLocaleDateString()} • {detailEvent.time}
                  </p>
                </div>
                <div className="bg-[#f7f6f1] rounded-xl p-3">
                  <p className="text-[10px] font-bold uppercase text-gray-400">Venue</p>
                  <p className="font-bold text-[#111c14] mt-0.5">{detailEvent.venue}</p>
                </div>
                <div className="bg-[#f7f6f1] rounded-xl p-3">
                  <p className="text-[10px] font-bold uppercase text-gray-400">Registrations</p>
                  <p className="font-bold text-[#111c14] mt-0.5">
                    {detailEvent.registeredCount || 0} / {detailEvent.capacity} seats
                  </p>
                </div>
                <div className="bg-[#f7f6f1] rounded-xl p-3">
                  <p className="text-[10px] font-bold uppercase text-gray-400">Organizer</p>
                  <p className="font-bold text-[#111c14] mt-0.5">
                    {detailEvent.organizer?.name || 'Campus Organizer'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDetailEvent(null)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100"
                >
                  Close
                </button>
                {user?.role !== 'student' ? (
                  <>
                    <Link
                      to={`/events/${detailEvent._id}/participants`}
                      className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#f1f8e7] text-[#1c4b14] hover:bg-[#e3f2ce]"
                    >
                      Participants
                    </Link>
                    <Link
                      to={`/events/${detailEvent._id}/operations`}
                      className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#0b2113] text-white hover:bg-[#143520]"
                    >
                      Event Operations →
                    </Link>
                  </>
                ) : (
                  detailEvent.isRegistrationPublished &&
                  !detailEvent.isRegistrationClosed &&
                  detailEvent.status !== 'ended' && (
                    <button
                      type="button"
                      onClick={() => handleRegister(detailEvent._id)}
                      className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#0b2113] text-white hover:bg-[#143520]"
                    >
                      {(detailEvent.registeredCount || 0) >= detailEvent.capacity
                        ? 'Join Waitlist →'
                        : 'Register Now →'}
                    </button>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default Events;
