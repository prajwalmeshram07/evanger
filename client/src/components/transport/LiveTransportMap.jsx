import React, { useEffect, useMemo, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { TrackingStatusBadge, formatTimeAgo } from './StatusBadge';

const DEFAULT_CENTER = [21.1458, 79.0882]; // Campus / Central India fallback

function createBusDivIcon(bus, isSelected) {
  const color = bus.markerColor || '#B6F500';
  const isActive = bus.trackingStatus === 'active';
  const pulseRing = isActive
    ? `<span style="position:absolute;inset:-6px;border-radius:9999px;border:2px solid ${color};opacity:0.65;animation:ping 1.8s cubic-bezier(0,0,0.2,1) infinite;"></span>`
    : '';
  const ringBorder = isSelected ? '3px solid #FFFFFF' : '2px solid #080F0B';

  return L.divIcon({
    className: 'evanger-bus-marker',
    html: `
      <div style="position:relative;display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
        <div style="background:#080F0B;color:${color};border:1.5px solid ${color};padding:2px 7px;border-radius:9999px;font-size:10px;font-weight:800;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,0.45);margin-bottom:4px;letter-spacing:0.03em;">
          ${bus.busNumber}
        </div>
        <div style="position:relative;width:34px;height:34px;border-radius:9999px;background:${color};border:${ringBorder};display:flex;align-items:center;justify-content:center;box-shadow:0 6px 16px rgba(0,0,0,0.45);">
          ${pulseRing}
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#080F0B" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/>
            <path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/>
            <circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>
          </svg>
        </div>
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function createPinIcon(label, bgColor, textColor = '#080F0B') {
  return L.divIcon({
    className: 'evanger-pin-marker',
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
        <div style="background:#080F0B;color:#F5F7F4;border:1px solid #26352B;padding:2px 7px;border-radius:6px;font-size:10px;font-weight:700;white-space:nowrap;box-shadow:0 3px 10px rgba(0,0,0,0.4);margin-bottom:3px;">
          ${label}
        </div>
        <div style="width:18px;height:18px;border-radius:9999px;background:${bgColor};border:2px solid #080F0B;box-shadow:0 3px 8px rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:900;color:${textColor};">
          ●
        </div>
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function FitBoundsController({ points, fitSignal }) {
  const map = useMap();

  useEffect(() => {
    if (!points || points.length === 0) return;
    if (points.length === 1) {
      map.setView(points[0], 14, { animate: true });
      return;
    }
    const bounds = L.latLngBounds(points);
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15, animate: true });
    }
  }, [fitSignal, map]); // Only auto-fit when explicitly triggered or initial load

  return null;
}

function FocusBusController({ bus }) {
  const map = useMap();
  useEffect(() => {
    if (!bus) return;
    const lat = bus.liveLocation?.latitude ?? bus.pickupLocation?.latitude;
    const lng = bus.liveLocation?.longitude ?? bus.pickupLocation?.longitude;
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      map.flyTo([lat, lng], 15, { duration: 0.7 });
    }
  }, [bus?._id, map]);
  return null;
}

function MapClickPicker({ pickMode }) {
  useMapEvents({
    click(e) {
      if (pickMode && typeof pickMode.onPick === 'function') {
        pickMode.onPick(
          Math.round(e.latlng.lat * 1000000) / 1000000,
          Math.round(e.latlng.lng * 1000000) / 1000000
        );
      }
    },
  });
  return null;
}

const LiveTransportMap = ({
  buses = [],
  transport = null,
  selectedBusId = null,
  onSelectBus,
  heightClass = 'h-[480px]',
  pickMode = null, // { label: string, onPick: (lat, lng) => void }
  showControls = true,
}) => {
  const [internalSelectedId, setInternalSelectedId] = useState(null);
  const [fitSignal, setFitSignal] = useState(0);
  const [, setTick] = useState(0);

  // Refresh relative "last updated" timestamps every 5s
  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 5000);
    return () => clearInterval(timer);
  }, []);

  const activeSelectedId = selectedBusId !== undefined ? selectedBusId : internalSelectedId;
  const setSelected = (busId) => {
    setInternalSelectedId(busId);
    if (onSelectBus) onSelectBus(busId);
  };

  const selectedBus = useMemo(
    () => buses.find((b) => String(b._id) === String(activeSelectedId)) || null,
    [buses, activeSelectedId]
  );

  const destinationPoint = useMemo(() => {
    if (Number.isFinite(transport?.destinationLat) && Number.isFinite(transport?.destinationLng)) {
      return {
        name: transport.destinationName || 'Event Destination',
        address: transport.destinationAddress || '',
        lat: transport.destinationLat,
        lng: transport.destinationLng,
      };
    }
    const busDest = buses.find(
      (b) => Number.isFinite(b.destinationLocation?.latitude) && Number.isFinite(b.destinationLocation?.longitude)
    );
    if (busDest) {
      return {
        name: busDest.destinationLocation.name || 'Event Destination',
        address: busDest.destinationLocation.address || '',
        lat: busDest.destinationLocation.latitude,
        lng: busDest.destinationLocation.longitude,
      };
    }
    return null;
  }, [transport, buses]);

  const allPoints = useMemo(() => {
    const pts = [];
    if (destinationPoint) pts.push([destinationPoint.lat, destinationPoint.lng]);
    buses.forEach((b) => {
      if (Number.isFinite(b.liveLocation?.latitude) && Number.isFinite(b.liveLocation?.longitude)) {
        pts.push([b.liveLocation.latitude, b.liveLocation.longitude]);
      }
      if (Number.isFinite(b.pickupLocation?.latitude) && Number.isFinite(b.pickupLocation?.longitude)) {
        pts.push([b.pickupLocation.latitude, b.pickupLocation.longitude]);
      }
    });
    (transport?.pickupPoints || []).forEach((p) => {
      if (Number.isFinite(p.latitude) && Number.isFinite(p.longitude)) {
        pts.push([p.latitude, p.longitude]);
      }
    });
    return pts;
  }, [buses, transport, destinationPoint]);

  // Trigger initial auto-fit once coordinates appear
  useEffect(() => {
    if (allPoints.length > 0 && fitSignal === 0) {
      setFitSignal(1);
    }
  }, [allPoints.length, fitSignal]);

  const initialCenter = allPoints[0] || DEFAULT_CENTER;

  return (
    <div className="relative rounded-2xl overflow-hidden border border-[#ebe9e1] dark:border-[#26352B] bg-[#101A13] shadow-[0_12px_32px_rgba(8,15,11,0.18)]">
      {/* Pick Mode Banner */}
      {pickMode && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[500] px-4 py-2 rounded-full bg-[#080F0B]/95 border border-[#B6F500] text-[#B6F500] text-xs font-extrabold shadow-xl flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#B6F500] animate-ping" />
          <span>Click anywhere on map to set: {pickMode.label}</span>
        </div>
      )}

      {/* Top Left Fleet Chips & Fit All */}
      {showControls && (
        <div className="absolute top-3 left-3 right-3 z-[450] flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto max-w-[80%]">
            {buses.map((bus) => {
              const isSel = String(bus._id) === String(activeSelectedId);
              return (
                <button
                  key={bus._id}
                  type="button"
                  onClick={() => setSelected(isSel ? null : bus._id)}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold backdrop-blur-md border transition-all flex items-center gap-1.5 shadow-md ${
                    isSel
                      ? 'bg-[#B6F500] text-[#080F0B] border-[#B6F500]'
                      : 'bg-[#080F0B]/85 text-[#F5F7F4] border-[#26352B] hover:border-[#B6F500]/60'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/30"
                    style={{ backgroundColor: bus.markerColor || '#B6F500' }}
                  />
                  <span>{bus.busNumber}</span>
                  {bus.trackingStatus === 'active' && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  )}
                </button>
              );
            })}
          </div>

          {allPoints.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSelected(null);
                setFitSignal((s) => s + 1);
              }}
              className="pointer-events-auto px-3 py-1.5 rounded-xl bg-[#080F0B]/90 hover:bg-[#142019] text-[#F5F7F4] border border-[#26352B] text-[11px] font-bold shadow-md transition-colors"
            >
              ⌖ Fit Fleet
            </button>
          )}
        </div>
      )}

      <div className={`${heightClass} w-full relative z-10`}>
        <MapContainer
          center={initialCenter}
          zoom={13}
          style={{ height: '100%', width: '100%', cursor: pickMode ? 'crosshair' : 'grab' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <FitBoundsController points={allPoints} fitSignal={fitSignal} />
          <FocusBusController bus={selectedBus} />
          <MapClickPicker pickMode={pickMode} />

          {/* Event Destination Marker */}
          {destinationPoint && (
            <Marker
              position={[destinationPoint.lat, destinationPoint.lng]}
              icon={createPinIcon(`🏁 ${destinationPoint.name}`, '#B6F500', '#080F0B')}
            >
              <Popup>
                <div className="text-xs">
                  <p className="font-extrabold text-[#080F0B]">Event Destination</p>
                  <p className="font-semibold">{destinationPoint.name}</p>
                  {destinationPoint.address && <p className="text-gray-500">{destinationPoint.address}</p>}
                </div>
              </Popup>
            </Marker>
          )}

          {/* General Event Pickup Points */}
          {(transport?.pickupPoints || []).map((pt, idx) =>
            Number.isFinite(pt.latitude) && Number.isFinite(pt.longitude) ? (
              <Marker
                key={pt._id || `pt-${idx}`}
                position={[pt.latitude, pt.longitude]}
                icon={createPinIcon(`📍 ${pt.name}`, '#38BDF8', '#080F0B')}
              >
                <Popup>
                  <div className="text-xs">
                    <p className="font-extrabold">Pickup Point: {pt.name}</p>
                    {pt.scheduledTime && <p>Time: {pt.scheduledTime}</p>}
                    {pt.address && <p className="text-gray-500">{pt.address}</p>}
                  </div>
                </Popup>
              </Marker>
            ) : null
          )}

          {/* Buses: Pickup Pins, Planned Routes, Live Trails, and Bus Markers */}
          {buses.map((bus) => {
            const color = bus.markerColor || '#B6F500';
            const hasPickup =
              Number.isFinite(bus.pickupLocation?.latitude) &&
              Number.isFinite(bus.pickupLocation?.longitude);
            const hasLive =
              Number.isFinite(bus.liveLocation?.latitude) &&
              Number.isFinite(bus.liveLocation?.longitude);

            const busDest =
              Number.isFinite(bus.destinationLocation?.latitude) &&
              Number.isFinite(bus.destinationLocation?.longitude)
                ? [bus.destinationLocation.latitude, bus.destinationLocation.longitude]
                : destinationPoint
                ? [destinationPoint.lat, destinationPoint.lng]
                : null;

            const plannedLine = [];
            if (hasPickup) plannedLine.push([bus.pickupLocation.latitude, bus.pickupLocation.longitude]);
            (bus.waypoints || []).forEach((w) => {
              if (Number.isFinite(w.latitude) && Number.isFinite(w.longitude)) {
                plannedLine.push([w.latitude, w.longitude]);
              }
            });
            if (busDest) plannedLine.push(busDest);

            const trailLine = (bus.liveLocation?.recentTrail || [])
              .filter((t) => Number.isFinite(t.lat) && Number.isFinite(t.lng))
              .map((t) => [t.lat, t.lng]);

            const markerPos = hasLive
              ? [bus.liveLocation.latitude, bus.liveLocation.longitude]
              : hasPickup
              ? [bus.pickupLocation.latitude, bus.pickupLocation.longitude]
              : null;

            return (
              <React.Fragment key={bus._id}>
                {plannedLine.length >= 2 && (
                  <Polyline
                    positions={plannedLine}
                    pathOptions={{
                      color,
                      weight: 3,
                      opacity: 0.55,
                      dashArray: '8 8',
                    }}
                  />
                )}

                {trailLine.length >= 2 && (
                  <Polyline
                    positions={trailLine}
                    pathOptions={{
                      color,
                      weight: 4.5,
                      opacity: 0.9,
                    }}
                  />
                )}

                {hasPickup && (
                  <Marker
                    position={[bus.pickupLocation.latitude, bus.pickupLocation.longitude]}
                    icon={createPinIcon(
                      `🚏 ${bus.busNumber}: ${bus.pickupLocation.name || 'Pickup'}`,
                      color,
                      '#080F0B'
                    )}
                  >
                    <Popup>
                      <div className="text-xs">
                        <p className="font-extrabold">Bus {bus.busNumber} Pickup</p>
                        <p>{bus.pickupLocation.name || 'Pickup Location'}</p>
                        {bus.pickupLocation.scheduledTime && (
                          <p className="text-gray-500">Departure: {bus.pickupLocation.scheduledTime}</p>
                        )}
                      </div>
                    </Popup>
                  </Marker>
                )}

                {markerPos && (
                  <Marker
                    position={markerPos}
                    icon={createBusDivIcon(bus, String(bus._id) === String(activeSelectedId))}
                    eventHandlers={{
                      click: () => setSelected(bus._id),
                    }}
                  />
                )}
              </React.Fragment>
            );
          })}
        </MapContainer>
      </div>

      {/* Selected Bus Detailed Information Panel */}
      {selectedBus && (
        <div className="bg-[#101A13] text-[#F5F7F4] border-t border-[#26352B] p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs text-[#080F0B] shrink-0"
                style={{ backgroundColor: selectedBus.markerColor || '#B6F500' }}
              >
                {selectedBus.busNumber}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-sm font-extrabold text-[#F5F7F4]">
                    Bus {selectedBus.busNumber}
                    {selectedBus.busName ? ` • ${selectedBus.busName}` : ''}
                  </h4>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#142019] border border-[#26352B] text-[#A4B0A7]">
                    {selectedBus.registrationNumber}
                  </span>
                </div>
                <p className="text-xs text-[#A4B0A7] mt-0.5">
                  Volunteer:{' '}
                  <span className="text-[#F5F7F4] font-semibold">
                    {selectedBus.assignedVolunteer?.name || 'Unassigned'}
                  </span>
                  {selectedBus.assignedVolunteer?.email ? ` (${selectedBus.assignedVolunteer.email})` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <TrackingStatusBadge status={selectedBus.trackingStatus} />
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="w-7 h-7 rounded-lg bg-[#142019] hover:bg-[#1f3227] border border-[#26352B] text-xs font-bold text-[#A4B0A7]"
                aria-label="Close bus details"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
            <div className="bg-[#142019] border border-[#26352B] rounded-xl p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#A4B0A7]">Passengers</p>
              <p className="text-sm font-extrabold text-[#F5F7F4] mt-1">
                {selectedBus.passengerCount ?? 0} / {selectedBus.capacity ?? 40}
              </p>
            </div>

            <div className="bg-[#142019] border border-[#26352B] rounded-xl p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#A4B0A7]">Remaining Dist</p>
              <p className="text-sm font-extrabold text-[#F5F7F4] mt-1">
                {selectedBus.liveLocation?.remainingDistanceKm !== null &&
                selectedBus.liveLocation?.remainingDistanceKm !== undefined
                  ? `${selectedBus.liveLocation.remainingDistanceKm} km`
                  : '—'}
              </p>
            </div>

            <div className="bg-[#142019] border border-[#26352B] rounded-xl p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#A4B0A7]">ETA</p>
              <p className="text-sm font-extrabold text-[#B6F500] mt-1">
                {selectedBus.liveLocation?.etaText ||
                  (selectedBus.trackingStatus === 'not_started' ? 'Not Started' : 'Awaiting GPS')}
              </p>
            </div>

            <div className="bg-[#142019] border border-[#26352B] rounded-xl p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#A4B0A7]">Last GPS Update</p>
              <p className="text-sm font-extrabold text-[#F5F7F4] mt-1">
                {selectedBus.liveLocation?.lastUpdatedAt
                  ? formatTimeAgo(selectedBus.liveLocation.lastUpdatedAt)
                  : 'No signal yet'}
              </p>
            </div>

            <div className="bg-[#142019] border border-[#26352B] rounded-xl p-3 col-span-2 sm:col-span-4 lg:col-span-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#A4B0A7]">Signal / Speed</p>
              <p className="text-xs font-bold text-[#F5F7F4] mt-1">
                {selectedBus.liveLocation?.accuracy != null
                  ? `±${Math.round(selectedBus.liveLocation.accuracy)}m`
                  : '—'}{' '}
                •{' '}
                {selectedBus.liveLocation?.speed != null
                  ? `${Math.round(selectedBus.liveLocation.speed * 3.6)} km/h`
                  : '0 km/h'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LiveTransportMap;
