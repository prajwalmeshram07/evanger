import React, { useEffect, useState, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toggleDrawer, fetchNotifications, addRealtimeNotification } from '../store/notificationSlice';
import { logout } from '../store/authSlice';
import { io } from 'socket.io-client';
import { IconBell, IconSearch } from './Icons';
import ThemeToggle from './ThemeToggle';
import { API_BASE_URL } from '../utils/api';

const Navbar = ({ onToggleSidebar }) => {
  const { user } = useSelector((state) => state.auth);
  const { unreadCount } = useSelector((state) => state.notifications);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [allEvents, setAllEvents] = useState([]);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const searchInputRef = useRef(null);
  const searchBoxRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    if (user) {
      dispatch(fetchNotifications());

      const socket = io(API_BASE_URL || undefined);

      socket.on('connect', () => {
        socket.emit('join_user', user._id || user.id);
      });

      socket.on('new_notification', (data) => {
        dispatch(addRealtimeNotification(data));
      });

      return () => {
        socket.disconnect();
      };
    }
  }, [user, dispatch]);

  // Fetch real events for global search dropdown (skip for independent LOST_FOUND_ADMIN)
  useEffect(() => {
    const loadEventsForSearch = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/events?status=all');
        setAllEvents(res.data.data || []);
      } catch (err) {
        // ignore quietly
      }
    };
    if (user && user.role !== 'LOST_FOUND_ADMIN') loadEventsForSearch();
  }, [user]);

  // Cmd+K / Ctrl+K keyboard shortcut
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setProfileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Close popovers on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const quickPages =
    user?.role === 'LOST_FOUND_ADMIN'
      ? [
          { label: 'L&F Overview', path: '/lost-found-admin/overview' },
          { label: 'Found Items', path: '/lost-found-admin/found-items' },
          { label: 'Lost Reports', path: '/lost-found-admin/lost-reports' },
          { label: 'Verify Claim Token', path: '/lost-found-admin/verify-token' },
          { label: 'Pending Claims', path: '/lost-found-admin/pending-claims' },
          { label: 'L&F Analytics', path: '/lost-found-admin/analytics' },
        ]
      : [
          { label: 'Upcoming Events', path: '/events' },
          { label: 'Community Hub', path: '/community' },
          ...(user?.role === 'student' || user?.role === 'volunteer'
            ? [
                { label: 'My Registrations', path: '/my-registrations' },
                { label: 'My Teams', path: '/my-teams' },
                { label: 'My Transport', path: '/my-transport' },
                { label: 'Lost & Found', path: '/lost-found' },
                { label: 'Report Lost Item', path: '/lost-found/report' },
                { label: 'Certificates', path: '/certificates' },
              ]
            : [
                { label: 'Participants Hub', path: '/participants' },
                { label: 'Volunteer Management', path: '/volunteers' },
                { label: 'Transport Management', path: '/transport' },
                { label: 'Analytics Dashboard', path: '/analytics' },
                ...(user?.role === 'organizer'
                  ? [{ label: 'Upload Found Item', path: '/organizer/found-items' }]
                  : []),
                ...(user?.role === 'admin'
                  ? [{ label: 'Lost & Found Overview', path: '/admin/lost-found' }]
                  : []),
                { label: 'Create Event Proposal', path: '/create-event' },
              ]),
        ];

  const q = searchQuery.trim().toLowerCase();
  const matchedEvents = allEvents
    .filter((ev) => {
      if (!q) return true;
      return (
        ev.title?.toLowerCase().includes(q) ||
        ev.category?.toLowerCase().includes(q) ||
        ev.venue?.toLowerCase().includes(q)
      );
    })
    .slice(0, 5);

  const matchedPages = quickPages.filter((p) =>
    !q ? true : p.label.toLowerCase().includes(q)
  );

  const handleSelectEvent = (ev) => {
    setSearchOpen(false);
    setSearchQuery('');
    if (user?.role === 'student') {
      navigate('/events');
    } else {
      navigate(`/events/${ev._id}/operations`);
    }
  };

  return (
    <header className="bg-[#f7f6f1]/95 dark:bg-[#08160d]/95 backdrop-blur-md border-b border-[#e8e6dd] dark:border-[#182e20] h-[72px] flex items-center justify-between px-5 lg:px-8 shrink-0 relative z-30 transition-colors duration-300">
      <div className="flex items-center gap-3 flex-1 max-w-xl" ref={searchBoxRef}>
        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            className="lg:hidden p-2 rounded-xl bg-white border border-[#e6e4db] text-[#0b2113]"
            aria-label="Toggle Menu"
          >
            ☰
          </button>
        )}

        <div className="relative flex-1">
          <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-gray-400 pointer-events-none">
            <IconSearch className="w-4 h-4" />
          </span>
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Search events, participants, teams..."
            className="w-full bg-white border border-[#e7e5dc] rounded-full py-2.5 pl-10 pr-14 text-sm text-[#111c14] placeholder:text-gray-400 shadow-[0_1px_3px_rgba(0,0,0,0.03)] focus:outline-none focus:ring-2 focus:ring-[#7bc949]/50 focus:border-[#7bc949] transition-all"
          />
          <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 text-[11px] font-semibold text-gray-500 bg-[#f3f2ec] border border-[#e3e1d8] rounded-md absolute right-3 top-1/2 -translate-y-1/2">
            ⌘K
          </kbd>

          {/* Search Command Dropdown */}
          {searchOpen && (
            <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl border border-[#e6e4db] shadow-xl overflow-hidden z-50 animate-ev-dropdown">
              <div className="p-2 max-h-80 overflow-y-auto">
                <p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Real Events ({matchedEvents.length})
                </p>
                {matchedEvents.length === 0 ? (
                  <p className="px-3 py-2 text-xs text-gray-500">No matching events found.</p>
                ) : (
                  matchedEvents.map((ev) => (
                    <button
                      key={ev._id}
                      type="button"
                      onClick={() => handleSelectEvent(ev)}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#f4f7ef] flex items-center justify-between transition-colors"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#111c14]">{ev.title}</p>
                        <p className="text-xs text-gray-500">
                          {ev.category} • {ev.venue}
                        </p>
                      </div>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#e6f5d5] text-[#2a5c14] capitalize">
                        {ev.status}
                      </span>
                    </button>
                  ))
                )}

                {matchedPages.length > 0 && (
                  <>
                    <div className="my-1.5 border-t border-gray-100" />
                    <p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      Quick Navigation
                    </p>
                    {matchedPages.map((p) => (
                      <button
                        key={p.path}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          setSearchQuery('');
                          navigate(p.path);
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#f4f7ef] text-sm font-medium text-[#111c14] flex items-center justify-between"
                      >
                        <span>{p.label}</span>
                        <span className="text-xs text-gray-400">→</span>
                      </button>
                    ))}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Side Controls */}
      <div className="flex items-center ml-4 gap-3 sm:gap-4">
        <ThemeToggle compact />

        <button
          type="button"
          onClick={() => dispatch(toggleDrawer())}
          className="relative w-10 h-10 rounded-full bg-white dark:bg-[#0e2115] border border-[#e7e5dc] dark:border-[#21422d] text-[#1f3325] dark:text-[#d9e7dd] hover:bg-[#f0efe8] dark:hover:bg-[#14301f] hover:scale-105 active:scale-95 flex items-center justify-center transition-all duration-200 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
          title="Notifications"
        >
          <IconBell className="w-[18px] h-[18px]" />
          {unreadCount > 0 ? (
            <span className="absolute -top-1 -right-1 bg-[#43a929] text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center border-2 border-white animate-ev-pulse-glow">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          ) : (
            <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-[#7ed946]" />
          )}
        </button>

        <div className="relative pl-4 border-l border-[#e3e1d8]" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileMenuOpen((v) => !v)}
            className="flex items-center gap-3 text-left rounded-full py-1 pr-2 hover:bg-white/80 active:scale-[0.98] transition-all duration-200"
          >
            <div className="text-right hidden sm:block">
              <p className="text-sm font-bold text-[#111c14] leading-tight">{user?.name || 'User'}</p>
              <p className="text-xs text-[#6a776d] capitalize leading-tight mt-0.5">{user?.role}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#23522b] to-[#0b2113] border-2 border-[#a8e86b] flex items-center justify-center text-white font-bold text-sm shadow-sm transition-transform duration-200 hover:scale-105">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <svg className={`w-4 h-4 text-gray-500 hidden sm:block transition-transform duration-200 ${profileMenuOpen ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {profileMenuOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl border border-[#e7e5dc] shadow-xl py-2 z-50 animate-ev-dropdown">
              <div className="px-4 py-2.5 border-b border-gray-100">
                <p className="text-sm font-bold text-[#111c14] truncate">{user?.name}</p>
                <p className="text-xs text-gray-500 truncate">{user?.email}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  navigate(
                    user?.role === 'LOST_FOUND_ADMIN'
                      ? '/lost-found-admin/overview'
                      : user?.role === 'student' || user?.role === 'volunteer'
                      ? '/dashboard/student'
                      : `/dashboard/${user?.role}`
                  );
                }}
                className="w-full text-left px-4 py-2 text-sm text-[#111c14] hover:bg-[#f7f6f1]"
              >
                Dashboard
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  window.dispatchEvent(new CustomEvent('evanger:open-settings'));
                }}
                className="w-full text-left px-4 py-2 text-sm text-[#111c14] hover:bg-[#f7f6f1]"
              >
                Account Details
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  navigate('/notifications');
                }}
                className="w-full text-left px-4 py-2 text-sm text-[#111c14] hover:bg-[#f7f6f1]"
              >
                All Notifications
              </button>
              <div className="my-1 border-t border-gray-100" />
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  dispatch(logout());
                }}
                className="w-full text-left px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
