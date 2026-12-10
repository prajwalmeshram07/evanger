import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import DashboardLayout from '../../layouts/DashboardLayout';
import { IconCheckCircle, IconClock, IconQR, IconShield } from '../../components/Icons';
import {
  lostFoundApi,
  resolveMediaUrl,
  getStatusBadgeStyle,
  formatStatusLabel,
  formatDateShort,
} from '../../utils/lostFoundApi';

export const MyLostReports = () => {
  const { token } = useSelector((state) => state.auth);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    lostFoundApi
      .getLostItems({}, token)
      .then((res) => setReports(res.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [token]);

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <Link to="/lost-found" className="text-xs font-bold text-[#68756b] hover:text-[#1B2820]">
              ← Back to Lost &amp; Found
            </Link>
            <h1 className="text-2xl font-extrabold text-[#111c14] mt-1">My Lost Reports</h1>
          </div>
          <Link
            to="/lost-found/report"
            className="px-4 py-2.5 rounded-xl bg-[#1B2820] text-white text-xs font-bold"
          >
            + Report Lost Item
          </Link>
        </div>

        <div className="bg-white rounded-2xl border border-[#ebe9e1] shadow-sm overflow-hidden">
          {loading ? (
            <p className="p-10 text-center text-xs text-gray-500">Loading your lost reports...</p>
          ) : reports.length === 0 ? (
            <p className="p-10 text-center text-xs text-gray-500">No lost item reports submitted yet.</p>
          ) : (
            <div className="divide-y divide-[#f2f0e9]">
              {reports.map((r) => (
                <div key={r._id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <img
                      src={resolveMediaUrl(r.imageUrls?.[0])}
                      alt={r.title}
                      className="w-16 h-14 rounded-xl object-cover border border-[#ebe9e1]"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-extrabold text-[#111c14]">{r.title}</h3>
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${getStatusBadgeStyle(r.status)}`}>
                          {formatStatusLabel(r.status)}
                        </span>
                      </div>
                      <p className="text-xs text-[#68756b] mt-1">
                        {r.category} • {r.color} • Lost on {formatDateShort(r.lostDate)} at {r.location}
                      </p>
                    </div>
                  </div>
                  <Link
                    to={`/lost-found/matches/${r._id}`}
                    className="px-4 py-2 rounded-xl bg-[#edf6df] hover:bg-[#dff0c8] text-[#286313] text-xs font-bold shrink-0 text-center"
                  >
                    View AI Matches ({r.matchCount || 0}) →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export const MyClaims = () => {
  const { token } = useSelector((state) => state.auth);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    lostFoundApi
      .getMyClaims(token)
      .then((res) => setClaims(res.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [token]);

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <Link to="/lost-found" className="text-xs font-bold text-[#68756b] hover:text-[#1B2820]">
              ← Back to Lost &amp; Found
            </Link>
            <h1 className="text-2xl font-extrabold text-[#111c14] mt-1">My Claims &amp; Verification Tokens</h1>
          </div>
          <Link
            to="/lost-found/matches"
            className="px-4 py-2.5 rounded-xl bg-[#1B2820] text-white text-xs font-bold"
          >
            Browse AI Matches
          </Link>
        </div>

        <div className="bg-white rounded-2xl border border-[#ebe9e1] shadow-sm overflow-hidden">
          {loading ? (
            <p className="p-10 text-center text-xs text-gray-500">Loading your claims...</p>
          ) : claims.length === 0 ? (
            <p className="p-10 text-center text-xs text-gray-500">You have not submitted any item claims yet.</p>
          ) : (
            <div className="divide-y divide-[#f2f0e9]">
              {claims.map((c) => (
                <div key={c._id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <img
                      src={resolveMediaUrl(c.foundItemId?.imageUrls?.[0])}
                      alt={c.foundItemId?.title || 'Found Item'}
                      className="w-16 h-14 rounded-xl object-cover border border-[#ebe9e1]"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-extrabold text-[#111c14]">{c.foundItemId?.title}</h3>
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${getStatusBadgeStyle(c.status)}`}>
                          {formatStatusLabel(c.status)}
                        </span>
                      </div>
                      <p className="text-xs text-[#68756b] mt-1">
                        Token: <span className="font-mono font-bold text-[#111c14]">{c.token || c.tokenMasked}</span> • Submitted {formatDateShort(c.createdAt)}
                      </p>
                      {c.rejectionReason && (
                        <p className="text-xs text-red-600 mt-1">Reason: {c.rejectionReason}</p>
                      )}
                    </div>
                  </div>
                  <Link
                    to={`/lost-found/claims/${c._id}`}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1B2820] text-white text-xs font-bold shrink-0"
                  >
                    <IconQR className="w-4 h-4 text-[#a8e86b]" />
                    <span>{c.status === 'CLAIM_PENDING' ? 'Show Token & QR' : 'View Claim Status'}</span>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export const ClaimConfirmation = () => {
  const { claimId } = useParams();
  const location = useLocation();
  const { token } = useSelector((state) => state.auth);

  const [claim, setClaim] = useState(location.state?.claim || null);
  const [claimToken, setClaimToken] = useState(location.state?.claimToken || '');
  const [qrCode, setQrCode] = useState(location.state?.qrCode || '');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(!location.state?.claim);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    lostFoundApi
      .getClaimById(claimId, token)
      .then((res) => {
        if (!active) return;
        const data = res.data.data;
        setClaim(data);
        if (data.token) setClaimToken(data.token);
        if (data.qrCode) setQrCode(data.qrCode);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.error || 'Unable to load claim details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [claimId, token]);

  const handleCopy = () => {
    if (!claimToken) return;
    navigator.clipboard?.writeText(claimToken);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="p-12 text-center text-sm text-gray-500">Loading claim confirmation...</div>
      </DashboardLayout>
    );
  }

  if (error || !claim) {
    return (
      <DashboardLayout>
        <div className="max-w-lg mx-auto my-12 bg-white rounded-3xl border border-[#ebe9e1] p-8 text-center">
          <p className="text-sm font-bold text-red-600 mb-4">{error || 'Claim not found'}</p>
          <Link to="/lost-found/my-claims" className="px-4 py-2 rounded-xl bg-[#1B2820] text-white text-xs font-bold">
            Back to My Claims
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const isPending = claim.status === 'CLAIM_PENDING';

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="flex items-center gap-2 text-xs font-bold text-[#68756b]">
          <Link to="/lost-found" className="hover:text-[#1B2820]">← Lost &amp; Found</Link>
          <span>›</span>
          <Link to="/lost-found/my-claims" className="hover:text-[#1B2820]">My Claims</Link>
          <span>›</span>
          <span className="text-[#1B2820]">Claim Confirmation</span>
        </div>

        {/* Status Header (Matches Screen 4) */}
        <div className="bg-white rounded-3xl border border-[#ebe9e1] p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-start gap-4">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                claim.status === 'REJECTED' || claim.status === 'EXPIRED'
                  ? 'bg-red-100 text-red-600'
                  : 'bg-[#e6f5d5] text-[#286313]'
              }`}
            >
              {isPending ? <IconClock className="w-6 h-6" /> : <IconCheckCircle className="w-6 h-6" />}
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-[#111c14]">
                {isPending
                  ? 'Claim Request Submitted!'
                  : claim.status === 'COMPLETED'
                  ? 'Handover Completed!'
                  : `Claim ${formatStatusLabel(claim.status)}`}
              </h1>
              <p className="text-xs sm:text-sm text-[#68756b] mt-1">
                {isPending
                  ? 'Your item claim has been recorded. Present this one-time token or QR code at the Lost & Found Department to collect your item.'
                  : claim.status === 'COMPLETED'
                  ? `Verified and handed over on ${formatDateShort(claim.completedAt || claim.reviewedAt)}.`
                  : claim.rejectionReason || 'This claim token is no longer active.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
            {/* Left: Claimed Found Item Card */}
            <div className="md:col-span-5 bg-[#faf9f5] rounded-2xl border border-[#ebe9e1] p-4 flex flex-col justify-between">
              <div className="space-y-3">
                <img
                  src={resolveMediaUrl(claim.foundItemId?.imageUrls?.[0])}
                  alt={claim.foundItemId?.title || 'Claimed item'}
                  className="w-full h-44 rounded-xl object-cover border border-[#ebe9e1]"
                />
                <div>
                  <h3 className="text-base font-extrabold text-[#111c14]">
                    {claim.foundItemId?.title}
                  </h3>
                  <p className="text-xs font-bold text-[#286313] mt-0.5">
                    AI Similarity: {Math.round(claim.similarityScore || 0)}% Match
                  </p>
                </div>
                <div className="text-xs text-[#536056] space-y-1">
                  <p><strong>Found Date:</strong> {formatDateShort(claim.foundItemId?.foundDate)}</p>
                  {claim.foundItemId?.foundLocation && (
                    <p><strong>Found Location:</strong> {claim.foundItemId.foundLocation}</p>
                  )}
                  <p><strong>Claim Submitted:</strong> {formatDateShort(claim.createdAt)}</p>
                </div>
              </div>
            </div>

            {/* Right: Collection Token & QR Code */}
            <div className="md:col-span-7 bg-[#F9F6F0] rounded-2xl border border-[#d6e2d9] p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#2C362B]">
                    Your Collection Token
                  </span>
                  <span className={`text-[11px] font-bold px-3 py-1 rounded-full ${getStatusBadgeStyle(claim.status)}`}>
                    {formatStatusLabel(claim.status)}
                  </span>
                </div>

                {isPending && claimToken ? (
                  <div className="bg-white rounded-2xl border border-[#ebe9e1] p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="space-y-2 text-center sm:text-left">
                      <p className="text-xl sm:text-2xl font-mono font-extrabold tracking-wider text-[#1B2820]">
                        {claimToken}
                      </p>
                      <button
                        type="button"
                        onClick={handleCopy}
                        className="px-3 py-1.5 rounded-lg bg-[#edf6df] hover:bg-[#dff0c8] text-[#286313] text-[11px] font-bold"
                      >
                        {copied ? 'Copied!' : 'Copy Token'}
                      </button>
                      <p className="text-[11px] text-[#68756b]">
                        Valid Till: <strong>{new Date(claim.tokenExpiry).toLocaleString()}</strong>
                      </p>
                    </div>
                    {qrCode && (
                      <div className="p-2 bg-white rounded-xl border border-[#ebe9e1] shrink-0">
                        <img src={qrCode} alt="Claim Verification QR" className="w-32 h-32" />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl border border-[#ebe9e1] p-5 text-center space-y-2">
                    <p className="font-mono font-bold text-sm text-[#536056]">{claim.tokenMasked}</p>
                    <p className="text-xs text-[#68756b]">
                      This one-time verification token has been closed and invalidated.
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-4 p-3.5 rounded-xl bg-white/80 border border-[#d6e2d9] text-xs text-[#2C362B] flex items-start gap-2.5">
                <IconShield className="w-4 h-4 text-[#3e8c22] shrink-0 mt-0.5" />
                <p>
                  <strong>Next Step:</strong> Visit the Lost &amp; Found Department room with this token/QR code and a valid College ID. The Lost &amp; Found Admin will physically verify ownership before handing over your item.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
