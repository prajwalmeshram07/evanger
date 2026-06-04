import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Users, 
  Plus, 
  UserCheck, 
  Briefcase, 
  AlertCircle, 
  ChevronRight, 
  PlusCircle, 
  X,
  MessageSquare
} from 'lucide-react';

const VolunteerManager = () => {
  const { token } = useAuth();
  
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [participants, setParticipants] = useState([]);
  
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(false);

  // Modal control
  const [showCreateTeamModal, setShowCreateTeamModal] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamLeader, setNewTeamLeader] = useState('');
  const [newTeamVolunteers, setNewTeamVolunteers] = useState([]);
  const [formError, setFormError] = useState('');

  // Add members control
  const [showAddMembersModal, setShowAddMembersModal] = useState(false);
  const [activeTeamId, setActiveTeamId] = useState(null);
  const [addMembersList, setAddMembersList] = useState([]);

  // Fetch events list
  const fetchEvents = async () => {
    try {
      const response = await fetch('/api/events');
      const data = await response.json();
      if (data.success) {
        setEvents(data.events);
        if (data.events.length > 0) {
          setSelectedEventId(data.events[0]._id);
        }
      }
    } catch (err) {
      console.error('Failed to load events:', err);
    }
  };

  // Fetch volunteer teams & participants roster when event selection changes
  const fetchEventData = async (eventId) => {
    if (!eventId) return;
    setLoading(true);
    try {
      // 1. Fetch teams
      const teamsRes = await fetch(`/api/volunteers/event/${eventId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const teamsData = await teamsRes.json();
      if (teamsData.success) {
        setTeams(teamsData.teams);
      }

      // 2. Fetch event participants to populate Leader & Volunteer options
      const participantsRes = await fetch(`/api/events/${eventId}/participants`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const participantsData = await participantsRes.json();
      if (participantsData.success) {
        // Map to student users
        const studentParticipants = participantsData.registrations.map(r => r.userId).filter(Boolean);
        setParticipants(studentParticipants);
      }
    } catch (err) {
      console.error('Failed to load event data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    fetchEventData(selectedEventId);
  }, [selectedEventId]);

  const handleCreateTeam = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!newTeamName.trim() || !newTeamLeader) {
      setFormError('Please enter a team name and assign a leader.');
      return;
    }

    try {
      const response = await fetch('/api/volunteers/teams', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: newTeamName,
          eventId: selectedEventId,
          leaderId: newTeamLeader,
          volunteers: newTeamVolunteers
        })
      });
      const data = await response.json();

      if (data.success) {
        setShowCreateTeamModal(false);
        setNewTeamName('');
        setNewTeamLeader('');
        setNewTeamVolunteers([]);
        fetchEventData(selectedEventId);
        alert('Volunteer team launched!');
      } else {
        setFormError(data.message || 'Failed to create volunteer team.');
      }
    } catch (err) {
      setFormError('Server error.');
    }
  };

  const handleAddMembers = async (e) => {
    e.preventDefault();
    if (addMembersList.length === 0) return;

    try {
      const response = await fetch(`/api/volunteers/teams/${activeTeamId}/members`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ volunteers: addMembersList })
      });
      const data = await response.json();

      if (data.success) {
        setShowAddMembersModal(false);
        setAddMembersList([]);
        fetchEventData(selectedEventId);
        alert('Members assigned successfully!');
      }
    } catch (err) {
      console.error('Failed to add members:', err);
    }
  };

  const handleVolunteerToggle = (userId) => {
    setNewTeamVolunteers(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId) 
        : [...prev, userId]
    );
  };

  const handleAddMemberToggle = (userId) => {
    setAddMembersList(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId) 
        : [...prev, userId]
    );
  };

  const openAddMembersModal = (team) => {
    setActiveTeamId(team._id);
    // Filter participants that are NOT already in the team volunteers
    const existingIds = team.volunteers.map(v => v._id);
    const available = participants.filter(p => !existingIds.includes(p._id));
    
    setShowAddMembersModal(true);
  };

  const selectedEvent = events.find(e => e._id === selectedEventId);

  return (
    <div style={{ animation: 'fadeIn 0.4s ease-in-out' }}>
      {/* Header */}
      <div className="content-header">
        <div className="header-title">
          <h1>Volunteer Team Management</h1>
          <p>Assemble custom squads, delegate event duties, and moderate private chats.</p>
        </div>
        <button 
          className="btn btn-primary"
          onClick={() => {
            setFormError('');
            setShowCreateTeamModal(true);
          }}
          disabled={!selectedEventId || participants.length === 0}
          title={participants.length === 0 ? "No students registered for this event yet." : ""}
        >
          <Plus size={18} /> Create Volunteer Team
        </button>
      </div>

      {/* Select Event */}
      <div className="glass" style={{
        padding: '24px 32px',
        borderRadius: '24px',
        border: '1px solid var(--color-overlay)',
        display: 'flex',
        gap: '20px',
        alignItems: 'center',
        marginBottom: '40px'
      }}>
        <label style={{ fontWeight: '700', fontSize: '15px' }}>Managing Event Operations:</label>
        <select 
          value={selectedEventId} 
          onChange={(e) => setSelectedEventId(e.target.value)}
          className="form-input"
          style={{ width: 'auto', minWidth: '280px' }}
        >
          {events.map(e => (
            <option key={e._id} value={e._id}>{e.title}</option>
          ))}
        </select>
      </div>

      {/* Loader */}
      {loading ? (
        <div style={{ display: 'flex', minHeight: '40vh', alignItems: 'center', justifyContent: 'center' }}>
          <h2 style={{ fontFamily: 'var(--font-headings)' }}>Fetching Volunteer Squads...</h2>
        </div>
      ) : teams.length === 0 ? (
        <div className="glass" style={{ textAlign: 'center', padding: '64px 0' }}>
          <Briefcase size={48} color="var(--color-text-muted)" style={{ marginBottom: '16px' }} />
          <h3>No volunteer squads launched</h3>
          <p style={{ color: 'var(--color-text-muted)', marginBottom: '24px' }}>
            {participants.length === 0 
              ? "Waiting for student registrations to assign duties." 
              : "Launch specialized teams like Stage Management or Registration Desks."
            }
          </p>
        </div>
      ) : (
        /* Grid list of teams */
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '32px' }}>
          {teams.map(team => (
            <div key={team._id} className="glass panel" style={{ margin: 0, display: 'flex', flexDirection: 'column' }}>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
                <div>
                  <span className="badge badge-info" style={{ marginBottom: '8px' }}>Active Squad</span>
                  <h3 style={{ fontSize: '20px', margin: 0 }}>{team.name}</h3>
                </div>
              </div>

              {/* Leader Box */}
              <div style={{
                backgroundColor: 'var(--color-bg)',
                padding: '16px 20px',
                borderRadius: '12px',
                border: '1px solid var(--color-overlay)',
                marginBottom: '20px'
              }}>
                <span style={{ fontSize: '10px', color: 'var(--color-text-muted)', textTransform: 'uppercase', fontWeight: '700', display: 'block' }}>
                  Team Leader
                </span>
                <strong style={{ fontSize: '15px' }}>{team.leader?.name || 'Unassigned'}</strong>
                <p style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{team.leader?.department} Dept</p>
              </div>

              {/* Members Roster */}
              <div style={{ flex: 1, marginBottom: '24px' }}>
                <span style={{ fontSize: '11px', color: 'var(--color-text-muted)', fontWeight: '700', textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>
                  Volunteer Roster ({team.volunteers?.length || 0})
                </span>
                {team.volunteers?.length === 0 ? (
                  <p style={{ fontSize: '13px', color: 'var(--color-text-muted)', fontStyle: 'italic' }}>
                    No members assigned to this squad.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {team.volunteers.map(vol => (
                      <div key={vol._id} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
                        <ChevronRight size={12} color="var(--color-secondary)" />
                        <span>{vol.name}</span>
                        <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>({vol.department})</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Actions footer */}
              <div style={{ display: 'flex', gap: '12px', borderTop: '1px solid var(--color-overlay)', paddingTop: '20px', marginTop: 'auto' }}>
                <button 
                  className="btn btn-secondary" 
                  onClick={() => openAddMembersModal(team)}
                  style={{ flex: 1 }}
                >
                  Add Members
                </button>
              </div>

            </div>
          ))}
        </div>
      )}

      {/* Create Team Modal */}
      {showCreateTeamModal && (
        <div className="modal-overlay" onClick={() => setShowCreateTeamModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '580px' }}>
            <form onSubmit={handleCreateTeam} style={{ padding: '32px' }}>
              <div style={{ display: 'flex', justifyContext: 'space-between', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h2 style={{ fontSize: '22px' }}>Assemble Volunteer Team</h2>
                <button type="button" className="modal-close" onClick={() => setShowCreateTeamModal(false)}>
                  <X size={24} />
                </button>
              </div>

              {formError && (
                <div style={{
                  backgroundColor: 'rgba(163, 78, 54, 0.1)',
                  color: 'var(--color-danger)',
                  padding: '12px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  marginBottom: '16px'
                }}>
                  {formError}
                </div>
              )}

              <div className="form-group">
                <label>Team Name</label>
                <input
                  type="text"
                  placeholder="e.g. Stage Management Team, Refreshment Desk"
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label>Assign Team Leader</label>
                <select
                  value={newTeamLeader}
                  onChange={(e) => setNewTeamLeader(e.target.value)}
                  className="form-input"
                >
                  <option value="">-- Choose registered student --</option>
                  {participants.map(p => (
                    <option key={p._id} value={p._id}>
                      {p.name} - {p.department} ({p.collegeId})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Add Team Volunteers</label>
                <div style={{
                  maxHeight: '160px',
                  overflowY: 'auto',
                  border: '1px solid var(--color-overlay)',
                  borderRadius: '12px',
                  padding: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px'
                }}>
                  {participants.length === 0 ? (
                    <p style={{ color: 'var(--color-text-muted)', fontSize: '13px' }}>No participants registered.</p>
                  ) : (
                    participants.map(p => (
                      <label key={p._id} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={newTeamVolunteers.includes(p._id)}
                          onChange={() => handleVolunteerToggle(p._id)}
                          style={{ accentColor: 'var(--color-accent)' }}
                        />
                        <span>{p.name} ({p.department})</span>
                      </label>
                    ))
                  )}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '32px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateTeamModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Assemble Team
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Members Modal */}
      {showAddMembersModal && (
        <div className="modal-overlay" onClick={() => setShowAddMembersModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '440px' }}>
            <form onSubmit={handleAddMembers} style={{ padding: '32px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h3 style={{ fontSize: '18px' }}>Assign Volunteers</h3>
                <button type="button" className="modal-close" onClick={() => setShowAddMembersModal(false)}>
                  <X size={20} />
                </button>
              </div>

              <div className="form-group">
                <label>Select Students to Add:</label>
                <div style={{
                  maxHeight: '200px',
                  overflowY: 'auto',
                  border: '1px solid var(--color-overlay)',
                  borderRadius: '12px',
                  padding: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px'
                }}>
                  {participants.filter(p => {
                    const activeTeam = teams.find(t => t._id === activeTeamId);
                    return activeTeam ? !activeTeam.volunteers.some(v => v._id === p._id) : true;
                  }).length === 0 ? (
                    <p style={{ color: 'var(--color-text-muted)', fontSize: '13px' }}>No remaining participants available.</p>
                  ) : (
                    participants.filter(p => {
                      const activeTeam = teams.find(t => t._id === activeTeamId);
                      return activeTeam ? !activeTeam.volunteers.some(v => v._id === p._id) : true;
                    }).map(p => (
                      <label key={p._id} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={addMembersList.includes(p._id)}
                          onChange={() => handleAddMemberToggle(p._id)}
                          style={{ accentColor: 'var(--color-accent)' }}
                        />
                        <span>{p.name} ({p.department})</span>
                      </label>
                    ))
                  )}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddMembersModal(false)}>
                  Close
                </button>
                <button type="submit" className="btn btn-primary" disabled={addMembersList.length === 0}>
                  Confirm Add
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default VolunteerManager;
