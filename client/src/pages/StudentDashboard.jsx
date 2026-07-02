import React, { useState, useEffect } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { Link } from 'react-router-dom';

const StudentDashboard = () => {
  const { user, token } = useSelector((state) => state.auth);
  const [registeredEvents, setRegisteredEvents] = useState([]);
  const [volunteerEvents, setVolunteerEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` } };
        
        const resReg = await axios.get('http://localhost:5000/api/registrations/me', config);
        const activeRegistrations = resReg.data.data.filter(r => r.registrationStatus === 'registered');
        setRegisteredEvents(activeRegistrations.map(r => r.event));

        const resVol = await axios.get('http://localhost:5000/api/volunteers/me', config);
        setVolunteerEvents(resVol.data.data);
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    };
    fetchData();
  }, [token]);



  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto">
        <div className="mb-10">
          <h1 className="text-4xl font-bold tracking-tight mb-3">Good morning, {user?.name.split(' ')[0]}.</h1>
          <p className="text-lg text-gray-600">You have 2 events today and the Hackathon Express is arriving soon. Here's your agenda.</p>
        </div>

        {/* Volunteer Events Section */}
        {volunteerEvents.length > 0 && (
          <div className="mb-12">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold tracking-tight">Volunteering</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {volunteerEvents.map((vol) => (
                <div key={vol._id} className="bg-white rounded-3xl p-6 shadow-sm border-2 border-brand-accent flex flex-col relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-brand-accent opacity-5 rounded-bl-full"></div>
                  <div className="flex justify-between items-start mb-4 relative z-10">
                    <div className="w-10 h-10 bg-brand-accent rounded-xl flex items-center justify-center text-white text-lg font-bold">V</div>
                    <span className="bg-[#e6f4ed] text-[#1e8e3e] text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">{vol.volunteerRole}</span>
                  </div>
                  <h3 className="text-lg font-bold text-brand-dark mb-1">{vol.eventId.title}</h3>
                  <p className="text-gray-400 mb-6 flex-1">{new Date(vol.eventId.date).toLocaleDateString()} at {vol.eventId.venue}</p>
                  <div className="flex gap-2">
                    <Link to={`/volunteer/events/${vol.eventId._id}`} className="flex-1 bg-brand-accent text-white text-center py-2.5 rounded-xl font-bold hover:bg-opacity-90 transition shadow-sm text-sm">
                      Open Volunteer Dashboard
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Featured Top Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-12">
          <div className="lg:col-span-2 bg-[#2d3a31] rounded-3xl p-8 text-white relative overflow-hidden">
            <div className="absolute top-8 left-8 bg-white/20 px-3 py-1 text-xs font-bold tracking-wider rounded-full flex items-center">
              <span className="mr-2">🚌</span> REAL-TIME SHUTTLE
            </div>
            <div className="mt-12">
              <h2 className="text-3xl font-bold mb-1">Hackathon Express</h2>
              <p className="text-[#a4b5aa]">On the way to South Campus Station</p>
            </div>
            <div className="mt-12 flex items-end justify-between">
              <div>
                <div className="flex items-baseline">
                  <span className="text-6xl font-bold mr-2">5</span>
                  <span className="text-xl text-[#a4b5aa]">mins away</span>
                </div>
                <div className="flex items-center mt-2 text-sm text-[#a4b5aa]">
                  <span className="w-2 h-2 bg-green-400 rounded-full mr-2"></span> Live • ETA 09:12 AM
                </div>
              </div>
              <button className="bg-white text-brand-dark px-6 py-3 rounded-xl font-bold text-sm hover:bg-gray-100 transition-colors shadow-lg">
                View Route Map
              </button>
            </div>
          </div>

          {/* Up Next QR Card */}
          <div className="bg-[#e8e6e1] rounded-3xl p-8 flex flex-col items-center justify-center text-center">
            <p className="text-xs font-bold tracking-widest text-gray-500 uppercase mb-2">UP NEXT</p>
            <h3 className="text-xl font-bold text-brand-dark mb-6">Tech Innovators Meetup</h3>
            <div className="bg-brand-dark w-40 h-40 rounded-2xl flex items-center justify-center mb-6 shadow-xl">
               <div className="w-24 h-24 border-4 border-white border-dashed opacity-50 flex items-center justify-center">QR</div>
            </div>
            <p className="text-sm font-medium text-gray-600">Gate 4 • 10:30 AM</p>
          </div>
        </div>

        <div className="flex justify-between items-end mb-6">
          <h2 className="text-2xl font-bold text-brand-dark">Upcoming Registered Events</h2>
          <Link to="/events" className="text-sm font-bold hover:underline flex items-center">
            View All Schedule <span className="ml-1">➔</span>
          </Link>
        </div>

        {loading ? (
          <p className="text-gray-500">Loading your schedule...</p>
        ) : registeredEvents.length === 0 ? (
          <div className="bg-[#f4f3f0] p-8 rounded-3xl border border-dashed border-gray-300 text-center">
            <p className="text-gray-500 mb-4">You haven't registered for any upcoming events yet.</p>
            <Link to="/events" className="bg-brand-dark text-white px-6 py-2 rounded-xl font-bold text-sm">Explore Events</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {registeredEvents.map(event => {
              const eventDate = new Date(event.date);
              const month = eventDate.toLocaleString('default', { month: 'short' }).toUpperCase();
              const day = eventDate.getDate();
              const imgUrl = event.bannerImage && event.bannerImage.startsWith('/uploads') 
                ? `http://localhost:5000${event.bannerImage}` 
                : (event.bannerImage || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60');

              return (
                <Link to={`/my-registrations`} key={event._id} className="bg-white rounded-3xl overflow-hidden shadow-sm border border-gray-100 hover:shadow-md transition-shadow group cursor-pointer flex flex-col h-full">
                  <div className="h-48 relative overflow-hidden">
                    <img src={imgUrl} alt={event.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    <div className="absolute top-4 left-4 bg-white px-3 py-2 rounded-xl text-center shadow-md">
                      <p className="text-[10px] font-bold uppercase text-gray-500 leading-none mb-1">{month}</p>
                      <p className="text-lg font-bold text-brand-dark leading-none">{day}</p>
                    </div>
                  </div>
                  <div className="p-6 flex-grow flex flex-col">
                    <p className="text-xs font-bold tracking-widest text-gray-500 uppercase mb-2">{event.category}</p>
                    <h3 className="text-lg font-bold text-brand-dark mb-2 line-clamp-2">{event.title}</h3>
                    <p className="text-sm text-gray-500 flex items-center mt-auto">
                       <span className="mr-2">🕒</span> {event.time} <span className="mx-2">•</span> 📍 {event.venue}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default StudentDashboard;
