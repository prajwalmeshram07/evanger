import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import axios from 'axios';
import { logout } from '../store/authSlice';
import EvangerLogo from './EvangerLogo';
import {
  IconHome,
  IconCalendar,
  IconCommunity,
  IconParticipants,
  IconVolunteer,
  IconAnalytics,
  IconTicket,
  IconAward,
  IconSettings,
  IconLogout,
  IconBus,
  IconLostFound,
  IconSparkles,
  IconClock,
  IconQR,
  IconCheckCircle,
  IconXCircle,
  IconShield,
} from './Icons';

const Sidebar = ({ mobileOpen = false, onClose }) => {
  const location = useLocation();
  const dispatch = useDispatch();
  const { user, token } = useSelector((state) => state.auth);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileData, setProfileData] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [desktopHovered, setDesktopHovered] = useState(false);
  const closeTimerRef = React.useRef(null);

  const handleMouseEnter = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setDesktopHovered(true);
  };

  const handleMouseLeave = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setDesktopHovered(false);
    }, 140);
  };

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  const onLogout = () => {
    dispatch(logout());
  };

  const openProfileModal = async () => {
    setSettingsOpen(true);
    setLoadingProfile(true);
    try {
      const authToken = token || localStorage.getItem('eventflow_token');
      const res = await axios.get('http://localhost:5000/api/auth/me', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      setProfileData(res.data.data);
    } catch (err) {
      setProfileData(user);
    }
    setLoadingProfile(false);
  };

  useEffect(() => {
    const handleOpenSettings = () => openProfileModal();
    window.addEventListener('evanger:open-settings', handleOpenSettings);
    return () => window.removeEventListener('evanger:open-settings', handleOpenSettings);
  }, [token, user]);

  // Detect student volunteer sub-route context (e.g. /volunteer/events/:id, /events/:eventId/scanner, /events/:eventId/participants)
  const volunteerMatch = location.pathname.match(/^\/volunteer\/events\/([^/]+)/);
  const eventScopeMatch = location.pathname.match(/^\/events\/([^/]+)\/(scanner|participants)/);
  const activeVolunteerEventId =
    user?.role === 'student'
      ? volunteerMatch?.[1] || eventScopeMatch?.[1] || null
      : null;

  const isLFAdmin = user?.role === 'LOST_FOUND_ADMIN';
  const isStudentOrVol = user?.role === 'student' || user?.role === 'volunteer';

  const dashboardPath = isLFAdmin
    ? '/lost-found-admin/overview'
    : isStudentOrVol
    ? '/dashboard/student'
    : `/dashboard/${user?.role || 'organizer'}`;

  const menuItems = isLFAdmin
    ? [
        { name: 'Overview', icon: IconHome, path: '/lost-found-admin/overview' },
        { name: 'Found Items', icon: IconLostFound, path: '/lost-found-admin/found-items' },
        { name: 'Lost Reports', icon: IconTicket, path: '/lost-found-admin/lost-reports' },
        { name: 'AI Matches', icon: IconSparkles, path: '/lost-found-admin/ai-matches' },
        { name: 'Pending Claims', icon: IconClock, path: '/lost-found-admin/pending-claims' },
        { name: 'Verify Token', icon: IconQR, path: '/lost-found-admin/verify-token' },
        { name: 'Completed Handover', icon: IconCheckCircle, path: '/lost-found-admin/completed' },
        { name: 'Rejected Claims', icon: IconXCircle, path: '/lost-found-admin/rejected' },
        { name: 'Analytics', icon: IconAnalytics, path: '/lost-found-admin/analytics' },
        { name: 'Profile', icon: IconShield, path: '/lost-found-admin/profile' },
      ]
    : [
        {
          name: isStudentOrVol ? 'Home' : 'Dashboard',
          icon: IconHome,
          path: dashboardPath,
          matchPrefix: '/dashboard',
        },
        { name: 'Events', icon: IconCalendar, path: '/events' },
        { name: 'Community', icon: IconCommunity, path: '/community' },
        ...(isStudentOrVol
          ? [
              { name: 'My Registrations', icon: IconTicket, path: '/my-registrations' },
              { name: 'My Teams', icon: IconParticipants, path: '/my-teams' },
              { name: 'My Transport', icon: IconBus, path: '/my-transport' },
              { name: 'Lost & Found', icon: IconLostFound, path: '/lost-found', matchPrefix: '/lost-found' },
              { name: 'Certificates', icon: IconAward, path: '/certificates' },
            ]
          : [
              { name: 'Participants', icon: IconParticipants, path: '/participants' },
              { name: 'Volunteers', icon: IconVolunteer, path: '/volunteers' },
              { name: 'Transport', icon: IconBus, path: '/transport', matchPrefix: '/transport' },
              { name: 'Analytics', icon: IconAnalytics, path: '/analytics' },
              ...(user?.role === 'organizer'
                ? [{ name: 'Found Items', icon: IconLostFound, path: '/organizer/found-items' }]
                : []),
              ...(user?.role === 'admin'
                ? [{ name: 'Lost & Found', icon: IconLostFound, path: '/admin/lost-found', matchPrefix: '/admin/lost-found' }]
                : []),
            ]),
      ];

  const isRouteActive = (item) => {
    if (activeVolunteerEventId && item.path === '/events') return false;
    if (location.pathname === item.path) return true;
    if (item.matchPrefix && location.pathname.startsWith(item.matchPrefix)) return true;
    if (item.path === '/participants' && location.pathname.includes('/participants')) return true;
    if (item.path === '/volunteers' && location.pathname.includes('/operations')) return true;
    if (item.path === '/transport' && location.pathname.includes('/transport')) return true;
    return false;
  };

  const isVisible = mobileOpen || desktopHovered;

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden animate-ev-backdrop"
          onClick={onClose}
        />
      )}

      {/* Subtle backdrop dim on desktop hover */}
      <div
        aria-hidden="true"
        className={`hidden lg:block fixed inset-0 bg-black/15 backdrop-blur-[1px] z-40 pointer-events-none transition-opacity duration-300 ${
          desktopHovered ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Left-edge invisible hover trigger zone + sleek handle tab */}
      <div
        onMouseEnter={handleMouseEnter}
        className={`hidden lg:flex fixed inset-y-0 left-0 z-40 w-4 items-center transition-opacity duration-300 ${
          isVisible ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
        aria-label="Hover left edge to open sidebar"
      >
        <div className="ml-0.5 w-3.5 h-20 rounded-r-xl bg-[#092012]/90 border border-l-0 border-[#a8e86b]/45 shadow-[4px_0_16px_rgba(11,33,19,0.2)] flex flex-col items-center justify-center gap-1 cursor-pointer transition-all duration-200 hover:w-4.5 hover:bg-[#0b2113]">
          <span className="w-1 h-1 rounded-full bg-[#a8e86b]" />
          <span className="w-1 h-3 rounded-full bg-[#a8e86b]/85" />
          <span className="w-1 h-1 rounded-full bg-[#a8e86b]" />
        </div>
      </div>

      <aside
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className={`fixed inset-y-0 left-0 z-50 w-64 shrink-0 text-white flex flex-col h-full overflow-hidden transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isVisible
            ? 'translate-x-0 shadow-[14px_0_40px_rgba(6,19,11,0.38)]'
            : '-translate-x-full'
        }`}
        style={{
          background: 'linear-gradient(180deg, #092012 0%, #07190e 65%, #06130b 100%)',
        }}
      >
        <div
          className="pointer-events-none absolute -bottom-16 -left-16 w-72 h-72 rounded-full opacity-30 blur-3xl"
          style={{ background: 'radial-gradient(circle, #5bc236 0%, transparent 70%)' }}
        />

        {/* Consistent Brand Logo */}
        <div className="px-6 pt-6 pb-5 relative z-10">
          <Link to={dashboardPath} onClick={onClose} className="inline-block">
            <EvangerLogo
              subtitle={isLFAdmin ? 'LOST & FOUND ADMIN' : 'EVENT MANAGEMENT'}
              theme="dark"
              size="md"
            />
          </Link>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3.5 space-y-1.5 mt-2 relative z-10 overflow-y-auto">
          {menuItems.map((item) => {
            const active = isRouteActive(item);
            const IconComp = item.icon;
            return (
              <Link
                key={item.name}
                to={item.path}
                onClick={onClose}
                className={`group flex items-center gap-3 px-4 py-2.5 text-[13.5px] rounded-xl transition-all duration-200 active:scale-[0.98] ${
                  active
                    ? 'bg-gradient-to-r from-[#b4ea79] to-[#d5f3a6] text-[#092012] font-bold shadow-[0_6px_16px_rgba(168,232,107,0.3)]'
                    : 'text-[#c2d1c6] hover:bg-white/10 hover:text-white hover:translate-x-1 font-medium'
                }`}
              >
                <IconComp className={`w-[18px] h-[18px] shrink-0 transition-transform duration-200 group-hover:scale-110 ${active ? 'text-[#092012]' : 'text-[#9ab4a2]'}`} />
                <span>{item.name}</span>
              </Link>
            );
          })}

          {/* Contextual Volunteer Duty Sub-Menu for Students */}
          {activeVolunteerEventId && (
            <div className="pt-1.5">
              <div className="flex items-center gap-3 px-4 py-2.5 text-[13.5px] rounded-xl bg-gradient-to-r from-[#b4ea79] to-[#d5f3a6] text-[#092012] font-bold shadow-[0_4px_14px_rgba(168,232,107,0.28)]">
                <IconVolunteer className="w-[18px] h-[18px] shrink-0 text-[#092012]" />
                <span>Volunteer Duty</span>
              </div>
              <div className="mt-1.5 ml-2 pl-3 border-l border-white/15 space-y-1">
                <Link
                  to={`/volunteer/events/${activeVolunteerEventId}`}
                  onClick={onClose}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    location.pathname.startsWith('/volunteer/events/')
                      ? 'bg-white/12 text-[#a8e86b]'
                      : 'text-[#b9cbbd] hover:text-white hover:bg-white/8'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  Overview
                </Link>
                <Link
                  to={`/events/${activeVolunteerEventId}/scanner`}
                  onClick={onClose}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    location.pathname.endsWith('/scanner')
                      ? 'bg-white/12 text-[#a8e86b]'
                      : 'text-[#b9cbbd] hover:text-white hover:bg-white/8'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  Scan Attendance
                </Link>
                <Link
                  to={`/events/${activeVolunteerEventId}/participants`}
                  onClick={onClose}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    location.pathname.endsWith('/participants')
                      ? 'bg-white/12 text-[#a8e86b]'
                      : 'text-[#b9cbbd] hover:text-white hover:bg-white/8'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  Participants
                </Link>
                <Link
                  to="/community"
                  onClick={onClose}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-[#b9cbbd] hover:text-white hover:bg-white/8 transition-colors"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  Community Chat
                </Link>
                <Link
                  to="/volunteer/transport"
                  onClick={onClose}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    location.pathname === '/volunteer/transport'
                      ? 'bg-white/12 text-[#a8e86b]'
                      : 'text-[#b9cbbd] hover:text-white hover:bg-white/8'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  Bus GPS Tracking
                </Link>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={openProfileModal}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-[13.5px] font-medium rounded-xl text-[#c2d1c6] hover:bg-white/10 hover:text-white transition-all duration-150"
          >
            <IconSettings className="w-[18px] h-[18px] shrink-0 text-[#9ab4a2]" />
            <span>Settings</span>
          </button>
        </nav>

        {/* Campus Architectural Silhouette Artwork */}
        <div className="pointer-events-none relative h-28 w-full overflow-hidden opacity-45 shrink-0">
          <svg
            viewBox="0 0 260 120"
            fill="none"
            className="absolute bottom-0 left-0 w-full h-full"
            preserveAspectRatio="xMidYMax slice"
          >
            <defs>
              <linearGradient id="campusGlow" x1="0" y1="120" x2="260" y2="20" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#26642b" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#6dc845" stopOpacity="0.2" />
              </linearGradient>
            </defs>
            <path d="M0 120V82C42 66 95 95 150 74C198 56 232 68 260 58V120H0Z" fill="url(#campusGlow)" />
            <path
              d="M35 120V88H52V74L60 60L68 74V88H82V76H104V58L114 38L124 58V76H142V50L154 22L166 50V76H186V64L196 46L206 64V88H225V120H35Z"
              fill="#0d2a16"
              stroke="#539e3f"
              strokeOpacity="0.35"
              strokeWidth="1"
            />
            <rect x="111" y="64" width="6" height="10" rx="3" fill="#9de364" fillOpacity="0.35" />
            <rect x="151" y="54" width="6" height="12" rx="3" fill="#9de364" fillOpacity="0.45" />
            <rect x="193" y="70" width="5" height="9" rx="2.5" fill="#9de364" fillOpacity="0.3" />
          </svg>
        </div>

        {/* Logout Footer */}
        <div className="p-4 pt-2 relative z-10">
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-3 px-4 py-2.5 text-[13.5px] font-semibold rounded-xl text-[#d9e5dc] border border-white/15 bg-white/[0.03] hover:bg-white/10 hover:text-white w-full transition-all"
          >
            <IconLogout className="w-[18px] h-[18px] text-[#a8e86b]" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Working Profile & Account Settings Modal */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-ev-backdrop">
          <div className="bg-white rounded-2xl border border-[#ebe9e1] shadow-2xl max-w-md w-full overflow-hidden animate-ev-modal">
            <div className="bg-[#0b2113] px-6 py-5 flex items-center justify-between text-white">
              <EvangerLogo subtitle="Account Details" size="sm" />
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-sm"
              >
                ✕
              </button>
            </div>
            <div className="p-6">
              {loadingProfile ? (
                <p className="text-sm text-gray-500 py-6 text-center">Loading account details...</p>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center gap-4 pb-4 border-b border-gray-100">
                    <div className="w-12 h-12 rounded-full bg-[#e6f5d5] text-[#1c4b14] font-extrabold text-lg flex items-center justify-center">
                      {(profileData?.name || user?.name || 'U').charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-[#111c14]">{profileData?.name || user?.name}</h3>
                      <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#e6f5d5] text-[#2a5c14]">
                        {profileData?.role || user?.role}
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-3 text-sm">
                    <div className="bg-[#f7f6f1] rounded-xl px-4 py-3">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Email</p>
                      <p className="font-semibold text-[#111c14] mt-0.5">{profileData?.email || user?.email}</p>
                    </div>
                    {profileData?.collegeId && (
                      <div className="bg-[#f7f6f1] rounded-xl px-4 py-3">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">College ID</p>
                        <p className="font-semibold text-[#111c14] mt-0.5">{profileData.collegeId}</p>
                      </div>
                    )}
                    {(profileData?.department || profileData?.year) && (
                      <div className="grid grid-cols-2 gap-3">
                        {profileData?.department && (
                          <div className="bg-[#f7f6f1] rounded-xl px-4 py-3">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Department</p>
                            <p className="font-semibold text-[#111c14] mt-0.5">{profileData.department}</p>
                          </div>
                        )}
                        {profileData?.year && (
                          <div className="bg-[#f7f6f1] rounded-xl px-4 py-3">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Year</p>
                            <p className="font-semibold text-[#111c14] mt-0.5">{profileData.year}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="pt-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setSettingsOpen(false)}
                      className="px-4 py-2 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-100"
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      onClick={onLogout}
                      className="px-4 py-2 rounded-xl text-sm font-bold bg-[#0b2113] text-white hover:bg-[#143520]"
                    >
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Sidebar;
