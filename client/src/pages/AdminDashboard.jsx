import React, { useEffect, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useSelector } from 'react-redux';
import axios from 'axios';

const AdminDashboard = () => {
  const { user, token } = useSelector((state) => state.auth);
  const [pendingEvents, setPendingEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchPendingEvents = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/events?status=pending');
      setPendingEvents(res.data.data);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchPendingEvents();
  }, []);

  const handleStatusUpdate = async (id, status) => {
    try {
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.put(`http://localhost:5000/api/events/${id}/status`, { status }, config);
      fetchPendingEvents(); // Refresh list
    } catch (err) {
      console.error(err);
      alert('Error updating status: ' + (err.response?.data?.error || err.response?.data?.message || err.message));
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight mb-2">Admin Dashboard</h1>
          <p className="text-gray-600">Review pending event proposals.</p>
        </div>

        <div className="bg-white border border-gray-200 rounded-3xl p-8 shadow-sm">
          <h2 className="text-xl font-bold text-brand-dark mb-6">Pending Proposals</h2>
          {loading ? (
            <p className="text-gray-500 text-sm">Loading proposals...</p>
          ) : pendingEvents.length === 0 ? (
            <p className="text-gray-500 text-sm py-4">No pending proposals to review.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-gray-200 text-xs text-gray-400 font-bold tracking-widest uppercase">
                    <th className="pb-4">Event Title</th>
                    <th className="pb-4">Organizer</th>
                    <th className="pb-4">Date</th>
                    <th className="pb-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {pendingEvents.map(event => (
                    <tr key={event._id}>
                      <td className="py-4 font-bold text-brand-dark">{event.title}</td>
                      <td className="py-4 text-gray-500">{event.organizer?.name || 'Unknown'}</td>
                      <td className="py-4 text-gray-500">{new Date(event.date).toLocaleDateString()}</td>
                      <td className="py-4 flex justify-end gap-2">
                        <button onClick={() => handleStatusUpdate(event._id, 'accepted')} className="px-3 py-1 bg-green-100 text-green-800 text-xs font-bold rounded hover:bg-green-200">Approve</button>
                        <button onClick={() => handleStatusUpdate(event._id, 'rejected')} className="px-3 py-1 bg-red-100 text-red-800 text-xs font-bold rounded hover:bg-red-200">Reject</button>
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

export default AdminDashboard;
