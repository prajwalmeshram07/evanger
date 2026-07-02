import React, { useState, useEffect } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';

const Volunteers = () => {
  const { token, user } = useSelector(state => state.auth);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` } };
        const res = await axios.get(`http://localhost:5000/api/events?organizer=${user._id || user.id}`, config);
        // Only show accepted/live events, as you can't manage volunteers on pending events
        const activeEvents = res.data.data.filter(e => e.status === 'accepted' || e.status === 'completed');
        setEvents(activeEvents);
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    };
    fetchEvents();
  }, [token, user]);

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto py-8">
        
        <div className="bg-white border border-gray-200 rounded-[12px] shadow-sm overflow-hidden flex flex-col">
          
          {/* Top Header Section */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center p-6 bg-white border-b border-gray-100">
            <h1 className="text-2xl font-bold tracking-tight text-brand-dark">Active Management</h1>
            
            <div className="flex items-center space-x-4 mt-4 md:mt-0">
              <button className="flex items-center space-x-2 text-sm font-medium text-gray-600 hover:text-brand-dark transition-colors">
                <span>≡</span>
                <span>Filter</span>
              </button>
              <button className="flex items-center space-x-2 text-sm font-medium text-gray-600 hover:text-brand-dark transition-colors">
                <span>📥</span>
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {/* Table Area */}
          <div className="flex-1 overflow-x-auto bg-[#e8e6dd]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f4f2ea] text-[11px] text-[#5a5c5a] font-black tracking-widest uppercase border-b border-[#dfddd4]">
                  <th className="py-4 px-6">Event Title</th>
                  <th className="py-4 px-6">Date</th>
                  <th className="py-4 px-6">Category</th>
                  <th className="py-4 px-6 text-right">Status & Actions</th>
                </tr>
              </thead>
              
              {loading ? (
                <tbody>
                  <tr><td colSpan="4" className="py-12 text-center text-[#5a5c5a] text-sm">Loading events...</td></tr>
                </tbody>
              ) : events.length === 0 ? (
                <tbody>
                  <tr><td colSpan="4" className="py-12 text-center text-[#5a5c5a] text-sm">No active events found.</td></tr>
                </tbody>
              ) : (
                <tbody className="text-sm">
                  {events.map((event, index) => (
                    <tr key={event._id} className="hover:bg-[#dfddd4] transition-colors border-b border-[#dfddd4] last:border-b-0">
                      <td className="py-5 px-6 font-bold text-[#1a231e]">
                        <div className="flex items-center space-x-4">
                          <div className="w-10 h-10 rounded-lg bg-[#3d4b41] text-white flex items-center justify-center text-lg font-bold shadow-sm">
                            {event.title.charAt(0).toUpperCase()}
                          </div>
                          <span className="text-base">{event.title}</span>
                        </div>
                      </td>
                      <td className="py-5 px-6 text-[#5a5c5a] font-medium">
                        {new Date(event.date).toLocaleDateString()}
                      </td>
                      <td className="py-5 px-6">
                         <span className="bg-[#d1e0d5] text-[#2c4033] text-xs font-bold px-3 py-1.5 rounded-full">
                           {event.category}
                         </span>
                      </td>
                      <td className="py-5 px-6 text-right">
                        <Link 
                          to={`/events/${event._id}/operations`} 
                          className="inline-block bg-[#1a231e] text-white text-xs font-bold px-5 py-2.5 rounded-lg hover:bg-opacity-90 shadow-md transition-all"
                        >
                          Manage Volunteers
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              )}
            </table>
          </div>

          {/* Footer Load More */}
          {!loading && events.length > 0 && (
            <div className="bg-[#e8e6dd] p-6 flex justify-center items-center text-sm font-bold text-[#4a4d4a] cursor-pointer hover:text-black transition-colors">
              <span>Load More Events</span>
              <span className="ml-2">v</span>
            </div>
          )}
          
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Volunteers;
