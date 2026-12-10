import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import DashboardLayout from '../../layouts/DashboardLayout';
import {
  IconCheckCircle,
  IconClock,
  IconLostFound,
  IconSearch,
  IconSparkles,
  IconTicket,
} from '../../components/Icons';
import { Tilt3DCard } from '../../components/Interactive3D';
import {
  lostFoundApi,
  resolveMediaUrl,
  getStatusBadgeStyle,
  formatStatusLabel,
  formatDateShort,
} from '../../utils/lostFoundApi';

const LostFoundHome = () => {
  const { user, token } = useSelector((state) => state.auth);
  const [myReports, setMyReports] = useState([]);
  const [myClaims, setMyClaims] = useState([]);
  const [foundCount, setFoundCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showHowItWorks, setShowHowItWorks] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [repRes, claimRes, foundRes] = await Promise.all([
          lostFoundApi.getLostItems({}, token),
          lostFoundApi.getMyClaims(token),
          lostFoundApi.getFoundItems({}, token),
        ]);
        if (!active) return;
        setMyReports(repRes.data.data || []);
        setMyClaims(claimRes.data.data || []);
        setFoundCount((foundRes.data.data || []).length);
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [token]);

  const firstName = user?.name?.split(' ')[0] || 'there';

  return (
    <DashboardLayout>
      <div className="max-w-[1380px] mx-auto space-y-6">
        {/* Greeting Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111c14] tracking-tight">
              Hello, {firstName} 👋
            </h1>
            <p className="text-xs sm:text-sm text-[#68756b] mt-1">
              Discover events, manage registrations, and recover lost campus belongings safely.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white border border-[#ebe9e1] text-xs font-bold text-[#2C362B] shadow-sm">
            <span className="w-2 h-2 rounded-full bg-[#439c25]" />
            <span>{foundCount} Active Found Items in Registry</span>
          </div>
        </div>

        {/* Hero Banner Card (Matches Screen 1) */}
        <div
          className="rounded-3xl border border-[#d6e2d9] p-6 sm:p-8 shadow-[0_8px_28px_rgba(27,40,32,0.06)] relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6"
          style={{
            background: 'linear-gradient(125deg, #F9F6F0 0%, #eaf2e6 55%, #D6E2D9 100%)',
          }}
        >
          <div className="max-w-xl relative z-10">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-[#1B2820] text-[#a8e86b] mb-3">
              <IconSparkles className="w-3.5 h-3.5" /> Local OpenCLIP AI Department
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#1B2820] tracking-tight">
              Lost &amp; Found
            </h2>
            <p className="text-sm text-[#2C362B] mt-2 leading-relaxed">
              Report a lost item, find your belonging with local AI visual matching, and collect it securely at the Lost &amp; Found Department with a one-time verification token.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                to="/lost-found/report"
                className="ev-shimmer-hover inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1B2820] hover:bg-[#2C362B] text-white text-xs font-bold shadow-md transition-all"
              >
                <span>Report Lost Item</span>
                <span>→</span>
              </Link>
              <Link
                to="/lost-found/my-claims"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/85 hover:bg-white border border-[#c6d6c9] text-[#1B2820] text-xs font-bold transition-all"
              >
                Track My Claims ({myClaims.length})
              </Link>
            </div>
          </div>

          {/* Crisp Vector Lost & Found Box + Magnifying Glass Illustration */}
          <div className="shrink-0 w-48 h-40 sm:w-56 sm:h-44 flex items-center justify-center relative z-10">
            <svg viewBox="0 0 220 170" fill="none" className="w-full h-full drop-shadow-md">
              <ellipse cx="110" cy="148" rx="76" ry="12" fill="#8A9A86" fillOpacity="0.25" />
              {/* Box back */}
              <path d="M52 72L110 52L168 72V132L110 150L52 132V72Z" fill="#d99b66" stroke="#8a5a32" strokeWidth="2.5" />
              {/* Items peeking out */}
              <rect x="74" y="42" width="34" height="44" rx="10" transform="rotate(-12 74 42)" fill="#2C362B" />
              <circle cx="91" cy="56" r="5" fill="#a8e86b" />
              <rect x="112" y="46" width="36" height="32" rx="7" transform="rotate(10 112 46)" fill="#a53f2b" />
              {/* Box front flaps */}
              <path d="M52 72L110 92L168 72L110 150L52 132V72Z" fill="#e5af7d" stroke="#8a5a32" strokeWidth="2" />
              <path d="M52 72L110 92L94 114L38 92L52 72Z" fill="#f0c397" stroke="#8a5a32" strokeWidth="2" />
              <path d="M168 72L110 92L126 114L182 92L168 72Z" fill="#f0c397" stroke="#8a5a32" strokeWidth="2" />
              {/* Magnifying Glass */}
              <circle cx="152" cy="48" r="22" fill="#ffffff" fillOpacity="0.85" stroke="#1B2820" strokeWidth="4" />
              <circle cx="152" cy="48" r="14" stroke="#a8e86b" strokeWidth="2.5" strokeDasharray="4 3" />
              <line x1="168" y1="64" x2="188" y2="84" stroke="#1B2820" strokeWidth="6" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* 4 Action Cards (Matches Screen 1) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Tilt3DCard maxTilt={6} scale={1.02}>
            <Link
              to="/lost-found/report"
              className="block h-full bg-white rounded-2xl border border-[#ebe9e1] hover:border-[#8A9A86] p-5 shadow-sm transition-all text-center"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#edf6df] text-[#286313] flex items-center justify-center mx-auto mb-3">
                <IconLostFound className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-extrabold text-[#111c14]">Report Lost</h3>
              <p className="text-xs text-[#68756b] mt-1">Lost an item? Submit its details &amp; photo</p>
            </Link>
          </Tilt3DCard>

          <Tilt3DCard maxTilt={6} scale={1.02}>
            <Link
              to="/lost-found/matches"
              className="block h-full bg-white rounded-2xl border border-[#ebe9e1] hover:border-[#8A9A86] p-5 shadow-sm transition-all text-center"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#edf6df] text-[#286313] flex items-center justify-center mx-auto mb-3">
                <IconSearch className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-extrabold text-[#111c14]">Find Item</h3>
              <p className="text-xs text-[#68756b] mt-1">View local AI visual matching candidates</p>
            </Link>
          </Tilt3DCard>

          <Tilt3DCard maxTilt={6} scale={1.02}>
            <Link
              to="/lost-found/my-claims"
              className="block h-full bg-white rounded-2xl border border-[#ebe9e1] hover:border-[#8A9A86] p-5 shadow-sm transition-all text-center"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#edf6df] text-[#286313] flex items-center justify-center mx-auto mb-3">
                <IconTicket className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-extrabold text-[#111c14]">My Claims</h3>
              <p className="text-xs text-[#68756b] mt-1">Access tokens, QR codes &amp; claim status</p>
            </Link>
          </Tilt3DCard>

          <Tilt3DCard maxTilt={6} scale={1.02}>
            <button
              type="button"
              onClick={() => setShowHowItWorks((v) => !v)}
              className="w-full h-full bg-white rounded-2xl border border-[#ebe9e1] hover:border-[#8A9A86] p-5 shadow-sm transition-all text-center"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#edf6df] text-[#286313] flex items-center justify-center mx-auto mb-3">
                <IconCheckCircle className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-extrabold text-[#111c14]">How it Works</h3>
              <p className="text-xs text-[#68756b] mt-1">Simple 4-step secure recovery process</p>
            </button>
          </Tilt3DCard>
        </div>

        {/* 4-Step Process Explainer */}
        {showHowItWorks && (
          <div className="bg-white rounded-2xl border border-[#d6e2d9] p-6 shadow-sm animate-ev-rise">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-extrabold text-[#1B2820]">How Evanger Lost &amp; Found Works</h3>
              <button
                type="button"
                onClick={() => setShowHowItWorks(false)}
                className="text-xs font-bold text-[#68756b] hover:text-[#1B2820]"
              >
                Hide ✕
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              {[
                { step: '1. Report Lost Item', desc: 'Upload clear photos and details of your lost belonging.' },
                { step: '2. Local AI Matching', desc: 'OpenCLIP ViT-B/32 compares photos against active found items.' },
                { step: '3. Claim & Token', desc: 'Confirm a candidate match to receive a secure one-time token & QR.' },
                { step: '4. Desk Verification', desc: 'Visit the Lost & Found room with your College ID for physical handover.' },
              ].map((s) => (
                <div key={s.step} className="p-4 rounded-xl bg-[#F9F6F0] border border-[#ebe9e1]">
                  <p className="font-extrabold text-[#1B2820] mb-1">{s.step}</p>
                  <p className="text-[#536056]">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Reports & Claims */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-[#ebe9e1] shadow-sm overflow-hidden">
            <div className="p-5 border-b border-[#f0eee6] flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#111c14] flex items-center gap-2">
                <IconClock className="w-4 h-4 text-[#3e8c22]" /> My Recent Lost Reports
              </h3>
              <Link to="/lost-found/my-reports" className="text-xs font-bold text-[#286313] hover:underline">
                View All →
              </Link>
            </div>
            {loading ? (
              <p className="p-8 text-center text-xs text-gray-500">Loading your reports...</p>
            ) : myReports.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-xs text-gray-500 mb-3">You have not reported any lost items yet.</p>
                <Link
                  to="/lost-found/report"
                  className="inline-block px-4 py-2 rounded-xl bg-[#1B2820] text-white text-xs font-bold"
                >
                  Report a Lost Item
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-[#f2f0e9]">
                {myReports.slice(0, 4).map((rep) => (
                  <Link
                    key={rep._id}
                    to={`/lost-found/matches/${rep._id}`}
                    className="p-4 flex items-center justify-between gap-3 hover:bg-[#faf9f5] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={resolveMediaUrl(rep.imageUrls?.[0])}
                        alt={rep.title}
                        className="w-12 h-10 rounded-lg object-cover border border-[#ebe9e1]"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#111c14] truncate">{rep.title}</p>
                        <p className="text-[11px] text-[#6c776e] truncate">
                          {rep.location} • {formatDateShort(rep.lostDate)}
                        </p>
                      </div>
                    </div>
                    <span className={`text-[10.5px] font-bold px-2.5 py-1 rounded-full shrink-0 ${getStatusBadgeStyle(rep.status)}`}>
                      {formatStatusLabel(rep.status)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-[#ebe9e1] shadow-sm overflow-hidden">
            <div className="p-5 border-b border-[#f0eee6] flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#111c14] flex items-center gap-2">
                <IconTicket className="w-4 h-4 text-[#3e8c22]" /> My Recent Claims
              </h3>
              <Link to="/lost-found/my-claims" className="text-xs font-bold text-[#286313] hover:underline">
                View All →
              </Link>
            </div>
            {loading ? (
              <p className="p-8 text-center text-xs text-gray-500">Loading your claims...</p>
            ) : myClaims.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-xs text-gray-500">
                  No claims yet. Submit a lost report and claim a matching item to receive a verification token.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#f2f0e9]">
                {myClaims.slice(0, 4).map((cl) => (
                  <Link
                    key={cl._id}
                    to={`/lost-found/claims/${cl._id}`}
                    className="p-4 flex items-center justify-between gap-3 hover:bg-[#faf9f5] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={resolveMediaUrl(cl.foundItemId?.imageUrls?.[0])}
                        alt={cl.foundItemId?.title || 'Item'}
                        className="w-12 h-10 rounded-lg object-cover border border-[#ebe9e1]"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#111c14] truncate">
                          {cl.foundItemId?.title || 'Found Item'}
                        </p>
                        <p className="text-[11px] text-[#6c776e] truncate">
                          {cl.token || cl.tokenMasked} • {Math.round(cl.similarityScore || 0)}% Match
                        </p>
                      </div>
                    </div>
                    <span className={`text-[10.5px] font-bold px-2.5 py-1 rounded-full shrink-0 ${getStatusBadgeStyle(cl.status)}`}>
                      {formatStatusLabel(cl.status)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default LostFoundHome;
