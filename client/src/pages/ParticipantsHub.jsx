import React, { useState, useEffect } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';

const ParticipantsHub = () => {
  const { token, user } = useSelector(state => state.auth);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` } };
        const res = await axios.get(`http://localhost:5000/api/events?organizer=${user._id || user.id}`, config);
        // Only show accepted/live events, as you can't have participants on pending events
        const activeEvents = res.data.data.filter(e => e.status === 'accepted' || e.status === 'completed');
        setEvents(activeEvents);
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    };
    fetchEvents();
  }, [token]);

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight mb-2 text-brand-dark">Select Event</h1>
          <p className="text-gray-500">Choose an event to manage its registered participants and attendance.</p>
        </div>

        <div className="bg-white border border-gray-200 rounded-[12px] shadow-sm overflow-hidden flex flex-col">
          <div className="flex-1 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f4f3f0] text-[11px] text-[#4b5563] font-black tracking-widest uppercase">
                  <th className="py-4 px-6 border-b border-[#e5e7eb]">Event Title</th>
                  <th className="py-4 px-6 border-b border-[#e5e7eb]">Date</th>
                  <th className="py-4 px-6 border-b border-[#e5e7eb]">Category</th>
                  <th className="py-4 px-6 border-b border-[#e5e7eb] text-right">Status & Actions</th>
                </tr>
              </thead>
              
              {loading ? (
                <tbody>
                  <tr><td colSpan="4" className="py-12 text-center text-gray-500 text-sm">Loading events...</td></tr>
                </tbody>
              ) : events.length === 0 ? (
                <tbody>
                  <tr><td colSpan="4" className="py-12 text-center text-gray-500 text-sm">No active events found.</td></tr>
                </tbody>
              ) : (
                <tbody className="text-sm">
                  {events.map((event, index) => (
                    <tr key={event._id} className="hover:bg-gray-50 transition-colors">
                      <td className={`py-4 px-6 font-bold text-brand-dark ${index !== events.length - 1 ? 'border-b border-[#e5e7eb]' : ''}`}>
                        <div className="flex items-center space-x-2">
                          <span>{event.title}</span>
                          <span className="text-[10px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded uppercase tracking-wider font-bold">⚡ OPS</span>
                        </div>
                      </td>
                      <td className={`py-4 px-6 text-gray-500 ${index !== events.length - 1 ? 'border-b border-[#e5e7eb]' : ''}`}>
                        {new Date(event.date).toLocaleDateString()}
                      </td>
                      <td className={`py-4 px-6 text-gray-500 ${index !== events.length - 1 ? 'border-b border-[#e5e7eb]' : ''}`}>
                        {event.category}
                      </td>
                      <td className={`py-4 px-6 text-right ${index !== events.length - 1 ? 'border-b border-[#e5e7eb]' : ''}`}>
                        <Link 
                          to={`/events/${event._id}/participants`} 
                          className="inline-block bg-white text-brand-dark border border-gray-200 text-xs font-bold px-4 py-2 rounded-lg hover:bg-gray-50 shadow-sm transition-all"
                        >
                          Participants ({event.registeredCount || 0})
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              )}
            </table>
          </div>

          {!loading && events.length > 0 && (
            <div className="bg-[#f8f9fa] border-t border-[#e5e7eb] p-4 flex justify-between items-center text-sm text-gray-500">
              <span>Showing {events.length} of {events.length} results</span>
              <div className="flex space-x-2">
                <button className="px-3 py-1 bg-white border border-gray-200 rounded hover:bg-gray-50 transition-colors">&lt;</button>
                <button className="px-3 py-1 bg-brand-dark text-white rounded font-bold shadow-sm">1</button>
                <button className="px-3 py-1 bg-white border border-gray-200 rounded hover:bg-gray-50 transition-colors">&gt;</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ParticipantsHub;
