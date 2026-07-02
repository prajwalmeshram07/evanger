import React, { useEffect, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';

const ParticipantList = () => {
  const { eventId } = useParams();
  const { token, user } = useSelector(state => state.auth);
  
  const [participants, setParticipants] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all'); // all, registered, waitlisted, teams
  
  useEffect(() => {
    const fetchParticipants = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` } };
        
        const [regRes, teamRes] = await Promise.all([
          axios.get(`http://localhost:5000/api/registrations/event/${eventId}`, config),
          axios.get(`http://localhost:5000/api/teams/event/${eventId}`, config)
        ]);

        setParticipants(regRes.data.data);
        setTeams(teamRes.data.data);
      } catch (err) {
        console.error(err);
        setErrorMsg(err.response?.data?.message || err.message || 'Failed to load participants');
      }
      setLoading(false);
    };
    fetchParticipants();
  }, [eventId, token]);

  const filteredParticipants = participants.filter(p => {
    const nameMatch = p.student.name.toLowerCase().includes(searchTerm.toLowerCase());
    const ticketMatch = p.ticketNumber.toLowerCase().includes(searchTerm.toLowerCase());
    const statusMatch = filterStatus === 'all' || p.registrationStatus === filterStatus;
    return (nameMatch || ticketMatch) && statusMatch;
  });

  const registeredCount = participants.filter(p => p.registrationStatus === 'registered').length;
  const waitlistedCount = participants.filter(p => p.registrationStatus === 'waitlisted').length;

  const exportCSV = () => {
    // Generate CSV from participants
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Ticket Number,Name,Email,Participation Type,Team Name,Status\n";
    
    participants.forEach(p => {
      const row = `${p.ticketNumber},${p.student.name},${p.student.email},${p.participationType},${p.teamName || 'N/A'},${p.registrationStatus}`;
      csvContent += row + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `participants_${eventId}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto py-8">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2 text-brand-dark">Participant Management</h1>
            <p className="text-gray-500">View and manage all registered attendees for this event.</p>
          </div>
          <button onClick={exportCSV} className="bg-brand-dark text-white px-6 py-3 rounded-[10px] text-sm font-bold shadow-sm hover:bg-opacity-90 transition-all">
            Export CSV
          </button>
        </div>

        <div className="bg-white border border-gray-200 rounded-[12px] shadow-sm overflow-hidden flex flex-col">
          
          {/* Top Bar: Search and Filters */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center p-6 border-b border-gray-100 gap-4">
            <div className="relative w-full max-w-md">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">🔍</span>
              <input 
                type="text" 
                placeholder="Search by name or ticket number..." 
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="pl-10 w-full px-4 py-2.5 border border-gray-200 rounded-[8px] text-sm focus:ring-brand-accent focus:border-brand-accent transition-shadow outline-none"
              />
            </div>

            <div className="flex bg-[#f8f9f8] p-1 rounded-[8px] border border-gray-100">
              <button 
                onClick={() => setFilterStatus('all')} 
                className={`px-4 py-1.5 text-xs font-bold rounded-[6px] transition-all ${filterStatus === 'all' ? 'bg-white text-brand-dark shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
              >
                All ({participants.length})
              </button>
              <button 
                onClick={() => setFilterStatus('registered')} 
                className={`px-4 py-1.5 text-xs font-bold rounded-[6px] transition-all ${filterStatus === 'registered' ? 'bg-white text-brand-dark shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
              >
                Registered ({registeredCount})
              </button>
              <button 
                onClick={() => setFilterStatus('teams')} 
                className={`px-4 py-1.5 text-xs font-bold rounded-[6px] transition-all ${filterStatus === 'teams' ? 'bg-white text-brand-dark shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
              >
                Teams ({teams.length})
              </button>
              <button 
                onClick={() => setFilterStatus('waitlisted')} 
                className={`px-4 py-1.5 text-xs font-bold rounded-[6px] transition-all ${filterStatus === 'waitlisted' ? 'bg-white text-brand-dark shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
              >
                Waitlist ({waitlistedCount})
              </button>
            </div>
          </div>

          {/* Table Area */}
          <div className="flex-1 overflow-x-auto">
            {filterStatus === 'teams' ? (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f4f3f0] text-[11px] text-[#4b5563] font-black tracking-widest uppercase">
                    <th className="py-4 px-6 border-b border-[#e5e7eb]">Team Name</th>
                    <th className="py-4 px-6 border-b border-[#e5e7eb]">Leader</th>
                    <th className="py-4 px-6 border-b border-[#e5e7eb]">Size</th>
                    <th className="py-4 px-6 border-b border-[#e5e7eb]">Deadline</th>
                    <th className="py-4 px-6 border-b border-[#e5e7eb]">Status</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {teams.length === 0 && (
                    <tr><td colSpan="5" className="py-12 text-center text-gray-500 text-sm">No teams found.</td></tr>
                  )}
                  {teams.map((t, idx) => (
                    <tr key={t._id} className="hover:bg-gray-50 transition-colors">
                      <td className="py-4 px-6 font-bold text-brand-dark border-b border-[#e5e7eb]">{t.teamName}</td>
                      <td className="py-4 px-6 text-gray-500 border-b border-[#e5e7eb]">{t.leader?.name || '-'}</td>
                      <td className="py-4 px-6 text-gray-500 border-b border-[#e5e7eb]">{t.teamSize}</td>
                      <td className="py-4 px-6 text-gray-500 border-b border-[#e5e7eb]">{t.status === 'pending' ? new Date(t.approvalDeadline).toLocaleString() : '-'}</td>
                      <td className="py-4 px-6 border-b border-[#e5e7eb]">
                        <span className={`text-[10px] font-bold px-2 py-1.5 rounded-md uppercase tracking-widest ${t.status === 'confirmed' ? 'bg-green-100 text-green-800' : t.status === 'expired' ? 'bg-red-100 text-red-800' : 'bg-orange-100 text-orange-800'}`}>
                          {t.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f4f3f0] text-[11px] text-[#4b5563] font-black tracking-widest uppercase">
                  <th className="py-4 px-6 border-b border-[#e5e7eb]">Ticket Number</th>
                  <th className="py-4 px-6 border-b border-[#e5e7eb]">Name</th>
                  <th className="py-4 px-6 border-b border-[#e5e7eb]">Type</th>
                  <th className="py-4 px-6 border-b border-[#e5e7eb]">Team</th>
                  <th className="py-4 px-6 border-b border-[#e5e7eb]">Status</th>
                </tr>
              </thead>
              
              {loading ? (
                <tbody>
                  <tr><td colSpan="5" className="py-12 text-center text-gray-500 text-sm">Loading participants...</td></tr>
                </tbody>
              ) : errorMsg ? (
                <tbody>
                  <tr><td colSpan="5" className="py-12 text-center text-red-500 font-bold text-sm">Error: {errorMsg}</td></tr>
                </tbody>
              ) : participants.length === 0 ? (
                <tbody>
                  <tr><td colSpan="5" className="py-12 text-center text-gray-500 text-sm">No registrations yet.</td></tr>
                </tbody>
              ) : filteredParticipants.length === 0 ? (
                <tbody>
                  <tr><td colSpan="5" className="py-12 text-center text-gray-500 text-sm">No participants match your search.</td></tr>
                </tbody>
              ) : (
                <tbody className="text-sm">
                  {filteredParticipants.map((p, index) => (
                    <tr key={p._id} className="hover:bg-gray-50 transition-colors">
                      <td className={`py-4 px-6 font-mono text-gray-600 ${index !== filteredParticipants.length - 1 ? 'border-b border-[#e5e7eb]' : ''}`}>{p.ticketNumber}</td>
                      <td className={`py-4 px-6 font-bold text-brand-dark ${index !== filteredParticipants.length - 1 ? 'border-b border-[#e5e7eb]' : ''}`}>{p.student.name}</td>
                      <td className={`py-4 px-6 text-gray-500 capitalize ${index !== filteredParticipants.length - 1 ? 'border-b border-[#e5e7eb]' : ''}`}>{p.participationType}</td>
                      <td className={`py-4 px-6 text-gray-500 ${index !== filteredParticipants.length - 1 ? 'border-b border-[#e5e7eb]' : ''}`}>{p.teamName || '-'}</td>
                      <td className={`py-4 px-6 ${index !== filteredParticipants.length - 1 ? 'border-b border-[#e5e7eb]' : ''}`}>
                        <span className={`text-[10px] font-bold px-2 py-1.5 rounded-md uppercase tracking-widest ${p.registrationStatus === 'registered' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                          {p.registrationStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              )}
            </table>
            )}
          </div>

          {/* Footer Pagination */}
          {!loading && participants.length > 0 && (
            <div className="bg-[#f8f9fa] border-t border-[#e5e7eb] p-4 flex justify-between items-center text-sm text-gray-500">
              <span>Showing {filteredParticipants.length} of {participants.length} results</span>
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

export default ParticipantList;
