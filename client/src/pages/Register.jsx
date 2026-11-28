import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import axios from 'axios';
import { registerUser, reset } from '../store/authSlice';
import EvangerLogo from '../components/EvangerLogo';
import {
  IconCalendar,
  IconParticipants,
  IconVolunteer,
  IconAward,
} from '../components/Icons';
import { Tilt3DCard, Floating3DCrystal, AnimatedCounter } from '../components/Interactive3D';
import ThemeToggle from '../components/ThemeToggle';
import { useTheme } from '../context/ThemeContext';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
    collegeId: '',
    department: '',
    year: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoModal, setInfoModal] = useState(null);
  const [publicStats, setPublicStats] = useState({ events: 0, registered: 0, seats: 0 });

  const { name, email, password, role, collegeId, department, year } = formData;
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isDark } = useTheme();

  const { user, isLoading, isError, isSuccess, message } = useSelector(
    (state) => state.auth
  );

  useEffect(() => {
    const fetchPublicStats = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/events');
        const list = res.data.data || [];
        setPublicStats({
          events: list.length,
          registered: list.reduce((s, e) => s + (e.registeredCount || 0), 0),
          seats: list.reduce((s, e) => s + (e.capacity || 0), 0),
        });
      } catch {
        // ignore
      }
    };
    fetchPublicStats();
  }, []);

  useEffect(() => {
    if (isError) {
      setErrorMsg(message || 'Registration failed');
    }

    if (isSuccess || user) {
      navigate('/');
    }

    dispatch(reset());
  }, [user, isError, isSuccess, message, navigate, dispatch]);

  const onChange = (e) => {
    if (errorMsg) setErrorMsg('');
    setFormData((prevState) => ({
      ...prevState,
      [e.target.name]: e.target.value,
    }));
  };

  const onSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    dispatch(registerUser({ name, email, password, role, collegeId, department, year }));
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#f7f6f1]">
      {/* Left Side - Atmospheric Event Branding */}
      <div className="hidden lg:flex w-[44%] relative flex-col justify-between p-12 overflow-hidden bg-[#0a1d11] text-white">
        <img
          src="/images/hero-stage.jpg"
          alt="Evanger Campus Events"
          className="absolute inset-0 w-full h-full object-cover opacity-45"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(7, 21, 12, 0.72) 0%, rgba(7, 21, 12, 0.94) 100%)',
          }}
        />

        {/* Lime Bottom Swoosh */}
        <svg
          className="pointer-events-none absolute right-0 bottom-0 w-72 h-40 opacity-85"
          viewBox="0 0 280 160"
          fill="none"
          preserveAspectRatio="none"
        >
          <path d="M280 20C205 60 150 115 65 160H280V20Z" fill="#78cf42" fillOpacity="0.4" />
        </svg>

        <div className="relative z-10 flex items-center justify-between">
          <EvangerLogo subtitle="EVENT MANAGEMENT" theme="dark" size="lg" />
          <Floating3DCrystal size="md" />
        </div>

        <div className="relative z-10 max-w-md space-y-6 my-auto pt-12">
          <h1 className="text-4xl xl:text-[46px] font-extrabold leading-[1.1]">
            Elevate your <span className="text-[#a8e86b]">academic</span> journey.
          </h1>
          <p className="text-sm text-[#c7d8cb] leading-relaxed">
            Join an exclusive community of scholars and organizers. Evanger provides the architectural precision needed for modern event management and academic excellence.
          </p>

          {/* 4 Feature Highlights */}
          <div className="grid grid-cols-4 gap-3 pt-2 text-center">
            {[
              { icon: IconCalendar, label: 'Discover Events' },
              { icon: IconParticipants, label: 'Join Teams' },
              { icon: IconVolunteer, label: 'Volunteer & Lead' },
              { icon: IconAward, label: 'Earn Certificates' },
            ].map((item, i) => {
              const IconComp = item.icon;
              return (
                <Tilt3DCard
                  key={item.label}
                  maxTilt={12}
                  scale={1.06}
                  className={`flex flex-col items-center gap-1.5 p-2 rounded-2xl bg-white/[0.04] border border-white/10 animate-ev-rise ev-stagger-${i + 1}`}
                >
                  <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-[#a8e86b]">
                    <IconComp className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-semibold text-[#d9e7dd] leading-tight">
                    {item.label}
                  </span>
                </Tilt3DCard>
              );
            })}
          </div>

          {/* Real Stats Bar */}
          <div className="rounded-2xl bg-[#0c1f13]/85 backdrop-blur-md border border-white/15 px-6 py-4 grid grid-cols-3 gap-4 shadow-[0_12px_30px_rgba(0,0,0,0.28)]">
            <div>
              <p className="text-xl font-extrabold text-white">
                <AnimatedCounter value={publicStats.events} />
              </p>
              <p className="text-[11px] text-[#9ab4a2]">Active Events</p>
            </div>
            <div>
              <p className="text-xl font-extrabold text-white">
                <AnimatedCounter value={publicStats.registered} />
              </p>
              <p className="text-[11px] text-[#9ab4a2]">Participants</p>
            </div>
            <div>
              <p className="text-xl font-extrabold text-white">
                <AnimatedCounter value={publicStats.seats} />
              </p>
              <p className="text-[11px] text-[#9ab4a2]">Total Capacity</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Clean Light Card Form */}
      <div className="w-full lg:w-[56%] flex items-center justify-center px-5 py-8 sm:px-10 overflow-y-auto relative">
        <div className="absolute top-5 right-6 z-20">
          <ThemeToggle compact />
        </div>
        <div className="max-w-lg w-full bg-white rounded-3xl border border-[#ebe9e1] shadow-[0_8px_30px_rgba(11,33,19,0.06)] p-7 sm:p-9">
          <div className="lg:hidden mb-5 flex justify-center">
            <EvangerLogo subtitle="EVENT MANAGEMENT" theme={isDark ? 'dark' : 'light'} size="md" />
          </div>

          <div className="text-center mb-6">
            <div className="w-12 h-12 rounded-2xl bg-[#e6f5d5] text-[#286313] flex items-center justify-center mx-auto mb-3 text-xl font-bold">
              👤+
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#111c14]">Create Account</h2>
            <p className="text-xs sm:text-sm text-[#6c776e] mt-1">
              Begin your experience with the industry standard for academic coordination.
            </p>
          </div>

          {/* SSO Buttons */}
          <div className="grid grid-cols-2 gap-3 mb-5">
            <button
              type="button"
              onClick={() =>
                setInfoModal({
                  title: 'Google Sign-Up',
                  body: 'Google OAuth is not configured on this local instance. Please create your account using your University Email below.',
                })
              }
              className="py-2.5 px-3 rounded-xl border border-[#e5e3da] bg-white hover:bg-[#f7f6f1] text-xs font-bold text-[#111c14] flex items-center justify-center gap-2 transition-colors"
            >
              <span className="font-extrabold text-[#4285F4]">G</span> Continue with Google
            </button>
            <button
              type="button"
              onClick={() =>
                setInfoModal({
                  title: 'Institutional SSO',
                  body: 'Institutional SSO requires production campus SAML/OIDC integration. Register locally using the form below.',
                })
              }
              className="py-2.5 px-3 rounded-xl border border-[#e5e3da] bg-white hover:bg-[#f7f6f1] text-xs font-bold text-[#111c14] flex items-center justify-center gap-2 transition-colors"
            >
              <span>🔒</span> Continue with SSO
            </button>
          </div>

          <div className="relative mb-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#efede6]" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-3 text-[10.5px] font-bold tracking-widest uppercase text-[#8a968c]">
                OR USE EMAIL
              </span>
            </div>
          </div>

          {errorMsg && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          <form onSubmit={onSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-[#2b3b2f] mb-1">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  value={name}
                  onChange={onChange}
                  placeholder="Enter your full name"
                  required
                  className="w-full px-3.5 py-2.5 bg-[#faf9f5] border border-[#e5e3da] rounded-xl text-xs sm:text-sm text-[#111c14] placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#a8e86b]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2b3b2f] mb-1">
                  University Email <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  name="email"
                  value={email}
                  onChange={onChange}
                  placeholder="name@university.edu"
                  required
                  className="w-full px-3.5 py-2.5 bg-[#faf9f5] border border-[#e5e3da] rounded-xl text-xs sm:text-sm text-[#111c14] placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#a8e86b]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#2b3b2f] mb-1">
                Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={password}
                  onChange={onChange}
                  placeholder="Minimum 6 characters"
                  required
                  minLength="6"
                  className="w-full px-3.5 py-2.5 pr-10 bg-[#faf9f5] border border-[#e5e3da] rounded-xl text-xs sm:text-sm text-[#111c14] placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#a8e86b]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-[#111c14] text-xs"
                >
                  {showPassword ? '🙈' : '👁'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-[#2b3b2f] mb-1">
                  Role <span className="text-red-500">*</span>
                </label>
                <select
                  name="role"
                  value={role}
                  onChange={onChange}
                  className="w-full px-3.5 py-2.5 bg-[#faf9f5] border border-[#e5e3da] rounded-xl text-xs sm:text-sm text-[#111c14] focus:outline-none focus:ring-2 focus:ring-[#a8e86b]"
                >
                  <option value="student">Student</option>
                  <option value="organizer">Event Organizer</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2b3b2f] mb-1">
                  College ID (Optional)
                </label>
                <input
                  type="text"
                  name="collegeId"
                  value={collegeId}
                  onChange={onChange}
                  placeholder="Enter your college ID"
                  className="w-full px-3.5 py-2.5 bg-[#faf9f5] border border-[#e5e3da] rounded-xl text-xs sm:text-sm text-[#111c14] placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#a8e86b]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-[#2b3b2f] mb-1">
                  Department (Optional)
                </label>
                <input
                  type="text"
                  name="department"
                  value={department}
                  onChange={onChange}
                  placeholder="e.g. Computer Science"
                  className="w-full px-3.5 py-2.5 bg-[#faf9f5] border border-[#e5e3da] rounded-xl text-xs sm:text-sm text-[#111c14] placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#a8e86b]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2b3b2f] mb-1">
                  Year (Optional)
                </label>
                <input
                  type="text"
                  name="year"
                  value={year}
                  onChange={onChange}
                  placeholder="e.g. 3rd Year"
                  className="w-full px-3.5 py-2.5 bg-[#faf9f5] border border-[#e5e3da] rounded-xl text-xs sm:text-sm text-[#111c14] placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#a8e86b]"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-[#59655c] cursor-pointer pt-1">
              <input
                type="checkbox"
                required
                className="rounded border-gray-300 text-[#286313] focus:ring-[#a8e86b]"
              />
              <span>
                I agree to the{' '}
                <button
                  type="button"
                  onClick={() =>
                    setInfoModal({
                      title: 'Terms of Service',
                      body: 'By creating an Evanger account, you agree to follow campus event guidelines, maintain accurate registration details, and use QR passes responsibly.',
                    })
                  }
                  className="font-bold text-[#286313] hover:underline"
                >
                  Terms of Service
                </button>{' '}
                and{' '}
                <button
                  type="button"
                  onClick={() =>
                    setInfoModal({
                      title: 'Privacy Policy',
                      body: 'Your university email, college ID, and attendance records are used strictly for campus event management, team approvals, and certificate generation.',
                    })
                  }
                  className="font-bold text-[#286313] hover:underline"
                >
                  Privacy Policy
                </button>
                .
              </span>
            </label>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 rounded-xl font-bold text-sm text-white bg-[#0b2113] hover:bg-[#143520] transition-colors shadow-sm disabled:opacity-60"
            >
              {isLoading ? 'Creating Account...' : 'Create Account  →'}
            </button>

            <p className="text-center text-xs text-[#6c776e] pt-3 border-t border-[#f0eee6]">
              Already have an account?{' '}
              <Link to="/login" className="font-bold text-[#286313] hover:underline">
                Sign In
              </Link>
            </p>
          </form>
        </div>
      </div>

      {/* Info Modal */}
      {infoModal && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#ebe9e1] max-w-sm w-full p-6 shadow-2xl">
            <h3 className="text-base font-extrabold text-[#111c14] mb-2">{infoModal.title}</h3>
            <p className="text-xs text-[#59655c] leading-relaxed mb-5">{infoModal.body}</p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="px-4 py-2 rounded-xl bg-[#0b2113] text-white text-xs font-bold"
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

export default Register;
