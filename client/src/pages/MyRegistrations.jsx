import React, { useEffect, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import axios from 'axios';

const MyRegistrations = () => {
  const { user, token } = useSelector(state => state.auth);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRegistrations = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` } };
        const res = await axios.get('http://localhost:5000/api/registrations/me', config);
        setRegistrations(res.data.data);
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    };
    fetchRegistrations();
  }, [token]);

  const handleCancel = async (id) => {
    if (window.confirm('Are you sure you want to cancel this registration?')) {
      try {
        const config = { headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` } };
        await axios.delete(`http://localhost:5000/api/registrations/${id}/cancel`, config);
        alert('Registration cancelled successfully.');
        setRegistrations(registrations.filter(r => r._id !== id));
      } catch (err) {
        console.error(err);
        alert('Error cancelling registration');
      }
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto py-8">
        <h1 className="text-3xl font-bold tracking-tight mb-2 text-brand-dark">My Registrations</h1>
        <p className="text-gray-500 mb-8">View your upcoming events and tickets.</p>

        {loading ? (
          <p className="text-gray-500">Loading your tickets...</p>
        ) : registrations.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-3xl border border-gray-200 shadow-sm">
            <span className="text-4xl mb-4 block">🎫</span>
            <h2 className="text-xl font-bold text-brand-dark mb-2">No Tickets Yet</h2>
            <p className="text-gray-500 mb-6">You haven't registered for any events.</p>
            <Link to="/events" className="bg-brand-dark text-white px-6 py-3 rounded-xl text-sm font-bold shadow-md hover:bg-opacity-90">Browse Events</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {registrations.map(reg => (
              <div key={reg._id} className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm flex flex-col">
                <div className="flex justify-between items-start mb-4">
                  <span className={`text-xs font-bold px-2 py-1 rounded-md uppercase tracking-wider ${new Date(reg.event.date) > new Date() ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                    {new Date(reg.event.date) > new Date() ? 'Upcoming' : 'Past'}
                  </span>
                  <span className="text-xs font-bold text-gray-400 font-mono">{reg.ticketNumber}</span>
                </div>
                
                <h3 className="text-xl font-bold text-brand-dark mb-2">{reg.event.title}</h3>
                <p className="text-sm text-gray-500 mb-4 flex-grow">{new Date(reg.event.date).toLocaleDateString()} • {reg.event.venue}</p>
                
                <div className="pt-4 border-t border-gray-100 mt-auto flex justify-between items-center">
                  <button onClick={() => handleCancel(reg._id)} className="text-xs font-bold text-red-500 hover:underline">
                    Cancel Ticket
                  </button>
                  <Link to={`/events/${reg.event._id}/success`} state={{ registration: reg, event: reg.event }} className="text-sm font-bold text-brand-dark hover:underline">
                    View Ticket →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default MyRegistrations;
