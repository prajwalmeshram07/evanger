import React, { useState, useEffect } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';
import UserAutocomplete from '../components/UserAutocomplete';

const EventRegistrationForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token, user } = useSelector(state => state.auth);

  const [eventDetails, setEventDetails] = useState(null);
  const [config, setConfig] = useState(null);
  const [loadingConfig, setLoadingConfig] = useState(true);

  const [participationType, setParticipationType] = useState('solo');
  const [teamName, setTeamName] = useState('');
  const [teamSize, setTeamSize] = useState(2);
  const [searchEmail, setSearchEmail] = useState('');
  const [addedTeammates, setAddedTeammates] = useState([]);
  const [searchError, setSearchError] = useState('');
  
  const [baseDetails, setBaseDetails] = useState({
    name: user?.name || '',
    rollNumber: '',
    branch: ''
  });

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchEvent = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/events/${id}`);
        setEventDetails(res.data.data);
        const fetchedConfig = res.data.data.registrationFormConfig || {
          requireName: true, requireEnrollment: true, requireBranch: true,
          allowSolo: true, allowTeam: true, maxTeamSize: 4
        };
        setConfig(fetchedConfig);
        
        // Auto-select participation type if only one is allowed
        if (!fetchedConfig.allowSolo && fetchedConfig.allowTeam) {
          setParticipationType('team');
        }
      } catch (err) {
        console.error(err);
      }
      setLoadingConfig(false);
    };
    fetchEvent();
  }, [id]);

  const handleTeamSizeChange = (e) => {
    const size = parseInt(e.target.value);
    setTeamSize(size);
    
    // Trim addedTeammates if size is reduced
    if (addedTeammates.length > size - 1) {
      setAddedTeammates(addedTeammates.slice(0, size - 1));
    }
  };

  const handleAddTeammate = async () => {
    setSearchError('');
    if (!searchEmail) return;
    
    if (searchEmail.toLowerCase() === user.email.toLowerCase()) {
      setSearchError("You cannot invite yourself.");
      return;
    }
    
    if (addedTeammates.some(t => t.email.toLowerCase() === searchEmail.toLowerCase())) {
      setSearchError("Teammate already added.");
      return;
    }

    try {
      const authConfig = { headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` } };
      const res = await axios.get(`http://localhost:5000/api/users/search?email=${searchEmail}`, authConfig);
      if (res.data.data) {
        setAddedTeammates([...addedTeammates, res.data.data]);
        setSearchEmail('');
      }
    } catch (err) {
      setSearchError(err.response?.data?.message || "User not found.");
    }
  };

  const handleRemoveTeammate = (index) => {
    const updated = [...addedTeammates];
    updated.splice(index, 1);
    setAddedTeammates(updated);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    const payload = {
      participationType,
      ...baseDetails // name, rollNumber, branch for solo
    };

    if (participationType === 'team') {
      if (addedTeammates.length !== teamSize - 1) {
        alert(`Please add exactly ${teamSize - 1} teammates.`);
        setSubmitting(false);
        return;
      }
      payload.teamName = teamName;
      payload.teamSize = teamSize;
      payload.teammateEmails = addedTeammates.map(t => t.email);
    }

    try {
      const authConfig = { headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` } };
      
      if (eventDetails.registeredCount >= eventDetails.capacity) {
        // Event is full, join waitlist
        await axios.post('http://localhost:5000/api/waitlist/join', { ...payload, eventId: id }, authConfig);
        navigate(`/events/${id}/waitlist`);
      } else {
        // Normal registration
        const res = await axios.post(`http://localhost:5000/api/events/${id}/register`, payload, authConfig);
        navigate(`/events/${id}/success`, { state: { registration: res.data.data, event: eventDetails } });
      }
    } catch (err) {
      console.error(err);
      alert('Error registering: ' + (err.response?.data?.message || err.message));
    }
    setSubmitting(false);
  };

  if (loadingConfig) return <DashboardLayout><div className="p-8">Loading form...</div></DashboardLayout>;
  if (!eventDetails) return <DashboardLayout><div className="p-8">Event not found.</div></DashboardLayout>;
  
  if (eventDetails.isRegistrationClosed || eventDetails.status === 'ended') {
    return (
      <DashboardLayout>
        <div className="max-w-2xl mx-auto py-12">
          <div className="bg-white rounded-3xl p-10 text-center border border-red-200 shadow-sm">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6 text-4xl">
              ⛔
            </div>
            <h1 className="text-3xl font-black text-brand-dark mb-4">Registration Closed</h1>
            <p className="text-gray-500 mb-8">
              {eventDetails.status === 'ended' 
                ? 'This event has already ended. You can no longer register.' 
                : 'The organizer has paused or closed registration for this event.'}
            </p>
            <button onClick={() => navigate('/events')} className="bg-brand-dark text-white px-6 py-3 rounded-xl font-bold hover:bg-opacity-90">
              Browse Other Events
            </button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto py-8">
        <h1 className="text-3xl font-bold tracking-tight mb-2 text-brand-dark">Register for {eventDetails?.title}</h1>
        {eventDetails?.registeredCount >= eventDetails?.capacity ? (
          <p className="text-orange-500 font-bold mb-8">This event is currently full. Submitting this form will add you to the Waitlist.</p>
        ) : (
          <p className="text-gray-500 mb-8">Please fill in your details below to secure your spot.</p>
        )}

        <form onSubmit={onSubmit} className="bg-white border border-gray-200 rounded-3xl p-8 shadow-sm space-y-6">
          
          {/* Participation Type Toggle */}
          {config.allowSolo && config.allowTeam && (
            <div className="flex gap-4 p-1 bg-gray-100 rounded-xl mb-6 w-fit">
              <button type="button" onClick={() => setParticipationType('solo')} className={`px-6 py-2 rounded-lg text-sm font-bold transition-colors ${participationType === 'solo' ? 'bg-white shadow text-brand-dark' : 'text-gray-500'}`}>Solo</button>
              <button type="button" onClick={() => setParticipationType('team')} className={`px-6 py-2 rounded-lg text-sm font-bold transition-colors ${participationType === 'team' ? 'bg-white shadow text-brand-dark' : 'text-gray-500'}`}>Team</button>
            </div>
          )}

          {/* Leader / Solo Details */}
          <div className="bg-[#f4f3f0] p-6 rounded-2xl border border-gray-200">
            <h3 className="text-sm font-bold tracking-widest text-gray-500 uppercase mb-4">{participationType === 'team' ? 'Team Leader Details' : 'Your Details'}</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {config.requireName && (
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Name</label>
                  <input type="text" required value={baseDetails.name} onChange={(e) => setBaseDetails({...baseDetails, name: e.target.value})} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-brand-accent" placeholder="Full Name" />
                </div>
              )}
              {config.requireEnrollment && (
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Enrollment / Roll No.</label>
                  <input type="text" required value={baseDetails.rollNumber} onChange={(e) => setBaseDetails({...baseDetails, rollNumber: e.target.value})} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-brand-accent" placeholder="e.g. 120CS21045" />
                </div>
              )}
              {config.requireBranch && (
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Branch</label>
                  <input type="text" required value={baseDetails.branch} onChange={(e) => setBaseDetails({...baseDetails, branch: e.target.value})} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-brand-accent" placeholder="e.g. Computer Science" />
                </div>
              )}
            </div>
          </div>

          {/* Team Fields */}
          {participationType === 'team' && config.allowTeam && (
            <div className="space-y-6 pt-4 border-t border-gray-100">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Team Name</label>
                  <input type="text" required value={teamName} onChange={(e) => setTeamName(e.target.value)} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-brand-accent" placeholder="Enter Team Name" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Team Size</label>
                  <select value={teamSize} onChange={handleTeamSizeChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-brand-accent">
                    {Array.from({ length: config.maxTeamSize - 1 }).map((_, idx) => (
                      <option key={idx} value={idx + 2}>{idx + 2} Members</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Dynamic Teammate Fields */}
              <div className="bg-white p-6 rounded-2xl border border-dashed border-gray-300">
                <h3 className="text-sm font-bold tracking-widest text-brand-dark uppercase mb-4">Teammate Invitations</h3>
                <p className="text-sm text-gray-500 mb-6">Search and add your teammates. They will receive an invitation to approve their participation.</p>
                
                <div className="mb-6">
                  <div className="flex flex-col md:flex-row gap-4 items-end">
                    <div className="flex-1 w-full">
                      <UserAutocomplete
                        label="Search Student by Email or Name"
                        value={searchEmail}
                        onChange={setSearchEmail}
                        placeholder="Type to search..."
                      />
                    </div>
                    <button 
                      type="button" 
                      onClick={handleAddTeammate}
                      disabled={!searchEmail || addedTeammates.length >= teamSize - 1}
                      className="px-6 py-3 bg-brand-dark text-white font-bold text-sm rounded-xl hover:bg-opacity-90 disabled:opacity-50 h-[46px]"
                    >
                      Add Teammate
                    </button>
                  </div>
                  {searchError && <p className="text-red-500 text-xs mt-2">{searchError}</p>}
                  <p className="text-xs text-gray-400 mt-2">Added {addedTeammates.length} of {teamSize - 1} required teammates</p>
                </div>

                {addedTeammates.length > 0 && (
                  <div className="space-y-3">
                    {addedTeammates.map((t, idx) => (
                      <div key={idx} className="flex justify-between items-center p-4 bg-blue-50 border border-blue-100 rounded-xl">
                        <div className="flex items-center space-x-4">
                          <div className="w-10 h-10 rounded-full bg-blue-200 text-blue-800 flex items-center justify-center font-bold">
                            {t.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-bold text-blue-900 text-sm">{t.name}</p>
                            <p className="text-xs text-blue-700">{t.email}</p>
                          </div>
                        </div>
                        <button 
                          type="button" 
                          onClick={() => handleRemoveTeammate(idx)}
                          className="text-red-500 hover:text-red-700 text-xs font-bold px-3 py-2 bg-red-50 rounded-lg border border-red-100 hover:bg-red-100 transition-colors"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="pt-6 flex justify-end">
            <button type="button" onClick={() => navigate(-1)} className="px-6 py-3 mr-4 text-sm font-bold text-gray-500 hover:text-brand-dark">Cancel</button>
            <button type="submit" disabled={submitting} className={`${eventDetails?.registeredCount >= eventDetails?.capacity ? 'bg-orange-500' : 'bg-brand-dark'} text-white px-8 py-3 rounded-xl text-sm font-bold shadow-md hover:bg-opacity-90 disabled:opacity-50 transition-colors`}>
              {submitting ? 'Submitting...' : eventDetails?.registeredCount >= eventDetails?.capacity ? 'Join Waitlist' : 'Confirm Registration'}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default EventRegistrationForm;
