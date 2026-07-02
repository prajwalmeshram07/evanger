import React, { useState, useEffect } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useParams, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';

const EventOperations = () => {
  const { id } = useParams();
  const { token, user } = useSelector(state => state.auth);
  
  const [event, setEvent] = useState(null);
  const [volunteers, setVolunteers] = useState([]);
  const [scanLogs, setScanLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Assign Volunteer State
  const [searchEmail, setSearchEmail] = useState('');
  const [selectedRole, setSelectedRole] = useState('Registration Volunteer');
  const [selectedTeam, setSelectedTeam] = useState('Front Desk');
  const [permissions, setPermissions] = useState({
    canScanQR: true,
    canViewParticipants: true,
    canAccessVolunteerChat: true
  });
  const [assigning, setAssigning] = useState(false);

  // Search User State
  const [foundUser, setFoundUser] = useState(null);
  const [searchError, setSearchError] = useState('');

  const fetchData = async () => {
    try {
      const config = { headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` } };
      
      const [resEvent, resVols, resScans] = await Promise.all([
        axios.get(`http://localhost:5000/api/events/${id}`),
        axios.get(`http://localhost:5000/api/volunteers/event/${id}`, config),
        axios.get(`http://localhost:5000/api/volunteers/event/${id}/scans`, config)
      ]);
      
      setEvent(resEvent.data.data);
      setVolunteers(resVols.data.data);
      setScanLogs(resScans.data.data);
      
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [id, token]);

  const handleSearchStudent = async (e) => {
    e.preventDefault();
    setSearchError('');
    setFoundUser(null);
    try {
      const config = { headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` } };
      const res = await axios.get(`http://localhost:5000/api/users/search?email=${searchEmail}`, config);
      
      if (res.data.data) {
        if (res.data.data.role !== 'student') {
          setSearchError('Only students can be assigned as volunteers.');
        } else {
          setFoundUser(res.data.data);
        }
      } else {
        setSearchError('No student found with this email.');
      }
    } catch (err) {
      setSearchError('Error finding user or user not found.');
    }
  };

  const handleAssignVolunteer = async () => {
    if (!foundUser) return;
    setAssigning(true);
    try {
      const config = { headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` } };
      await axios.post(`http://localhost:5000/api/volunteers/event/${id}`, { 
        userId: foundUser._id,
        volunteerRole: selectedRole,
        teamName: selectedTeam,
        permissions
      }, config);
      
      alert('Volunteer assigned successfully!');
      setSearchEmail('');
      setFoundUser(null);
      fetchData(); 
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to assign volunteer');
    }
    setAssigning(false);
  };

  const handleRemoveVolunteer = async (volId) => {
    if (!window.confirm('Remove this volunteer?')) return;
    try {
      const config = { headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` } };
      await axios.delete(`http://localhost:5000/api/volunteers/${volId}`, config);
      fetchData();
    } catch (err) {
      alert('Failed to remove volunteer');
    }
  }

  if (loading) return <DashboardLayout><div className="p-8 text-center text-gray-500 font-bold">Loading Volunteer Panel...</div></DashboardLayout>;
  if (!event) return <DashboardLayout><div className="p-8">Event not found</div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header - Forest Night Theme for Organizers */}
        <div className="bg-[#1e231e] -mt-8 -mx-8 px-8 pt-12 pb-8 shadow-md">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-xs font-bold text-green-400 uppercase tracking-widest mb-2 flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
                <span>Forest Night Control Panel</span>
              </p>
              <h1 className="text-4xl font-black text-white tracking-tight mb-2">Volunteer Management</h1>
              <p className="text-lg text-gray-400">Assign temporary roles, configure permissions, and monitor activity for <span className="text-white font-bold">{event.title}</span>.</p>
            </div>
            <Link to={`/events/${id}/scanner`} className="bg-green-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-green-500 transition shadow-lg flex items-center space-x-2">
              <span>📷</span>
              <span>Open Scanner</span>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
          
          {/* Main Area: Roster & Logs */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* Volunteer Roster */}
            <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-brand-dark">Active Volunteer Team</h3>
                <span className="bg-[#e6f4ed] text-[#1e8e3e] text-xs font-bold px-4 py-1.5 rounded-full">
                  {volunteers.length} Deployed
                </span>
              </div>

              {volunteers.length > 0 ? (
                <div className="divide-y divide-gray-100">
                  {volunteers.map((vol) => (
                    <div key={vol._id} className="py-4 flex items-center justify-between group">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center font-bold text-gray-500 border-2 border-white shadow-sm overflow-hidden">
                           <img src={`https://ui-avatars.com/api/?name=${vol.userId.name}&background=f3f4f6&color=374151`} alt={vol.userId.name} />
                        </div>
                        <div>
                          <p className="font-bold text-brand-dark text-sm">{vol.userId.name}</p>
                          <div className="flex items-center space-x-2 mt-1">
                            <span className="text-[10px] font-bold text-orange-600 bg-orange-50 px-2 py-0.5 rounded uppercase">{vol.volunteerRole}</span>
                            <span className="text-xs text-gray-400 font-medium">{vol.teamName}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-4 opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="text-right text-[10px] text-gray-400">
                          <p>Added by {vol.assignedBy.name}</p>
                        </div>
                        <button onClick={() => handleRemoveVolunteer(vol._id)} className="w-8 h-8 rounded-full bg-red-50 text-red-500 hover:bg-red-500 hover:text-white flex items-center justify-center transition-colors">
                          ✗
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                  <h4 className="text-lg font-bold text-gray-400 mb-1">No Team Members</h4>
                  <p className="text-sm text-gray-500 max-w-sm mx-auto">Assign a registered student as a volunteer to start building your team.</p>
                </div>
              )}
            </div>

            {/* Scan Logs */}
            <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100">
               <h3 className="text-xl font-bold text-brand-dark mb-6">Recent Scanner Activity</h3>
               {scanLogs.length > 0 ? (
                 <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                   {scanLogs.map(log => (
                     <div key={log._id} className="flex items-start space-x-3 text-sm">
                       <span className="text-green-500 mt-1">✓</span>
                       <div className="flex-1 bg-gray-50 p-3 rounded-xl border border-gray-100">
                         <p className="text-gray-700">
                           <span className="font-bold">{log.volunteerId?.name || 'Unknown'}</span> scanned <span className="font-bold">{log.studentId?.name || 'Unknown'}</span>
                         </p>
                         <p className="text-[10px] text-gray-400 font-bold mt-1 uppercase tracking-wider">
                           {new Date(log.scanTime).toLocaleString()}
                         </p>
                       </div>
                     </div>
                   ))}
                 </div>
               ) : (
                 <div className="text-center py-8 text-gray-400 text-sm">No scanner activity recorded yet.</div>
               )}
            </div>

          </div>

          {/* Side Panel: Assign & Configuration */}
          <div className="space-y-6">
            
            {/* Assign Form */}
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 border-t-4 border-t-brand-accent">
              <h3 className="font-bold text-brand-dark mb-4">Assign New Volunteer</h3>
              
              {!foundUser ? (
                <form onSubmit={handleSearchStudent} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Search Student by Email</label>
                    <div className="flex space-x-2">
                      <input 
                        type="email" 
                        required
                        value={searchEmail}
                        onChange={e => setSearchEmail(e.target.value)}
                        placeholder="student@college.edu" 
                        className="flex-1 px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-brand-dark"
                      />
                      <button type="submit" className="bg-gray-200 hover:bg-gray-300 px-4 rounded-xl font-bold text-gray-700">🔍</button>
                    </div>
                    {searchError && <p className="text-red-500 text-xs mt-2">{searchError}</p>}
                  </div>
                </form>
              ) : (
                <div className="space-y-6 animate-fade-in">
                  <div className="flex justify-between items-start p-3 bg-blue-50 rounded-xl border border-blue-100">
                    <div>
                      <p className="font-bold text-blue-900 text-sm">{foundUser.name}</p>
                      <p className="text-xs text-blue-700">{foundUser.email}</p>
                    </div>
                    <button onClick={() => setFoundUser(null)} className="text-blue-400 hover:text-blue-700 text-xs font-bold">Clear</button>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Volunteer Role</label>
                      <select value={selectedRole} onChange={e => setSelectedRole(e.target.value)} className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none">
                        <option value="Registration Volunteer">Registration Volunteer</option>
                        <option value="Technical Volunteer">Technical Volunteer</option>
                        <option value="Stage Volunteer">Stage Volunteer</option>
                        <option value="Media Volunteer">Media Volunteer</option>
                        <option value="Hospitality Volunteer">Hospitality Volunteer</option>
                        <option value="General Volunteer">General Volunteer</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Team Name (Optional)</label>
                      <input type="text" value={selectedTeam} onChange={e => setSelectedTeam(e.target.value)} placeholder="e.g. Front Desk A" className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none" />
                    </div>

                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Permissions</label>
                      <label className="flex items-center space-x-3 p-2 hover:bg-gray-50 rounded-lg cursor-pointer">
                        <input type="checkbox" checked={permissions.canScanQR} onChange={e => setPermissions({...permissions, canScanQR: e.target.checked})} className="rounded text-brand-dark focus:ring-brand-dark" />
                        <span className="text-sm text-gray-700 font-medium">Scan QR Tickets</span>
                      </label>
                      <label className="flex items-center space-x-3 p-2 hover:bg-gray-50 rounded-lg cursor-pointer">
                        <input type="checkbox" checked={permissions.canViewParticipants} onChange={e => setPermissions({...permissions, canViewParticipants: e.target.checked})} className="rounded text-brand-dark focus:ring-brand-dark" />
                        <span className="text-sm text-gray-700 font-medium">View Participants</span>
                      </label>
                      <label className="flex items-center space-x-3 p-2 hover:bg-gray-50 rounded-lg cursor-pointer">
                        <input type="checkbox" checked={permissions.canAccessVolunteerChat} onChange={e => setPermissions({...permissions, canAccessVolunteerChat: e.target.checked})} className="rounded text-brand-dark focus:ring-brand-dark" />
                        <span className="text-sm text-gray-700 font-medium">Access Volunteer Chat</span>
                      </label>
                    </div>

                    <button 
                      onClick={handleAssignVolunteer}
                      disabled={assigning}
                      className="w-full bg-brand-dark text-white px-4 py-3 rounded-xl font-bold hover:bg-opacity-90 shadow-sm disabled:opacity-50"
                    >
                      {assigning ? 'Assigning...' : 'Deploy Volunteer'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Stats */}
            <div className="bg-[#f4f3f0] rounded-3xl p-6 border border-gray-200">
              <h3 className="font-bold text-brand-dark mb-4 text-sm uppercase tracking-widest text-center">Event Metrics</h3>
              <div className="space-y-4">
                <div className="bg-white p-4 rounded-xl flex justify-between items-center shadow-sm">
                   <span className="text-sm text-gray-500 font-medium">Total Registered</span>
                   <span className="text-xl font-black text-brand-dark">{event.registeredCount || 0}</span>
                </div>
                <div className="bg-white p-4 rounded-xl flex justify-between items-center shadow-sm">
                   <span className="text-sm text-gray-500 font-medium">Total Scans</span>
                   <span className="text-xl font-black text-brand-dark">{scanLogs.length}</span>
                </div>
              </div>
            </div>

          </div>

        </div>
      </div>
    </DashboardLayout>
  );
};

export default EventOperations;
