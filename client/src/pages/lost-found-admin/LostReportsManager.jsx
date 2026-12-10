import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import DashboardLayout from '../../layouts/DashboardLayout';
import HeroBanner from '../../components/HeroBanner';
import { IconSearch, IconSparkles } from '../../components/Icons';
import {
  LF_CATEGORIES,
  lostFoundApi,
  resolveMediaUrl,
  getStatusBadgeStyle,
  formatStatusLabel,
  formatDateShort,
} from '../../utils/lostFoundApi';

const LostReportsManager = ({ mode = 'reports' }) => {
  const { token } = useSelector((state) => state.auth);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [error, setError] = useState('');

  const [matchingFor, setMatchingFor] = useState(null);
  const [matchResult, setMatchResult] = useState(null);
  const [matchLoading, setMatchLoading] = useState(false);

  const loadReports = async () => {
    setLoading(true);
    try {
      const res = await lostFoundApi.getLostItems(
        { search: search.trim() || undefined, category, status },
        token
      );
      setReports(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load lost reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [category, status]);

  const handleRunMatch = async (report) => {
    setMatchingFor(report);
    setMatchLoading(true);
    setMatchResult(null);
    try {
      const res = await lostFoundApi.runMatching(report._id, { topK: 5 }, token);
      setMatchResult(res.data.data);
      loadReports();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to run local AI matching');
    } finally {
      setMatchLoading(false);
    }
  };

  const isAIMode = mode === 'ai-matches';

  return (
    <DashboardLayout>
      <div className="max-w-[1380px] mx-auto space-y-6">
        <HeroBanner
          icon={<IconSparkles className="w-6 h-6" />}
          titlePrefix={isAIMode ? 'Local AI' : 'Lost Item'}
          titleHighlight={isAIMode ? 'Matches' : 'Reports'}
          subtitle={
            isAIMode
              ? 'Run and inspect OpenCLIP ViT-B/32 visual + metadata similarity suggestions (75% visual, 25% metadata).'
              : 'All student and volunteer lost-belonging reports across campus and events.'
          }
        />

        {error && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex justify-between">
            <span>{error}</span>
            <button type="button" onClick={() => setError('')}>✕</button>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-[#ebe9e1] p-4 shadow-sm flex flex-col md:flex-row gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadReports();
            }}
            className="flex-1 relative flex items-center gap-2"
          >
            <IconSearch className="w-4 h-4 text-gray-400 absolute left-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search lost item title, color, brand, location..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da] text-xs"
            />
            <button type="submit" className="px-4 py-2.5 rounded-xl bg-[#0b2113] text-white text-xs font-bold">
              Search
            </button>
          </form>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da] text-xs font-semibold"
          >
            <option value="ALL">All Categories</option>
            {LF_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da] text-xs font-semibold"
          >
            <option value="ALL">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="MATCH_FOUND">Match Found</option>
            <option value="CLAIM_PENDING">Claim Pending</option>
            <option value="CLOSED">Closed</option>
          </select>
        </div>

        <div className="bg-white rounded-2xl border border-[#ebe9e1] shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-sm text-gray-500">Loading lost reports...</div>
          ) : reports.length === 0 ? (
            <div className="p-12 text-center text-xs text-gray-500">No lost reports match your filter.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f9f8f4] border-b border-[#efede6] text-[10.5px] font-extrabold uppercase tracking-wider text-[#6f7b72]">
                    <th className="py-3.5 px-5">Item</th>
                    <th className="py-3.5 px-4">Reported By</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Lost Date & Location</th>
                    <th className="py-3.5 px-4">AI Matches</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f2f0e9] text-xs">
                  {reports.map((rep) => (
                    <tr key={rep._id} className="hover:bg-[#faf9f5]">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <img
                            src={resolveMediaUrl(rep.imageUrls?.[0])}
                            alt={rep.title}
                            className="w-12 h-10 rounded-lg object-cover border border-[#ebe9e1]"
                          />
                          <div>
                            <p className="font-bold text-[#111c14]">{rep.title}</p>
                            <p className="text-[11px] text-[#6c776e]">{rep.color} {rep.brand ? `• ${rep.brand}` : ''}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-[#111c14]">{rep.reportedBy?.name}</p>
                        <p className="text-[11px] text-[#6c776e] capitalize">
                          {rep.reporterRole} • {rep.reportedBy?.collegeId || rep.reportedBy?.email}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 font-semibold">{rep.category}</td>
                      <td className="py-3.5 px-4 text-[#536056]">
                        <p>{formatDateShort(rep.lostDate)}</p>
                        <p className="text-[11px] text-[#6c776e]">{rep.location}</p>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-[#286313]">{rep.matchCount || 0} candidates</td>
                      <td className="py-3.5 px-4">
                        <span className={`text-[10.5px] font-bold px-2.5 py-1 rounded-full ${getStatusBadgeStyle(rep.status)}`}>
                          {formatStatusLabel(rep.status)}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => handleRunMatch(rep)}
                          className="px-3.5 py-1.5 rounded-lg bg-[#0b2113] text-white text-xs font-bold hover:bg-[#143520]"
                        >
                          Run / View AI Match
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* AI Match Inspection Modal */}
      {matchingFor && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-ev-backdrop">
          <div className="bg-white rounded-3xl border border-[#ebe9e1] max-w-3xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto animate-ev-modal">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-extrabold text-[#111c14]">
                  AI Similarity Candidates — {matchingFor.title}
                </h3>
                <p className="text-xs text-[#6c776e]">
                  Reported by {matchingFor.reportedBy?.name} ({matchingFor.reporterRole}). Suggestions require physical verification.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMatchingFor(null)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-sm"
              >
                ✕
              </button>
            </div>

            {matchLoading ? (
              <div className="p-10 text-center text-sm text-gray-500">
                Running OpenCLIP ViT-B/32 cosine similarity ranking...
              </div>
            ) : !matchResult || matchResult.matches?.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[#faf9f5] text-center text-xs text-gray-500">
                No active unreturned found items matched this report.
              </div>
            ) : (
              <div className="space-y-3">
                {matchResult.matches.map((m, idx) => (
                  <div
                    key={m.foundItem._id}
                    className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      idx === 0 ? 'bg-[#f4f9ed] border-[#a8e86b]' : 'bg-[#faf9f5] border-[#ebe9e1]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <img
                        src={resolveMediaUrl(m.foundItem.imageUrls?.[0])}
                        alt={m.foundItem.title}
                        className="w-16 h-16 rounded-xl object-cover border border-[#ebe9e1] shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          {idx === 0 && (
                            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#3e8c22] text-white">
                              Top Candidate
                            </span>
                          )}
                          <h4 className="text-sm font-extrabold text-[#111c14] truncate">{m.foundItem.title}</h4>
                        </div>
                        <p className="text-xs text-[#536056] mt-0.5">
                          {m.foundItem.category} • {m.foundItem.color} • Storage: {m.foundItem.storageLocation}
                        </p>
                        <p className="text-[11px] text-[#6c776e] mt-0.5">
                          Visual {m.breakdown?.visual}% | Cat {m.breakdown?.category}% | Color {m.breakdown?.color}% | Desc {m.breakdown?.description}% | Ctx {m.breakdown?.context}%
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xl font-extrabold text-[#286313]">{Math.round(m.similarityScore)}%</p>
                      <p className="text-[10px] font-bold text-[#6c776e]">Ranking Score</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default LostReportsManager;
