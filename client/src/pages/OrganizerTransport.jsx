import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { io } from 'socket.io-client';
import DashboardLayout from '../layouts/DashboardLayout';
import HeroBanner from '../components/HeroBanner';
import LiveTransportMap from '../components/transport/LiveTransportMap';
import {
  TrackingStatusBadge,
  PermissionStatusBadge,
  formatTimeAgo,
} from '../components/transport/StatusBadge';
import { IconBus, IconMapPin, IconShield, IconVolunteer, IconClock } from '../components/Icons';
import { API_BASE_URL, getAuthConfig, getAuthToken } from '../utils/api';

const BUS_COLORS = [
  '#B6F500',
  '#38BDF8',
  '#F472B6',
  '#FB923C',
  '#A78BFA',
  '#34D399',
  '#FBBF24',
  '#60A5FA',
];

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'buses', label: 'Manage Buses' },
  { key: 'volunteers', label: 'Assign Volunteers' },
  { key: 'permissions', label: 'GPS Permissions' },
  { key: 'live', label: 'Live Tracking' },
  { key: 'routes', label: 'Route Management' },
];

function toLocalInputValue(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const emptyBusForm = () => ({
  busNumber: '',
  registrationNumber: '',
  busName: '',
  capacity: 40,
  passengerCount: 0,
  driverName: '',
  driverPhone: '',
  markerColor: BUS_COLORS[0],
  pickupName: '',
  pickupAddress: '',
  pickupTime: '',
  pickupLat: '',
  pickupLng: '',
});

const OrganizerTransport = () => {
  const { eventId: paramEventId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, token } = useSelector((state) => state.auth);

  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(
    paramEventId || searchParams.get('eventId') || ''
  );
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'overview');
  const [overview, setOverview] = useState(null);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [bannerMsg, setBannerMsg] = useState(null);
  const [selectedBusId, setSelectedBusId] = useState(null);
  const [socketConnected, setSocketConnected] = useState(false);

  // Bus Form & Edit State
  const [busForm, setBusForm] = useState(emptyBusForm());
  const [editingBusId, setEditingBusId] = useState(null);
  const [savingBus, setSavingBus] = useState(false);

  // Assign Volunteer State
  const [assignBusId, setAssignBusId] = useState('');
  const [studentQuery, setStudentQuery] = useState('');
  const [studentSuggestions, setStudentSuggestions] = useState([]);
  const [selectedVolunteer, setSelectedVolunteer] = useState(null);
  const [grantOnAssign, setGrantOnAssign] = useState(false);
  const [assignNotes, setAssignNotes] = useState('');
  const [assigningVol, setAssigningVol] = useState(false);

  // Route & Tracking Window State
  const [routeForm, setRouteForm] = useState({
    destinationName: '',
    destinationAddress: '',
    destinationLat: '',
    destinationLng: '',
    trackingWindowStart: '',
    trackingWindowEnd: '',
    isSessionClosed: false,
    notes: '',
  });
  const [newPickup, setNewPickup] = useState({
    name: '',
    address: '',
    scheduledTime: '',
    latitude: '',
    longitude: '',
  });
  const [savingRoute, setSavingRoute] = useState(false);
  const [pickTarget, setPickTarget] = useState(null); // 'destination' | 'pickup_new' | 'bus_pickup'

  const socketRef = useRef(null);

  const showFeedback = (type, text) => {
    setBannerMsg({ type, text });
    setTimeout(() => setBannerMsg((prev) => (prev?.text === text ? null : prev)), 4500);
  };

  // Load organizer's events
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}/api/transport/organizer/summary`, getAuthConfig(token));
        const list = res.data?.data?.events || [];
        setEvents(list);
        if (!selectedEventId && list.length > 0) {
          setSelectedEventId(list[0]._id);
        }
      } catch (err) {
        console.error('Failed to load organizer events', err);
      } finally {
        setLoadingEvents(false);
      }
    };
    if (user) fetchEvents();
  }, [user, token]);

  const fetchOverview = useCallback(async (evId) => {
    if (!evId) return;
    setLoadingOverview(true);
    try {
      const res = await axios.get(
        `${API_BASE_URL}/api/transport/event/${evId}`,
        getAuthConfig(token)
      );
      const data = res.data?.data;
      setOverview(data);

      if (data?.transport) {
        setRouteForm({
          destinationName: data.transport.destinationName || data.event?.venue || '',
          destinationAddress: data.transport.destinationAddress || '',
          destinationLat: data.transport.destinationLat ?? '',
          destinationLng: data.transport.destinationLng ?? '',
          trackingWindowStart: toLocalInputValue(data.transport.trackingWindowStart),
          trackingWindowEnd: toLocalInputValue(data.transport.trackingWindowEnd),
          isSessionClosed: !!data.transport.isSessionClosed,
          notes: data.transport.notes || '',
        });
      }
      if (data?.buses?.length > 0 && !assignBusId) {
        setAssignBusId(data.buses[0]._id);
      }
    } catch (err) {
      showFeedback('error', err.response?.data?.error || 'Failed to load transport data');
    } finally {
      setLoadingOverview(false);
    }
  }, [token]);

  useEffect(() => {
    if (selectedEventId) {
      fetchOverview(selectedEventId);
    }
  }, [selectedEventId, fetchOverview]);

  // Real-time Socket.IO connection for selected event
  useEffect(() => {
    if (!selectedEventId || !user) return;
    const authToken = getAuthToken(token);
    const socket = io(API_BASE_URL || undefined, {
      auth: { token: authToken },
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setSocketConnected(true);
      socket.emit('transport:join_event', { eventId: selectedEventId });
    });

    socket.on('disconnect', () => setSocketConnected(false));

    socket.on('bus:location_updated', (loc) => {
      if (String(loc.eventId) !== String(selectedEventId)) return;
      setOverview((prev) => {
        if (!prev) return prev;
        const nextBuses = prev.buses.map((b) =>
          String(b._id) === String(loc.busId)
            ? {
                ...b,
                trackingStatus: loc.trackingStatus || 'active',
                isTrackingEnabled: true,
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
        return {
          ...prev,
          buses: nextBuses,
          summary: {
            ...prev.summary,
            activeBuses: nextBuses.filter((b) => b.trackingStatus === 'active').length,
            notStartedBuses: nextBuses.filter((b) => b.trackingStatus === 'not_started').length,
          },
        };
      });
    });

    socket.on('bus:tracking_started', () => fetchOverview(selectedEventId));
    socket.on('bus:tracking_stopped', () => fetchOverview(selectedEventId));
    socket.on('bus:status_changed', () => fetchOverview(selectedEventId));
    socket.on('transport:fleet_updated', () => fetchOverview(selectedEventId));
    socket.on('transport:window_closed', ({ reason }) => {
      showFeedback('error', reason || 'Event tracking window closed');
      fetchOverview(selectedEventId);
    });

    return () => {
      socket.emit('transport:leave_event', { eventId: selectedEventId });
      socket.disconnect();
    };
  }, [selectedEventId, user, token, fetchOverview]);

  // Student autocomplete search
  useEffect(() => {
    const q = studentQuery.trim();
    if (q.length < 2) {
      setStudentSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await axios.get(
          `${API_BASE_URL}/api/users/students/search?q=${encodeURIComponent(q)}`,
          getAuthConfig(token)
        );
        setStudentSuggestions(res.data?.data || []);
      } catch {
        setStudentSuggestions([]);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [studentQuery, token]);

  const handleSaveBus = async (e) => {
    e.preventDefault();
    if (!selectedEventId) return;
    setSavingBus(true);
    try {
      const payload = {
        busNumber: busForm.busNumber,
        registrationNumber: busForm.registrationNumber,
        busName: busForm.busName,
        capacity: Number(busForm.capacity) || 40,
        passengerCount: Number(busForm.passengerCount) || 0,
        driverName: busForm.driverName,
        driverPhone: busForm.driverPhone,
        markerColor: busForm.markerColor,
        pickupLocation: {
          name: busForm.pickupName,
          address: busForm.pickupAddress,
          scheduledTime: busForm.pickupTime,
          latitude: busForm.pickupLat !== '' ? Number(busForm.pickupLat) : null,
          longitude: busForm.pickupLng !== '' ? Number(busForm.pickupLng) : null,
        },
      };

      if (editingBusId) {
        await axios.put(
          `${API_BASE_URL}/api/transport/buses/${editingBusId}`,
          payload,
          getAuthConfig(token)
        );
        showFeedback('success', 'Bus updated successfully');
      } else {
        await axios.post(
          `${API_BASE_URL}/api/transport/event/${selectedEventId}/buses`,
          payload,
          getAuthConfig(token)
        );
        showFeedback('success', 'Bus added to event fleet');
      }

      setBusForm(emptyBusForm());
      setEditingBusId(null);
      await fetchOverview(selectedEventId);
    } catch (err) {
      showFeedback('error', err.response?.data?.error || 'Failed to save bus');
    } finally {
      setSavingBus(false);
    }
  };

  const handleEditBus = (bus) => {
    setEditingBusId(bus._id);
    setBusForm({
      busNumber: bus.busNumber || '',
      registrationNumber: bus.registrationNumber || '',
      busName: bus.busName || '',
      capacity: bus.capacity || 40,
      passengerCount: bus.passengerCount || 0,
      driverName: bus.driverName || '',
      driverPhone: bus.driverPhone || '',
      markerColor: bus.markerColor || BUS_COLORS[0],
      pickupName: bus.pickupLocation?.name || '',
      pickupAddress: bus.pickupLocation?.address || '',
      pickupTime: bus.pickupLocation?.scheduledTime || '',
      pickupLat: bus.pickupLocation?.latitude ?? '',
      pickupLng: bus.pickupLocation?.longitude ?? '',
    });
    setActiveTab('buses');
  };

  const handleDeleteBus = async (busId, busNumber) => {
    if (!window.confirm(`Remove Bus ${busNumber} and all its assignments?`)) return;
    try {
      await axios.delete(`${API_BASE_URL}/api/transport/buses/${busId}`, getAuthConfig(token));
      showFeedback('success', `Bus ${busNumber} removed`);
      await fetchOverview(selectedEventId);
    } catch (err) {
      showFeedback('error', err.response?.data?.error || 'Failed to delete bus');
    }
  };

  const handleAssignVolunteer = async (e) => {
    e.preventDefault();
    if (!assignBusId) {
      showFeedback('error', 'Select a bus first');
      return;
    }
    if (!selectedVolunteer && !studentQuery.trim()) {
      showFeedback('error', 'Select or enter a student volunteer email');
      return;
    }
    setAssigningVol(true);
    try {
      await axios.post(
        `${API_BASE_URL}/api/transport/buses/${assignBusId}/assign-volunteer`,
        {
          volunteerId: selectedVolunteer?._id,
          email: selectedVolunteer ? undefined : studentQuery.trim(),
          grantPermissionNow: grantOnAssign,
          notes: assignNotes,
        },
        getAuthConfig(token)
      );
      showFeedback('success', 'Volunteer assigned to bus');
      setSelectedVolunteer(null);
      setStudentQuery('');
      setAssignNotes('');
      setGrantOnAssign(false);
      await fetchOverview(selectedEventId);
    } catch (err) {
      showFeedback('error', err.response?.data?.error || 'Failed to assign volunteer');
    } finally {
      setAssigningVol(false);
    }
  };

  const handleUnassign = async (assignmentId) => {
    if (!window.confirm('Unassign this volunteer and revoke their GPS access?')) return;
    try {
      await axios.delete(
        `${API_BASE_URL}/api/transport/assignments/${assignmentId}`,
        getAuthConfig(token)
      );
      showFeedback('success', 'Volunteer unassigned');
      await fetchOverview(selectedEventId);
    } catch (err) {
      showFeedback('error', err.response?.data?.error || 'Failed to unassign volunteer');
    }
  };

  const handleGrantPermission = async (permissionId) => {
    try {
      await axios.put(
        `${API_BASE_URL}/api/transport/permissions/${permissionId}/grant`,
        {},
        getAuthConfig(token)
      );
      showFeedback('success', 'GPS tracking permission granted');
      await fetchOverview(selectedEventId);
    } catch (err) {
      showFeedback('error', err.response?.data?.error || 'Failed to grant permission');
    }
  };

  const handleRevokePermission = async (permissionId) => {
    try {
      await axios.put(
        `${API_BASE_URL}/api/transport/permissions/${permissionId}/revoke`,
        { reason: 'Revoked by organizer' },
        getAuthConfig(token)
      );
      showFeedback('success', 'Permission revoked and live tracking stopped immediately');
      await fetchOverview(selectedEventId);
    } catch (err) {
      showFeedback('error', err.response?.data?.error || 'Failed to revoke permission');
    }
  };

  const handleStartBusTracking = async (busId) => {
    try {
      await axios.post(
        `${API_BASE_URL}/api/transport/buses/${busId}/start-tracking`,
        {},
        getAuthConfig(token)
      );
      showFeedback('success', 'Bus tracking activated');
      await fetchOverview(selectedEventId);
    } catch (err) {
      showFeedback('error', err.response?.data?.error || 'Failed to start tracking');
    }
  };

  const handleStopBusTracking = async (busId, markArrived = false) => {
    try {
      await axios.post(
        `${API_BASE_URL}/api/transport/buses/${busId}/stop-tracking`,
        { markArrived },
        getAuthConfig(token)
      );
      showFeedback('success', markArrived ? 'Bus marked as arrived' : 'Bus tracking stopped');
      await fetchOverview(selectedEventId);
    } catch (err) {
      showFeedback('error', err.response?.data?.error || 'Failed to stop tracking');
    }
  };

  const handleSaveRouteConfig = async (e, overrideClosed = null) => {
    if (e) e.preventDefault();
    if (!selectedEventId) return;
    setSavingRoute(true);
    try {
      const nextClosed = overrideClosed !== null ? overrideClosed : routeForm.isSessionClosed;
      await axios.put(
        `${API_BASE_URL}/api/transport/event/${selectedEventId}/config`,
        {
          destinationName: routeForm.destinationName,
          destinationAddress: routeForm.destinationAddress,
          destinationLat: routeForm.destinationLat !== '' ? Number(routeForm.destinationLat) : null,
          destinationLng: routeForm.destinationLng !== '' ? Number(routeForm.destinationLng) : null,
          trackingWindowStart: routeForm.trackingWindowStart
            ? new Date(routeForm.trackingWindowStart).toISOString()
            : null,
          trackingWindowEnd: routeForm.trackingWindowEnd
            ? new Date(routeForm.trackingWindowEnd).toISOString()
            : null,
          isSessionClosed: nextClosed,
          notes: routeForm.notes,
        },
        getAuthConfig(token)
      );
      showFeedback(
        'success',
        overrideClosed === true
          ? 'Transport session closed — all active bus tracking stopped'
          : overrideClosed === false
          ? 'Transport session reopened'
          : 'Route & tracking window saved'
      );
      await fetchOverview(selectedEventId);
    } catch (err) {
      showFeedback('error', err.response?.data?.error || 'Failed to update route configuration');
    } finally {
      setSavingRoute(false);
    }
  };

  const handleAddPickupPoint = async (e) => {
    e.preventDefault();
    if (!newPickup.name.trim()) return;
    const currentPoints = overview?.transport?.pickupPoints || [];
    const updated = [
      ...currentPoints,
      {
        name: newPickup.name.trim(),
        address: newPickup.address.trim(),
        scheduledTime: newPickup.scheduledTime.trim(),
        latitude: newPickup.latitude !== '' ? Number(newPickup.latitude) : null,
        longitude: newPickup.longitude !== '' ? Number(newPickup.longitude) : null,
      },
    ];
    try {
      await axios.put(
        `${API_BASE_URL}/api/transport/event/${selectedEventId}/config`,
        { pickupPoints: updated },
        getAuthConfig(token)
      );
      setNewPickup({ name: '', address: '', scheduledTime: '', latitude: '', longitude: '' });
      showFeedback('success', 'Pickup point added');
      await fetchOverview(selectedEventId);
    } catch (err) {
      showFeedback('error', err.response?.data?.error || 'Failed to add pickup point');
    }
  };

  const handleRemovePickupPoint = async (idx) => {
    const currentPoints = overview?.transport?.pickupPoints || [];
    const updated = currentPoints.filter((_, i) => i !== idx);
    try {
      await axios.put(
        `${API_BASE_URL}/api/transport/event/${selectedEventId}/config`,
        { pickupPoints: updated },
        getAuthConfig(token)
      );
      showFeedback('success', 'Pickup point removed');
      await fetchOverview(selectedEventId);
    } catch (err) {
      showFeedback('error', err.response?.data?.error || 'Failed to remove pickup point');
    }
  };

  const mapPickConfig = useMemo(() => {
    if (!pickTarget) return null;
    if (pickTarget === 'destination') {
      return {
        label: 'Event Destination',
        onPick: (lat, lng) => {
          setRouteForm((prev) => ({ ...prev, destinationLat: lat, destinationLng: lng }));
          setPickTarget(null);
          showFeedback('success', `Destination set to ${lat}, ${lng}`);
        },
      };
    }
    if (pickTarget === 'pickup_new') {
      return {
        label: 'New Pickup Point',
        onPick: (lat, lng) => {
          setNewPickup((prev) => ({ ...prev, latitude: lat, longitude: lng }));
          setPickTarget(null);
          showFeedback('success', `Pickup coordinates set to ${lat}, ${lng}`);
        },
      };
    }
    if (pickTarget === 'bus_pickup') {
      return {
        label: 'Bus Pickup Location',
        onPick: (lat, lng) => {
          setBusForm((prev) => ({ ...prev, pickupLat: lat, pickupLng: lng }));
          setPickTarget(null);
          showFeedback('success', `Bus pickup set to ${lat}, ${lng}`);
        },
      };
    }
    return null;
  }, [pickTarget]);

  const buses = overview?.buses || [];
  const assignments = overview?.assignments || [];
  const permissions = overview?.permissions || [];
  const summary = overview?.summary || {
    totalBuses: 0,
    activeBuses: 0,
    notStartedBuses: 0,
    assignedVolunteers: 0,
  };
  const windowStatus = overview?.windowStatus;

  return (
    <DashboardLayout>
      <div className="max-w-[1400px] mx-auto">
        <HeroBanner
          icon={<IconBus className="w-6 h-6" />}
          titlePrefix="Multi-Bus"
          titleHighlight="Transport Control"
          subtitle="Manage event shuttles, assign volunteers, control GPS permissions, and monitor live multi-bus fleets."
          rightContent={
            <div className="flex flex-wrap items-center gap-2.5">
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
                {socketConnected ? 'Live Socket Connected' : 'Connecting...'}
              </span>

              {events.length > 0 && (
                <select
                  value={selectedEventId}
                  onChange={(e) => {
                    setSelectedEventId(e.target.value);
                    setSearchParams({ eventId: e.target.value, tab: activeTab });
                  }}
                  className="bg-[#101A13] text-[#F5F7F4] border border-[#26352B] rounded-xl px-3.5 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#B6F500]"
                >
                  {events.map((ev) => (
                    <option key={ev._id} value={ev._id}>
                      {ev.title} ({new Date(ev.date).toLocaleDateString()})
                    </option>
                  ))}
                </select>
              )}
            </div>
          }
        />

        {/* Feedback Toast Banner */}
        {bannerMsg && (
          <div
            className={`mb-5 px-4 py-3 rounded-2xl border text-xs font-bold flex items-center justify-between ${
              bannerMsg.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-700 dark:bg-red-950/50 dark:border-red-500/40 dark:text-red-300'
                : 'bg-[#e6f5d5] border-[#a8e86b] text-[#1c4b14] dark:bg-[#142019] dark:border-[#B6F500]/50 dark:text-[#B6F500]'
            }`}
          >
            <span>{bannerMsg.text}</span>
            <button type="button" onClick={() => setBannerMsg(null)} className="ml-3 opacity-70 hover:opacity-100">
              ✕
            </button>
          </div>
        )}

        {loadingEvents ? (
          <div className="bg-white dark:bg-[#142019] rounded-2xl border border-[#ebe9e1] dark:border-[#26352B] p-12 text-center text-sm text-gray-500 dark:text-[#A4B0A7]">
            Loading your events...
          </div>
        ) : events.length === 0 ? (
          <div className="bg-white dark:bg-[#142019] rounded-2xl border border-[#ebe9e1] dark:border-[#26352B] p-12 text-center">
            <h3 className="text-base font-extrabold text-[#111c14] dark:text-[#F5F7F4] mb-1">
              No Accepted Events Available
            </h3>
            <p className="text-xs text-[#6c776e] dark:text-[#A4B0A7]">
              Create and get an event approved first to configure multi-bus transportation.
            </p>
          </div>
        ) : (
          <>
            {/* 4 KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
              <div className="bg-white dark:bg-[#142019] rounded-2xl border border-[#ebe9e1] dark:border-[#26352B] p-5 flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-[#edf6df] dark:bg-[#101A13] text-[#2c5c19] dark:text-[#B6F500] border border-transparent dark:border-[#26352B] flex items-center justify-center">
                    <IconBus className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold text-[#111c14] dark:text-[#F5F7F4] leading-none">
                      {summary.totalBuses}
                    </p>
                    <p className="text-xs font-medium text-[#68756b] dark:text-[#A4B0A7] mt-1">
                      Total Buses
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#e6f5d5] text-[#286313] dark:bg-[#B6F500]/15 dark:text-[#B6F500]">
                  Fleet
                </span>
              </div>

              <div className="bg-white dark:bg-[#142019] rounded-2xl border border-[#ebe9e1] dark:border-[#26352B] p-5 flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-[#edf6df] dark:bg-[#101A13] text-[#2c5c19] dark:text-[#B6F500] border border-transparent dark:border-[#26352B] flex items-center justify-center">
                    <IconMapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold text-[#111c14] dark:text-[#F5F7F4] leading-none">
                      {summary.activeBuses}
                    </p>
                    <p className="text-xs font-medium text-[#68756b] dark:text-[#A4B0A7] mt-1">
                      Active Buses
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  Live GPS
                </span>
              </div>

              <div className="bg-white dark:bg-[#142019] rounded-2xl border border-[#ebe9e1] dark:border-[#26352B] p-5 flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-[#edf6df] dark:bg-[#101A13] text-[#2c5c19] dark:text-[#83B918] border border-transparent dark:border-[#26352B] flex items-center justify-center">
                    <IconClock className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold text-[#111c14] dark:text-[#F5F7F4] leading-none">
                      {summary.notStartedBuses}
                    </p>
                    <p className="text-xs font-medium text-[#68756b] dark:text-[#A4B0A7] mt-1">
                      Buses Not Started
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 dark:bg-[#101A13] dark:text-[#A4B0A7]">
                  Standby
                </span>
              </div>

              <div className="bg-white dark:bg-[#142019] rounded-2xl border border-[#ebe9e1] dark:border-[#26352B] p-5 flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-[#edf6df] dark:bg-[#101A13] text-[#2c5c19] dark:text-[#B6F500] border border-transparent dark:border-[#26352B] flex items-center justify-center">
                    <IconVolunteer className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold text-[#111c14] dark:text-[#F5F7F4] leading-none">
                      {summary.assignedVolunteers}
                    </p>
                    <p className="text-xs font-medium text-[#68756b] dark:text-[#A4B0A7] mt-1">
                      Assigned Volunteers
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#e6f5d5] text-[#286313] dark:bg-[#B6F500]/15 dark:text-[#B6F500]">
                  {summary.grantedPermissions || 0} Permitted
                </span>
              </div>
            </div>

            {/* Tracking Window Bar + 6 Tabs */}
            <div className="bg-white dark:bg-[#101A13] rounded-2xl border border-[#ebe9e1] dark:border-[#26352B] p-4 mb-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {TABS.map((t) => {
                  const isActive = activeTab === t.key;
                  return (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => {
                        setActiveTab(t.key);
                        setSearchParams({ eventId: selectedEventId, tab: t.key });
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                        isActive
                          ? 'bg-[#0b2113] text-white dark:bg-[#B6F500] dark:text-[#080F0B] shadow-sm'
                          : 'bg-[#f5f4ef] text-[#556258] hover:bg-[#eae8df] dark:bg-[#142019] dark:text-[#A4B0A7] dark:hover:text-[#F5F7F4] border border-transparent dark:border-[#26352B]'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                <span
                  className={`text-xs font-bold px-3 py-1.5 rounded-full border ${
                    windowStatus?.allowed
                      ? 'bg-[#e6f5d5] text-[#286313] border-[#cde7b0] dark:bg-[#B6F500]/15 dark:text-[#B6F500] dark:border-[#B6F500]/35'
                      : 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/35'
                  }`}
                >
                  {windowStatus?.allowed ? '● Tracking Window Open' : `✕ ${windowStatus?.reason || 'Window Closed'}`}
                </span>

                {overview?.transport && (
                  <button
                    type="button"
                    onClick={() => handleSaveRouteConfig(null, !overview.transport.isSessionClosed)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                      overview.transport.isSessionClosed
                        ? 'bg-[#83B918] text-[#080F0B] hover:bg-[#B6F500]'
                        : 'bg-red-600 hover:bg-red-700 text-white'
                    }`}
                  >
                    {overview.transport.isSessionClosed ? 'Reopen Transport Session' : 'Close Transport Session'}
                  </button>
                )}
              </div>
            </div>

            {loadingOverview && !overview ? (
              <div className="bg-white dark:bg-[#142019] rounded-2xl border border-[#ebe9e1] dark:border-[#26352B] p-12 text-center text-sm text-gray-500 dark:text-[#A4B0A7]">
                Loading transport workspace...
              </div>
            ) : (
              <>
                {/* TAB 1: OVERVIEW */}
                {activeTab === 'overview' && (
                  <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                    <div className="xl:col-span-2 space-y-6">
                      <LiveTransportMap
                        buses={buses}
                        transport={overview?.transport}
                        selectedBusId={selectedBusId}
                        onSelectBus={setSelectedBusId}
                        heightClass="h-[430px]"
                      />
                    </div>

                    <div className="space-y-4">
                      <div className="bg-white dark:bg-[#142019] rounded-2xl border border-[#ebe9e1] dark:border-[#26352B] p-5">
                        <div className="flex items-center justify-between mb-3">
                          <h3 className="text-sm font-extrabold text-[#111c14] dark:text-[#F5F7F4]">
                            Fleet Status ({buses.length})
                          </h3>
                          <button
                            type="button"
                            onClick={() => setActiveTab('buses')}
                            className="text-xs font-bold text-[#286313] dark:text-[#B6F500] hover:underline"
                          >
                            + Add Bus
                          </button>
                        </div>

                        {buses.length === 0 ? (
                          <div className="p-6 rounded-xl bg-[#f7f6f1] dark:bg-[#101A13] border border-dashed border-[#d8d5ca] dark:border-[#26352B] text-center">
                            <p className="text-xs text-[#6c776e] dark:text-[#A4B0A7] mb-3">
                              No buses configured for this event yet.
                            </p>
                            <button
                              type="button"
                              onClick={() => setActiveTab('buses')}
                              className="px-4 py-2 rounded-xl bg-[#0b2113] dark:bg-[#B6F500] text-white dark:text-[#080F0B] text-xs font-bold"
                            >
                              Add First Bus
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                            {buses.map((bus) => (
                              <div
                                key={bus._id}
                                onClick={() => setSelectedBusId(bus._id)}
                                className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                                  String(selectedBusId) === String(bus._id)
                                    ? 'border-[#83B918] bg-[#f1f8e9] dark:bg-[#101A13] dark:border-[#B6F500]'
                                    : 'border-[#ebe9e1] dark:border-[#26352B] bg-[#faf9f5] dark:bg-[#101A13]'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2 mb-1.5">
                                  <div className="flex items-center gap-2">
                                    <span
                                      className="w-3 h-3 rounded-full shrink-0"
                                      style={{ backgroundColor: bus.markerColor || '#B6F500' }}
                                    />
                                    <span className="text-xs font-extrabold text-[#111c14] dark:text-[#F5F7F4]">
                                      Bus {bus.busNumber}
                                    </span>
                                    <span className="text-[10px] font-mono text-[#6c776e] dark:text-[#A4B0A7]">
                                      {bus.registrationNumber}
                                    </span>
                                  </div>
                                  <TrackingStatusBadge status={bus.trackingStatus} />
                                </div>
                                <p className="text-[11px] text-[#536056] dark:text-[#A4B0A7]">
                                  Pickup: {bus.pickupLocation?.name || 'Not set'} • Volunteer:{' '}
                                  <span className="font-semibold text-[#111c14] dark:text-[#F5F7F4]">
                                    {bus.assignedVolunteer?.name || 'Unassigned'}
                                  </span>
                                </p>
                                <div className="flex items-center justify-between mt-2 text-[11px]">
                                  <span className="font-bold text-[#286313] dark:text-[#B6F500]">
                                    ETA: {bus.liveLocation?.etaText || '—'}
                                  </span>
                                  <span className="text-[#6c776e] dark:text-[#A4B0A7]">
                                    {bus.liveLocation?.lastUpdatedAt
                                      ? formatTimeAgo(bus.liveLocation.lastUpdatedAt)
                                      : 'No GPS yet'}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: MANAGE BUSES */}
                {activeTab === 'buses' && (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                    <form
                      onSubmit={handleSaveBus}
                      className="bg-white dark:bg-[#142019] rounded-2xl border border-[#ebe9e1] dark:border-[#26352B] p-6 space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="text-base font-extrabold text-[#111c14] dark:text-[#F5F7F4]">
                          {editingBusId ? 'Edit Bus Details' : 'Add Bus to Event'}
                        </h3>
                        {editingBusId && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBusId(null);
                              setBusForm(emptyBusForm());
                            }}
                            className="text-xs font-bold text-red-500 hover:underline"
                          >
                            Cancel Edit
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold uppercase text-[#68756b] dark:text-[#A4B0A7] mb-1">
                            Bus Number *
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. BUS-01"
                            value={busForm.busNumber}
                            onChange={(e) => setBusForm({ ...busForm, busNumber: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-[#e5e3da] dark:border-[#26352B] bg-[#faf9f5] dark:bg-[#101A13] text-xs font-semibold"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase text-[#68756b] dark:text-[#A4B0A7] mb-1">
                            Reg Number *
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="MH-12-EV-4021"
                            value={busForm.registrationNumber}
                            onChange={(e) =>
                              setBusForm({ ...busForm, registrationNumber: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-[#e5e3da] dark:border-[#26352B] bg-[#faf9f5] dark:bg-[#101A13] text-xs font-semibold uppercase"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase text-[#68756b] dark:text-[#A4B0A7] mb-1">
                          Route / Bus Label
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. North Gate Express"
                          value={busForm.busName}
                          onChange={(e) => setBusForm({ ...busForm, busName: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-[#e5e3da] dark:border-[#26352B] bg-[#faf9f5] dark:bg-[#101A13] text-xs"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold uppercase text-[#68756b] dark:text-[#A4B0A7] mb-1">
                            Capacity *
                          </label>
                          <input
                            type="number"
                            min="1"
                            required
                            value={busForm.capacity}
                            onChange={(e) => setBusForm({ ...busForm, capacity: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-[#e5e3da] dark:border-[#26352B] bg-[#faf9f5] dark:bg-[#101A13] text-xs font-semibold"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase text-[#68756b] dark:text-[#A4B0A7] mb-1">
                            Passengers Onboard
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={busForm.passengerCount}
                            onChange={(e) =>
                              setBusForm({ ...busForm, passengerCount: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-[#e5e3da] dark:border-[#26352B] bg-[#faf9f5] dark:bg-[#101A13] text-xs font-semibold"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold uppercase text-[#68756b] dark:text-[#A4B0A7] mb-1">
                            Driver Name
                          </label>
                          <input
                            type="text"
                            placeholder="Driver full name"
                            value={busForm.driverName}
                            onChange={(e) => setBusForm({ ...busForm, driverName: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-[#e5e3da] dark:border-[#26352B] bg-[#faf9f5] dark:bg-[#101A13] text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase text-[#68756b] dark:text-[#A4B0A7] mb-1">
                            Driver Phone
                          </label>
                          <input
                            type="text"
                            placeholder="+91 98..."
                            value={busForm.driverPhone}
                            onChange={(e) => setBusForm({ ...busForm, driverPhone: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-[#e5e3da] dark:border-[#26352B] bg-[#faf9f5] dark:bg-[#101A13] text-xs"
                          />
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#ebe9e1] dark:border-[#26352B] space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-extrabold uppercase text-[#286313] dark:text-[#B6F500]">
                            Pickup Configuration
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setPickTarget('bus_pickup');
                              setActiveTab('routes');
                            }}
                            className="text-[11px] font-bold underline text-[#286313] dark:text-[#B6F500]"
                          >
                            Pick on Map →
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <input
                            type="text"
                            placeholder="Pickup Stop Name"
                            value={busForm.pickupName}
                            onChange={(e) => setBusForm({ ...busForm, pickupName: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-[#e5e3da] dark:border-[#26352B] bg-[#faf9f5] dark:bg-[#101A13] text-xs"
                          />
                          <input
                            type="text"
                            placeholder="Departure (e.g. 08:15 AM)"
                            value={busForm.pickupTime}
                            onChange={(e) => setBusForm({ ...busForm, pickupTime: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-[#e5e3da] dark:border-[#26352B] bg-[#faf9f5] dark:bg-[#101A13] text-xs"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <input
                            type="number"
                            step="any"
                            placeholder="Pickup Latitude"
                            value={busForm.pickupLat}
                            onChange={(e) => setBusForm({ ...busForm, pickupLat: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-[#e5e3da] dark:border-[#26352B] bg-[#faf9f5] dark:bg-[#101A13] text-xs"
                          />
                          <input
                            type="number"
                            step="any"
                            placeholder="Pickup Longitude"
                            value={busForm.pickupLng}
                            onChange={(e) => setBusForm({ ...busForm, pickupLng: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-[#e5e3da] dark:border-[#26352B] bg-[#faf9f5] dark:bg-[#101A13] text-xs"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase text-[#68756b] dark:text-[#A4B0A7] mb-2">
                          Marker Color
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {BUS_COLORS.map((col) => (
                            <button
                              key={col}
                              type="button"
                              onClick={() => setBusForm({ ...busForm, markerColor: col })}
                              className={`w-7 h-7 rounded-full border-2 transition-transform ${
                                busForm.markerColor === col
                                  ? 'scale-110 border-[#080F0B] dark:border-white ring-2 ring-[#B6F500]'
                                  : 'border-transparent'
                              }`}
                              style={{ backgroundColor: col }}
                              aria-label={`Color ${col}`}
                            />
                          ))}
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={savingBus}
                        className="w-full py-2.5 rounded-xl bg-[#0b2113] dark:bg-[#B6F500] text-white dark:text-[#080F0B] text-xs font-extrabold hover:opacity-95 disabled:opacity-50"
                      >
                        {savingBus ? 'Saving...' : editingBusId ? 'Update Bus' : '+ Add Bus to Event'}
                      </button>
                    </form>

                    {/* Fleet Table */}
                    <div className="lg:col-span-2 bg-white dark:bg-[#142019] rounded-2xl border border-[#ebe9e1] dark:border-[#26352B] overflow-hidden">
                      <div className="p-5 border-b border-[#ebe9e1] dark:border-[#26352B] flex items-center justify-between">
                        <div>
                          <h3 className="text-base font-extrabold text-[#111c14] dark:text-[#F5F7F4]">
                            Event Bus Fleet ({buses.length})
                          </h3>
                          <p className="text-xs text-[#6c776e] dark:text-[#A4B0A7]">
                            Add multiple buses per event, edit routes, or start/stop tracking.
                          </p>
                        </div>
                      </div>

                      {buses.length === 0 ? (
                        <div className="p-10 text-center text-xs text-gray-500 dark:text-[#A4B0A7]">
                          No buses added yet. Use the form to add buses to this event.
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-[#f9f8f4] dark:bg-[#101A13] border-b border-[#efede6] dark:border-[#26352B] text-[10.5px] font-extrabold uppercase tracking-wider text-[#6f7b72] dark:text-[#A4B0A7]">
                                <th className="py-3 px-4">Bus</th>
                                <th className="py-3 px-4">Pickup</th>
                                <th className="py-3 px-4">Volunteer</th>
                                <th className="py-3 px-4">Capacity</th>
                                <th className="py-3 px-4">Status</th>
                                <th className="py-3 px-4 text-right">Controls</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#f2f0e9] dark:divide-[#26352B] text-xs">
                              {buses.map((bus) => (
                                <tr key={bus._id} className="hover:bg-[#faf9f5] dark:hover:bg-[#101A13]/60">
                                  <td className="py-3.5 px-4">
                                    <div className="flex items-center gap-2.5">
                                      <span
                                        className="w-3.5 h-3.5 rounded-full shrink-0"
                                        style={{ backgroundColor: bus.markerColor || '#B6F500' }}
                                      />
                                      <div>
                                        <p className="font-extrabold text-[#111c14] dark:text-[#F5F7F4]">
                                          {bus.busNumber}
                                        </p>
                                        <p className="text-[11px] font-mono text-[#6c776e] dark:text-[#A4B0A7]">
                                          {bus.registrationNumber}
                                        </p>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4 text-[#536056] dark:text-[#A4B0A7]">
                                    <p className="font-semibold text-[#111c14] dark:text-[#F5F7F4]">
                                      {bus.pickupLocation?.name || 'Not configured'}
                                    </p>
                                    {bus.pickupLocation?.scheduledTime && (
                                      <p className="text-[11px]">{bus.pickupLocation.scheduledTime}</p>
                                    )}
                                  </td>
                                  <td className="py-3.5 px-4">
                                    {bus.assignedVolunteer ? (
                                      <div>
                                        <p className="font-bold text-[#111c14] dark:text-[#F5F7F4]">
                                          {bus.assignedVolunteer.name}
                                        </p>
                                        <p className="text-[11px] text-[#6c776e] dark:text-[#A4B0A7]">
                                          {bus.assignedVolunteer.email}
                                        </p>
                                      </div>
                                    ) : (
                                      <span className="text-[11px] italic text-amber-600 dark:text-amber-400">
                                        Unassigned
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-3.5 px-4 font-bold text-[#111c14] dark:text-[#F5F7F4]">
                                    {bus.passengerCount ?? 0} / {bus.capacity}
                                  </td>
                                  <td className="py-3.5 px-4">
                                    <TrackingStatusBadge status={bus.trackingStatus} />
                                  </td>
                                  <td className="py-3.5 px-4 text-right">
                                    <div className="flex items-center justify-end gap-1.5">
                                      {bus.trackingStatus === 'active' ? (
                                        <button
                                          type="button"
                                          onClick={() => handleStopBusTracking(bus._id, false)}
                                          className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white font-bold text-[11px] hover:bg-red-700"
                                        >
                                          Stop
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => handleStartBusTracking(bus._id)}
                                          className="px-2.5 py-1.5 rounded-lg bg-[#83B918] text-[#080F0B] font-bold text-[11px] hover:bg-[#B6F500]"
                                        >
                                          Start
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => handleEditBus(bus)}
                                        className="px-2.5 py-1.5 rounded-lg border border-[#e5e3da] dark:border-[#26352B] font-bold text-[11px] hover:bg-[#f2f0e8] dark:hover:bg-[#101A13]"
                                      >
                                        Edit
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteBus(bus._id, bus.busNumber)}
                                        className="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-300 font-bold text-[11px] hover:bg-red-100"
                                      >
                                        Remove
                                      </button>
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
                )}

                {/* TAB 3: ASSIGN VOLUNTEERS */}
                {activeTab === 'volunteers' && (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                    <form
                      onSubmit={handleAssignVolunteer}
                      className="bg-white dark:bg-[#142019] rounded-2xl border border-[#ebe9e1] dark:border-[#26352B] p-6 space-y-4"
                    >
                      <h3 className="text-base font-extrabold text-[#111c14] dark:text-[#F5F7F4]">
                        Assign Volunteer to Bus
                      </h3>
                      <p className="text-xs text-[#6c776e] dark:text-[#A4B0A7]">
                        One volunteer manages GPS sharing for one bus in this event.
                      </p>

                      <div>
                        <label className="block text-[11px] font-bold uppercase text-[#68756b] dark:text-[#A4B0A7] mb-1">
                          Select Bus *
                        </label>
                        <select
                          required
                          value={assignBusId}
                          onChange={(e) => setAssignBusId(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl border border-[#e5e3da] dark:border-[#26352B] bg-[#faf9f5] dark:bg-[#101A13] text-xs font-bold"
                        >
                          <option value="">Choose a bus...</option>
                          {buses.map((b) => (
                            <option key={b._id} value={b._id}>
                              Bus {b.busNumber} ({b.registrationNumber})
                              {b.assignedVolunteer ? ` — Assigned: ${b.assignedVolunteer.name}` : ''}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="relative">
                        <label className="block text-[11px] font-bold uppercase text-[#68756b] dark:text-[#A4B0A7] mb-1">
                          Search Student Volunteer *
                        </label>
                        <input
                          type="text"
                          value={selectedVolunteer ? `${selectedVolunteer.name} (${selectedVolunteer.email})` : studentQuery}
                          onChange={(e) => {
                            setSelectedVolunteer(null);
                            setStudentQuery(e.target.value);
                          }}
                          placeholder="Search name or email..."
                          className="w-full px-3 py-2.5 rounded-xl border border-[#e5e3da] dark:border-[#26352B] bg-[#faf9f5] dark:bg-[#101A13] text-xs"
                        />
                        {studentSuggestions.length > 0 && !selectedVolunteer && (
                          <ul className="absolute z-30 left-0 right-0 mt-1 max-h-52 overflow-y-auto rounded-xl border border-[#e5e3da] dark:border-[#26352B] bg-white dark:bg-[#101A13] shadow-xl">
                            {studentSuggestions.map((stu) => (
                              <li
                                key={stu._id}
                                onClick={() => {
                                  setSelectedVolunteer(stu);
                                  setStudentSuggestions([]);
                                }}
                                className="px-3.5 py-2.5 cursor-pointer hover:bg-[#f1f8e9] dark:hover:bg-[#142019] border-b border-[#f0eee6] dark:border-[#26352B] last:border-b-0"
                              >
                                <p className="text-xs font-bold text-[#111c14] dark:text-[#F5F7F4]">
                                  {stu.name}
                                </p>
                                <p className="text-[11px] text-[#6c776e] dark:text-[#A4B0A7]">
                                  {stu.email}
                                </p>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase text-[#68756b] dark:text-[#A4B0A7] mb-1">
                          Assignment Notes
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Meet students at Gate 2"
                          value={assignNotes}
                          onChange={(e) => setAssignNotes(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-[#e5e3da] dark:border-[#26352B] bg-[#faf9f5] dark:bg-[#101A13] text-xs"
                        />
                      </div>

                      <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#f7f6f1] dark:bg-[#101A13] border border-[#ebe9e1] dark:border-[#26352B] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={grantOnAssign}
                          onChange={(e) => setGrantOnAssign(e.target.checked)}
                          className="mt-0.5 rounded text-[#286313]"
                        />
                        <span className="text-xs text-[#111c14] dark:text-[#F5F7F4] font-semibold">
                          Grant GPS tracking permission immediately
                          <span className="block text-[11px] font-normal text-[#6c776e] dark:text-[#A4B0A7]">
                            Leave unchecked to keep GPS locked until you approve it in GPS Permissions.
                          </span>
                        </span>
                      </label>

                      <button
                        type="submit"
                        disabled={assigningVol || buses.length === 0}
                        className="w-full py-2.5 rounded-xl bg-[#0b2113] dark:bg-[#B6F500] text-white dark:text-[#080F0B] text-xs font-extrabold disabled:opacity-50"
                      >
                        {assigningVol ? 'Assigning...' : 'Assign Bus Volunteer'}
                      </button>
                    </form>

                    {/* Bus Assignment Table */}
                    <div className="lg:col-span-2 bg-white dark:bg-[#142019] rounded-2xl border border-[#ebe9e1] dark:border-[#26352B] overflow-hidden">
                      <div className="p-5 border-b border-[#ebe9e1] dark:border-[#26352B]">
                        <h3 className="text-base font-extrabold text-[#111c14] dark:text-[#F5F7F4]">
                          Bus Assignment Table ({assignments.length})
                        </h3>
                        <p className="text-xs text-[#6c776e] dark:text-[#A4B0A7]">
                          Active volunteer-to-bus mappings for this event.
                        </p>
                      </div>

                      {assignments.length === 0 ? (
                        <div className="p-10 text-center text-xs text-gray-500 dark:text-[#A4B0A7]">
                          No volunteers assigned to buses yet.
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-[#f9f8f4] dark:bg-[#101A13] border-b border-[#efede6] dark:border-[#26352B] text-[10.5px] font-extrabold uppercase tracking-wider text-[#6f7b72] dark:text-[#A4B0A7]">
                                <th className="py-3 px-4">Volunteer</th>
                                <th className="py-3 px-4">Assigned Bus</th>
                                <th className="py-3 px-4">Assigned By</th>
                                <th className="py-3 px-4">Assigned At</th>
                                <th className="py-3 px-4 text-right">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#f2f0e9] dark:divide-[#26352B] text-xs">
                              {assignments.map((asg) => {
                                const busObj = buses.find((b) => String(b._id) === String(asg.busId));
                                return (
                                  <tr key={asg._id}>
                                    <td className="py-3.5 px-4">
                                      <p className="font-bold text-[#111c14] dark:text-[#F5F7F4]">
                                        {asg.volunteerId?.name}
                                      </p>
                                      <p className="text-[11px] text-[#6c776e] dark:text-[#A4B0A7]">
                                        {asg.volunteerId?.email}
                                      </p>
                                    </td>
                                    <td className="py-3.5 px-4">
                                      <span className="font-extrabold text-[#111c14] dark:text-[#F5F7F4]">
                                        {busObj ? `Bus ${busObj.busNumber}` : 'Bus'}
                                      </span>
                                      {busObj?.registrationNumber && (
                                        <span className="block text-[11px] font-mono text-[#6c776e] dark:text-[#A4B0A7]">
                                          {busObj.registrationNumber}
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-3.5 px-4 text-[#536056] dark:text-[#A4B0A7]">
                                      {asg.assignedBy?.name || 'Organizer'}
                                    </td>
                                    <td className="py-3.5 px-4 text-[#536056] dark:text-[#A4B0A7]">
                                      {new Date(asg.assignedAt).toLocaleString()}
                                    </td>
                                    <td className="py-3.5 px-4 text-right">
                                      <button
                                        type="button"
                                        onClick={() => handleUnassign(asg._id)}
                                        className="px-3 py-1.5 rounded-lg bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-300 font-bold text-[11px] hover:bg-red-100"
                                      >
                                        Unassign
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* TAB 4: GPS PERMISSIONS */}
                {activeTab === 'permissions' && (
                  <div className="bg-white dark:bg-[#142019] rounded-2xl border border-[#ebe9e1] dark:border-[#26352B] overflow-hidden">
                    <div className="p-6 border-b border-[#ebe9e1] dark:border-[#26352B] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#edf6df] dark:bg-[#101A13] text-[#286313] dark:text-[#B6F500] border border-transparent dark:border-[#26352B] flex items-center justify-center shrink-0">
                          <IconShield className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="text-base font-extrabold text-[#111c14] dark:text-[#F5F7F4]">
                            GPS Tracking Permission Management
                          </h3>
                          <p className="text-xs text-[#6c776e] dark:text-[#A4B0A7]">
                            Volunteers cannot transmit GPS coordinates unless explicitly granted permission below. Revoking stops updates immediately.
                          </p>
                        </div>
                      </div>
                    </div>

                    {permissions.length === 0 ? (
                      <div className="p-10 text-center text-xs text-gray-500 dark:text-[#A4B0A7]">
                        No bus volunteer assignments yet. Assign volunteers first to manage GPS permissions.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-[#f9f8f4] dark:bg-[#101A13] border-b border-[#efede6] dark:border-[#26352B] text-[10.5px] font-extrabold uppercase tracking-wider text-[#6f7b72] dark:text-[#A4B0A7]">
                              <th className="py-3.5 px-5">Volunteer</th>
                              <th className="py-3.5 px-4">Assigned Bus</th>
                              <th className="py-3.5 px-4">GPS Permission</th>
                              <th className="py-3.5 px-4">Status</th>
                              <th className="py-3.5 px-4">Granted By</th>
                              <th className="py-3.5 px-4">Granted Timestamp</th>
                              <th className="py-3.5 px-5 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#f2f0e9] dark:divide-[#26352B] text-xs">
                            {permissions.map((perm) => {
                              const isGranted =
                                perm.canTrackGPS && perm.permissionStatus === 'granted';
                              return (
                                <tr key={perm._id} className="hover:bg-[#faf9f5] dark:hover:bg-[#101A13]/60">
                                  <td className="py-4 px-5">
                                    <p className="font-bold text-[#111c14] dark:text-[#F5F7F4]">
                                      {perm.volunteerId?.name || 'Volunteer'}
                                    </p>
                                    <p className="text-[11px] text-[#6c776e] dark:text-[#A4B0A7]">
                                      {perm.volunteerId?.email}
                                    </p>
                                  </td>
                                  <td className="py-4 px-4">
                                    <p className="font-extrabold text-[#111c14] dark:text-[#F5F7F4]">
                                      Bus {perm.busId?.busNumber || '—'}
                                    </p>
                                    <p className="text-[11px] font-mono text-[#6c776e] dark:text-[#A4B0A7]">
                                      {perm.busId?.registrationNumber || ''}
                                    </p>
                                  </td>
                                  <td className="py-4 px-4 font-bold">
                                    {isGranted ? (
                                      <span className="text-[#286313] dark:text-[#B6F500]">Allowed</span>
                                    ) : (
                                      <span className="text-red-600 dark:text-red-400">Blocked</span>
                                    )}
                                  </td>
                                  <td className="py-4 px-4">
                                    <PermissionStatusBadge status={perm.permissionStatus} />
                                  </td>
                                  <td className="py-4 px-4 text-[#536056] dark:text-[#A4B0A7]">
                                    {perm.grantedBy?.name || '—'}
                                  </td>
                                  <td className="py-4 px-4 text-[#536056] dark:text-[#A4B0A7]">
                                    {perm.grantedAt
                                      ? new Date(perm.grantedAt).toLocaleString()
                                      : perm.revokedAt
                                      ? `Revoked ${new Date(perm.revokedAt).toLocaleString()}`
                                      : 'Not granted'}
                                  </td>
                                  <td className="py-4 px-5 text-right">
                                    {isGranted ? (
                                      <button
                                        type="button"
                                        onClick={() => handleRevokePermission(perm._id)}
                                        className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-[11px] shadow-sm"
                                      >
                                        Revoke Permission
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => handleGrantPermission(perm._id)}
                                        className="px-3.5 py-2 rounded-xl bg-[#0b2113] dark:bg-[#B6F500] text-white dark:text-[#080F0B] font-extrabold text-[11px] shadow-sm"
                                      >
                                        Grant GPS Permission
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 5: LIVE TRACKING */}
                {activeTab === 'live' && (
                  <div className="space-y-6">
                    <LiveTransportMap
                      buses={buses}
                      transport={overview?.transport}
                      selectedBusId={selectedBusId}
                      onSelectBus={setSelectedBusId}
                      heightClass="h-[540px]"
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {buses.map((bus) => (
                        <div
                          key={bus._id}
                          className="bg-white dark:bg-[#142019] rounded-2xl border border-[#ebe9e1] dark:border-[#26352B] p-5 flex flex-col justify-between gap-4"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-3">
                              <div className="flex items-center gap-2.5">
                                <span
                                  className="w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs text-[#080F0B]"
                                  style={{ backgroundColor: bus.markerColor || '#B6F500' }}
                                >
                                  {bus.busNumber}
                                </span>
                                <div>
                                  <p className="text-sm font-extrabold text-[#111c14] dark:text-[#F5F7F4]">
                                    {bus.registrationNumber}
                                  </p>
                                  <p className="text-[11px] text-[#6c776e] dark:text-[#A4B0A7]">
                                    {bus.assignedVolunteer?.name || 'No volunteer'}
                                  </p>
                                </div>
                              </div>
                              <TrackingStatusBadge status={bus.trackingStatus} />
                            </div>

                            <div className="grid grid-cols-3 gap-2 text-center bg-[#f7f6f1] dark:bg-[#101A13] border border-[#ebe9e1] dark:border-[#26352B] rounded-xl p-3">
                              <div>
                                <p className="text-[10px] font-bold uppercase text-[#68756b] dark:text-[#A4B0A7]">
                                  Distance
                                </p>
                                <p className="text-xs font-extrabold text-[#111c14] dark:text-[#F5F7F4] mt-0.5">
                                  {bus.liveLocation?.remainingDistanceKm != null
                                    ? `${bus.liveLocation.remainingDistanceKm} km`
                                    : '—'}
                                </p>
                              </div>
                              <div>
                                <p className="text-[10px] font-bold uppercase text-[#68756b] dark:text-[#A4B0A7]">
                                  ETA
                                </p>
                                <p className="text-xs font-extrabold text-[#286313] dark:text-[#B6F500] mt-0.5">
                                  {bus.liveLocation?.etaText || '—'}
                                </p>
                              </div>
                              <div>
                                <p className="text-[10px] font-bold uppercase text-[#68756b] dark:text-[#A4B0A7]">
                                  Passengers
                                </p>
                                <p className="text-xs font-extrabold text-[#111c14] dark:text-[#F5F7F4] mt-0.5">
                                  {bus.passengerCount ?? 0}/{bus.capacity}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#f0eee6] dark:border-[#26352B]">
                            <button
                              type="button"
                              onClick={() => setSelectedBusId(bus._id)}
                              className="px-3 py-1.5 rounded-lg border border-[#e5e3da] dark:border-[#26352B] text-[11px] font-bold"
                            >
                              Focus Map
                            </button>
                            <div className="flex items-center gap-1.5">
                              {bus.trackingStatus === 'active' ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleStopBusTracking(bus._id, true)}
                                    className="px-2.5 py-1.5 rounded-lg bg-[#83B918] text-[#080F0B] text-[11px] font-bold"
                                  >
                                    Mark Arrived
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleStopBusTracking(bus._id, false)}
                                    className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-[11px] font-bold"
                                  >
                                    Stop
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleStartBusTracking(bus._id)}
                                  className="px-3 py-1.5 rounded-lg bg-[#0b2113] dark:bg-[#B6F500] text-white dark:text-[#080F0B] text-[11px] font-bold"
                                >
                                  Start Tracking
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* TAB 6: ROUTE MANAGEMENT */}
                {activeTab === 'routes' && (
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
                    <div className="space-y-6">
                      <form
                        onSubmit={(e) => handleSaveRouteConfig(e)}
                        className="bg-white dark:bg-[#142019] rounded-2xl border border-[#ebe9e1] dark:border-[#26352B] p-6 space-y-4"
                      >
                        <div className="flex items-center justify-between">
                          <h3 className="text-base font-extrabold text-[#111c14] dark:text-[#F5F7F4]">
                            Event Destination & Tracking Window
                          </h3>
                          <button
                            type="button"
                            onClick={() =>
                              setPickTarget(pickTarget === 'destination' ? null : 'destination')
                            }
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                              pickTarget === 'destination'
                                ? 'bg-[#B6F500] text-[#080F0B] border-[#B6F500]'
                                : 'bg-[#edf6df] text-[#286313] border-[#cde7b0] dark:bg-[#101A13] dark:text-[#B6F500] dark:border-[#26352B]'
                            }`}
                          >
                            {pickTarget === 'destination' ? 'Cancel Map Pick' : '📍 Pick Destination on Map'}
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold uppercase text-[#68756b] dark:text-[#A4B0A7] mb-1">
                              Destination Name *
                            </label>
                            <input
                              type="text"
                              required
                              value={routeForm.destinationName}
                              onChange={(e) =>
                                setRouteForm({ ...routeForm, destinationName: e.target.value })
                              }
                              className="w-full px-3 py-2 rounded-xl border border-[#e5e3da] dark:border-[#26352B] bg-[#faf9f5] dark:bg-[#101A13] text-xs font-semibold"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold uppercase text-[#68756b] dark:text-[#A4B0A7] mb-1">
                              Destination Address
                            </label>
                            <input
                              type="text"
                              value={routeForm.destinationAddress}
                              onChange={(e) =>
                                setRouteForm({ ...routeForm, destinationAddress: e.target.value })
                              }
                              className="w-full px-3 py-2 rounded-xl border border-[#e5e3da] dark:border-[#26352B] bg-[#faf9f5] dark:bg-[#101A13] text-xs"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold uppercase text-[#68756b] dark:text-[#A4B0A7] mb-1">
                              Destination Latitude
                            </label>
                            <input
                              type="number"
                              step="any"
                              placeholder="e.g. 21.1458"
                              value={routeForm.destinationLat}
                              onChange={(e) =>
                                setRouteForm({ ...routeForm, destinationLat: e.target.value })
                              }
                              className="w-full px-3 py-2 rounded-xl border border-[#e5e3da] dark:border-[#26352B] bg-[#faf9f5] dark:bg-[#101A13] text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold uppercase text-[#68756b] dark:text-[#A4B0A7] mb-1">
                              Destination Longitude
                            </label>
                            <input
                              type="number"
                              step="any"
                              placeholder="e.g. 79.0882"
                              value={routeForm.destinationLng}
                              onChange={(e) =>
                                setRouteForm({ ...routeForm, destinationLng: e.target.value })
                              }
                              className="w-full px-3 py-2 rounded-xl border border-[#e5e3da] dark:border-[#26352B] bg-[#faf9f5] dark:bg-[#101A13] text-xs"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold uppercase text-[#68756b] dark:text-[#A4B0A7] mb-1">
                              Tracking Window Start
                            </label>
                            <input
                              type="datetime-local"
                              value={routeForm.trackingWindowStart}
                              onChange={(e) =>
                                setRouteForm({ ...routeForm, trackingWindowStart: e.target.value })
                              }
                              className="w-full px-3 py-2 rounded-xl border border-[#e5e3da] dark:border-[#26352B] bg-[#faf9f5] dark:bg-[#101A13] text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold uppercase text-[#68756b] dark:text-[#A4B0A7] mb-1">
                              Tracking Window End
                            </label>
                            <input
                              type="datetime-local"
                              value={routeForm.trackingWindowEnd}
                              onChange={(e) =>
                                setRouteForm({ ...routeForm, trackingWindowEnd: e.target.value })
                              }
                              className="w-full px-3 py-2 rounded-xl border border-[#e5e3da] dark:border-[#26352B] bg-[#faf9f5] dark:bg-[#101A13] text-xs"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={savingRoute}
                          className="w-full py-2.5 rounded-xl bg-[#0b2113] dark:bg-[#B6F500] text-white dark:text-[#080F0B] text-xs font-extrabold disabled:opacity-50"
                        >
                          {savingRoute ? 'Saving...' : 'Save Destination & Window'}
                        </button>
                      </form>

                      {/* Event Pickup Points Manager */}
                      <div className="bg-white dark:bg-[#142019] rounded-2xl border border-[#ebe9e1] dark:border-[#26352B] p-6 space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className="text-base font-extrabold text-[#111c14] dark:text-[#F5F7F4]">
                            Configured Pickup Locations ({overview?.transport?.pickupPoints?.length || 0})
                          </h3>
                          <button
                            type="button"
                            onClick={() =>
                              setPickTarget(pickTarget === 'pickup_new' ? null : 'pickup_new')
                            }
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                              pickTarget === 'pickup_new'
                                ? 'bg-[#B6F500] text-[#080F0B] border-[#B6F500]'
                                : 'bg-[#edf6df] text-[#286313] border-[#cde7b0] dark:bg-[#101A13] dark:text-[#B6F500] dark:border-[#26352B]'
                            }`}
                          >
                            {pickTarget === 'pickup_new' ? 'Cancel Pick' : '📍 Pick Pickup on Map'}
                          </button>
                        </div>

                        <form onSubmit={handleAddPickupPoint} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            required
                            placeholder="Pickup Point Name (e.g. City Railway Station)"
                            value={newPickup.name}
                            onChange={(e) => setNewPickup({ ...newPickup, name: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-[#e5e3da] dark:border-[#26352B] bg-[#faf9f5] dark:bg-[#101A13] text-xs"
                          />
                          <input
                            type="text"
                            placeholder="Scheduled Time (e.g. 07:45 AM)"
                            value={newPickup.scheduledTime}
                            onChange={(e) =>
                              setNewPickup({ ...newPickup, scheduledTime: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-[#e5e3da] dark:border-[#26352B] bg-[#faf9f5] dark:bg-[#101A13] text-xs"
                          />
                          <input
                            type="number"
                            step="any"
                            placeholder="Latitude"
                            value={newPickup.latitude}
                            onChange={(e) => setNewPickup({ ...newPickup, latitude: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-[#e5e3da] dark:border-[#26352B] bg-[#faf9f5] dark:bg-[#101A13] text-xs"
                          />
                          <input
                            type="number"
                            step="any"
                            placeholder="Longitude"
                            value={newPickup.longitude}
                            onChange={(e) =>
                              setNewPickup({ ...newPickup, longitude: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-[#e5e3da] dark:border-[#26352B] bg-[#faf9f5] dark:bg-[#101A13] text-xs"
                          />
                          <button
                            type="submit"
                            className="sm:col-span-2 py-2 rounded-xl bg-[#83B918] hover:bg-[#B6F500] text-[#080F0B] text-xs font-extrabold"
                          >
                            + Add Pickup Location
                          </button>
                        </form>

                        <div className="space-y-2">
                          {(overview?.transport?.pickupPoints || []).map((pt, idx) => (
                            <div
                              key={pt._id || idx}
                              className="flex items-center justify-between p-3 rounded-xl bg-[#faf9f5] dark:bg-[#101A13] border border-[#ebe9e1] dark:border-[#26352B] text-xs"
                            >
                              <div>
                                <p className="font-bold text-[#111c14] dark:text-[#F5F7F4]">
                                  {pt.name} {pt.scheduledTime ? `• ${pt.scheduledTime}` : ''}
                                </p>
                                <p className="text-[11px] text-[#6c776e] dark:text-[#A4B0A7]">
                                  {pt.latitude != null && pt.longitude != null
                                    ? `${pt.latitude}, ${pt.longitude}`
                                    : 'No coordinates set'}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemovePickupPoint(idx)}
                                className="px-2.5 py-1 rounded-lg text-red-600 dark:text-red-400 font-bold hover:bg-red-50 dark:hover:bg-red-500/15"
                              >
                                Remove
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Interactive Route Preview & Coordinate Picker Map */}
                    <div className="space-y-3">
                      <div className="bg-white dark:bg-[#142019] rounded-2xl border border-[#ebe9e1] dark:border-[#26352B] p-4">
                        <p className="text-xs font-bold text-[#111c14] dark:text-[#F5F7F4] mb-1">
                          Interactive Route & Coordinate Map
                        </p>
                        <p className="text-[11px] text-[#6c776e] dark:text-[#A4B0A7]">
                          Click "Pick Destination on Map" or "Pick Pickup on Map" and click directly on the map to set coordinates.
                        </p>
                      </div>
                      <LiveTransportMap
                        buses={buses}
                        transport={{
                          ...overview?.transport,
                          destinationName: routeForm.destinationName,
                          destinationLat:
                            routeForm.destinationLat !== '' ? Number(routeForm.destinationLat) : null,
                          destinationLng:
                            routeForm.destinationLng !== '' ? Number(routeForm.destinationLng) : null,
                        }}
                        pickMode={mapPickConfig}
                        heightClass="h-[520px]"
                      />
                    </div>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default OrganizerTransport;
