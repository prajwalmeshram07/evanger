import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { io } from 'socket.io-client';
import DashboardLayout from '../layouts/DashboardLayout';
import HeroBanner from '../components/HeroBanner';
import LiveTransportMap from '../components/transport/LiveTransportMap';
import { TrackingStatusBadge, formatTimeAgo } from '../components/transport/StatusBadge';
import { IconBus, IconCalendar, IconMapPin } from '../components/Icons';
import { API_BASE_URL, getAuthConfig, getAuthToken } from '../utils/api';

const MyTransport = () => {
  const { user, token } = useSelector((state) => state.auth);
  const [eventTransports, setEventTransports] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [selectedBusId, setSelectedBusId] = useState(null);
  const [volunteerBusCount, setVolunteerBusCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [socketConnected, setSocketConnected] = useState(false);

  const socketRef = useRef(null);

  const fetchStudentTransport = useCallback(async () => {
    try {
      const [stuRes, volRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/transport/student/me`, getAuthConfig(token)),
        axios
          .get(`${API_BASE_URL}/api/transport/volunteer/me`, getAuthConfig(token))
          .catch(() => ({ data: { count: 0 } })),
      ]);

      const items = stuRes.data?.data || [];
      setEventTransports(items);
      setVolunteerBusCount(volRes.data?.count || 0);

      if (items.length > 0) {
        setSelectedEventId((prev) =>
          prev && items.some((i) => String(i.event?._id) === String(prev))
            ? prev
            : items[0].event?._id
        );
      }
    } catch (err) {
      console.error('Failed to load student transport:', err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (user) fetchStudentTransport();
  }, [user, fetchStudentTransport]);

  // Real-time Socket.IO subscription scoped to the selected registered event
  useEffect(() => {
    if (!selectedEventId || !user) return;
    const socket = io(API_BASE_URL || undefined, {
      auth: { token: getAuthToken(token) },
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setSocketConnected(true);
      socket.emit('transport:join_event', { eventId: selectedEventId });
    });

    socket.on('disconnect', () => setSocketConnected(false));

    socket.on('bus:location_updated', (loc) => {
      if (String(loc.eventId) !== String(selectedEventId)) return;
      setEventTransports((prev) =>
        prev.map((item) => {
          if (String(item.event?._id) !== String(selectedEventId)) return item;
          const nextBuses = (item.buses || []).map((b) =>
            String(b._id) === String(loc.busId)
              ? {
                  ...b,
                  trackingStatus: loc.trackingStatus || 'active',
                  isStale: false,
                  liveLocation: {
                    latitude: loc.latitude,
                    longitude: loc.longitude,
                    accuracy: loc.accuracy,
                    speed: loc.speed,
                    heading: loc.heading,
                    remainingDistanceKm: loc.remainingDistanceKm,
                    etaMinutes: loc.etaMinutes,
                    etaText: loc.etaText,
                    gpsTimestamp: loc.gpsTimestamp,
                    lastUpdatedAt: loc.lastUpdatedAt,
                    recentTrail: loc.recentTrail || b.liveLocation?.recentTrail || [],
                  },
                }
              : b
          );
          return { ...item, buses: nextBuses };
        })
      );
    });

    socket.on('bus:tracking_started', () => fetchStudentTransport());
    socket.on('bus:tracking_stopped', () => fetchStudentTransport());
    socket.on('bus:status_changed', () => fetchStudentTransport());
    socket.on('transport:window_closed', () => fetchStudentTransport());
    socket.on('transport:fleet_updated', () => fetchStudentTransport());

    return () => {
      socket.emit('transport:leave_event', { eventId: selectedEventId });
      socket.disconnect();
    };
  }, [selectedEventId, user, token, fetchStudentTransport]);

  const currentItem =
    eventTransports.find((item) => String(item.event?._id) === String(selectedEventId)) ||
    eventTransports[0] ||
    null;

  const buses = currentItem?.buses || [];

  return (
    <DashboardLayout>
      <div className="max-w-[1380px] mx-auto">
        <HeroBanner
          icon={<IconBus className="w-6 h-6" />}
          titlePrefix="My"
          titleHighlight="Transport"
          subtitle="Live shuttle tracking, pickup points, and estimated arrival times for your registered events."
          rightContent={
            <div className="flex items-center gap-2.5 flex-wrap">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border ${
                  socketConnected
                    ? 'bg-[#B6F500]/15 text-[#B6F500] border-[#B6F500]/40'
                    : 'bg-white/10 text-gray-300 border-white/20'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    socketConnected ? 'bg-[#B6F500] animate-pulse' : 'bg-gray-400'
                  }`}
                />
                {socketConnected ? 'Live Updates Active' : 'Connecting...'}
              </span>
              <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-[#101A13] border border-[#26352B] text-[#A4B0A7]">
                Read-Only Passenger View
              </span>
            </div>
          }
        />

        {/* Optional Banner if student is also assigned as a Bus Volunteer */}
        {volunteerBusCount > 0 && (
          <div className="mb-6 p-4 rounded-2xl bg-[#080F0B] border border-[#B6F500]/40 text-[#F5F7F4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-extrabold text-[#B6F500]">
                Bus Volunteer Assignment Detected ({volunteerBusCount})
              </p>
              <p className="text-xs text-[#A4B0A7]">
                Need to share live GPS from your smartphone for your assigned bus?
              </p>
            </div>
            <Link
              to="/volunteer/transport"
              className="px-4 py-2.5 rounded-xl bg-[#B6F500] hover:bg-[#c8ff29] text-[#080F0B] text-xs font-extrabold text-center shrink-0"
            >
              Open Volunteer GPS Console →
            </Link>
          </div>
        )}

        {loading ? (
          <div className="bg-white dark:bg-[#142019] rounded-2xl border border-[#ebe9e1] dark:border-[#26352B] p-12 text-center text-sm text-gray-500 dark:text-[#A4B0A7]">
            Loading your event transportation...
          </div>
        ) : eventTransports.length === 0 ? (
          <div className="bg-white dark:bg-[#142019] rounded-2xl border border-dashed border-[#d8d5ca] dark:border-[#26352B] p-12 text-center">
            <h3 className="text-base font-extrabold text-[#111c14] dark:text-[#F5F7F4] mb-2">
              No Registered Event Transport Available
            </h3>
            <p className="text-xs text-[#6c776e] dark:text-[#A4B0A7] mb-5">
              Register for an event first to view its shuttle buses, pickup locations, and live GPS tracking.
            </p>
            <Link
              to="/events"
              className="inline-block px-5 py-2.5 rounded-xl bg-[#0b2113] dark:bg-[#B6F500] text-white dark:text-[#080F0B] text-xs font-bold"
            >
              Browse Events →
            </Link>
          </div>
        ) : (
          <>
            {/* Registered Event Selector Pills */}
            <div className="flex flex-wrap items-center gap-2.5 mb-6">
              {eventTransports.map((item) => {
                const isSel = String(item.event?._id) === String(currentItem?.event?._id);
                return (
                  <button
                    key={item.registrationId}
                    type="button"
                    onClick={() => {
                      setSelectedEventId(item.event._id);
                      setSelectedBusId(null);
                    }}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-2 ${
                      isSel
                        ? 'bg-[#0b2113] text-white border-[#0b2113] dark:bg-[#B6F500] dark:text-[#080F0B] dark:border-[#B6F500]'
                        : 'bg-white dark:bg-[#142019] text-[#111c14] dark:text-[#F5F7F4] border-[#ebe9e1] dark:border-[#26352B]'
                    }`}
                  >
                    <IconCalendar className="w-3.5 h-3.5" />
                    <span>{item.event?.title}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-black/10 dark:bg-black/25">
                      {item.buses?.length || 0} buses
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Event Transport Destination Header Card */}
            <div className="bg-white dark:bg-[#142019] rounded-2xl border border-[#ebe9e1] dark:border-[#26352B] p-5 mb-6 grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#68756b] dark:text-[#A4B0A7]">
                  Registered Event
                </p>
                <p className="text-sm font-extrabold text-[#111c14] dark:text-[#F5F7F4] mt-1">
                  {currentItem.event?.title}
                </p>
                <p className="text-[11px] text-[#6c776e] dark:text-[#A4B0A7]">
                  Ticket: {currentItem.ticketNumber}
                </p>
              </div>

              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#68756b] dark:text-[#A4B0A7]">
                  Event Destination
                </p>
                <p className="text-sm font-extrabold text-[#111c14] dark:text-[#F5F7F4] mt-1 flex items-center gap-1.5">
                  <IconMapPin className="w-4 h-4 text-[#83B918] dark:text-[#B6F500] shrink-0" />
                  <span>{currentItem.transport?.destinationName || currentItem.event?.venue}</span>
                </p>
                {currentItem.transport?.destinationAddress && (
                  <p className="text-[11px] text-[#6c776e] dark:text-[#A4B0A7]">
                    {currentItem.transport.destinationAddress}
                  </p>
                )}
              </div>

              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#68756b] dark:text-[#A4B0A7]">
                  Available Fleet
                </p>
                <p className="text-sm font-extrabold text-[#111c14] dark:text-[#F5F7F4] mt-1">
                  {buses.length} Bus{buses.length === 1 ? '' : 'es'} Configured
                </p>
                <p className="text-[11px] text-[#286313] dark:text-[#B6F500] font-bold">
                  {buses.filter((b) => b.trackingStatus === 'active').length} Currently Active
                </p>
              </div>

              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#68756b] dark:text-[#A4B0A7]">
                  Tracking Window
                </p>
                <p
                  className={`text-sm font-extrabold mt-1 ${
                    currentItem.windowStatus?.allowed
                      ? 'text-[#286313] dark:text-[#B6F500]'
                      : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {currentItem.windowStatus?.allowed ? 'Live Window Open' : 'Tracking Closed'}
                </p>
                <p className="text-[11px] text-[#6c776e] dark:text-[#A4B0A7]">
                  {currentItem.event?.date
                    ? new Date(currentItem.event.date).toLocaleDateString()
                    : ''}{' '}
                  • {currentItem.event?.time}
                </p>
              </div>
            </div>

            {/* Map + Read-Only Bus Fleet List */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
              <div className="xl:col-span-2">
                <LiveTransportMap
                  buses={buses}
                  transport={currentItem.transport}
                  selectedBusId={selectedBusId}
                  onSelectBus={setSelectedBusId}
                  heightClass="h-[520px]"
                />
              </div>

              <div className="bg-white dark:bg-[#142019] rounded-2xl border border-[#ebe9e1] dark:border-[#26352B] p-5 space-y-4">
                <h3 className="text-base font-extrabold text-[#111c14] dark:text-[#F5F7F4]">
                  Available Event Buses ({buses.length})
                </h3>

                {buses.length === 0 ? (
                  <div className="p-6 rounded-xl bg-[#f7f6f1] dark:bg-[#101A13] border border-dashed border-[#d8d5ca] dark:border-[#26352B] text-center text-xs text-[#6c776e] dark:text-[#A4B0A7]">
                    The organizer hasn&apos;t added shuttle buses for this event yet.
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                    {buses.map((bus) => {
                      const isSel = String(selectedBusId) === String(bus._id);
                      return (
                        <button
                          key={bus._id}
                          type="button"
                          onClick={() => setSelectedBusId(bus._id)}
                          className={`w-full text-left p-4 rounded-xl border transition-all ${
                            isSel
                              ? 'border-[#83B918] bg-[#f1f8e9] dark:bg-[#101A13] dark:border-[#B6F500]'
                              : 'border-[#ebe9e1] dark:border-[#26352B] bg-[#faf9f5] dark:bg-[#101A13] hover:border-[#83B918]/60'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-3.5 h-3.5 rounded-full shrink-0"
                                style={{ backgroundColor: bus.markerColor || '#B6F500' }}
                              />
                              <span className="text-sm font-extrabold text-[#111c14] dark:text-[#F5F7F4]">
                                Bus {bus.busNumber}
                              </span>
                            </div>
                            <TrackingStatusBadge status={bus.trackingStatus} />
                          </div>

                          <p className="text-[11px] font-mono text-[#6c776e] dark:text-[#A4B0A7] mb-2">
                            {bus.registrationNumber}
                            {bus.busName ? ` • ${bus.busName}` : ''}
                          </p>

                          <div className="space-y-1 text-xs text-[#536056] dark:text-[#A4B0A7]">
                            <p>
                              <span className="font-bold text-[#111c14] dark:text-[#F5F7F4]">Pickup:</span>{' '}
                              {bus.pickupLocation?.name || 'Check event schedule'}
                              {bus.pickupLocation?.scheduledTime
                                ? ` (${bus.pickupLocation.scheduledTime})`
                                : ''}
                            </p>
                            <p>
                              <span className="font-bold text-[#111c14] dark:text-[#F5F7F4]">Destination:</span>{' '}
                              {bus.destinationLocation?.name ||
                                currentItem.transport?.destinationName ||
                                currentItem.event?.venue}
                            </p>
                          </div>

                          <div className="mt-3 pt-2.5 border-t border-[#e8e6dd] dark:border-[#26352B] flex items-center justify-between text-xs">
                            <span className="font-extrabold text-[#286313] dark:text-[#B6F500]">
                              ETA: {bus.liveLocation?.etaText || 'Awaiting departure'}
                            </span>
                            <span className="text-[11px] text-[#6c776e] dark:text-[#A4B0A7]">
                              {bus.liveLocation?.lastUpdatedAt
                                ? formatTimeAgo(bus.liveLocation.lastUpdatedAt)
                                : 'No signal'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default MyTransport;
