import React, { useState, useEffect, useRef } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { useParams, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';
import HeroBanner from '../components/HeroBanner';
import EventThumbnail from '../components/EventThumbnail';
import { IconQR, IconCalendar, IconMapPin, IconClock } from '../components/Icons';

const QRScanner = () => {
  const { eventId } = useParams();
  const { token, user } = useSelector((state) => state.auth);
  const [eventInfo, setEventInfo] = useState(null);
  const [recentScans, setRecentScans] = useState([]);
  const [scanResult, setScanResult] = useState(null);
  const [manualQrInput, setManualQrInput] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const scannerRef = useRef(null);

  const authHeaders = () => ({
    headers: {
      Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}`,
    },
  });

  const loadContextAndScans = async () => {
    try {
      const evRes = await axios.get(`http://localhost:5000/api/events/${eventId}`);
      setEventInfo(evRes.data.data);
    } catch (err) {
      console.error(err);
    }

    // Load real scan logs if organizer/admin
    if (user?.role !== 'student') {
      try {
        const scansRes = await axios.get(
          `http://localhost:5000/api/volunteers/event/${eventId}/scans`,
          authHeaders()
        );
        const mapped = (scansRes.data.data || []).map((log) => ({
          id: log._id,
          studentName: log.studentId?.name || 'Attendee',
          ticketNumber: log.studentId?.collegeId || log.attendanceId?.slice(-6) || 'Verified',
          scannedAt: log.scanTime || log.createdAt,
          status: 'Marked Present',
        }));
        if (mapped.length > 0) setRecentScans(mapped);
      } catch {
        // ignore if unavailable
      }
    }
  };

  useEffect(() => {
    loadContextAndScans();
    scannerRef.current = new Html5Qrcode('reader');

    return () => {
      if (scannerRef.current) {
        try {
          scannerRef.current.stop().catch(() => {});
        } catch {
          // ignore
        }
      }
    };
  }, [eventId]);

  const startCamera = async () => {
    try {
      await scannerRef.current.start(
        { facingMode: 'environment' },
        {
          fps: 20,
          formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        },
        onScanSuccess,
        () => {}
      );
      setIsScanning(true);
    } catch (err) {
      console.error('Failed to start camera', err);
      alert('Failed to start camera. Please ensure camera permissions are granted.');
    }
  };

  const stopCamera = async () => {
    try {
      if (scannerRef.current) {
        await scannerRef.current.stop();
      }
    } catch (err) {
      console.error('Failed to stop camera', err);
    } finally {
      setIsScanning(false);
    }
  };

  const processQrPayload = async (decodedText) => {
    try {
      const res = await axios.post(
        'http://localhost:5000/api/attendance/scan',
        {
          qrData: decodedText,
          eventId: eventId,
        },
        authHeaders()
      );

      const reg = res.data.data?.registration;
      const att = res.data.data?.attendance;
      setScanResult({
        success: true,
        data: res.data.data,
      });

      if (reg) {
        setRecentScans((prev) => [
          {
            id: att?._id || Date.now().toString(),
            studentName: reg.student?.name || 'Participant',
            ticketNumber: reg.ticketNumber || 'N/A',
            scannedAt: att?.scannedAt || new Date().toISOString(),
            status: 'Marked Present',
          },
          ...prev,
        ]);
      }
    } catch (err) {
      setScanResult({
        success: false,
        message: err.response?.data?.message || err.message,
        scannedAt: err.response?.data?.scannedAt,
      });
    }
  };

  const onScanSuccess = async (decodedText) => {
    stopCamera();
    await processQrPayload(decodedText);
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    if (!manualQrInput.trim()) return;
    await processQrPayload(manualQrInput.trim());
    setManualQrInput('');
  };

  const resumeScanning = () => {
    setScanResult(null);
    startCamera();
  };

  return (
    <DashboardLayout>
      <div className="max-w-[1380px] mx-auto">
        <HeroBanner
          icon={<IconQR className="w-6 h-6" />}
          titlePrefix="Event"
          titleHighlight="Scanner"
          subtitle="Scan QR tickets to mark attendance."
        />

        {/* Top 2-Column Area */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Left: Camera Card */}
          <div className="bg-white border border-[#ebe9e1] rounded-2xl p-6 shadow-[0_2px_12px_rgba(11,33,19,0.04)] flex flex-col">
            <div className="w-full rounded-2xl overflow-hidden border border-[#dce4d3] min-h-[280px] flex items-center justify-center bg-[#0b2113] mb-5 relative">
              {!isScanning && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 pointer-events-none z-10">
                  <div className="relative w-36 h-36 flex items-center justify-center">
                    <span className="absolute top-0 left-0 w-7 h-7 border-t-[3px] border-l-[3px] border-[#a8e86b] rounded-tl-xl" />
                    <span className="absolute top-0 right-0 w-7 h-7 border-t-[3px] border-r-[3px] border-[#a8e86b] rounded-tr-xl" />
                    <span className="absolute bottom-0 left-0 w-7 h-7 border-b-[3px] border-l-[3px] border-[#a8e86b] rounded-bl-xl" />
                    <span className="absolute bottom-0 right-0 w-7 h-7 border-b-[3px] border-r-[3px] border-[#a8e86b] rounded-br-xl" />
                    <IconQR className="w-16 h-16 text-white/35" />
                  </div>
                  <p className="text-xs font-semibold text-[#a5bcae] mt-4">Camera is off</p>
                </div>
              )}
              <div id="reader" className="w-full h-full" />
            </div>

            {!isScanning ? (
              <button
                type="button"
                onClick={startCamera}
                className="w-full bg-[#0b2113] hover:bg-[#143520] text-white px-5 py-3.5 rounded-xl text-xs font-bold transition-colors shadow-sm"
              >
                📷 Start Camera
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="w-full bg-red-600 hover:bg-red-700 text-white px-5 py-3.5 rounded-xl text-xs font-bold transition-colors shadow-sm"
              >
                ⏹ Stop Camera
              </button>
            )}

            <p className="text-xs text-center text-[#6c776e] mt-3">
              Point the camera at the attendee&apos;s QR ticket.
            </p>

            {/* Manual QR Payload Fallback */}
            <form onSubmit={handleManualSubmit} className="mt-4 pt-4 border-t border-[#f0eee6] flex gap-2">
              <input
                type="text"
                value={manualQrInput}
                onChange={(e) => setManualQrInput(e.target.value)}
                placeholder="Or paste decoded QR JSON payload..."
                className="flex-1 bg-[#faf9f5] border border-[#e5e3da] rounded-xl px-3.5 py-2 text-xs font-mono text-[#111c14] focus:outline-none focus:ring-2 focus:ring-[#a8e86b]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#edf6df] hover:bg-[#dff0c8] text-[#286313] text-xs font-bold"
              >
                Verify
              </button>
            </form>
          </div>

          {/* Right: Ready to Scan / Scan Result */}
          <div className="bg-[#f4f8ee] border border-[#dce8cd] rounded-2xl p-6 flex flex-col justify-between">
            {scanResult ? (
              <div className="bg-white rounded-2xl p-6 border border-[#ebe9e1] shadow-sm flex-1 flex flex-col justify-between">
                {scanResult.success ? (
                  <div>
                    <div className="text-center mb-5">
                      <div className="w-14 h-14 bg-[#e6f5d5] text-[#286313] rounded-full flex items-center justify-center mx-auto mb-3 text-2xl font-bold">
                        ✓
                      </div>
                      <h2 className="text-xl font-extrabold text-[#111c14]">Access Granted</h2>
                      <p className="text-xs font-bold text-[#3e8c22]">Attendance Marked</p>
                    </div>

                    <div className="bg-[#faf9f5] rounded-xl p-4 border border-[#ebe9e1] space-y-3 text-xs">
                      <div className="flex items-center gap-3 pb-3 border-b border-[#efede6]">
                        <div className="w-11 h-11 rounded-full bg-[#0b2113] text-[#a8e86b] font-extrabold text-sm flex items-center justify-center">
                          {scanResult.data.registration?.student?.name?.charAt(0)?.toUpperCase() || 'S'}
                        </div>
                        <div>
                          <p className="font-extrabold text-sm text-[#111c14]">
                            {scanResult.data.registration?.student?.name}
                          </p>
                          <p className="text-[#6c776e]">
                            {scanResult.data.registration?.student?.email}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-[10px] font-bold uppercase text-gray-400">Ticket Number</p>
                          <p className="font-mono font-bold text-[#111c14] mt-0.5">
                            {scanResult.data.registration?.ticketNumber}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase text-gray-400">Type</p>
                          <p className="font-bold text-[#111c14] capitalize mt-0.5">
                            {scanResult.data.registration?.participationType}
                            {scanResult.data.registration?.teamName
                              ? ` (${scanResult.data.registration.teamName})`
                              : ''}
                          </p>
                        </div>
                        {scanResult.data.registration?.branch && (
                          <div>
                            <p className="text-[10px] font-bold uppercase text-gray-400">Branch</p>
                            <p className="font-bold text-[#111c14] mt-0.5">
                              {scanResult.data.registration.branch}
                            </p>
                          </div>
                        )}
                        {scanResult.data.registration?.enrollmentNumber && (
                          <div>
                            <p className="text-[10px] font-bold uppercase text-gray-400">Enrollment</p>
                            <p className="font-bold text-[#111c14] mt-0.5">
                              {scanResult.data.registration.enrollmentNumber}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center my-auto py-6">
                    <div className="w-14 h-14 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-3 text-2xl font-bold">
                      ✕
                    </div>
                    <h2 className="text-xl font-extrabold text-[#111c14] mb-1">Access Denied</h2>
                    <p className="text-xs font-bold text-red-600 mb-3">{scanResult.message}</p>
                    {scanResult.scannedAt && (
                      <p className="text-xs text-gray-500 bg-[#faf9f5] p-3 rounded-xl border border-[#ebe9e1]">
                        Already scanned at:{' '}
                        <strong>{new Date(scanResult.scannedAt).toLocaleString()}</strong>
                      </p>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={resumeScanning}
                  className="w-full mt-5 bg-[#0b2113] hover:bg-[#143520] text-white px-5 py-3 rounded-xl text-xs font-bold"
                >
                  Scan Next Ticket
                </button>
              </div>
            ) : (
              <div className="flex-1 flex flex-col justify-between">
                <div className="flex-1 flex flex-col items-center justify-center text-center py-6">
                  <div className="w-16 h-16 rounded-full bg-[#e3f1d0] text-[#286313] flex items-center justify-center mb-4">
                    <IconQR className="w-7 h-7" />
                  </div>
                  <h2 className="text-xl font-extrabold text-[#111c14] mb-1.5">Ready to Scan</h2>
                  <p className="text-xs text-[#59655c] max-w-xs">
                    Scan a participant&apos;s QR ticket to mark their attendance for this event.
                  </p>
                </div>

                {eventInfo && (
                  <div className="bg-white rounded-2xl border border-[#ebe9e1] p-4 flex items-center justify-between gap-3 shadow-sm">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <EventThumbnail event={eventInfo} className="w-16 h-12 rounded-xl" />
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-[#111c14] truncate">
                          {eventInfo.title}
                        </p>
                        <p className="text-[11px] text-[#6c776e] flex items-center gap-1 mt-0.5">
                          <IconCalendar className="w-3 h-3 text-[#47a426]" />
                          {new Date(eventInfo.date).toLocaleDateString()}
                        </p>
                        <p className="text-[11px] text-[#6c776e] flex items-center gap-1 mt-0.5 truncate">
                          <IconMapPin className="w-3 h-3 text-[#47a426]" />
                          {eventInfo.venue}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-[11px] font-bold px-3 py-1 rounded-full bg-[#edf6df] text-[#286313] capitalize">
                      {user?.role === 'student' ? 'Volunteer' : user?.role}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Recent Scans Table */}
        <div className="bg-white rounded-2xl border border-[#ebe9e1] shadow-[0_2px_12px_rgba(11,33,19,0.04)] overflow-hidden">
          <div className="p-5 flex items-center justify-between border-b border-[#f0eee6]">
            <h3 className="text-base font-extrabold text-[#111c14] flex items-center gap-2">
              <IconClock className="w-4 h-4 text-[#3e8c22]" /> Recent Scans
            </h3>
            <Link
              to={`/events/${eventId}/participants`}
              className="text-xs font-bold text-[#286313] hover:underline"
            >
              View All Participants →
            </Link>
          </div>

          {recentScans.length === 0 ? (
            <div className="p-8 text-center text-xs text-gray-500">
              No scans recorded in this view yet. Start scanning tickets above to see live check-ins.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f9f8f4] border-b border-[#efede6] text-[10.5px] font-extrabold uppercase tracking-wider text-[#6f7b72]">
                    <th className="py-3 px-5">#</th>
                    <th className="py-3 px-4">Participant Name</th>
                    <th className="py-3 px-4">Ticket / Reference</th>
                    <th className="py-3 px-4">Scanned At</th>
                    <th className="py-3 px-5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f2f0e9] text-xs">
                  {recentScans.slice(0, 10).map((s, idx) => (
                    <tr key={s.id} className="hover:bg-[#faf9f5]">
                      <td className="py-3.5 px-5 font-bold text-[#6c776e]">{idx + 1}</td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-full bg-[#12311d] text-white font-bold text-[11px] flex items-center justify-center">
                            {s.studentName.charAt(0).toUpperCase()}
                          </span>
                          <span className="font-bold text-[#111c14]">{s.studentName}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[#47544a]">{s.ticketNumber}</td>
                      <td className="py-3.5 px-4 text-[#59655c]">
                        {new Date(s.scannedAt).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#e6f5d5] text-[#286313] font-bold text-[11px]">
                          ✓ {s.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default QRScanner;
