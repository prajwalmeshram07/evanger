import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import axios from 'axios';
import { loginUser, reset } from '../store/authSlice';
import EvangerLogo from '../components/EvangerLogo';
import { IconCalendar, IconCommunity, IconMapPin } from '../components/Icons';
import { Tilt3DCard, Floating3DCrystal, AnimatedCounter } from '../components/Interactive3D';
import ThemeToggle from '../components/ThemeToggle';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [publicEvents, setPublicEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [selectedPreviewEvent, setSelectedPreviewEvent] = useState(null);
  const [infoModal, setInfoModal] = useState(null);
  const [highContrastPreview, setHighContrastPreview] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [stageParallax, setStageParallax] = useState({ x: 0, y: 0 });

  const emailInputRef = useRef(null);
  const { email, password } = formData;
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { user, isLoading, isError, isSuccess, message } = useSelector(
    (state) => state.auth
  );

  useEffect(() => {
    const fetchPublicEvents = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/events');
        setPublicEvents(res.data.data || []);
      } catch (err) {
        setPublicEvents([]);
      }
      setEventsLoading(false);
    };
    fetchPublicEvents();
  }, []);

  useEffect(() => {
    if (isError) {
      setLoginError(message || 'Invalid credentials');
    }

    if (isSuccess || user) {
      navigate('/');
    }

    dispatch(reset());
  }, [user, isError, isSuccess, message, navigate, dispatch]);

  const onChange = (e) => {
    if (loginError) setLoginError('');
    setFormData((prevState) => ({
      ...prevState,
      [e.target.name]: e.target.value,
    }));
  };

  const onSubmit = (e) => {
    e.preventDefault();
    setLoginError('');
    dispatch(loginUser({ email, password }));
  };

  const totalRegistered = publicEvents.reduce((sum, ev) => sum + (ev.registeredCount || 0), 0);
  const totalCapacity = publicEvents.reduce((sum, ev) => sum + (ev.capacity || 0), 0);
  const uniqueCategories = new Set(publicEvents.map((ev) => ev.category).filter(Boolean)).size;
  const showcaseEvents = publicEvents.slice(0, 3);

  const badgePalette = [
    'bg-[#a8e86b] text-[#0b2113]',
    'bg-[#c7b7ff] text-[#241654]',
    'bg-[#f4b860] text-[#3d2304]',
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#07150c] text-white">
      {/* Left Side - Dark Forest Login Form */}
      <div className="w-full lg:w-[46%] relative flex flex-col justify-between px-7 py-8 sm:px-12 lg:px-14 overflow-hidden">
        {/* Subtle Green Organic Corner Waves */}
        <svg
          className="pointer-events-none absolute -top-12 -left-12 w-72 h-72 opacity-35"
          viewBox="0 0 300 300"
          fill="none"
        >
          <path
            d="M0 0H210C155 45 160 120 100 165C55 198 20 230 0 280V0Z"
            fill="url(#leftTopWave)"
          />
          <defs>
            <linearGradient id="leftTopWave" x1="0" y1="0" x2="200" y2="260" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#8ce051" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#12311d" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>

        <svg
          className="pointer-events-none absolute -bottom-12 -left-8 w-80 h-64 opacity-50"
          viewBox="0 0 320 240"
          fill="none"
        >
          <path
            d="M0 240V125C58 120 112 162 168 188C212 208 265 215 305 240H0Z"
            fill="url(#leftBottomWave)"
          />
          <defs>
            <linearGradient id="leftBottomWave" x1="0" y1="140" x2="280" y2="240" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#89df4f" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#163c20" stopOpacity="0.1" />
            </linearGradient>
          </defs>
        </svg>

        {/* Top Row: Consistent Logo + Handwritten Accent */}
        <div className="relative z-10 flex items-center justify-between gap-3">
          <EvangerLogo subtitle="Plan | Organize | Engage" theme="dark" size="md" />
          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right text-[11px] italic text-[#9db8a4] leading-tight -rotate-6 select-none">
              <p>Smarter Events</p>
              <p className="underline decoration-[#73c948]/50 underline-offset-4">Stronger Communities</p>
            </div>
            <div className="lg:hidden">
              <ThemeToggle compact />
            </div>
          </div>
        </div>

        {/* Center Form Container */}
        <div className="relative z-10 max-w-md w-full mx-auto my-8">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-2">
            <span className="text-white">Welcome </span>
            <span className="text-[#a8e86b]">Back!</span>
          </h1>
          <p className="text-sm text-[#9cb4a3] mb-7 leading-relaxed">
            Log in to your account and continue your journey with amazing events, communities and more.
          </p>

          {loginError && (
            <div className="mb-5 px-4 py-3 rounded-xl bg-red-500/15 border border-red-400/40 text-red-200 text-xs font-medium flex items-center justify-between">
              <span>{loginError}</span>
              <button type="button" onClick={() => setLoginError('')} className="ml-3 text-red-300 hover:text-white">
                ✕
              </button>
            </div>
          )}

          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="flex items-center gap-2 text-xs font-semibold text-[#c5d6ca] mb-1.5">
                <svg className="w-3.5 h-3.5 text-[#a8e86b]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="2" y="4" width="20" height="16" rx="2" />
                  <path d="M22 6l-10 7L2 6" />
                </svg>
                University Email
              </label>
              <input
                ref={emailInputRef}
                type="email"
                name="email"
                value={email}
                onChange={onChange}
                placeholder="name@university.edu"
                required
                className="w-full px-4 py-3 bg-[#102216] border border-[#243d2c] rounded-xl text-sm text-white placeholder:text-[#6e8575] focus:outline-none focus:ring-2 focus:ring-[#a8e86b]/60 focus:border-[#a8e86b] transition-all"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="flex items-center gap-2 text-xs font-semibold text-[#c5d6ca]">
                  <svg className="w-3.5 h-3.5 text-[#a8e86b]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="11" width="18" height="11" rx="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                  Password
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setInfoModal({
                      title: 'Password Assistance',
                      body: 'This local instance uses your registered email and password. If you forgot your credentials, contact your campus Admin or create a new student/organizer account.',
                    })
                  }
                  className="text-xs font-semibold text-[#a8e86b] hover:underline"
                >
                  Forgot?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={password}
                  onChange={onChange}
                  placeholder="Enter your password"
                  required
                  className="w-full px-4 py-3 pr-11 bg-[#102216] border border-[#243d2c] rounded-xl text-sm text-white placeholder:text-[#6e8575] focus:outline-none focus:ring-2 focus:ring-[#a8e86b]/60 focus:border-[#a8e86b] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8aa392] hover:text-white p-1"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="ev-shimmer-hover w-full mt-2 py-3.5 rounded-xl font-bold text-sm text-[#081c0f] bg-gradient-to-r from-[#cbef7d] via-[#a7e66a] to-[#6ecf42] hover:brightness-105 hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200 shadow-[0_8px_24px_rgba(143,224,78,0.25)] disabled:opacity-60"
            >
              {isLoading ? 'Signing In...' : 'Sign In  →'}
            </button>

            <div className="relative py-3">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#1e3525]" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-[#07150c] px-3 text-[11px] font-bold tracking-widest uppercase text-[#7b9482]">
                  OR
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                setInfoModal({
                  title: 'Google Workspace Sign-In',
                  body: 'Google OAuth is not enabled on this local server. Please log in with your University Email and Password above, or register a new account.',
                })
              }
              className="w-full py-3 rounded-xl border border-[#243d2c] bg-[#0c1d12] hover:bg-[#13291b] text-sm font-semibold text-[#d7e5db] flex items-center justify-center gap-2.5 transition-all"
            >
              <span className="w-5 h-5 rounded-full bg-white dark:bg-white text-[#0b2113] dark:text-[#0b2113] font-extrabold text-xs flex items-center justify-center">
                G
              </span>
              Continue with Google
            </button>

            <button
              type="button"
              onClick={() =>
                setInfoModal({
                  title: 'Institutional SSO',
                  body: 'Institutional Single Sign-On is reserved for production campus SAML/OIDC integration. Use your local account email & password to sign in.',
                })
              }
              className="w-full py-3 rounded-xl border border-[#243d2c] bg-[#0c1d12] hover:bg-[#13291b] text-sm font-semibold text-[#d7e5db] flex items-center justify-center gap-2.5 transition-all"
            >
              <span className="text-[#a8e86b]">🏛</span>
              Sign in with Institutional SSO
            </button>
          </form>

          <p className="text-center text-xs sm:text-sm text-[#9ab4a2] mt-7">
            New to Evanger?{' '}
            <Link to="/register" className="font-bold text-[#a8e86b] hover:underline">
              Create an account →
            </Link>
          </p>
        </div>

        {/* Bottom Subtle Accent */}
        <div className="relative z-10 flex justify-end">
          <div className="text-[11px] italic text-[#9db8a4]/80 -rotate-6 select-none">
            Good Vibes, Great Events
          </div>
        </div>
      </div>

      {/* Right Side - Event Stage Showcase & Real Public Events */}
      <div
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          setStageParallax({
            x: ((e.clientX - rect.left) / rect.width - 0.5) * 16,
            y: ((e.clientY - rect.top) / rect.height - 0.5) * 12,
          });
        }}
        onMouseLeave={() => setStageParallax({ x: 0, y: 0 })}
        className="hidden lg:flex w-[54%] relative flex-col justify-between p-10 overflow-hidden bg-[#0a1d11]"
      >
        <img
          src="/images/hero-stage.jpg"
          alt="College Events Stage"
          style={{
            transform: `translate3d(${(-stageParallax.x * 0.6).toFixed(1)}px, ${(-stageParallax.y * 0.6).toFixed(1)}px, 0) scale(1.06)`,
          }}
          className={`absolute inset-0 w-full h-full object-cover transition-all duration-300 ease-out ${
            highContrastPreview ? 'opacity-65' : 'opacity-45'
          }`}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(8, 25, 14, 0.72) 0%, rgba(7, 21, 12, 0.52) 45%, rgba(6, 18, 10, 0.94) 100%)',
          }}
        />

        {/* Top Nav Pills */}
        <div className="relative z-10 flex items-center justify-end gap-5 text-xs font-semibold text-[#d9e7dd]">
          <button
            type="button"
            onClick={() => emailInputRef.current?.focus()}
            className="flex items-center gap-1.5 hover:text-[#a8e86b] transition-colors"
          >
            <IconCalendar className="w-3.5 h-3.5 text-[#a8e86b]" />
            Events ({publicEvents.length})
          </button>
          <button
            type="button"
            onClick={() =>
              setInfoModal({
                title: 'Campus Communities',
                body: 'Join department channels, Q&A forums, and live voice rooms once signed in to Evanger.',
              })
            }
            className="flex items-center gap-1.5 hover:text-[#a8e86b] transition-colors"
          >
            <IconCommunity className="w-3.5 h-3.5 text-[#a8e86b]" />
            Community
          </button>
          <button
            type="button"
            onClick={() =>
              setInfoModal({
                title: 'Evanger Support',
                body: 'Need help with event approvals, QR passes, or volunteer permissions? Sign in and check Notifications or contact your Event Organizer.',
              })
            }
            className="flex items-center gap-1.5 hover:text-[#a8e86b] transition-colors"
          >
            <span>?</span> Support
          </button>
          <button
            type="button"
            onClick={() => setHighContrastPreview((v) => !v)}
            className="px-2.5 py-1 rounded-full bg-white/10 border border-white/15 hover:bg-white/20 transition-colors"
            title="Toggle stage brightness"
          >
            {highContrastPreview ? '☀️' : '🌙'}
          </button>
          <ThemeToggle compact />
        </div>

        {/* Bottom Content Area */}
        <div className="relative z-10 mt-auto space-y-6">
          <div className="flex items-end justify-between gap-6">
            <div>
              <p className="text-[11px] font-bold tracking-[0.22em] uppercase text-[#c7d8cb] mb-2">
                YOUR COLLEGE EVENTS
              </p>
              <h2 className="text-4xl xl:text-[44px] font-extrabold tracking-tight leading-tight">
                All in <span className="text-[#a8e86b]">One Place</span>
              </h2>
              <p className="text-sm text-[#cbd8ce] mt-2.5">
                Register <span className="text-[#a8e86b] mx-1">•</span> Connect{' '}
                <span className="text-[#a8e86b] mx-1">•</span> Participate{' '}
                <span className="text-[#a8e86b] mx-1">•</span> Grow
              </p>
            </div>
            <Floating3DCrystal size="lg" className="shrink-0" />
          </div>

          {/* Real Public Events from MongoDB */}
          <div className="grid grid-cols-3 gap-3.5">
            {eventsLoading ? (
              <div className="col-span-3 rounded-2xl bg-[#0e2316]/80 border border-white/10 p-5 text-xs text-[#a5bcae]">
                Loading live events from server...
              </div>
            ) : showcaseEvents.length === 0 ? (
              <div className="col-span-3 rounded-2xl bg-[#0e2316]/80 border border-white/10 p-5 text-xs text-[#a5bcae]">
                No upcoming accepted events yet. Sign in as Organizer or Admin to create and approve events.
              </div>
            ) : (
              showcaseEvents.map((ev, idx) => (
                <Tilt3DCard
                  key={ev._id}
                  as="button"
                  type="button"
                  maxTilt={9}
                  scale={1.03}
                  onClick={() => setSelectedPreviewEvent(ev)}
                  className={`text-left rounded-2xl bg-[#0e2215]/85 backdrop-blur-md border border-white/12 p-3.5 hover:border-[#a8e86b]/60 transition-colors group animate-ev-rise ev-stagger-${idx + 1}`}
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        badgePalette[idx % badgePalette.length]
                      }`}
                    >
                      {ev.isRegistrationPublished && !ev.isRegistrationClosed
                        ? 'Registration Open'
                        : ev.category}
                    </span>
                    <span className="w-6 h-6 rounded-full bg-white/10 group-hover:bg-[#a8e86b] group-hover:text-[#0b2113] flex items-center justify-center text-xs transition-all duration-200 group-hover:translate-x-0.5">
                      →
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-white truncate">{ev.title}</h3>
                  <p className="text-[11px] text-[#9fb8a5] mt-1.5 flex items-center gap-1.5">
                    <IconCalendar className="w-3 h-3 text-[#a8e86b] shrink-0" />
                    <span>{new Date(ev.date).toLocaleDateString()}</span>
                  </p>
                  <p className="text-[11px] text-[#9fb8a5] mt-1 flex items-center gap-1.5 truncate">
                    <IconMapPin className="w-3 h-3 text-[#a8e86b] shrink-0" />
                    <span className="truncate">{ev.venue}</span>
                  </p>
                </Tilt3DCard>
              ))
            )}
          </div>

          {/* Real Live Stats Bar */}
          <div className="rounded-2xl bg-[#0c1f13]/90 backdrop-blur-md border border-white/10 px-6 py-4 grid grid-cols-4 gap-4 shadow-[0_12px_30px_rgba(0,0,0,0.28)]">
            <div>
              <p className="text-lg font-extrabold text-white">
                <AnimatedCounter value={publicEvents.length} />
              </p>
              <p className="text-[11px] text-[#9ab4a2]">Active Events</p>
            </div>
            <div>
              <p className="text-lg font-extrabold text-white">
                <AnimatedCounter value={totalRegistered} />
              </p>
              <p className="text-[11px] text-[#9ab4a2]">Total Registered</p>
            </div>
            <div>
              <p className="text-lg font-extrabold text-white">
                <AnimatedCounter value={totalCapacity} />
              </p>
              <p className="text-[11px] text-[#9ab4a2]">Total Seats</p>
            </div>
            <div>
              <p className="text-lg font-extrabold text-white">
                <AnimatedCounter value={uniqueCategories} />
              </p>
              <p className="text-[11px] text-[#9ab4a2]">Categories</p>
            </div>
          </div>
        </div>
      </div>

      {/* Real Event Quick Preview Modal */}
      {selectedPreviewEvent && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-ev-backdrop">
          <div className="bg-[#0d2114] border border-[#274631] rounded-2xl max-w-md w-full p-6 text-white shadow-2xl animate-ev-modal">
            <div className="flex items-start justify-between gap-4 mb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#a8e86b] text-[#0b2113]">
                  {selectedPreviewEvent.category}
                </span>
                <h3 className="text-xl font-extrabold mt-2">{selectedPreviewEvent.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPreviewEvent(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-sm"
              >
                ✕
              </button>
            </div>
            <p className="text-sm text-[#b9cbbd] mb-4 leading-relaxed">
              {selectedPreviewEvent.description}
            </p>
            <div className="bg-[#122b1b] rounded-xl p-3.5 space-y-2 text-xs text-[#c7d8cb] mb-5">
              <p>
                <strong className="text-white">Date & Time:</strong>{' '}
                {new Date(selectedPreviewEvent.date).toLocaleDateString()} • {selectedPreviewEvent.time}
              </p>
              <p>
                <strong className="text-white">Venue:</strong> {selectedPreviewEvent.venue}
              </p>
              <p>
                <strong className="text-white">Seats:</strong>{' '}
                {selectedPreviewEvent.registeredCount || 0} / {selectedPreviewEvent.capacity} registered
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedPreviewEvent(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedPreviewEvent(null);
                  emailInputRef.current?.focus();
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#a8e86b] text-[#0b2113] hover:brightness-105"
              >
                Sign In to Participate →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Working Info / Support / Forgot Modal */}
      {infoModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-ev-backdrop">
          <div className="bg-[#0d2114] border border-[#274631] rounded-2xl max-w-sm w-full p-6 text-white shadow-2xl animate-ev-modal">
            <h3 className="text-lg font-extrabold text-[#a8e86b] mb-2">{infoModal.title}</h3>
            <p className="text-sm text-[#c7d8cb] leading-relaxed mb-5">{infoModal.body}</p>
            <div className="flex justify-end gap-2">
              <Link
                to="/register"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20"
              >
                Create Account
              </Link>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#a8e86b] text-[#0b2113]"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Login;
