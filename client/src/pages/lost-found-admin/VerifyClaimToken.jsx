import { useState } from 'react';
import { useSelector } from 'react-redux';
import DashboardLayout from '../../layouts/DashboardLayout';
import HeroBanner from '../../components/HeroBanner';
import FastQRScanner from '../../components/FastQRScanner';
import { IconCheckCircle, IconQR, IconShield, IconXCircle } from '../../components/Icons';
import {
  lostFoundApi,
  resolveMediaUrl,
  getStatusBadgeStyle,
  formatStatusLabel,
  formatDateShort,
} from '../../utils/lostFoundApi';

const VerifyClaimToken = () => {
  const { token } = useSelector((state) => state.auth);
  const [mode, setMode] = useState('manual'); // 'manual' | 'qr'
  const [tokenInput, setTokenInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [claim, setClaim] = useState(null);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  const [confirmApproveOpen, setConfirmApproveOpen] = useState(false);
  const [handoverNotes, setHandoverNotes] = useState('');
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [processingAction, setProcessingAction] = useState(false);

  const verifyTokenValue = async (val) => {
    const trimmed = String(val || '').trim();
    if (!trimmed) {
      setError('Please enter or scan a claim token.');
      return;
    }
    setVerifying(true);
    setError('');
    setActionMsg('');
    setClaim(null);
    try {
      const res = await lostFoundApi.verifyToken(trimmed, token);
      setClaim(res.data.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Token verification failed.');
    } finally {
      setVerifying(false);
    }
  };

  const handleApproveHandover = async () => {
    if (!claim) return;
    setProcessingAction(true);
    setError('');
    try {
      const res = await lostFoundApi.approveClaim(
        claim._id,
        { confirmHandover: true, notes: handoverNotes },
        token
      );
      setClaim(res.data.data);
      setConfirmApproveOpen(false);
      setHandoverNotes('');
      setActionMsg(
        'Handover completed! Claim marked COMPLETED, found item marked RETURNED, and token invalidated.'
      );
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to complete handover.');
    } finally {
      setProcessingAction(false);
    }
  };

  const handleRejectClaim = async (e) => {
    e.preventDefault();
    if (!claim) return;
    if (!rejectionReason.trim()) {
      setError('Rejection reason is required.');
      return;
    }
    setProcessingAction(true);
    setError('');
    try {
      const res = await lostFoundApi.rejectClaim(claim._id, rejectionReason.trim(), token);
      setClaim(res.data.data);
      setRejectOpen(false);
      setRejectionReason('');
      setActionMsg(
        'Claim rejected and token invalidated. Found item remains available for valid claims.'
      );
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to reject claim.');
    } finally {
      setProcessingAction(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-[1280px] mx-auto space-y-6">
        <HeroBanner
          icon={<IconQR className="w-6 h-6" />}
          titlePrefix="Verify Claim"
          titleHighlight="Token"
          subtitle="Enter the claimant's one-time token or scan their QR code, physically verify ownership, and complete handover."
        />

        {/* Verification Input Card (Screen 6) */}
        <div className="bg-white rounded-3xl border border-[#ebe9e1] p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-lg font-extrabold text-[#111c14]">Token & QR Verification</h2>
              <p className="text-xs text-[#6c776e]">
                Choose manual token entry or camera QR scan to retrieve the claimant verification dossier.
              </p>
            </div>
            <div className="inline-flex rounded-xl bg-[#f5f4ef] p-1 border border-[#e5e3da]">
              <button
                type="button"
                onClick={() => setMode('manual')}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                  mode === 'manual' ? 'bg-[#0b2113] text-white shadow-sm' : 'text-[#536056]'
                }`}
              >
                Enter Token
              </button>
              <button
                type="button"
                onClick={() => setMode('qr')}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                  mode === 'qr' ? 'bg-[#0b2113] text-white shadow-sm' : 'text-[#536056]'
                }`}
              >
                Scan QR
              </button>
            </div>
          </div>

          {mode === 'manual' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                verifyTokenValue(tokenInput);
              }}
              className="flex flex-col sm:flex-row gap-3"
            >
              <input
                type="text"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value.toUpperCase())}
                placeholder="EVG-LF-7K9P-42MX"
                className="flex-1 px-4 py-3.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da] text-sm font-mono font-bold tracking-wider text-[#111c14] focus:outline-none focus:ring-2 focus:ring-[#a8e86b]"
              />
              <button
                type="submit"
                disabled={verifying}
                className="px-6 py-3.5 rounded-xl bg-[#0b2113] hover:bg-[#143520] text-white text-xs font-bold flex items-center justify-center gap-2 shrink-0 disabled:opacity-60"
              >
                <IconCheckCircle className="w-4 h-4 text-[#a8e86b]" />
                <span>{verifying ? 'Verifying...' : 'Verify Token'}</span>
              </button>
            </form>
          ) : (
            <div className="max-w-md mx-auto space-y-3">
              <FastQRScanner
                autoStart
                idleHint="Click Start Camera or upload a QR image"
                captureButtonLabel="Capture & Scan QR"
                onError={setError}
                onScan={(decodedText) => {
                  setTokenInput(decodedText);
                  verifyTokenValue(decodedText);
                }}
              />
              {verifying && (
                <div className="p-3 rounded-xl bg-[#edf6df] border border-[#cde7b0] text-[#286313] text-xs font-bold text-center">
                  QR detected ({tokenInput}) — Verifying token...
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="mt-4 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
              {error}
            </div>
          )}

          {actionMsg && (
            <div className="mt-4 p-4 rounded-2xl bg-[#e6f5d5] border border-[#cde7b0] text-[#286313] text-xs font-semibold">
              {actionMsg}
            </div>
          )}
        </div>

        {/* Claim Verification Dossier */}
        {claim && (
          <div className="bg-white rounded-3xl border border-[#ebe9e1] p-6 shadow-sm space-y-6 animate-ev-rise">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#f0eee6]">
              <div>
                <h3 className="text-lg font-extrabold text-[#111c14]">Claim Verification Dossier</h3>
                <p className="text-xs text-[#6c776e]">
                  Physically inspect the claimant&apos;s College ID and compare their item details before deciding.
                </p>
              </div>
              <span className={`text-xs font-bold px-3.5 py-1.5 rounded-full ${getStatusBadgeStyle(claim.status)}`}>
                {formatStatusLabel(claim.status)}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Side-by-side Photos */}
              <div className="lg:col-span-5 space-y-4">
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#68756b] mb-2">
                    Original Found Item Photographs
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(claim.foundItemId?.imageUrls || []).map((u, idx) => (
                      <img
                        key={idx}
                        src={resolveMediaUrl(u)}
                        alt="Found item"
                        className="w-full h-36 rounded-2xl object-cover border border-[#ebe9e1]"
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#68756b] mb-2">
                    Claimant&apos;s Lost Report Photo
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(claim.lostItemId?.imageUrls || []).map((u, idx) => (
                      <img
                        key={idx}
                        src={resolveMediaUrl(u)}
                        alt="Lost report"
                        className="w-full h-32 rounded-2xl object-cover border border-[#ebe9e1]"
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Right: Claimant & Item Details */}
              <div className="lg:col-span-7 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="bg-[#faf9f5] p-3.5 rounded-xl border border-[#efede6]">
                    <p className="text-[10px] font-bold uppercase text-gray-400">Claimant Name</p>
                    <p className="text-sm font-extrabold text-[#111c14] mt-0.5">
                      {claim.claimantId?.name}
                    </p>
                  </div>
                  <div className="bg-[#faf9f5] p-3.5 rounded-xl border border-[#efede6]">
                    <p className="text-[10px] font-bold uppercase text-gray-400">Student / College ID</p>
                    <p className="text-sm font-mono font-bold text-[#111c14] mt-0.5">
                      {claim.claimantId?.collegeId || 'Not Provided'}
                    </p>
                  </div>
                  <div className="bg-[#faf9f5] p-3.5 rounded-xl border border-[#efede6]">
                    <p className="text-[10px] font-bold uppercase text-gray-400">College Email</p>
                    <p className="font-bold text-[#111c14] mt-0.5">{claim.claimantId?.email}</p>
                  </div>
                  <div className="bg-[#faf9f5] p-3.5 rounded-xl border border-[#efede6]">
                    <p className="text-[10px] font-bold uppercase text-gray-400">User Role</p>
                    <p className="font-bold text-[#286313] capitalize mt-0.5">{claim.claimantRole}</p>
                  </div>
                  <div className="bg-[#faf9f5] p-3.5 rounded-xl border border-[#efede6]">
                    <p className="text-[10px] font-bold uppercase text-gray-400">Found Item & AI Similarity</p>
                    <p className="font-bold text-[#111c14] mt-0.5">
                      {claim.foundItemId?.title}{' '}
                      <span className="text-[#286313]">({Math.round(claim.similarityScore || 0)}% Match)</span>
                    </p>
                  </div>
                  <div className="bg-[#faf9f5] p-3.5 rounded-xl border border-[#efede6]">
                    <p className="text-[10px] font-bold uppercase text-gray-400">
                      {claim.foundItemId?.foundLocation ? 'Found Date & Location' : 'Logged Date'}
                    </p>
                    <p className="font-bold text-[#111c14] mt-0.5">
                      {formatDateShort(claim.foundItemId?.foundDate)}
                      {claim.foundItemId?.foundLocation ? ` • ${claim.foundItemId.foundLocation}` : ''}
                    </p>
                  </div>
                  <div className="bg-[#faf9f5] p-3.5 rounded-xl border border-[#efede6]">
                    <p className="text-[10px] font-bold uppercase text-gray-400">Claim Submission Date</p>
                    <p className="font-bold text-[#111c14] mt-0.5">
                      {new Date(claim.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="bg-[#faf9f5] p-3.5 rounded-xl border border-[#efede6]">
                    <p className="text-[10px] font-bold uppercase text-gray-400">Storage Locker / Room</p>
                    <p className="font-mono font-bold text-[#111c14] mt-0.5">
                      {claim.foundItemId?.storageLocation}
                    </p>
                  </div>
                </div>

                {claim.foundItemId?.privateDetails && (
                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950">
                    <p className="font-extrabold text-[11px] uppercase tracking-wider text-amber-800 flex items-center gap-1.5 mb-1">
                      <IconShield className="w-3.5 h-3.5" /> Private Identifying Details (Ask Claimant to Confirm)
                    </p>
                    <p>{claim.foundItemId.privateDetails}</p>
                  </div>
                )}

                {claim.status === 'CLAIM_PENDING' && (
                  <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setConfirmApproveOpen(true)}
                      className="flex-1 py-3.5 px-5 rounded-xl bg-[#286313] hover:bg-[#1e4d0e] text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-md transition-all"
                    >
                      <IconCheckCircle className="w-4 h-4" />
                      <span>APPROVE &amp; COMPLETE HANDOVER</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRejectOpen(true)}
                      className="flex-1 py-3.5 px-5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-extrabold flex items-center justify-center gap-2 transition-all"
                    >
                      <IconXCircle className="w-4 h-4" />
                      <span>REJECT CLAIM</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Physical Handover Confirmation Dialog */}
      {confirmApproveOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 animate-ev-backdrop">
          <div className="bg-white rounded-3xl border border-[#ebe9e1] max-w-md w-full p-6 shadow-2xl animate-ev-modal">
            <h3 className="text-lg font-extrabold text-[#111c14] mb-2">Confirm Physical Handover</h3>
            <p className="text-xs text-[#536056] mb-4">
              Confirm that you verified <strong>{claim?.claimantId?.name}</strong>&apos;s College ID and physically handed over <strong>{claim?.foundItemId?.title}</strong>. This action is final and invalidates the token.
            </p>
            <textarea
              rows={2}
              value={handoverNotes}
              onChange={(e) => setHandoverNotes(e.target.value)}
              placeholder="Optional handover note (e.g., College ID verified)..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da] text-xs mb-4"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmApproveOpen(false)}
                className="px-4 py-2 rounded-xl bg-gray-100 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={processingAction}
                onClick={handleApproveHandover}
                className="px-5 py-2 rounded-xl bg-[#286313] text-white text-xs font-bold disabled:opacity-60"
              >
                {processingAction ? 'Completing...' : 'Confirm Handover'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rejection Reason Modal */}
      {rejectOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 animate-ev-backdrop">
          <form
            onSubmit={handleRejectClaim}
            className="bg-white rounded-3xl border border-[#ebe9e1] max-w-md w-full p-6 shadow-2xl animate-ev-modal"
          >
            <h3 className="text-lg font-extrabold text-[#111c14] mb-2">Reject Claim</h3>
            <p className="text-xs text-[#536056] mb-3">
              Provide a clear reason for rejecting this claim. The token will be invalidated and the claimant will be notified.
            </p>
            <textarea
              rows={3}
              required
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g., Claimant could not identify private contents / mismatched serial details."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da] text-xs mb-4"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectOpen(false)}
                className="px-4 py-2 rounded-xl bg-gray-100 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={processingAction}
                className="px-5 py-2 rounded-xl bg-red-600 text-white text-xs font-bold disabled:opacity-60"
              >
                {processingAction ? 'Rejecting...' : 'Reject & Invalidate Token'}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
};

export default VerifyClaimToken;
