import React, { useEffect, useState, useMemo } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import axios from 'axios';
import HeroBanner from '../components/HeroBanner';
import EventThumbnail from '../components/EventThumbnail';
import { IconTicket, IconCalendar, IconMapPin } from '../components/Icons';

const MyRegistrations = () => {
  const { token, user } = useSelector((state) => state.auth);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterTab, setFilterTab] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [starredIds, setStarredIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('evanger_starred_regs') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const fetchRegistrations = async () => {
      try {
        const config = {
          headers: {
            Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}`,
          },
        };
        const res = await axios.get('http://localhost:5000/api/registrations/me', config);
        setRegistrations((res.data.data || []).filter((r) => r.event));
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    };
    if (user) fetchRegistrations();
  }, [token, user]);

  const handleCancel = async (id) => {
    if (window.confirm('Are you sure you want to cancel this registration?')) {
      try {
        const config = {
          headers: {
            Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}`,
          },
        };
        await axios.delete(`http://localhost:5000/api/registrations/${id}/cancel`, config);
        setRegistrations((prev) => prev.filter((r) => r._id !== id));
      } catch (err) {
        console.error(err);
        alert('Error cancelling registration');
      }
    }
  };

  const toggleStar = (id) => {
    setStarredIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem('evanger_starred_regs', JSON.stringify(next));
      return next;
    });
  };

  const isUpcoming = (reg) =>
    new Date(reg.event?.date) > new Date() && reg.event?.status !== 'ended';

  const upcomingCount = useMemo(
    () => registrations.filter((r) => isUpcoming(r)).length,
    [registrations]
  );
  const pastCount = useMemo(
    () => registrations.filter((r) => !isUpcoming(r)).length,
    [registrations]
  );

  const displayed = useMemo(() => {
    let list = registrations;
    if (filterTab === 'upcoming') list = registrations.filter((r) => isUpcoming(r));
    else if (filterTab === 'past') list = registrations.filter((r) => !isUpcoming(r));

    return [...list].sort((a, b) => {
      if (sortBy === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
      if (sortBy === 'name') return (a.event?.title || '').localeCompare(b.event?.title || '');
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [registrations, filterTab, sortBy]);

  return (
    <DashboardLayout>
      <div className="max-w-[1380px] mx-auto">
        <HeroBanner
          icon={<IconTicket className="w-6 h-6" />}
          titlePrefix="My"
          titleHighlight="Registrations"
          subtitle="View, manage and track all your event registrations and tickets."
        />

        {/* Filter & Sort Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { key: 'all', label: `All Registrations (${registrations.length})` },
              { key: 'upcoming', label: `Upcoming (${upcomingCount})` },
              { key: 'past', label: `Past (${pastCount})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilterTab(tab.key)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${
                  filterTab === tab.key
                    ? 'bg-[#0b2113] text-white shadow-sm'
                    : 'bg-white border border-[#e6e4db] text-[#3c4a3f] hover:bg-[#f2f0e8]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="bg-white border border-[#e6e4db] rounded-full px-4 py-2 text-xs font-bold text-[#111c14] focus:outline-none focus:ring-2 focus:ring-[#a8e86b] self-start sm:self-auto"
          >
            <option value="newest">Sort by: Newest</option>
            <option value="oldest">Sort by: Oldest</option>
            <option value="name">Sort by: Event Name</option>
          </select>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-[#ebe9e1] p-12 text-center text-sm text-gray-500">
            Loading your tickets...
          </div>
        ) : displayed.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-[#d8d5ca]">
            <div className="w-14 h-14 rounded-2xl bg-[#edf6df] text-[#286313] flex items-center justify-center mx-auto mb-4">
              <IconTicket className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-extrabold text-[#111c14] mb-1">No Tickets Found</h2>
            <p className="text-xs text-gray-500 mb-6">
              {registrations.length === 0
                ? "You haven't registered for any events yet."
                : 'No registrations match this filter.'}
            </p>
            <Link
              to="/events"
              className="inline-block bg-[#0b2113] text-white px-5 py-2.5 rounded-xl text-xs font-bold shadow-sm"
            >
              Browse Events →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {displayed.map((reg) => {
              const upcoming = isUpcoming(reg);
              const isStarred = starredIds.includes(reg._id);
              return (
                <div
                  key={reg._id}
                  className="bg-white border border-[#ebe9e1] rounded-2xl shadow-[0_2px_12px_rgba(11,33,19,0.04)] hover:shadow-md transition-all flex flex-col overflow-hidden"
                >
                  <div className="relative h-40 bg-[#0d2215]">
                    <EventThumbnail
                      event={reg.event}
                      className="w-full h-full rounded-none"
                      textSize="text-xl"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/20" />
                    <span
                      className={`absolute top-3 left-3 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                        upcoming
                          ? 'bg-[#a8e86b] text-[#0b2113]'
                          : 'bg-[#ebe9e1] text-[#3a493e]'
                      }`}
                    >
                      {upcoming ? 'UPCOMING' : 'PAST'}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleStar(reg._id)}
                      className={`absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md transition-colors ${
                        isStarred
                          ? 'bg-[#a8e86b] text-[#0b2113]'
                          : 'bg-black/40 text-white hover:bg-black/60'
                      }`}
                    >
                      {isStarred ? '★' : '☆'}
                    </button>
                  </div>

                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <h3 className="text-base font-extrabold text-[#111c14] line-clamp-1">
                        {reg.event.title}
                      </h3>
                      <span className="shrink-0 text-[11px] font-mono font-bold text-[#6c776e]">
                        {reg.ticketNumber}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5d6960] mb-5">
                      <span className="flex items-center gap-1">
                        <IconCalendar className="w-3.5 h-3.5 text-[#47a426]" />
                        {new Date(reg.event.date).toLocaleDateString()}
                      </span>
                      <span className="flex items-center gap-1 truncate">
                        <IconMapPin className="w-3.5 h-3.5 text-[#47a426]" />
                        {reg.event.venue}
                      </span>
                    </div>

                    <div className="pt-4 border-t border-[#f0eee6] mt-auto flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleCancel(reg._id)}
                        className="text-xs font-bold text-red-500 hover:text-red-700 flex items-center gap-1"
                      >
                        <span>✕</span> Cancel Ticket
                      </button>
                      <Link
                        to={`/events/${reg.event._id}/success`}
                        state={{ registration: reg, event: reg.event }}
                        className="px-4 py-2 rounded-xl border border-[#e5e3da] bg-white hover:bg-[#0b2113] hover:text-white text-xs font-bold text-[#111c14] transition-colors"
                      >
                        View Ticket →
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default MyRegistrations;
