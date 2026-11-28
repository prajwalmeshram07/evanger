import React, { useEffect, useState, useMemo } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useSelector } from 'react-redux';
import axios from 'axios';
import HeroBanner from '../components/HeroBanner';
import EvangerLogo from '../components/EvangerLogo';
import { getCategoryTheme } from '../components/EventThumbnail';
import {
  IconAward,
  IconCalendar,
  IconDownload,
  IconCheckCircle,
} from '../components/Icons';
import {
  Tilt3DCard,
  Interactive3DMedallion,
  AnimatedCounter,
} from '../components/Interactive3D';

const Certificates = () => {
  const { token, user } = useSelector((state) => state.auth);
  const [certs, setCerts] = useState([]);
  const [eventCategories, setEventCategories] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All Certificates');

  // Modals
  const [previewCert, setPreviewCert] = useState(null);
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [verifyQuery, setVerifyQuery] = useState('');
  const [verifyResult, setVerifyResult] = useState(null);
  const [shareCopied, setShareCopied] = useState(false);

  useEffect(() => {
    const fetchCerts = async () => {
      try {
        const authToken = token || localStorage.getItem('eventflow_token');
        const config = { headers: { Authorization: `Bearer ${authToken}` } };
        const [certRes, eventsRes] = await Promise.all([
          axios.get('http://localhost:5000/api/certificates/me', config),
          axios.get('http://localhost:5000/api/events?status=all').catch(() => ({ data: { data: [] } })),
        ]);

        const catMap = {};
        (eventsRes.data.data || []).forEach((ev) => {
          catMap[ev._id] = ev.category;
        });
        setEventCategories(catMap);
        setCerts(certRes.data.data || []);
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    };
    if (user) fetchCerts();
  }, [token, user]);

  const handleDownload = (url) => {
    window.open(`http://localhost:5000${url}`, '_blank');
  };

  const getCertCategory = (cert) => {
    return cert.eventId?.category || eventCategories[cert.eventId?._id] || 'Event';
  };

  const categoryCounts = useMemo(() => {
    const counts = {};
    certs.forEach((c) => {
      const cat = getCertCategory(c);
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return counts;
  }, [certs, eventCategories]);

  const categories = useMemo(
    () => ['All Certificates', ...Object.keys(categoryCounts)],
    [categoryCounts]
  );

  const filteredCerts = useMemo(() => {
    if (selectedCategory === 'All Certificates') return certs;
    return certs.filter((c) => getCertCategory(c) === selectedCategory);
  }, [certs, selectedCategory, eventCategories]);

  const handleVerify = (e) => {
    e.preventDefault();
    const q = verifyQuery.trim().toLowerCase();
    if (!q) return;
    const match = certs.find((c) => c.certificateId?.toLowerCase() === q);
    if (match) {
      setVerifyResult({ found: true, cert: match });
    } else {
      setVerifyResult({ found: false });
    }
  };

  const handleShareAll = async () => {
    const summary =
      certs.length === 0
        ? 'No certificates earned yet on Evanger.'
        : `My Evanger Certificates (${user?.name}):\n` +
          certs
            .map(
              (c) =>
                `• ${c.eventId?.title || 'Event'} — ID: ${c.certificateId} (Issued ${new Date(
                  c.createdAt
                ).toLocaleDateString()})`
            )
            .join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2500);
    } catch {
      alert(summary);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-[1380px] mx-auto">
        <HeroBanner
          icon={<IconAward className="w-6 h-6" />}
          titlePrefix="My"
          titleHighlight="Certificates"
          subtitle="View and download your official event certificates."
        />

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 mb-6">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            const count = cat === 'All Certificates' ? certs.length : categoryCounts[cat] || 0;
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
                {cat} ({count})
              </button>
            );
          })}
        </div>

        {/* Main Content + Right Sidebar */}
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6 items-start">
          {/* Certificates Cards */}
          <div className="xl:col-span-3">
            {loading ? (
              <div className="bg-white rounded-2xl border border-[#ebe9e1] p-12 text-center text-sm text-gray-500">
                Loading certificates...
              </div>
            ) : filteredCerts.length === 0 ? (
              <div className="text-center py-16 bg-white border border-dashed border-[#d8d5ca] rounded-2xl">
                <div className="w-14 h-14 rounded-2xl bg-[#edf6df] text-[#286313] flex items-center justify-center mx-auto mb-4">
                  <IconAward className="w-7 h-7" />
                </div>
                <h2 className="text-lg font-extrabold text-[#111c14] mb-1">No Certificates Yet</h2>
                <p className="text-gray-500 text-xs max-w-sm mx-auto">
                  Attend an event and have your QR code scanned to earn your official certificate.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredCerts.map((cert, idx) => {
                  const category = getCertCategory(cert);
                  const catTheme = getCategoryTheme(category);
                  return (
                    <Tilt3DCard
                      key={cert._id}
                      maxTilt={7}
                      scale={1.018}
                      glareColor="rgba(245, 212, 120, 0.22)"
                      className={`bg-white border border-[#ebe9e1] rounded-2xl p-5 shadow-[0_4px_16px_rgba(11,33,19,0.05)] hover:shadow-[0_18px_36px_rgba(11,33,19,0.12)] transition-shadow duration-300 flex flex-col animate-ev-rise ev-stagger-${(idx % 6) + 1}`}
                    >
                      {/* Certificate Visual Header */}
                      <div className="relative h-40 rounded-xl overflow-hidden bg-gradient-to-br from-[#0a2314] via-[#0e2e1a] to-[#081a0e] p-4 flex flex-col items-center justify-center text-center mb-4">
                        <div className="absolute -left-6 -top-6 w-24 h-24 rounded-full bg-[#a8e86b]/20 blur-xl" />
                        <div className="absolute -right-6 -bottom-6 w-28 h-28 rounded-full bg-[#a8e86b]/25 blur-xl" />
                        <div className="relative z-10 flex flex-col items-center">
                          <EvangerLogo showSubtitle={false} size="sm" theme="dark" />
                          <div className="mt-3 flex items-center gap-2">
                            <span className="text-[#a8e86b] text-lg">🌿</span>
                            <div>
                              <p className="text-white font-extrabold text-sm tracking-[0.14em] uppercase leading-tight">
                                CERTIFICATE
                              </p>
                              <p className="text-[10px] font-semibold text-[#c5d6ca] tracking-[0.25em] uppercase">
                                OF PARTICIPATION
                              </p>
                            </div>
                            <span className="text-[#a8e86b] text-lg">🌿</span>
                          </div>
                        </div>
                      </div>

                      <h3 className="text-lg font-extrabold text-[#111c14] mb-2">
                        {cert.eventId?.title || 'Event Certificate'}
                      </h3>

                      <div className="mb-3">
                        <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${catTheme.tagBg}`}>
                          {category}
                        </span>
                      </div>

                      <div className="text-xs text-[#59655c] space-y-1.5 mb-5 flex-grow">
                        <p className="flex items-center gap-2">
                          <IconCheckCircle className="w-3.5 h-3.5 text-[#3e8c22] shrink-0" />
                          <span>
                            Verified ID:{' '}
                            <strong className="font-mono text-[#111c14]">{cert.certificateId}</strong>
                          </span>
                        </p>
                        {cert.eventId?.date && (
                          <p className="flex items-center gap-2">
                            <IconCalendar className="w-3.5 h-3.5 text-[#3e8c22] shrink-0" />
                            <span>
                              Event Date:{' '}
                              {new Date(cert.eventId.date).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })}
                            </span>
                          </p>
                        )}
                        {cert.eventId?.venue && (
                          <p className="flex items-center gap-2">
                            <svg className="w-3.5 h-3.5 text-[#3e8c22] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                              <circle cx="12" cy="10" r="3" />
                            </svg>
                            <span>Venue: {cert.eventId.venue}</span>
                          </p>
                        )}
                        <p className="flex items-center gap-2">
                          <IconCalendar className="w-3.5 h-3.5 text-[#3e8c22] shrink-0" />
                          <span>Issued: {new Date(cert.createdAt).toLocaleDateString()}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleDownload(cert.certificateUrl)}
                          className="ev-shimmer-hover flex-1 bg-[#0b2113] hover:bg-[#143520] text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-sm transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                        >
                          <IconDownload className="w-3.5 h-3.5 text-[#a8e86b]" />
                          <span>Download PDF</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewCert(cert)}
                          className="w-10 h-10 rounded-xl border border-[#e5e3da] bg-white hover:bg-[#f7f6f1] hover:scale-105 active:scale-95 text-[#111c14] flex items-center justify-center transition-all"
                          title="Preview Certificate"
                        >
                          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                        </button>
                      </div>
                    </Tilt3DCard>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Summary & Quick Actions */}
          <div className="space-y-5">
            <Tilt3DCard
              maxTilt={6}
              scale={1.015}
              className="bg-white rounded-2xl border border-[#ebe9e1] p-6 shadow-[0_4px_16px_rgba(11,33,19,0.05)] animate-ev-rise ev-stagger-2"
            >
              <h2 className="text-sm font-extrabold text-[#111c14] flex items-center gap-2 mb-4">
                <IconAward className="w-4 h-4 text-[#3e8c22]" /> Certificate Summary
              </h2>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-4xl font-extrabold text-[#111c14] leading-none">
                    <AnimatedCounter value={certs.length} />
                  </p>
                  <p className="text-xs font-medium text-[#6c776e] mt-1.5">Total Certificates</p>
                  <p className="text-[10.5px] font-semibold text-[#3e8c22] mt-1">Click seal to flip 3D →</p>
                </div>
                <Interactive3DMedallion count={certs.length} />
              </div>
            </Tilt3DCard>

            <div className="bg-white rounded-2xl border border-[#ebe9e1] p-6 shadow-[0_2px_12px_rgba(11,33,19,0.04)]">
              <h2 className="text-sm font-extrabold text-[#111c14] flex items-center gap-2 mb-4">
                <span className="text-[#47a426]">⚡</span> Quick Actions
              </h2>
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setVerifyResult(null);
                    setVerifyQuery('');
                    setVerifyOpen(true);
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-3 rounded-xl bg-[#f7f8f3] hover:bg-[#eaf4dc] border border-[#ebe9e1] text-xs font-bold text-[#111c14] transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <IconCheckCircle className="w-4 h-4 text-[#286313]" />
                    Verify a Certificate
                  </span>
                  <span>›</span>
                </button>
                <button
                  type="button"
                  onClick={handleShareAll}
                  className="w-full flex items-center justify-between px-3.5 py-3 rounded-xl bg-[#f7f8f3] hover:bg-[#eaf4dc] border border-[#ebe9e1] text-xs font-bold text-[#111c14] transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <span className="text-[#286313]">🔗</span>
                    {shareCopied ? 'Copied to Clipboard!' : 'Share My Certificates'}
                  </span>
                  <span>›</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Certificate PDF Preview Modal */}
      {previewCert && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-ev-backdrop">
          <div className="bg-white rounded-2xl border border-[#ebe9e1] max-w-3xl w-full overflow-hidden shadow-2xl animate-ev-modal">
            <div className="bg-[#0b2113] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-sm">{previewCert.eventId?.title || 'Certificate Preview'}</h3>
                <p className="text-[11px] text-[#a8e86b] font-mono">{previewCert.certificateId}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownload(previewCert.certificateUrl)}
                  className="px-3.5 py-1.5 rounded-lg bg-[#a8e86b] text-[#0b2113] text-xs font-bold"
                >
                  Download PDF
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewCert(null)}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-sm"
                >
                  ✕
                </button>
              </div>
            </div>
            <div className="h-[70vh] bg-[#f7f6f1]">
              <iframe
                src={`http://localhost:5000${previewCert.certificateUrl}`}
                title="Certificate PDF"
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}

      {/* Verify Certificate Modal */}
      {verifyOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 animate-ev-backdrop">
          <div className="bg-white rounded-2xl border border-[#ebe9e1] max-w-md w-full p-6 shadow-2xl animate-ev-modal">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-extrabold text-[#111c14]">Verify Certificate ID</h3>
              <button
                type="button"
                onClick={() => setVerifyOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-xs"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-gray-500 mb-4">
              Enter a certificate ID (e.g. from your earned certificates) to verify its authenticity.
            </p>
            <form onSubmit={handleVerify} className="space-y-3">
              <input
                type="text"
                value={verifyQuery}
                onChange={(e) => setVerifyQuery(e.target.value)}
                placeholder="CERT-2026-XXXXXX"
                required
                className="w-full px-4 py-2.5 rounded-xl border border-[#e5e3da] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#a8e86b]"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#0b2113] text-white text-xs font-bold hover:bg-[#143520]"
              >
                Verify ID
              </button>
            </form>

            {verifyResult && (
              <div
                className={`mt-4 p-4 rounded-xl text-xs ${
                  verifyResult.found
                    ? 'bg-[#edf6df] border border-[#b8e688] text-[#1c4b14]'
                    : 'bg-red-50 border border-red-200 text-red-700'
                }`}
              >
                {verifyResult.found ? (
                  <div className="space-y-1">
                    <p className="font-extrabold">✓ Valid Certificate Verified</p>
                    <p>Event: {verifyResult.cert.eventId?.title}</p>
                    <p>Recipient: {user?.name}</p>
                    <p>Issued: {new Date(verifyResult.cert.createdAt).toLocaleDateString()}</p>
                  </div>
                ) : (
                  <p className="font-bold">No matching certificate found in your records.</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default Certificates;
