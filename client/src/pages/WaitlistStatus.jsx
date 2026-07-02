import React, { useEffect, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useParams, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';

const WaitlistStatus = () => {
  const { eventId } = useParams();
  const { token } = useSelector(state => state.auth);
  const [waitlistEntry, setWaitlistEntry] = useState(null);
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` } };
        
        const evRes = await axios.get(`http://localhost:5000/api/events/${eventId}`);
        setEvent(evRes.data.data);

        const waitRes = await axios.get(`http://localhost:5000/api/waitlist/me/${eventId}`, config);
        setWaitlistEntry(waitRes.data.data);
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    };
    fetchData();
  }, [eventId, token]);

  if (loading) return <DashboardLayout><div className="p-8">Loading status...</div></DashboardLayout>;

  if (!waitlistEntry) {
    return (
      <DashboardLayout>
        <div className="p-8 text-center">
          <h2 className="text-xl font-bold">Not on Waitlist</h2>
          <Link to="/events" className="text-brand-dark hover:underline mt-4 inline-block">Back to Events</Link>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-xl mx-auto py-12 px-4">
        <div className="bg-white rounded-3xl p-8 shadow-sm border border-orange-100 text-center">
          <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <span className="text-4xl">⏳</span>
          </div>
          <h1 className="text-3xl font-black text-brand-dark mb-2">{event?.title}</h1>
          <p className="text-orange-500 font-bold uppercase tracking-widest text-sm mb-8">Event Full - Waitlisted</p>

          <div className="bg-[#f4f3f0] p-6 rounded-2xl border border-dashed border-gray-300 mb-8">
            <p className="text-gray-500 text-sm mb-2">Your Current Position</p>
            <p className="text-6xl font-black text-brand-dark">#{waitlistEntry.position}</p>
          </div>

          <p className="text-gray-500 text-sm mb-8">
            If a registered student cancels their ticket, the queue will automatically move up. You will receive an email immediately if you are promoted!
          </p>

          <div className="flex justify-center">
            <Link to="/my-registrations" className="px-6 py-3 bg-brand-dark text-white text-sm font-bold rounded-xl hover:bg-opacity-90 shadow-sm">
              View My Dashboard
            </Link>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default WaitlistStatus;
