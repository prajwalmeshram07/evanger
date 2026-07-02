import React, { useEffect, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { Link } from 'react-router-dom';

const MyTeamDashboard = () => {
  const { token, user } = useSelector(state => state.auth);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTeams = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/teams/my-teams', {
          headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` }
        });
        setTeams(res.data.data);
      } catch (err) {
        console.error('Failed to load teams', err);
      }
      setLoading(false);
    };
    fetchTeams();
  }, [token]);

  if (loading) return <DashboardLayout><div className="p-8">Loading teams...</div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h1 className="text-3xl font-black tracking-tight text-brand-dark mb-2">My Teams</h1>
            <p className="text-gray-500">Track your team registrations and pending approvals.</p>
          </div>
        </div>

        {teams.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-gray-200">
            <h3 className="text-xl font-bold text-gray-800 mb-2">No Teams Found</h3>
            <p className="text-gray-500 mb-6">You are not part of any team registrations yet.</p>
            <Link to="/events" className="bg-brand-dark text-white px-6 py-3 rounded-xl font-bold">Browse Events</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8">
            {teams.map(team => {
              const approvedCount = team.members.filter(m => m.approvalStatus === 'approved').length;
              const pendingCount = team.members.length - approvedCount;
              const isLeader = team.members.find(m => m.userId?._id === user._id)?.role === 'leader';
              const progressPct = Math.round((approvedCount / team.teamSize) * 100);

              let statusColor = 'bg-yellow-100 text-yellow-800 border-yellow-200';
              if (team.status === 'confirmed') statusColor = 'bg-green-100 text-green-800 border-green-200';
              if (team.status === 'expired') statusColor = 'bg-red-100 text-red-800 border-red-200';

              return (
                <div key={team._id} className="bg-white border border-gray-200 rounded-3xl shadow-sm overflow-hidden">
                  <div className="p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-gray-100">
                    <div className="flex items-center gap-6">
                      <div className="w-16 h-16 rounded-xl overflow-hidden shadow-sm flex-shrink-0">
                        <img src={`http://localhost:5000${team.event.bannerImage}`} alt="event" className="w-full h-full object-cover" />
                      </div>
                      <div>
                        <div className="flex items-center gap-3 mb-1">
                          <h2 className="text-2xl font-black text-brand-dark">{team.teamName}</h2>
                          <span className={`px-3 py-1 text-xs font-bold rounded-full border ${statusColor} uppercase tracking-wider`}>
                            {team.status}
                          </span>
                        </div>
                        <p className="text-gray-500 font-medium">Event: {team.event.title}</p>
                        <p className="text-xs text-gray-400 mt-1">Role: {isLeader ? 'Leader' : 'Member'}</p>
                      </div>
                    </div>

                    {team.status === 'pending' && (
                      <div className="bg-orange-50 rounded-xl border border-orange-100 p-4 min-w-[250px]">
                        <p className="text-xs font-bold text-orange-800 uppercase tracking-wider mb-2">Approval Deadline</p>
                        <p className="text-lg font-black text-orange-600">
                          {new Date(team.approvalDeadline).toLocaleString()}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="p-6 md:p-8 bg-gray-50">
                    <div className="mb-6 flex justify-between items-end">
                      <div>
                        <h3 className="text-sm font-bold text-gray-700 uppercase tracking-widest mb-1">Approval Progress</h3>
                        <p className="text-2xl font-black text-brand-dark">{approvedCount} / {team.teamSize} <span className="text-lg text-gray-400 font-medium">Approved</span></p>
                      </div>
                      {team.status === 'pending' && <p className="text-sm font-bold text-gray-500">{pendingCount} pending approvals</p>}
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full bg-gray-200 rounded-full h-3 mb-8 overflow-hidden">
                      <div className={`h-3 rounded-full transition-all duration-500 ${team.status === 'confirmed' ? 'bg-green-500' : team.status === 'expired' ? 'bg-red-500' : 'bg-brand-accent'}`} style={{ width: `${progressPct}%` }}></div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {team.members.map((member, idx) => (
                        <div key={idx} className={`p-4 rounded-xl border ${member.approvalStatus === 'approved' ? 'bg-white border-green-200 shadow-sm' : 'bg-white border-dashed border-gray-300 opacity-70'}`}>
                          <div className="flex justify-between items-start mb-3">
                            <span className="text-xs font-bold text-gray-400 uppercase">{member.role}</span>
                            {member.approvalStatus === 'approved' ? (
                              <span className="text-green-500">✓</span>
                            ) : member.approvalStatus === 'rejected' ? (
                              <span className="text-red-500">✗</span>
                            ) : (
                              <span className="text-orange-400">⏳</span>
                            )}
                          </div>
                          <p className="font-bold text-gray-800 truncate mb-1" title={member.email}>
                            {member.userId?.name || member.email.split('@')[0]}
                          </p>
                          <p className="text-xs text-gray-500 truncate" title={member.email}>{member.email}</p>
                          
                          <div className="mt-3">
                            <span className={`text-[10px] font-black uppercase px-2 py-1 rounded ${
                              member.approvalStatus === 'approved' ? 'bg-green-100 text-green-700' : 
                              member.approvalStatus === 'rejected' ? 'bg-red-100 text-red-700' : 
                              'bg-orange-100 text-orange-700'
                            }`}>
                              {member.approvalStatus}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default MyTeamDashboard;
