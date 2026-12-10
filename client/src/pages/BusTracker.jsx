import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { io } from 'socket.io-client';
import DashboardLayout from '../layouts/DashboardLayout';
import HeroBanner from '../components/HeroBanner';
import LiveTransportMap from '../components/transport/LiveTransportMap';
import { TrackingStatusBadge, formatTimeAgo } from '../components/transport/StatusBadge';
import { IconBus } from '../components/Icons';
import { API_BASE_URL, getAuthConfig, getAuthToken } from '../utils/api';

const BusTracker = () => {
  const { eventId } = useParams();
  const { user, token } = useSelector((state) => state.auth);

  const [overview, setOverview] = useState(null);
  const [selectedBusId, setSelectedBusId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState('');

  const fetchOverview = useCallback(async () => {
    try {
      const res = await axios.get(
        `${API_BASE_URL}/api/transport/event/${eventId}`,
        getAuthConfig(token)
      );
      setOverview(res.data?.data || null);
      setAccessError('');
    } catch (err) {
      setAccessError(
        err.response?.data?.error || 'You are not authorized to view live transport for this event.'
      );
    } finally {
      setLoading(false);
    }
  }, [eventId, token]);

  useEffect(() => {
    if (user && eventId) fetchOverview();
  }, [user, eventId, fetchOverview]);

  useEffect(() => {
    if (!eventId || !user || accessError) return;
    const socket = io(API_BASE_URL || undefined, {
      auth: { token: getAuthToken(token) },
    });

    socket.on('connect', () => {
      socket.emit('transport:join_event', { eventId });
    });

    socket.on('bus:location_updated', (loc) => {
      if (String(loc.eventId) !== String(eventId)) return;
      setOverview((prev) => {
        if (!prev) return prev;
        const nextBuses = prev.buses.map((b) =>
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
        return { ...prev, buses: nextBuses };
      });
    });

    socket.on('bus:tracking_started', () => fetchOverview());
    socket.on('bus:tracking_stopped', () => fetchOverview());
    socket.on('bus:status_changed', () => fetchOverview());
    socket.on('transport:window_closed', () => fetchOverview());
    socket.on('transport:fleet_updated', () => fetchOverview());

    return () => {
      socket.emit('transport:leave_event', { eventId });
      socket.disconnect();
    };
  }, [eventId, user, token, accessError, fetchOverview]);

  const buses = overview?.buses || [];

  return (
    <DashboardLayout>
      <div className="max-w-[1380px] mx-auto">
        <HeroBanner
          icon={<IconBus className="w-6 h-6" />}
          titlePrefix={overview?.event?.title || 'Event'}
          titleHighlight="Live Transport"
          subtitle="Real-time multi-bus fleet positions, pickup stops, and ETAs."
          rightContent={
            (user?.role === 'organizer' || user?.role === 'admin') && (
              <Link
                to={`/events/${eventId}/transport`}
                className="px-4 py-2.5 rounded-xl bg-[#B6F500] text-[#080F0B] text-xs font-extrabold"
              >
                Manage Buses & Permissions →
              </Link>
            )
          }
        />

        {loading ? (
          <div className="bg-white dark:bg-[#142019] rounded-2xl border border-[#ebe9e1] dark:border-[#26352B] p-12 text-center text-sm text-gray-500 dark:text-[#A4B0A7]">
            Loading live event transport...
          </div>
        ) : accessError ? (
          <div className="max-w-lg mx-auto bg-white dark:bg-[#142019] rounded-2xl border border-[#ebe9e1] dark:border-[#26352B] p-8 text-center">
            <h2 className="text-lg font-extrabold text-[#111c14] dark:text-[#F5F7F4] mb-2">
              Transport Access Restricted
            </h2>
            <p className="text-xs text-[#6c776e] dark:text-[#A4B0A7] mb-5">{accessError}</p>
            <Link
              to="/events"
              className="inline-block px-5 py-2.5 rounded-xl bg-[#0b2113] dark:bg-[#B6F500] text-white dark:text-[#080F0B] text-xs font-bold"
            >
              Browse Events
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            <div className="lg:col-span-2">
              <LiveTransportMap
                buses={buses}
                transport={overview?.transport}
                selectedBusId={selectedBusId}
                onSelectBus={setSelectedBusId}
                heightClass="h-[520px]"
              />
            </div>

            <div className="bg-white dark:bg-[#142019] rounded-2xl border border-[#ebe9e1] dark:border-[#26352B] p-5 space-y-4">
              <h3 className="text-base font-extrabold text-[#111c14] dark:text-[#F5F7F4]">
                Event Fleet ({buses.length})
              </h3>
              {buses.length === 0 ? (
                <p className="text-xs text-gray-500 dark:text-[#A4B0A7]">
                  No buses configured for this event yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {buses.map((bus) => (
                    <button
                      key={bus._id}
                      type="button"
                      onClick={() => setSelectedBusId(bus._id)}
                      className="w-full text-left p-4 rounded-xl bg-[#faf9f5] dark:bg-[#101A13] border border-[#ebe9e1] dark:border-[#26352B] hover:border-[#83B918]"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-sm font-extrabold text-[#111c14] dark:text-[#F5F7F4]">
                          Bus {bus.busNumber}
                        </span>
                        <TrackingStatusBadge status={bus.trackingStatus} />
                      </div>
                      <p className="text-[11px] font-mono text-[#6c776e] dark:text-[#A4B0A7] mb-2">
                        {bus.registrationNumber}
                      </p>
                      <p className="text-xs text-[#536056] dark:text-[#A4B0A7]">
                        {bus.pickupLocation?.name || 'Pickup TBD'} →{' '}
                        {bus.destinationLocation?.name ||
                          overview?.transport?.destinationName ||
                          overview?.event?.venue}
                      </p>
                      <div className="mt-2 pt-2 border-t border-[#e8e6dd] dark:border-[#26352B] flex items-center justify-between text-xs">
                        <span className="font-bold text-[#286313] dark:text-[#B6F500]">
                          ETA: {bus.liveLocation?.etaText || '—'}
                        </span>
                        <span className="text-[11px] text-[#6c776e] dark:text-[#A4B0A7]">
                          {bus.liveLocation?.lastUpdatedAt
                            ? formatTimeAgo(bus.liveLocation.lastUpdatedAt)
                            : 'No signal'}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default BusTracker;
