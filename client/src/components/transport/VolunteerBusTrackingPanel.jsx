import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { io } from 'socket.io-client';
import {
  PermissionStatusBadge,
  TrackingStatusBadge,
  formatTimeAgo,
} from './StatusBadge';
import LiveTransportMap from './LiveTransportMap';
import { IconBus, IconMapPin, IconNavigation, IconShield } from '../Icons';
import { API_BASE_URL, getAuthConfig, getAuthToken } from '../../utils/api';

const EMIT_MIN_INTERVAL_MS = 2500;

function getAccuracyLabel(accuracy) {
  if (accuracy == null) return { text: 'Waiting for fix', tone: 'text-amber-500' };
  if (accuracy <= 20) return { text: `±${Math.round(accuracy)}m (High Accuracy)`, tone: 'text-[#286313] dark:text-[#B6F500]' };
  if (accuracy <= 65) return { text: `±${Math.round(accuracy)}m (Moderate)`, tone: 'text-amber-600 dark:text-amber-400' };
  return { text: `±${Math.round(accuracy)}m (Weak Signal)`, tone: 'text-orange-600 dark:text-orange-400' };
}

const VolunteerBusTrackingPanel = ({ eventId = null }) => {
  const { user, token } = useSelector((state) => state.auth);

  const [assignments, setAssignments] = useState([]);
  const [selectedBusId, setSelectedBusId] = useState(null);
  const [loading, setLoading] = useState(true);

  const [socketConnected, setSocketConnected] = useState(false);
  const [browserPermState, setBrowserPermState] = useState('unknown'); // granted | prompt | denied | unsupported | unknown
  const [isTracking, setIsTracking] = useState(false);
  const [activeTrackingBusId, setActiveTrackingBusId] = useState(null);
  const [gpsStatus, setGpsStatus] = useState('Idle');
  const [trackingError, setTrackingError] = useState('');
  const [liveTelemetry, setLiveTelemetry] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);

  const socketRef = useRef(null);
  const watchIdRef = useRef(null);
  const wakeLockRef = useRef(null);
  const lastEmitAtRef = useRef(0);

  const isSecure =
    typeof window !== 'undefined' &&
    (window.isSecureContext ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1');

  const releaseWakeLock = useCallback(async () => {
    try {
      if (wakeLockRef.current) {
        await wakeLockRef.current.release();
        wakeLockRef.current = null;
      }
    } catch {
      // ignore
    }
  }, []);

  const stopLocalWatch = useCallback(
    (statusText = 'Stopped', errorMessage = '') => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      releaseWakeLock();
      setIsTracking(false);
      setActiveTrackingBusId(null);
      setGpsStatus(statusText);
      if (errorMessage) {
        setTrackingError(errorMessage);
      }
    },
    [releaseWakeLock]
  );

  const fetchAssignments = useCallback(async () => {
    try {
      const url = eventId
        ? `${API_BASE_URL}/api/transport/volunteer/me?eventId=${eventId}`
        : `${API_BASE_URL}/api/transport/volunteer/me`;
      const res = await axios.get(url, getAuthConfig(token));
      const list = res.data?.data || [];
      setAssignments(list);
      if (list.length > 0) {
        setSelectedBusId((prev) =>
          prev && list.some((a) => String(a.busId?._id) === String(prev))
            ? prev
            : list[0].busId?._id
        );
      }
    } catch (err) {
      console.error('Failed to load volunteer bus assignments:', err);
    } finally {
      setLoading(false);
    }
  }, [eventId, token]);

  useEffect(() => {
    if (user) fetchAssignments();
  }, [user, fetchAssignments]);

  // Check browser geolocation permission state
  useEffect(() => {
    if (!navigator.geolocation) {
      setBrowserPermState('unsupported');
      return;
    }
    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((res) => {
          setBrowserPermState(res.state);
          res.onchange = () => setBrowserPermState(res.state);
        })
        .catch(() => setBrowserPermState('unknown'));
    }
  }, []);

  // Cleanup geolocation watch on unmount
  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      releaseWakeLock();
    };
  }, [releaseWakeLock]);

  // Real-time Socket.IO connection
  useEffect(() => {
    if (!user) return;
    const authToken = getAuthToken(token);
    const socket = io(API_BASE_URL || undefined, {
      auth: { token: authToken },
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setSocketConnected(true);
      assignments.forEach((asg) => {
        if (asg.eventId?._id) {
          socket.emit('transport:join_event', { eventId: asg.eventId._id });
        }
        if (asg.busId?._id) {
          socket.emit('transport:join_bus', { busId: asg.busId._id });
        }
      });
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
    });

    socket.on('transport:permission_granted', () => {
      setTrackingError('');
      fetchAssignments();
    });

    socket.on('transport:assignment_updated', () => {
      fetchAssignments();
    });

    socket.on('transport:permission_revoked', ({ busId, reason }) => {
      if (!busId || String(busId) === String(activeTrackingBusId) || isTracking) {
        stopLocalWatch('Permission Revoked', reason || 'GPS tracking permission was revoked by the organizer.');
      }
      fetchAssignments();
    });

    socket.on('transport:window_closed', ({ reason }) => {
      stopLocalWatch('Window Closed', reason || 'Event tracking window has closed.');
      fetchAssignments();
    });

    socket.on('bus:tracking_stopped', ({ busId, reason }) => {
      if (String(busId) === String(activeTrackingBusId)) {
        stopLocalWatch('Stopped', reason || 'Tracking stopped.');
      }
      fetchAssignments();
    });

    socket.on('transport:tracking_rejected', ({ code, error }) => {
      setTrackingError(error || 'GPS update rejected by server.');
      if (['PERMISSION_REVOKED', 'WINDOW_CLOSED', 'NOT_ASSIGNED', 'UNAUTHORIZED'].includes(code)) {
        stopLocalWatch('Stopped', error);
        fetchAssignments();
      }
    });

    socket.on('bus:location_updated', (loc) => {
      setAssignments((prev) =>
        prev.map((asg) =>
          String(asg.busId?._id) === String(loc.busId)
            ? {
                ...asg,
                busId: { ...asg.busId, trackingStatus: loc.trackingStatus || 'active' },
                lastLocation: loc,
              }
            : asg
        )
      );
    });

    return () => {
      socket.disconnect();
    };
  }, [user, token, assignments.length, activeTrackingBusId, isTracking, fetchAssignments, stopLocalWatch]);

  const activeAssignment =
    assignments.find((a) => String(a.busId?._id) === String(selectedBusId)) || assignments[0] || null;

  const handleStartTracking = async () => {
    if (!activeAssignment?.busId?._id) return;
    setTrackingError('');

    if (!navigator.geolocation) {
      setTrackingError('Your browser does not support the Geolocation API.');
      return;
    }

    if (!isSecure) {
      setTrackingError(
        'Mobile browsers block GPS over insecure HTTP. Please open EVANGER over HTTPS (or localhost on the host machine).'
      );
      return;
    }

    const busId = activeAssignment.busId._id;
    setActionBusy(true);
    try {
      // Server authorization check before starting watchPosition
      await axios.post(
        `${API_BASE_URL}/api/transport/buses/${busId}/start-tracking`,
        {},
        getAuthConfig(token)
      );

      // Keep screen awake on supported Android browsers
      if ('wakeLock' in navigator) {
        navigator.wakeLock.request('screen').then((wl) => {
          wakeLockRef.current = wl;
        }).catch(() => {});
      }

      setIsTracking(true);
      setActiveTrackingBusId(busId);
      setGpsStatus('Acquiring GPS Signal...');
      lastEmitAtRef.current = 0;

      if (socketRef.current?.connected) {
        socketRef.current.emit('transport:join_event', { eventId: activeAssignment.eventId._id });
        socketRef.current.emit('transport:join_bus', { busId });
      }

      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          const { latitude, longitude, accuracy, speed, heading } = pos.coords;
          const ts = pos.timestamp || Date.now();
          const nowMs = Date.now();

          setBrowserPermState('granted');
          setGpsStatus('Live GPS Active');
          setTrackingError('');
          setLiveTelemetry({
            latitude,
            longitude,
            accuracy,
            speed,
            heading,
            timestamp: new Date(ts).toISOString(),
          });

          if (nowMs - lastEmitAtRef.current >= EMIT_MIN_INTERVAL_MS) {
            lastEmitAtRef.current = nowMs;
            const payload = {
              busId,
              latitude,
              longitude,
              accuracy,
              speed,
              heading,
              timestamp: ts,
            };

            if (socketRef.current?.connected) {
              socketRef.current.emit('bus:location_update', payload);
            } else {
              // HTTP fallback if socket is briefly reconnecting
              axios
                .post(`${API_BASE_URL}/api/transport/buses/${busId}/location`, payload, getAuthConfig(token))
                .catch((err) => {
                  const code = err.response?.data?.code;
                  const msg = err.response?.data?.error;
                  if (['PERMISSION_REVOKED', 'WINDOW_CLOSED', 'NOT_ASSIGNED'].includes(code)) {
                    stopLocalWatch('Stopped', msg);
                    fetchAssignments();
                  }
                });
            }
          }
        },
        (geoErr) => {
          if (geoErr.code === 1) {
            setBrowserPermState('denied');
            stopLocalWatch(
              'GPS Denied',
              'Browser location permission was denied. Enable Location access in your browser/phone settings and try again.'
            );
          } else if (geoErr.code === 2) {
            setGpsStatus('Signal Unavailable');
            setTrackingError('GPS position unavailable. Move outdoors or enable High Accuracy location on Android.');
          } else if (geoErr.code === 3) {
            setGpsStatus('GPS Timeout');
            setTrackingError('GPS fix timed out. Waiting for stronger satellite/network signal...');
          } else {
            setTrackingError(geoErr.message || 'Geolocation error occurred.');
          }
        },
        {
          enableHighAccuracy: true,
          maximumAge: 3000,
          timeout: 15000,
        }
      );

      fetchAssignments();
    } catch (err) {
      setTrackingError(err.response?.data?.error || 'Unable to start live tracking.');
      setIsTracking(false);
    } finally {
      setActionBusy(false);
    }
  };

  const handleStopTracking = async (markArrived = false) => {
    const busId = activeTrackingBusId || activeAssignment?.busId?._id;
    stopLocalWatch(markArrived ? 'Arrived' : 'Stopped');
    if (!busId) return;
    setActionBusy(true);
    try {
      await axios.post(
        `${API_BASE_URL}/api/transport/buses/${busId}/stop-tracking`,
        { markArrived },
        getAuthConfig(token)
      );
      await fetchAssignments();
    } catch (err) {
      setTrackingError(err.response?.data?.error || 'Failed to stop tracking cleanly');
    } finally {
      setActionBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-[#142019] rounded-2xl border border-[#ebe9e1] dark:border-[#26352B] p-8 text-center text-xs font-bold text-gray-500 dark:text-[#A4B0A7]">
        Loading Bus Tracking Console...
      </div>
    );
  }

  if (assignments.length === 0) {
    return (
      <div className="bg-white dark:bg-[#142019] rounded-2xl border border-[#ebe9e1] dark:border-[#26352B] p-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-[#edf6df] dark:bg-[#101A13] text-[#286313] dark:text-[#B6F500] flex items-center justify-center">
            <IconBus className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-[#111c14] dark:text-[#F5F7F4]">
              Bus Tracking Assignment
            </h2>
            <p className="text-xs text-[#6c776e] dark:text-[#A4B0A7]">
              You have not been assigned to a shuttle bus for this event.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const perm = activeAssignment.permission;
  const isPermGranted = Boolean(perm?.canTrackGPS && perm?.permissionStatus === 'granted');
  const isWindowOpen = Boolean(activeAssignment.windowStatus?.allowed);
  const accInfo = getAccuracyLabel(liveTelemetry?.accuracy ?? activeAssignment.lastLocation?.accuracy);
  const destinationName =
    activeAssignment.busId?.destinationLocation?.name ||
    activeAssignment.transport?.destinationName ||
    activeAssignment.eventId?.venue;

  const mapBusObject = {
    ...activeAssignment.busId,
    assignedVolunteer: user,
    liveLocation: liveTelemetry
      ? {
          ...activeAssignment.lastLocation,
          ...liveTelemetry,
          lastUpdatedAt: liveTelemetry.timestamp,
        }
      : activeAssignment.lastLocation,
  };

  return (
    <div className="bg-white dark:bg-[#142019] rounded-2xl border border-[#ebe9e1] dark:border-[#26352B] shadow-[0_6px_24px_rgba(8,15,11,0.08)] overflow-hidden">
      {/* Header */}
      <div className="bg-[#080F0B] text-[#F5F7F4] px-6 py-5 border-b border-[#26352B] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#B6F500]/15 border border-[#B6F500]/40 text-[#B6F500] flex items-center justify-center">
            <IconNavigation className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-[#F5F7F4]">Bus Tracking Console</h2>
            <p className="text-xs text-[#A4B0A7]">
              Mobile GPS transmitter for your assigned event shuttle
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={`px-3 py-1 rounded-full text-[11px] font-bold border ${
              socketConnected
                ? 'bg-[#B6F500]/15 text-[#B6F500] border-[#B6F500]/35'
                : 'bg-red-500/15 text-red-300 border-red-500/35'
            }`}
          >
            {socketConnected ? '● Socket Connected' : '○ Socket Offline'}
          </span>
          {assignments.length > 1 && (
            <select
              value={activeAssignment.busId?._id}
              onChange={(e) => setSelectedBusId(e.target.value)}
              disabled={isTracking}
              className="bg-[#101A13] text-[#F5F7F4] border border-[#26352B] rounded-xl px-3 py-1.5 text-xs font-bold"
            >
              {assignments.map((a) => (
                <option key={a._id} value={a.busId?._id}>
                  {a.eventId?.title} — Bus {a.busId?.busNumber}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* HTTPS / Secure Context Warning for Mobile */}
        {!isSecure && (
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/35 text-xs text-amber-800 dark:text-amber-200 font-semibold">
            ⚠ Secure Context Required: Mobile browsers require <strong>HTTPS</strong> to access{' '}
            <code>navigator.geolocation.watchPosition()</code>. (<code>localhost</code> is only exempted on the same machine.)
          </div>
        )}

        {/* Required 6 Info Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-[#faf9f5] dark:bg-[#101A13] border border-[#ebe9e1] dark:border-[#26352B]">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#68756b] dark:text-[#A4B0A7]">
              Assigned Event
            </p>
            <p className="text-sm font-extrabold text-[#111c14] dark:text-[#F5F7F4] mt-1">
              {activeAssignment.eventId?.title}
            </p>
            <p className="text-[11px] text-[#6c776e] dark:text-[#A4B0A7] mt-0.5">
              {activeAssignment.eventId?.date
                ? new Date(activeAssignment.eventId.date).toLocaleDateString()
                : ''}{' '}
              • {activeAssignment.eventId?.time}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#faf9f5] dark:bg-[#101A13] border border-[#ebe9e1] dark:border-[#26352B]">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#68756b] dark:text-[#A4B0A7]">
              Assigned Bus
            </p>
            <div className="flex items-center gap-2 mt-1">
              <span
                className="w-3 h-3 rounded-full shrink-0"
                style={{ backgroundColor: activeAssignment.busId?.markerColor || '#B6F500' }}
              />
              <p className="text-sm font-extrabold text-[#111c14] dark:text-[#F5F7F4]">
                Bus {activeAssignment.busId?.busNumber}
              </p>
            </div>
            <p className="text-[11px] font-mono text-[#6c776e] dark:text-[#A4B0A7] mt-0.5">
              {activeAssignment.busId?.registrationNumber} • Cap {activeAssignment.busId?.capacity}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#faf9f5] dark:bg-[#101A13] border border-[#ebe9e1] dark:border-[#26352B]">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#68756b] dark:text-[#A4B0A7]">
              Pickup Point
            </p>
            <p className="text-sm font-extrabold text-[#111c14] dark:text-[#F5F7F4] mt-1">
              {activeAssignment.busId?.pickupLocation?.name || 'Configured by Organizer'}
            </p>
            <p className="text-[11px] text-[#6c776e] dark:text-[#A4B0A7] mt-0.5">
              {activeAssignment.busId?.pickupLocation?.scheduledTime || 'Event Day Dispatch'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#faf9f5] dark:bg-[#101A13] border border-[#ebe9e1] dark:border-[#26352B]">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#68756b] dark:text-[#A4B0A7]">
              Event Destination
            </p>
            <p className="text-sm font-extrabold text-[#111c14] dark:text-[#F5F7F4] mt-1 flex items-center gap-1.5">
              <IconMapPin className="w-4 h-4 text-[#83B918] dark:text-[#B6F500] shrink-0" />
              <span className="truncate">{destinationName}</span>
            </p>
            <p className="text-[11px] text-[#6c776e] dark:text-[#A4B0A7] mt-0.5">
              {isWindowOpen ? 'Tracking window open' : activeAssignment.windowStatus?.reason}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#faf9f5] dark:bg-[#101A13] border border-[#ebe9e1] dark:border-[#26352B]">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#68756b] dark:text-[#A4B0A7] mb-1.5">
              Permission Status
            </p>
            <PermissionStatusBadge status={perm?.permissionStatus || 'pending'} />
            <p className="text-[11px] text-[#6c776e] dark:text-[#A4B0A7] mt-1.5">
              {perm?.grantedBy?.name ? `Approved by ${perm.grantedBy.name}` : 'Requires organizer grant'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#faf9f5] dark:bg-[#101A13] border border-[#ebe9e1] dark:border-[#26352B]">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#68756b] dark:text-[#A4B0A7] mb-1.5">
              GPS Status
            </p>
            <div className="flex items-center gap-2">
              <TrackingStatusBadge status={isTracking ? 'active' : activeAssignment.busId?.trackingStatus} />
            </div>
            <p className="text-[11px] text-[#6c776e] dark:text-[#A4B0A7] mt-1.5">
              {gpsStatus} • Browser GPS: <span className="capitalize font-semibold">{browserPermState}</span>
            </p>
          </div>
        </div>

        {/* Error Alert */}
        {trackingError && (
          <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-500/40 text-xs font-bold text-red-700 dark:text-red-300">
            {trackingError}
          </div>
        )}

        {/* Permission Gate & Primary CTA */}
        {!isPermGranted ? (
          <div className="p-6 rounded-2xl bg-amber-50 dark:bg-[#101A13] border border-amber-200 dark:border-[#26352B] text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center mx-auto">
              <IconShield className="w-6 h-6" />
            </div>
            <p className="text-sm font-extrabold text-[#111c14] dark:text-[#F5F7F4]">
              GPS tracking permission has not been granted by the organizer.
            </p>
            <p className="text-xs text-[#6c776e] dark:text-[#A4B0A7] max-w-md mx-auto">
              Ask the event organizer to grant GPS permission for Bus {activeAssignment.busId?.busNumber} in Transport Management. Once granted, your Start button will unlock automatically.
            </p>
          </div>
        ) : !isWindowOpen ? (
          <div className="p-6 rounded-2xl bg-red-50 dark:bg-[#101A13] border border-red-200 dark:border-red-500/35 text-center">
            <p className="text-sm font-extrabold text-red-700 dark:text-red-300">
              {activeAssignment.windowStatus?.reason || 'Event tracking window is currently closed.'}
            </p>
          </div>
        ) : !isTracking ? (
          <div className="p-6 rounded-2xl bg-[#f1f8e9] dark:bg-[#101A13] border border-[#cde7b0] dark:border-[#B6F500]/35 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-extrabold text-[#111c14] dark:text-[#F5F7F4]">
                Ready to Transmit Live GPS
              </h3>
              <p className="text-xs text-[#536056] dark:text-[#A4B0A7] mt-1">
                Tap the button below on your smartphone when boarding starts. Keep this tab open and screen awake while driving.
              </p>
            </div>
            <button
              type="button"
              disabled={actionBusy}
              onClick={handleStartTracking}
              className="w-full sm:w-auto px-7 py-4 rounded-2xl bg-[#0b2113] dark:bg-[#B6F500] text-white dark:text-[#080F0B] font-black text-sm tracking-wide shadow-[0_10px_28px_rgba(182,245,0,0.25)] hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 shrink-0"
            >
              {actionBusy ? 'STARTING...' : 'START LIVE TRACKING'}
            </button>
          </div>
        ) : (
          /* Active Tracking Telemetry Panel */
          <div className="rounded-2xl bg-[#080F0B] border border-[#B6F500]/50 p-6 text-[#F5F7F4] space-y-5 shadow-[0_0_30px_rgba(182,245,0,0.12)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#B6F500]/15 border border-[#B6F500]/50 text-[#B6F500] text-xs font-black tracking-wide">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#B6F500] animate-ping" />
                  TRACKING ACTIVE — TRANSMITTING LIVE
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => handleStopTracking(true)}
                  className="px-4 py-2.5 rounded-xl bg-[#83B918] hover:bg-[#B6F500] text-[#080F0B] text-xs font-extrabold"
                >
                  Mark Arrived
                </button>
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => handleStopTracking(false)}
                  className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black tracking-wide shadow-lg"
                >
                  STOP TRACKING
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-[#142019] border border-[#26352B] rounded-xl p-4">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#A4B0A7]">
                  GPS Signal Accuracy
                </p>
                <p className={`text-sm font-extrabold mt-1 ${accInfo.tone}`}>{accInfo.text}</p>
              </div>

              <div className="bg-[#142019] border border-[#26352B] rounded-xl p-4">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#A4B0A7]">
                  Current Location
                </p>
                <p className="text-sm font-mono font-bold text-[#F5F7F4] mt-1">
                  {liveTelemetry
                    ? `${liveTelemetry.latitude.toFixed(6)}, ${liveTelemetry.longitude.toFixed(6)}`
                    : 'Acquiring...'}
                </p>
                {liveTelemetry?.speed != null && (
                  <p className="text-[11px] text-[#A4B0A7] mt-0.5">
                    Speed: {Math.round(liveTelemetry.speed * 3.6)} km/h
                  </p>
                )}
              </div>

              <div className="bg-[#142019] border border-[#26352B] rounded-xl p-4">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#A4B0A7]">
                  Last Update Time
                </p>
                <p className="text-sm font-extrabold text-[#B6F500] mt-1">
                  {liveTelemetry?.timestamp ? formatTimeAgo(liveTelemetry.timestamp) : 'Waiting...'}
                </p>
                <p className="text-[11px] text-[#A4B0A7] mt-0.5">
                  {liveTelemetry?.timestamp
                    ? new Date(liveTelemetry.timestamp).toLocaleTimeString()
                    : ''}
                </p>
              </div>
            </div>

            <p className="text-[11px] text-[#A4B0A7]">
              ℹ Note: Browser GPS pauses if your phone screen locks or the browser tab is suspended. Keep EVANGER visible during transit.
            </p>
          </div>
        )}

        {/* Live Map Preview */}
        <LiveTransportMap
          buses={[mapBusObject]}
          transport={activeAssignment.transport}
          selectedBusId={activeAssignment.busId?._id}
          heightClass="h-[320px]"
          showControls={false}
        />
      </div>
    </div>
  );
};

export default VolunteerBusTrackingPanel;
