import React, { useEffect, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useSelector } from 'react-redux';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import iconRetina from 'leaflet/dist/images/marker-icon-2x.png';
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import shadowUrl from 'leaflet/dist/images/marker-shadow.png';

// Fix leaflet icon issue in React
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: iconRetina,
  iconUrl: iconUrl,
  shadowUrl: shadowUrl,
});

const RecenterAutomatically = ({ lat, lng }) => {
  const map = useMap();
  useEffect(() => {
    if (lat && lng) {
      map.setView([lat, lng]);
    }
  }, [lat, lng, map]);
  return null;
}

const BusTracker = () => {
  const { eventId } = useParams();
  const { user, token } = useSelector(state => state.auth);
  
  const [buses, setBuses] = useState([]);
  const [formData, setFormData] = useState({ busNumber: '', driverName: '', driverPhone: '', latitude: '', longitude: '', eta: '', startPoint: '', endPoint: '', timing: '' });

  const fetchBuses = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/bus/${eventId}`);
      setBuses(res.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchBuses();
    const interval = setInterval(fetchBuses, 10000); // Poll every 10s
    return () => clearInterval(interval);
  }, [eventId]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      const config = { headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` } };
      await axios.post('http://localhost:5000/api/bus/update-location', {
        eventId,
        ...formData,
        latitude: parseFloat(formData.latitude),
        longitude: parseFloat(formData.longitude)
      }, config);
      setFormData({ busNumber: '', driverName: '', driverPhone: '', latitude: '', longitude: '', eta: '', startPoint: '', endPoint: '', timing: '' });
      fetchBuses();
      alert('Location Updated!');
    } catch (err) {
      console.error(err);
      alert('Failed to update location');
    }
  };

  const center = buses.length > 0 ? [buses[0].latitude, buses[0].longitude] : [20.5937, 78.9629]; // Default India

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto py-8">
        <h1 className="text-3xl font-bold tracking-tight mb-2 text-brand-dark">Live Transport Tracker</h1>
        <p className="text-gray-500 mb-8">Track event buses and ETAs in real-time.</p>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          <div className="lg:col-span-2 bg-white rounded-3xl overflow-hidden border border-gray-200 shadow-sm relative h-[500px]">
             <MapContainer center={center} zoom={13} style={{ height: '100%', width: '100%' }}>
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {buses.length > 0 && <RecenterAutomatically lat={buses[0].latitude} lng={buses[0].longitude} />}
              {buses.map(bus => (
                <Marker key={bus._id} position={[bus.latitude, bus.longitude]}>
                  <Popup>
                    <strong>Bus {bus.busNumber}</strong><br />
                    Route: {bus.startPoint || 'N/A'} ➔ {bus.endPoint || 'N/A'}<br />
                    Timing: {bus.timing || 'N/A'}<br />
                    Driver: {bus.driverName}<br />
                    ETA: {bus.eta}
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>

          <div className="space-y-6">
            {/* Active Buses List */}
            <div className="bg-[#f4f3f0] border border-dashed border-gray-300 rounded-3xl p-6">
              <h3 className="font-bold text-brand-dark mb-4">Active Fleet ({buses.length})</h3>
              {buses.length === 0 ? <p className="text-sm text-gray-500">No active buses.</p> : (
                <div className="space-y-4">
                  {buses.map(bus => (
                    <div key={bus._id} className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                      <div className="flex justify-between items-start mb-3">
                        <span className="bg-brand-accent text-white px-2 py-1 rounded text-xs font-bold uppercase">Bus {bus.busNumber}</span>
                        <span className="text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded">ETA: {bus.eta}</span>
                      </div>
                      <div className="mb-3 bg-gray-50 p-2 rounded-lg border border-gray-100 text-xs">
                        <div className="flex justify-between mb-1">
                          <span className="text-gray-500 font-bold uppercase tracking-wider">Route</span>
                          <span className="text-gray-700">{bus.startPoint || 'TBD'} ➔ {bus.endPoint || 'TBD'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500 font-bold uppercase tracking-wider">Timing</span>
                          <span className="text-brand-dark font-bold">{bus.timing || 'TBD'}</span>
                        </div>
                      </div>
                      <p className="text-sm font-bold text-brand-dark mb-1">{bus.driverName}</p>
                      <p className="text-xs text-gray-500 font-mono">📞 {bus.driverPhone}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Update Form (Organizers) */}
            {(user?.role === 'organizer' || user?.role === 'admin') && (
              <form onSubmit={handleUpdate} className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm space-y-4">
                <h3 className="font-bold text-brand-dark mb-2">Update Location (Driver App Mock)</h3>
                <input type="text" placeholder="Bus Number (e.g. A1)" value={formData.busNumber} onChange={e => setFormData({...formData, busNumber: e.target.value})} className="w-full px-4 py-2 border rounded-xl text-sm" required />
                <div className="grid grid-cols-2 gap-2">
                  <input type="text" placeholder="Start Point" value={formData.startPoint} onChange={e => setFormData({...formData, startPoint: e.target.value})} className="w-full px-4 py-2 border rounded-xl text-sm" required />
                  <input type="text" placeholder="End Point" value={formData.endPoint} onChange={e => setFormData({...formData, endPoint: e.target.value})} className="w-full px-4 py-2 border rounded-xl text-sm" required />
                </div>
                <input type="text" placeholder="Bus Timing (e.g. 08:00 AM)" value={formData.timing} onChange={e => setFormData({...formData, timing: e.target.value})} className="w-full px-4 py-2 border rounded-xl text-sm" required />
                <input type="text" placeholder="Driver Name" value={formData.driverName} onChange={e => setFormData({...formData, driverName: e.target.value})} className="w-full px-4 py-2 border rounded-xl text-sm" required />
                <input type="text" placeholder="Driver Phone" value={formData.driverPhone} onChange={e => setFormData({...formData, driverPhone: e.target.value})} className="w-full px-4 py-2 border rounded-xl text-sm" required />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" step="any" placeholder="Latitude" value={formData.latitude} onChange={e => setFormData({...formData, latitude: e.target.value})} className="w-full px-4 py-2 border rounded-xl text-sm" required />
                  <input type="number" step="any" placeholder="Longitude" value={formData.longitude} onChange={e => setFormData({...formData, longitude: e.target.value})} className="w-full px-4 py-2 border rounded-xl text-sm" required />
                </div>
                <input type="text" placeholder="ETA (e.g. 15 mins)" value={formData.eta} onChange={e => setFormData({...formData, eta: e.target.value})} className="w-full px-4 py-2 border rounded-xl text-sm" required />
                <button type="submit" className="w-full bg-brand-dark text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-opacity-90">Send Update</button>
              </form>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default BusTracker;
