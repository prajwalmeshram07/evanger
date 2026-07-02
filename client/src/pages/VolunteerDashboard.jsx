import React, { useState, useEffect } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useParams, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';

const VolunteerDashboard = () => {
  const { id } = useParams();
  const { token } = useSelector(state => state.auth);
  
  const [event, setEvent] = useState(null);
  const [volunteerInfo, setVolunteerInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [scanLogs, setScanLogs] = useState([]);
  
  // Fake stats since we might not have a dedicated full stats endpoint just for this yet
  const [stats, setStats] = useState({
    totalParticipants: 0,
    checkedIn: 0,
    teamSize: 0
  });

  const fetchData = async () => {
    try {
      const config = { headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` } };
      
      const resEvent = await axios.get(`http://localhost:5000/api/events/${id}`);
      setEvent(resEvent.data.data);
      
      const resVols = await axios.get(`http://localhost:5000/api/volunteers/event/${id}`, config);
      const team = resVols.data.data;
      
      // Find current user's volunteer info from the team
      // Using local storage token decode or relying on the backend to tell us, 
      // but since we just have the team list, we find the one matching my volunteering
      const myVolRes = await axios.get(`http://localhost:5000/api/volunteers/me`, config);
      const myInfo = myVolRes.data.data.find(v => v.eventId._id === id || v.eventId === id);
      setVolunteerInfo(myInfo);

      setStats({
        totalParticipants: resEvent.data.data.registeredCount || 0,
        checkedIn: 0, // Placeholder
        teamSize: team.length
      });
      
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [id, token]);

  if (loading) return <DashboardLayout><div className="p-8 text-center text-gray-500 font-bold">Loading Volunteer Panel...</div></DashboardLayout>;
  if (!event || !volunteerInfo) return <DashboardLayout><div className="p-8">Access Denied or Event not found</div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header - Faded Sage Theme for Volunteers */}
        <div className="bg-[#eef2ef] -mt-8 -mx-8 px-8 pt-12 pb-8 shadow-sm border-b border-[#dce5df]">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-xs font-bold text-emerald-600 uppercase tracking-widest mb-2 flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>Volunteer Duty</span>
              </p>
              <h1 className="text-4xl font-black text-brand-dark tracking-tight mb-2">{event.title}</h1>
              <p className="text-lg text-emerald-800">You are deployed as <span className="font-bold">{volunteerInfo.volunteerRole}</span> on the <span className="font-bold">{volunteerInfo.teamName || 'General Team'}</span>.</p>
            </div>
            
            {volunteerInfo.permissions?.canScanQR && (
              <Link to={`/events/${id}/scanner`} className="bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-emerald-500 transition shadow-lg flex items-center space-x-2">
                <span>📷</span>
                <span>Scan Attendance</span>
              </Link>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 mt-8">
          
          {/* Sidebar */}
          <div className="space-y-2">
             <div className="bg-[#1e231e] text-white p-4 rounded-xl font-bold flex items-center space-x-3 cursor-pointer">
               <span>📊</span><span>Overview</span>
             </div>
             
             {volunteerInfo.permissions?.canScanQR && (
               <Link to={`/events/${id}/scanner`} className="text-gray-600 hover:bg-gray-100 p-4 rounded-xl font-bold flex items-center space-x-3 transition-colors block">
                 <span>📷</span><span>Scan Attendance</span>
               </Link>
             )}
             
             {volunteerInfo.permissions?.canViewParticipants && (
               <Link to={`/events/${id}/participants`} className="text-gray-600 hover:bg-gray-100 p-4 rounded-xl font-bold flex items-center space-x-3 transition-colors block">
                 <span>📋</span><span>Participants</span>
               </Link>
             )}
             
             <Link to={`/community`} className="text-gray-600 hover:bg-gray-100 p-4 rounded-xl font-bold flex items-center space-x-3 transition-colors block">
               <span>💬</span><span>Community Chat</span>
             </Link>
          </div>

          {/* Main Area */}
          <div className="lg:col-span-3 space-y-8">
            
            {/* Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
               <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex flex-col justify-center items-center">
                 <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Total Participants</p>
                 <p className="text-4xl font-black text-brand-dark">{stats.totalParticipants}</p>
               </div>
               <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex flex-col justify-center items-center">
                 <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Pending Check-Ins</p>
                 <p className="text-4xl font-black text-emerald-600">{stats.totalParticipants - stats.checkedIn}</p>
               </div>
               <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex flex-col justify-center items-center">
                 <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Volunteer Team</p>
                 <p className="text-4xl font-black text-blue-600">{stats.teamSize}</p>
               </div>
            </div>

            {/* Permissions Summary */}
            <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100">
               <h3 className="text-xl font-bold text-brand-dark mb-6">Your Permissions Overview</h3>
               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                 
                 <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                   {volunteerInfo.permissions?.canScanQR ? <span className="text-green-500 mt-0.5 text-xl">✓</span> : <span className="text-red-500 mt-0.5 text-xl">✗</span>}
                   <div>
                     <p className="font-bold text-sm text-brand-dark">QR Scanning Access</p>
                     <p className="text-xs text-gray-500 mt-1">Can mark attendance at the venue.</p>
                   </div>
                 </div>

                 <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                   {volunteerInfo.permissions?.canViewParticipants ? <span className="text-green-500 mt-0.5 text-xl">✓</span> : <span className="text-red-500 mt-0.5 text-xl">✗</span>}
                   <div>
                     <p className="font-bold text-sm text-brand-dark">Participant Data Access</p>
                     <p className="text-xs text-gray-500 mt-1">Can view read-only lists of attendees.</p>
                   </div>
                 </div>

                 <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                   {volunteerInfo.permissions?.canAccessVolunteerChat ? <span className="text-green-500 mt-0.5 text-xl">✓</span> : <span className="text-red-500 mt-0.5 text-xl">✗</span>}
                   <div>
                     <p className="font-bold text-sm text-brand-dark">Volunteer Chat</p>
                     <p className="text-xs text-gray-500 mt-1">Can communicate with organizers & team.</p>
                   </div>
                 </div>

                 <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                   <span className="text-red-500 mt-0.5 text-xl">✗</span>
                   <div>
                     <p className="font-bold text-sm text-brand-dark">Event Modification</p>
                     <p className="text-xs text-gray-500 mt-1">Cannot edit details, capacity, or dates.</p>
                   </div>
                 </div>

               </div>
            </div>

          </div>

        </div>
      </div>
    </DashboardLayout>
  );
};

export default VolunteerDashboard;
