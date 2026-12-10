import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import DashboardLayout from '../../layouts/DashboardLayout';
import { IconCalendar, IconMapPin, IconSparkles } from '../../components/Icons';
import {
  lostFoundApi,
  resolveMediaUrl,
  getStatusBadgeStyle,
  formatStatusLabel,
  formatDateShort,
} from '../../utils/lostFoundApi';

const AIMatchingResults = () => {
  const { lostItemId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { token } = useSelector((state) => state.auth);

  const [myReports, setMyReports] = useState([]);
  const [selectedReportId, setSelectedReportId] = useState(lostItemId || '');
  const [lostItem, setLostItem] = useState(location.state?.lostItem || null);
  const [matches, setMatches] = useState(location.state?.initialMatches || []);
  const [loading, setLoading] = useState(true);
  const [claimingId, setClaimingId] = useState('');
  const [detailFound, setDetailFound] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (lostItemId) setSelectedReportId(lostItemId);
  }, [lostItemId]);

  useEffect(() => {
    let active = true;
    const loadReportsAndMatches = async () => {
      setLoading(true);
      setError('');
      try {
        const repRes = await lostFoundApi.getLostItems({}, token);
        const list = repRes.data.data || [];
        if (!active) return;
        setMyReports(list);

        const targetId = lostItemId || selectedReportId || list[0]?._id || '';
        if (targetId) {
          setSelectedReportId(targetId);
          const matchRes = await lostFoundApi.runMatching(targetId, { topK: 5 }, token);
          if (!active) return;
          setLostItem(matchRes.data.data.lostItem);
          setMatches(matchRes.data.data.matches || []);
        } else {
          setMatches([]);
        }
      } catch (err) {
        if (!active) return;
        setError(err.response?.data?.error || 'Unable to compute AI matches.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadReportsAndMatches();
    return () => {
      active = false;
    };
  }, [lostItemId, token]);

  const handleReportSwitch = async (nextId) => {
    setSelectedReportId(nextId);
    navigate(`/lost-found/matches/${nextId}`);
  };

  const handleClaimItem = async (match) => {
    if (!lostItem?._id || !match?.foundItem?._id) return;
    setClaimingId(match.foundItem._id);
    setError('');
    try {
      const res = await lostFoundApi.createClaim(
        {
          lostItemId: lostItem._id,
          foundItemId: match.foundItem._id,
          similarityScore: match.similarityScore,
          scoreBreakdown: match.breakdown,
        },
        token
      );
      const { claim, token: claimToken, qrCode, instructions } = res.data.data;
      navigate(`/lost-found/claims/${claim._id}`, {
        state: { claim, claimToken, qrCode, instructions },
      });
    } catch (err) {
      if (err.response?.status === 409 && err.response?.data?.claimId) {
        navigate(`/lost-found/claims/${err.response.data.claimId}`);
        return;
      }
      setError(err.response?.data?.error || 'Failed to submit claim.');
    } finally {
      setClaimingId('');
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="flex items-center gap-2 text-xs font-bold text-[#68756b]">
          <Link to="/lost-found" className="hover:text-[#1B2820]">
            ← Lost &amp; Found
          </Link>
          <span>›</span>
          <span className="text-[#1B2820]">Matching Results</span>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111c14] flex items-center gap-2">
              <IconSparkles className="w-6 h-6 text-[#3e8c22]" />
              <span>AI Matching Results</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#68756b] mt-1">
              {matches.length > 0
                ? `We found ${matches.length} similar item${matches.length === 1 ? '' : 's'} from active Lost & Found records. AI suggests candidates; physical verification is required.`
                : 'Local OpenCLIP ViT-B/32 visual & metadata similarity suggestions.'}
            </p>
          </div>

          {myReports.length > 0 && (
            <select
              value={selectedReportId}
              onChange={(e) => handleReportSwitch(e.target.value)}
              className="px-4 py-2.5 rounded-xl bg-white border border-[#e5e3da] text-xs font-bold text-[#111c14] shadow-sm"
            >
              {myReports.map((r) => (
                <option key={r._id} value={r._id}>
                  Report: {r.title} ({r.color})
                </option>
              ))}
            </select>
          )}
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
            {error}
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-3xl border border-[#ebe9e1] p-12 text-center text-sm text-gray-500">
            Running OpenCLIP ViT-B/32 similarity ranking...
          </div>
        ) : myReports.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#ebe9e1] p-12 text-center">
            <p className="text-base font-extrabold text-[#111c14] mb-1">No Lost Reports Yet</p>
            <p className="text-xs text-[#68756b] mb-5">
              Report your lost item with a photograph first so local AI can search for matching found items.
            </p>
            <Link
              to="/lost-found/report"
              className="inline-block px-5 py-2.5 rounded-xl bg-[#1B2820] text-white text-xs font-bold"
            >
              Report Lost Item →
            </Link>
          </div>
        ) : matches.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#ebe9e1] p-12 text-center">
            <p className="text-base font-extrabold text-[#111c14] mb-1">
              No Active Found Items Matched Yet
            </p>
            <p className="text-xs text-[#68756b] mb-4">
              Your report &quot;{lostItem?.title}&quot; is saved. You will be notified as soon as matching items are logged by Lost &amp; Found staff.
            </p>
            <Link
              to="/lost-found/my-reports"
              className="inline-block px-5 py-2.5 rounded-xl bg-[#edf6df] text-[#286313] text-xs font-bold"
            >
              View My Lost Reports
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {matches.map((m, idx) => {
              const item = m.foundItem;
              const isBest = idx === 0;
              return (
                <div
                  key={item._id}
                  className={`bg-white rounded-3xl border p-5 shadow-sm transition-all flex flex-col md:flex-row md:items-center justify-between gap-5 relative ${
                    isBest ? 'border-[#82c951] ring-1 ring-[#a8e86b]/50' : 'border-[#ebe9e1]'
                  }`}
                >
                  {isBest && (
                    <span className="absolute -top-2.5 left-5 px-3 py-0.5 rounded-full bg-[#3e8c22] text-white text-[10.5px] font-extrabold shadow-sm">
                      Best Match
                    </span>
                  )}

                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 min-w-0 flex-1">
                    <img
                      src={resolveMediaUrl(item.imageUrls?.[0])}
                      alt={item.title}
                      className="w-full sm:w-32 h-36 sm:h-24 rounded-2xl object-cover border border-[#ebe9e1] shrink-0"
                    />
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-extrabold text-[#111c14]">
                          {item.title} {item.brand ? `(${item.brand})` : ''}
                        </h3>
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${getStatusBadgeStyle(item.status)}`}>
                          {formatStatusLabel(item.status)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#536056]">
                        <span className="px-2 py-0.5 rounded-md bg-[#f5f4ef] font-semibold">
                          {item.category}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-[#f5f4ef] font-semibold">
                          {item.color}
                        </span>
                        {item.eventId?.title && (
                          <span className="px-2 py-0.5 rounded-md bg-[#edf6df] text-[#286313] font-semibold">
                            {item.eventId.title}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-xs text-[#68756b]">
                        <span className="flex items-center gap-1">
                          <IconCalendar className="w-3.5 h-3.5 text-[#3e8c22]" />
                          Found: {formatDateShort(item.foundDate)}
                        </span>
                        {item.foundLocation && (
                          <span className="flex items-center gap-1">
                            <IconMapPin className="w-3.5 h-3.5 text-[#3e8c22]" />
                            Location: {item.foundLocation}
                          </span>
                        )}
                      </div>

                      <p className="text-[11px] text-[#8A9A86] font-medium">
                        Ranking Signals — Visual {Math.round(m.breakdown?.visual || 0)}% • Category {Math.round(m.breakdown?.category || 0)}% • Color {Math.round(m.breakdown?.color || 0)}% • Context {Math.round(m.breakdown?.context || 0)}%
                      </p>
                    </div>
                  </div>

                  {/* Right: Score + Claim CTA */}
                  <div className="flex sm:flex-row md:flex-col items-center md:items-end justify-between gap-3 shrink-0 border-t md:border-t-0 pt-3 md:pt-0 border-[#f0eee6]">
                    <div className="text-left md:text-right">
                      <p className="text-2xl font-extrabold text-[#286313] leading-none">
                        {Math.round(m.similarityScore)}%
                      </p>
                      <p className="text-[11px] font-bold text-[#68756b] mt-0.5">Match Score</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDetailFound(m)}
                        className="px-3.5 py-2.5 rounded-xl border border-[#e5e3da] bg-[#faf9f5] hover:bg-[#f0efe8] text-xs font-bold text-[#111c14]"
                      >
                        View Details
                      </button>
                      <button
                        type="button"
                        disabled={claimingId === item._id}
                        onClick={() => handleClaimItem(m)}
                        className="ev-shimmer-hover px-4 py-2.5 rounded-xl bg-[#3e8c22] hover:bg-[#286313] text-white text-xs font-extrabold shadow-sm disabled:opacity-60"
                      >
                        {claimingId === item._id ? 'Generating Token...' : 'THIS IS MY ITEM – CLAIM ITEM'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Public Item Details Modal (No private details exposed!) */}
      {detailFound && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 animate-ev-backdrop">
          <div className="bg-white rounded-3xl border border-[#ebe9e1] max-w-md w-full p-6 shadow-2xl animate-ev-modal">
            <div className="flex items-start justify-between mb-3">
              <h3 className="text-lg font-extrabold text-[#111c14]">{detailFound.foundItem.title}</h3>
              <button
                type="button"
                onClick={() => setDetailFound(null)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-sm"
              >
                ✕
              </button>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2 mb-3">
              {(detailFound.foundItem.imageUrls || []).map((u, i) => (
                <img
                  key={i}
                  src={resolveMediaUrl(u)}
                  alt="Found item"
                  className="w-32 h-24 rounded-xl object-cover border border-[#ebe9e1] shrink-0"
                />
              ))}
            </div>
            <p className="text-xs text-[#536056] mb-3">{detailFound.foundItem.description}</p>
            <div className="bg-[#faf9f5] rounded-xl p-3 text-xs space-y-1 mb-4">
              <p><strong>Category:</strong> {detailFound.foundItem.category}</p>
              <p><strong>Color:</strong> {detailFound.foundItem.color}</p>
              {detailFound.foundItem.brand && <p><strong>Brand:</strong> {detailFound.foundItem.brand}</p>}
              <p><strong>Found Date:</strong> {formatDateShort(detailFound.foundItem.foundDate)}</p>
              {detailFound.foundItem.foundLocation && (
                <p><strong>Found Location:</strong> {detailFound.foundItem.foundLocation}</p>
              )}
              {detailFound.foundItem.eventId?.title && (
                <p><strong>Event:</strong> {detailFound.foundItem.eventId.title}</p>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDetailFound(null)}
                className="px-4 py-2 rounded-xl bg-gray-100 text-xs font-bold"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = detailFound;
                  setDetailFound(null);
                  handleClaimItem(target);
                }}
                className="px-4 py-2 rounded-xl bg-[#3e8c22] text-white text-xs font-bold"
              >
                THIS IS MY ITEM – CLAIM ITEM
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default AIMatchingResults;
