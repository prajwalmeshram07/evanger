import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import DashboardLayout from '../../layouts/DashboardLayout';
import HeroBanner from '../../components/HeroBanner';
import { IconCheckCircle, IconClock, IconQR, IconSearch, IconXCircle } from '../../components/Icons';
import {
  lostFoundApi,
  resolveMediaUrl,
  getStatusBadgeStyle,
  formatStatusLabel,
  formatDateShort,
} from '../../utils/lostFoundApi';

const MODE_CONFIG = {
  CLAIM_PENDING: {
    prefix: 'Pending',
    highlight: 'Claims',
    subtitle: 'Claims waiting for claimant visit, token verification, and physical handover.',
    icon: IconClock,
  },
  COMPLETED: {
    prefix: 'Completed',
    highlight: 'Handovers',
    subtitle: 'Audit log of physically verified claims and items returned to owners.',
    icon: IconCheckCircle,
  },
  REJECTED: {
    prefix: 'Rejected',
    highlight: 'Claims',
    subtitle: 'Claims declined during verification with documented rejection reasons.',
    icon: IconXCircle,
  },
};

const ClaimsManager = ({ defaultStatus = 'CLAIM_PENDING' }) => {
  const { token } = useSelector((state) => state.auth);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(defaultStatus);
  const [error, setError] = useState('');
  const [selectedClaim, setSelectedClaim] = useState(null);

  useEffect(() => {
    setStatusFilter(defaultStatus);
  }, [defaultStatus]);

  const loadClaims = async () => {
    setLoading(true);
    try {
      const res = await lostFoundApi.getAllClaims(
        { status: statusFilter, search: search.trim() || undefined },
        token
      );
      setClaims(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load claims');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClaims();
  }, [statusFilter]);

  const cfg = MODE_CONFIG[defaultStatus] || MODE_CONFIG.CLAIM_PENDING;
  const BannerIcon = cfg.icon;

  return (
    <DashboardLayout>
      <div className="max-w-[1380px] mx-auto space-y-6">
        <HeroBanner
          icon={<BannerIcon className="w-6 h-6" />}
          titlePrefix={cfg.prefix}
          titleHighlight={cfg.highlight}
          subtitle={cfg.subtitle}
          rightContent={
            <Link
              to="/lost-found-admin/verify-token"
              className="inline-flex items-center gap-2 bg-[#a8e86b] hover:brightness-105 text-[#0b2113] px-5 py-2.5 rounded-xl font-bold text-xs shadow-lg"
            >
              <IconQR className="w-4 h-4" />
              <span>Verify Claim Token</span>
            </Link>
          }
        />

        {error && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
            {error}
          </div>
        )}

        <div className="bg-white rounded-2xl border border-[#ebe9e1] p-4 shadow-sm flex flex-col md:flex-row gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadClaims();
            }}
            className="flex-1 relative flex items-center gap-2"
          >
            <IconSearch className="w-4 h-4 text-gray-400 absolute left-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search claimant name, student ID, email, or item..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da] text-xs"
            />
            <button type="submit" className="px-4 py-2.5 rounded-xl bg-[#0b2113] text-white text-xs font-bold">
              Search
            </button>
          </form>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da] text-xs font-semibold"
          >
            <option value="CLAIM_PENDING">Pending Verification</option>
            <option value="COMPLETED">Completed Handovers</option>
            <option value="REJECTED">Rejected Claims</option>
            <option value="EXPIRED">Expired Claims</option>
            <option value="ALL">All Claims</option>
          </select>
        </div>

        <div className="bg-white rounded-2xl border border-[#ebe9e1] shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-sm text-gray-500">Loading claims...</div>
          ) : claims.length === 0 ? (
            <div className="p-12 text-center text-xs text-gray-500">
              No claims found in this status.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f9f8f4] border-b border-[#efede6] text-[10.5px] font-extrabold uppercase tracking-wider text-[#6f7b72]">
                    <th className="py-3.5 px-5">Found Item</th>
                    <th className="py-3.5 px-4">Claimant</th>
                    <th className="py-3.5 px-4">Token Ref</th>
                    <th className="py-3.5 px-4">AI Score</th>
                    <th className="py-3.5 px-4">Submitted / Reviewed</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f2f0e9] text-xs">
                  {claims.map((c) => (
                    <tr key={c._id} className="hover:bg-[#faf9f5]">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <img
                            src={resolveMediaUrl(c.foundItemId?.imageUrls?.[0])}
                            alt={c.foundItemId?.title || 'Item'}
                            className="w-11 h-10 rounded-lg object-cover border border-[#ebe9e1]"
                          />
                          <div>
                            <p className="font-bold text-[#111c14]">{c.foundItemId?.title}</p>
                            <p className="text-[11px] text-[#6c776e]">{c.foundItemId?.foundLocation}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-[#111c14]">{c.claimantId?.name}</p>
                        <p className="text-[11px] text-[#6c776e] capitalize">
                          {c.claimantRole} • {c.claimantId?.collegeId || c.claimantId?.email}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px] text-[#2C362B]">{c.tokenMasked}</td>
                      <td className="py-3.5 px-4 font-extrabold text-[#286313]">
                        {Math.round(c.similarityScore || 0)}%
                      </td>
                      <td className="py-3.5 px-4 text-[#536056]">
                        <p>{formatDateShort(c.createdAt)}</p>
                        {c.reviewedBy && (
                          <p className="text-[11px] text-[#6c776e]">By {c.reviewedBy.name}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`text-[10.5px] font-bold px-2.5 py-1 rounded-full ${getStatusBadgeStyle(c.status)}`}>
                          {formatStatusLabel(c.status)}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedClaim(c)}
                            className="px-3 py-1.5 rounded-lg bg-[#f5f4ef] hover:bg-[#e6f5d5] text-[#111c14] font-bold"
                          >
                            Audit Log
                          </button>
                          {c.status === 'CLAIM_PENDING' && (
                            <Link
                              to="/lost-found-admin/verify-token"
                              className="px-3 py-1.5 rounded-lg bg-[#0b2113] text-white font-bold"
                            >
                              Verify
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Audit & Rejection Detail Modal */}
      {selectedClaim && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 animate-ev-backdrop">
          <div className="bg-white rounded-3xl border border-[#ebe9e1] max-w-lg w-full p-6 shadow-2xl animate-ev-modal">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-extrabold text-[#111c14]">Claim Audit Record</h3>
                <p className="text-xs text-[#6c776e]">
                  {selectedClaim.foundItemId?.title} • {selectedClaim.claimantId?.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedClaim(null)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-sm"
              >
                ✕
              </button>
            </div>

            {selectedClaim.rejectionReason && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 mb-4">
                <p className="font-bold">Rejection Reason:</p>
                <p>{selectedClaim.rejectionReason}</p>
              </div>
            )}

            <div className="space-y-2.5 max-h-60 overflow-y-auto">
              {(selectedClaim.auditLogs || []).map((log, i) => (
                <div key={i} className="p-3 rounded-xl bg-[#faf9f5] border border-[#efede6] text-xs">
                  <div className="flex justify-between font-bold text-[#111c14]">
                    <span>{log.action}</span>
                    <span className="text-[11px] text-[#6c776e]">
                      {new Date(log.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-[#536056] mt-0.5">{log.note}</p>
                  <p className="text-[10.5px] text-[#6c776e] mt-0.5">Actor Role: {log.actorRole}</p>
                </div>
              ))}
            </div>

            <div className="flex justify-end mt-4">
              <button
                type="button"
                onClick={() => setSelectedClaim(null)}
                className="px-4 py-2 rounded-xl bg-[#0b2113] text-white text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default ClaimsManager;
