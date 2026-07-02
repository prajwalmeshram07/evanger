import React, { useEffect, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { io } from 'socket.io-client';
import axios from 'axios';

const LiveDashboard = () => {
  const { eventId } = useParams();
  const { token } = useSelector(state => state.auth);
  
  const [event, setEvent] = useState(null);
  const [attendanceCount, setAttendanceCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch initial event and attendance data
    const fetchData = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` } };
        const evRes = await axios.get(`http://localhost:5000/api/events/${eventId}`);
        setEvent(evRes.data.data);
        
        const attRes = await axios.get(`http://localhost:5000/api/attendance/event/${eventId}`, config);
        setAttendanceCount(attRes.data.count);
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    };
    
    fetchData();

    // Setup Socket.io connection
    const socket = io('http://localhost:5000');
    
    socket.on('connect', () => {
      socket.emit('join_event', eventId);
    });

    socket.on('attendance_updated', (data) => {
      setAttendanceCount(data.count);
    });

    return () => {
      socket.disconnect();
    };
  }, [eventId, token]);

  if (loading) return <DashboardLayout><div className="p-8">Loading Dashboard...</div></DashboardLayout>;
  if (!event) return <DashboardLayout><div className="p-8">Event not found.</div></DashboardLayout>;

  const attendancePercentage = event.registeredCount > 0 
    ? Math.round((attendanceCount / event.registeredCount) * 100) 
    : 0;

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto py-8">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2 text-brand-dark">Live Dashboard</h1>
            <p className="text-gray-500">Real-time attendance tracking for {event.title}</p>
          </div>
          <div className="flex items-center space-x-2 bg-green-50 text-green-700 px-4 py-2 rounded-lg border border-green-200">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
            </span>
            <span className="text-sm font-bold">Live Updates Active</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* Realtime Attendance */}
          <div className="bg-brand-dark text-white rounded-3xl p-8 shadow-sm flex flex-col justify-between">
            <h3 className="text-sm font-bold text-gray-300 uppercase tracking-widest mb-4">Checked In</h3>
            <div className="flex items-baseline">
              <span className="text-6xl font-black">{attendanceCount}</span>
              <span className="text-xl text-gray-400 ml-2">/ {event.registeredCount}</span>
            </div>
            <p className="text-sm text-brand-accent mt-4">Students currently inside</p>
          </div>

          {/* Registration Capacity */}
          <div className="bg-white border border-gray-200 rounded-3xl p-8 shadow-sm flex flex-col justify-between">
            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">Registrations</h3>
            <div className="flex items-baseline">
              <span className="text-6xl font-black text-brand-dark">{event.registeredCount}</span>
              <span className="text-xl text-gray-400 ml-2">/ {event.capacity}</span>
            </div>
            <p className="text-sm text-gray-500 mt-4">Total seats claimed</p>
          </div>

          {/* Turnout Percentage */}
          <div className="bg-white border border-gray-200 rounded-3xl p-8 shadow-sm flex flex-col justify-between relative overflow-hidden">
            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4 z-10 relative">Turnout</h3>
            <div className="flex items-baseline z-10 relative">
              <span className="text-6xl font-black text-brand-dark">{attendancePercentage}%</span>
            </div>
            <p className="text-sm text-gray-500 mt-4 z-10 relative">Of registered attendees</p>
            
            {/* Background progress bar height */}
            <div 
              className="absolute bottom-0 left-0 w-full bg-brand-accent bg-opacity-20 transition-all duration-1000 ease-in-out" 
              style={{ height: `${attendancePercentage}%` }}
            ></div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default LiveDashboard;
