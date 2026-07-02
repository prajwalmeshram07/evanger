import React, { useEffect, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import axios from 'axios';

const OrganizerDashboard = () => {
  const { user } = useSelector((state) => state.auth);
  const [myEvents, setMyEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  // Publish Modal State
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [eventToPublish, setEventToPublish] = useState(null);
  const [formConfig, setFormConfig] = useState({
    requireName: true,
    requireEnrollment: true,
    requireBranch: true,
    allowSolo: true,
    allowTeam: true,
    maxTeamSize: 4
  });
  const [publishing, setPublishing] = useState(false);

  const fetchMyEvents = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/events?organizer=${user._id || user.id}`);
      setMyEvents(res.data.data);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchMyEvents();
  }, [user]);

  const openPublishModal = (event, isEdit = false) => {
    setEventToPublish(event);
    if (isEdit && event.registrationFormConfig) {
      setFormConfig(event.registrationFormConfig);
    } else {
      setFormConfig({
        requireName: true, requireEnrollment: true, requireBranch: true,
        allowSolo: true, allowTeam: true, maxTeamSize: 4
      });
    }
    setPublishModalOpen(true);
  };

  const handlePublish = async () => {
    setPublishing(true);
    try {
      const config = { headers: { Authorization: `Bearer ${user.token || localStorage.getItem('eventflow_token')}` } };
      await axios.put(`http://localhost:5000/api/events/${eventToPublish._id}/publish`, {
        registrationFormConfig: formConfig
      }, config);
      setPublishModalOpen(false);
      fetchMyEvents();
    } catch (err) {
      console.error(err);
      alert('Error publishing form');
    }
    setPublishing(false);
  };

  const handleToggleRegistration = async (eventId) => {
    try {
      const config = { headers: { Authorization: `Bearer ${user.token || localStorage.getItem('eventflow_token')}` } };
      await axios.put(`http://localhost:5000/api/events/${eventId}/toggle-registration`, {}, config);
      fetchMyEvents();
    } catch (err) {
      console.error(err);
      alert('Error toggling registration');
    }
  };

  const handleEndEvent = async (eventId) => {
    if (!window.confirm("Are you sure you want to end this event? This will permanently close registration and mark the event as completed.")) return;
    try {
      const config = { headers: { Authorization: `Bearer ${user.token || localStorage.getItem('eventflow_token')}` } };
      await axios.put(`http://localhost:5000/api/events/${eventId}/end`, {}, config);
      fetchMyEvents();
    } catch (err) {
      console.error(err);
      alert('Error ending event');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'accepted': return <span className="bg-green-100 text-green-800 text-xs font-bold px-2 py-1 rounded uppercase tracking-wider">Accepted</span>;
      case 'ended': return <span className="bg-gray-200 text-gray-800 text-xs font-bold px-2 py-1 rounded uppercase tracking-wider">Ended</span>;
      case 'rejected': return <span className="bg-red-100 text-red-800 text-xs font-bold px-2 py-1 rounded uppercase tracking-wider">Rejected</span>;
      case 'pending':
      default: return <span className="bg-yellow-100 text-yellow-800 text-xs font-bold px-2 py-1 rounded uppercase tracking-wider">Pending</span>;
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2 text-brand-dark">Organizer Dashboard</h1>
            <p className="text-gray-500">Welcome back, {user?.name}. Here are your event proposals.</p>
          </div>
          <Link to="/create-event" className="bg-brand-dark text-white px-6 py-3 rounded-xl text-sm font-bold shadow-md hover:bg-opacity-90 flex items-center transition-all">
            <span className="mr-2">➕</span> Create Event Proposal
          </Link>
        </div>

        {/* My Events List */}
        <div className="bg-white border border-gray-200 rounded-3xl p-8 shadow-sm">
          <h2 className="text-xl font-bold text-brand-dark mb-6">My Events</h2>
          {loading ? (
            <p className="text-gray-500 text-sm">Loading events...</p>
          ) : myEvents.length === 0 ? (
            <div className="text-center py-12 bg-[#f4f3f0] rounded-2xl border border-dashed border-gray-300">
               <p className="text-gray-500 text-sm mb-4">You haven't submitted any event proposals yet.</p>
               <Link to="/create-event" className="text-brand-dark font-bold hover:underline">Submit your first proposal</Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-gray-200 text-xs text-gray-400 font-bold tracking-widest uppercase">
                    <th className="pb-4">Event Title</th>
                    <th className="pb-4">Date</th>
                    <th className="pb-4">Category</th>
                    <th className="pb-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {myEvents.map(event => (
                    <tr key={event._id}>
                      <td className="py-4 font-bold text-brand-dark">
                        <Link to={`/events/${event._id}/operations`} className="hover:text-brand-accent hover:underline flex items-center space-x-2">
                          <span>{event.title}</span>
                          <span className="text-gray-400 text-[10px]">⚙ Ops</span>
                        </Link>
                      </td>
                      <td className="py-4 text-gray-500">{new Date(event.date).toLocaleDateString()}</td>
                      <td className="py-4 text-gray-500">{event.category}</td>
                      <td className="py-4 text-right">
                        {getStatusBadge(event.status)}
                        <Link to={`/events/${event._id}/edit`} className="ml-2 bg-gray-100 text-gray-700 text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-gray-200 border border-gray-200 shadow-sm">
                          Edit Event
                        </Link>
                        {event.status === 'accepted' && !event.isRegistrationPublished && (
                          <button onClick={() => openPublishModal(event)} className="ml-2 bg-brand-dark text-white text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-opacity-90 shadow-sm">Publish Form</button>
                        )}
                        {event.status === 'accepted' && event.isRegistrationPublished && (
                          <>
                            <span className={`ml-2 text-xs font-bold px-2 py-1 rounded-md border ${event.isRegistrationClosed ? 'text-orange-600 bg-orange-50 border-orange-200' : 'text-green-600 bg-green-50 border-green-200'}`}>
                              {event.isRegistrationClosed ? 'Reg Paused' : 'Form Live'}
                            </span>
                            <button onClick={() => handleToggleRegistration(event._id)} className="ml-2 bg-white text-brand-dark border border-gray-200 text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-gray-50 shadow-sm">
                              {event.isRegistrationClosed ? 'Resume Reg' : 'Pause Reg'}
                            </button>
                            <button onClick={() => openPublishModal(event, true)} className="ml-2 bg-white text-brand-dark border border-gray-200 text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-gray-50 shadow-sm">Edit Form</button>
                            <Link to={`/events/${event._id}/scanner`} className="ml-2 bg-brand-dark text-white text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-opacity-90 shadow-sm">
                              📷 Scan
                            </Link>
                            <button onClick={() => handleEndEvent(event._id)} className="ml-2 bg-red-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-red-700 shadow-sm">
                              End Event
                            </button>
                          </>
                        )}
                        {event.status === 'ended' && (
                          <span className="text-gray-400 text-xs italic ml-2">Event completed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Publish Modal */}
      {publishModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-8 max-w-lg w-full">
            <h2 className="text-2xl font-bold text-brand-dark mb-2">Configure Registration Form</h2>
            <p className="text-sm text-gray-500 mb-6">Choose which fields are required for "{eventToPublish?.title}".</p>
            
            <div className="space-y-4 mb-8">
              <label className="flex items-center space-x-3">
                <input type="checkbox" checked={formConfig.requireName} onChange={(e) => setFormConfig({...formConfig, requireName: e.target.checked})} className="rounded text-brand-dark focus:ring-brand-accent h-5 w-5" />
                <span className="text-sm font-bold text-gray-700">Require Student Name</span>
              </label>
              <label className="flex items-center space-x-3">
                <input type="checkbox" checked={formConfig.requireEnrollment} onChange={(e) => setFormConfig({...formConfig, requireEnrollment: e.target.checked})} className="rounded text-brand-dark focus:ring-brand-accent h-5 w-5" />
                <span className="text-sm font-bold text-gray-700">Require Enrollment / Roll Number</span>
              </label>
              <label className="flex items-center space-x-3">
                <input type="checkbox" checked={formConfig.requireBranch} onChange={(e) => setFormConfig({...formConfig, requireBranch: e.target.checked})} className="rounded text-brand-dark focus:ring-brand-accent h-5 w-5" />
                <span className="text-sm font-bold text-gray-700">Require Branch</span>
              </label>
              
              <div className="border-t border-gray-100 my-4 pt-4"></div>
              
              <label className="flex items-center space-x-3">
                <input type="checkbox" checked={formConfig.allowSolo} onChange={(e) => setFormConfig({...formConfig, allowSolo: e.target.checked})} className="rounded text-brand-dark focus:ring-brand-accent h-5 w-5" />
                <span className="text-sm font-bold text-gray-700">Allow Solo Participation</span>
              </label>
              <label className="flex items-center space-x-3">
                <input type="checkbox" checked={formConfig.allowTeam} onChange={(e) => setFormConfig({...formConfig, allowTeam: e.target.checked})} className="rounded text-brand-dark focus:ring-brand-accent h-5 w-5" />
                <span className="text-sm font-bold text-gray-700">Allow Team Participation</span>
              </label>

              {formConfig.allowTeam && (
                <div className="pl-8 pt-2">
                  <label className="block text-xs font-bold text-gray-500 mb-1">Max Team Size</label>
                  <input type="number" min="2" max="10" value={formConfig.maxTeamSize} onChange={(e) => setFormConfig({...formConfig, maxTeamSize: parseInt(e.target.value)})} className="px-3 py-2 border border-gray-200 rounded-lg text-sm w-full max-w-[100px] focus:ring-brand-accent" />
                </div>
              )}
            </div>

            <div className="flex justify-end space-x-4">
              <button onClick={() => setPublishModalOpen(false)} className="px-4 py-2 text-sm font-bold text-gray-500 hover:text-gray-800">Cancel</button>
              <button onClick={handlePublish} disabled={publishing || (!formConfig.allowSolo && !formConfig.allowTeam)} className="px-6 py-2 bg-brand-dark text-white text-sm font-bold rounded-xl hover:bg-opacity-90 disabled:opacity-50">
                {publishing ? 'Publishing...' : 'Save & Publish'}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default OrganizerDashboard;
