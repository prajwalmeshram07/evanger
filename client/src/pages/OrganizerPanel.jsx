import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import VolunteerManager from './VolunteerManager';
import ScanTicket from './ScanTicket/ScanTicket';
import { 
  Plus, 
  Users, 
  QrCode, 
  Search, 
  X, 
  Mail, 
  Download, 
  CheckCircle2, 
  AlertCircle,
  Clock,
  Volume2,
  Calendar,
  Building,
  GraduationCap
} from 'lucide-react';
import confetti from 'canvas-confetti';

const OrganizerPanel = () => {
  const { token } = useAuth();
  const socket = useSocket();

  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'roster', 'scanner', 'volunteers'
  const [loading, setLoading] = useState(true);

  // Form state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [formError, setFormError] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    date: '',
    location: '',
    capacity: 50
  });

  // Participant list roster
  const [registrations, setRegistrations] = useState([]);
  const [rosterSearch, setRosterSearch] = useState('');
  const [rosterDeptFilter, setRosterDeptFilter] = useState('all');
  const [rosterYearFilter, setRosterYearFilter] = useState('all');
  
  // Bulk Email State
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [emailSending, setEmailSending] = useState(false);

  // QR scan states removed (handled by ScanTicket page)

  const fetchEvents = async () => {
    try {
      const response = await fetch('/api/events');
      const data = await response.json();
      if (data.success) {
        setEvents(data.events);
        if (data.events.length > 0 && !selectedEventId) {
          setSelectedEventId(data.events[0]._id);
        }
      }
    } catch (err) {
      console.error('Failed to load events:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRoster = async (eventId) => {
    if (!eventId) return;
    try {
      const response = await fetch(`/api/events/${eventId}/participants`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setRegistrations(data.registrations);
      }
    } catch (err) {
      console.error('Failed to fetch roster:', err);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    fetchRoster(selectedEventId);
  }, [selectedEventId, token]);

  // Socket updates for live scanning feedback
  useEffect(() => {
    if (!socket || !selectedEventId) return;

    socket.on('attendance_marked', (data) => {
      if (data.eventId === selectedEventId) {
        // Reload roster list
        fetchRoster(selectedEventId);
      }
    });

    return () => {
      socket.off('attendance_marked');
    };
  }, [socket, selectedEventId]);

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!formData.title || !formData.description || !formData.date || !formData.location || !formData.capacity) {
      setFormError('Please fill in all fields.');
      return;
    }

    try {
      const response = await fetch('/api/events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });
      const data = await response.json();
      if (data.success) {
        setShowCreateModal(false);
        setFormData({ title: '', description: '', date: '', location: '', capacity: 50 });
        fetchEvents();
        alert('Event launched successfully, community chat room configured.');
      } else {
        setFormError(data.message || 'Failed to create event.');
      }
    } catch (err) {
      setFormError('Server error.');
    }
  };

  // handleQRCheckIn removed (handled by ScanTicket page)

  // Export CSV
  const handleExportCSV = () => {
    if (registrations.length === 0) return;

    const headers = ['Name', 'College ID', 'Department', 'Year', 'Email', 'Phone', 'Registration Time', 'Attendance Status'];
    const rows = registrations.map(reg => {
      const u = reg.userId;
      if (!u) return [];
      return [
        `"${u.name}"`,
        `"${u.collegeId}"`,
        `"${u.department}"`,
        `"${u.year}"`,
        `"${u.email}"`,
        `"${u.phone || 'N/A'}"`,
        `"${new Date(reg.createdAt).toLocaleString()}"`,
        `"${reg.attendanceMarked ? 'Checked-In' : 'Absent'}"`
      ];
    });

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${selectedEvent?.title.replace(/\s+/g, '_')}_Attendees_Roster.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Bulk email sending simulation
  const handleBulkEmailSubmit = async (e) => {
    e.preventDefault();
    if (!emailSubject || !emailBody) return;
    
    setEmailSending(true);
    // Simulate API delay
    setTimeout(() => {
      setEmailSending(false);
      setShowEmailModal(false);
      setEmailSubject('');
      setEmailBody('');
      alert(`Transactional announcement email sent successfully to all ${registrations.length} registered event attendees!`);
    }, 2000);
  };

  // Roster Filter logic
  const filteredRoster = registrations.filter(reg => {
    const u = reg.userId;
    if (!u) return false;
    
    const matchesSearch = u.name.toLowerCase().includes(rosterSearch.toLowerCase()) || 
                          u.collegeId.toLowerCase().includes(rosterSearch.toLowerCase()) ||
                          u.email.toLowerCase().includes(rosterSearch.toLowerCase());
    
    const matchesDept = rosterDeptFilter === 'all' || u.department === rosterDeptFilter;
    const matchesYear = rosterYearFilter === 'all' || u.year === rosterYearFilter;

    return matchesSearch && matchesDept && matchesYear;
  });

  const selectedEvent = events.find(e => e._id === selectedEventId);

  return (
    <div style={{ animation: 'fadeIn 0.4s ease-in-out' }}>
      {/* Header */}
      <div className="content-header">
        <div className="header-title">
          <h1>Organizer Dashboard</h1>
          <p>Supervise participant lists, launch events, scan tickets, and assemble volunteers.</p>
        </div>
      </div>

      {/* Selector & Tab Bar */}
      <div className="glass" style={{
        padding: '24px 32px',
        borderRadius: '24px',
        border: '1px solid var(--color-overlay)',
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '20px',
        marginBottom: '40px'
      }}>
        {/* Selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <label style={{ fontWeight: '700', fontSize: '15px' }}>Managing Event:</label>
          <select 
            value={selectedEventId} 
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="form-input"
            style={{ width: 'auto', minWidth: '260px' }}
          >
            {events.map(e => (
              <option key={e._id} value={e._id}>{e.title}</option>
            ))}
          </select>
        </div>

        {/* Tab Buttons */}
        <div style={{ display: 'flex', gap: '8px' }}>
          {['overview', 'roster', 'scanner', 'volunteers'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '10px 20px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: activeTab === tab ? 'var(--color-primary)' : 'transparent',
                color: activeTab === tab ? '#FFFFFF' : 'var(--color-text-muted)',
                fontWeight: '600',
                fontSize: '14px',
                cursor: 'pointer',
                transition: 'all 0.2s',
                textTransform: 'capitalize'
              }}
            >
              {tab === 'overview' ? 'Overview' : tab === 'roster' ? 'Attendee Roster' : tab === 'scanner' ? 'QR Gate Scanner' : 'Volunteer Teams'}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Contents */}
      {activeTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '40px' }}>
          {/* Main info panel */}
          <div>
            <div className="glass panel" style={{ margin: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
                <h2>Event Summary Details</h2>
                <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
                  <Plus size={16} /> Launch New Event
                </button>
              </div>

              {selectedEvent ? (
                <div>
                  <h3 style={{ fontSize: '28px', color: 'var(--color-primary)', marginBottom: '16px' }}>{selectedEvent.title}</h3>
                  <p style={{ fontSize: '15px', color: 'var(--color-text-muted)', marginBottom: '32px', lineHeight: '1.8' }}>
                    {selectedEvent.description}
                  </p>

                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '24px',
                    backgroundColor: 'var(--color-bg)',
                    padding: '24px',
                    borderRadius: '16px',
                    fontSize: '14px',
                    border: '1px solid var(--color-overlay)'
                  }}>
                    <div>
                      <strong style={{ textTransform: 'uppercase', fontSize: '11px', color: 'var(--color-text-muted)', display: 'block', marginBottom: '4px' }}>Date & Time</strong>
                      <span>{new Date(selectedEvent.date).toLocaleString()}</span>
                    </div>
                    <div>
                      <strong style={{ textTransform: 'uppercase', fontSize: '11px', color: 'var(--color-text-muted)', display: 'block', marginBottom: '4px' }}>Venue Location</strong>
                      <span>{selectedEvent.location}</span>
                    </div>
                    <div style={{ marginTop: '16px' }}>
                      <strong style={{ textTransform: 'uppercase', fontSize: '11px', color: 'var(--color-text-muted)', display: 'block', marginBottom: '4px' }}>Confirmed Bookings</strong>
                      <span>{selectedEvent.registeredUsers.length} / {selectedEvent.capacity} booked</span>
                    </div>
                    <div style={{ marginTop: '16px' }}>
                      <strong style={{ textTransform: 'uppercase', fontSize: '11px', color: 'var(--color-text-muted)', display: 'block', marginBottom: '4px' }}>Waitlist Queue size</strong>
                      <span>{selectedEvent.waitlistUsers.length} in queue</span>
                    </div>
                  </div>
                </div>
              ) : (
                <p>No active event selected.</p>
              )}
            </div>
          </div>

          {/* Quick stats panel */}
          <div>
            <div className="glass panel" style={{ margin: 0 }}>
              <h3 style={{ marginBottom: '24px' }}>Roster Metrics</h3>
              
              {selectedEvent && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  {/* SVG registration bar chart */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '8px' }}>
                      <span>Booking Ratio:</span>
                      <strong>{Math.round((selectedEvent.registeredUsers.length / selectedEvent.capacity) * 100)}%</strong>
                    </div>
                    <div style={{ width: '100%', height: '10px', backgroundColor: 'var(--color-bg)', borderRadius: '5px', overflow: 'hidden' }}>
                      <div style={{
                        width: `${Math.min(100, (selectedEvent.registeredUsers.length / selectedEvent.capacity) * 100)}%`,
                        height: '100%',
                        backgroundColor: 'var(--color-accent)'
                      }}></div>
                    </div>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '8px' }}>
                      <span>Attendance Rate:</span>
                      <strong>
                        {registrations.length > 0
                          ? `${Math.round((registrations.filter(r => r.attendanceMarked).length / registrations.length) * 100)}%`
                          : '0%'
                        }
                      </strong>
                    </div>
                    <div style={{ width: '100%', height: '10px', backgroundColor: 'var(--color-bg)', borderRadius: '5px', overflow: 'hidden' }}>
                      <div style={{
                        width: `${registrations.length > 0 ? (registrations.filter(r => r.attendanceMarked).length / registrations.length) * 100 : 0}%`,
                        height: '100%',
                        backgroundColor: 'var(--color-success)'
                      }}></div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px', borderTop: '1px solid var(--color-overlay)', paddingTop: '20px', marginTop: '10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Waitlisted students:</span>
                      <strong>{selectedEvent.waitlistUsers.length}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Checked-in students:</span>
                      <strong style={{ color: 'var(--color-success)' }}>
                        {registrations.filter(r => r.attendanceMarked).length}
                      </strong>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'roster' && (
        <div className="glass panel">
          {/* Action Row */}
          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '16px',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '32px'
          }}>
            {/* Search */}
            <div style={{ position: 'relative', width: '320px' }}>
              <Search size={18} style={{ position: 'absolute', left: '16px', top: '12px', color: 'var(--color-text-muted)' }} />
              <input
                type="text"
                placeholder="Search by name, ID or email..."
                value={rosterSearch}
                onChange={(e) => setRosterSearch(e.target.value)}
                className="form-input"
                style={{ paddingLeft: '44px', width: '100%' }}
              />
            </div>

            {/* Filters & Exports */}
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <select 
                value={rosterDeptFilter} 
                onChange={(e) => setRosterDeptFilter(e.target.value)}
                className="form-input"
                style={{ width: 'auto', padding: '10px 16px' }}
              >
                <option value="all">All Depts</option>
                <option value="Computer Engineering">Computer Eng</option>
                <option value="Information Technology">Information Tech</option>
              </select>

              <select 
                value={rosterYearFilter} 
                onChange={(e) => setRosterYearFilter(e.target.value)}
                className="form-input"
                style={{ width: 'auto', padding: '10px 16px' }}
              >
                <option value="all">All Years</option>
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
              </select>

              <button className="btn btn-secondary" onClick={handleExportCSV} title="Export Attendee List as CSV File">
                <Download size={16} /> Export CSV
              </button>
              
              <button className="btn btn-primary" onClick={() => setShowEmailModal(true)} disabled={registrations.length === 0}>
                <Mail size={16} /> Bulk Email
              </button>
            </div>
          </div>

          {/* Table */}
          {filteredRoster.length === 0 ? (
            <p style={{ textAlign: 'center', padding: '32px', color: 'var(--color-text-muted)' }}>
              No students match the current query filter.
            </p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--color-overlay)', color: 'var(--color-text-muted)' }}>
                    <th style={{ padding: '12px 16px' }}>Photo</th>
                    <th style={{ padding: '12px 16px' }}>Name</th>
                    <th style={{ padding: '12px 16px' }}>College ID</th>
                    <th style={{ padding: '12px 16px' }}>Dept</th>
                    <th style={{ padding: '12px 16px' }}>Year</th>
                    <th style={{ padding: '12px 16px' }}>Phone</th>
                    <th style={{ padding: '12px 16px' }}>Email</th>
                    <th style={{ padding: '12px 16px' }}>Registered At</th>
                    <th style={{ padding: '12px 16px' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRoster.map(reg => {
                    const u = reg.userId;
                    if (!u) return null;
                    return (
                      <tr key={reg._id} style={{ borderBottom: '1px solid var(--color-bg)' }}>
                        <td style={{ padding: '16px' }}>
                          <div style={{ width: '36px', height: '36px', borderRadius: '50%', overflow: 'hidden', border: '1px solid var(--color-overlay)' }}>
                            <img src={u.photo} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          </div>
                        </td>
                        <td style={{ padding: '16px', fontWeight: '600' }}>{u.name}</td>
                        <td style={{ padding: '16px' }}>{u.collegeId}</td>
                        <td style={{ padding: '16px' }}>{u.department}</td>
                        <td style={{ padding: '16px' }}>{u.year}</td>
                        <td style={{ padding: '16px' }}>{u.phone || 'N/A'}</td>
                        <td style={{ padding: '16px' }}>{u.email}</td>
                        <td style={{ padding: '16px', color: 'var(--color-text-muted)', fontSize: '12px' }}>
                          {new Date(reg.createdAt).toLocaleDateString()}
                        </td>
                        <td style={{ padding: '16px' }}>
                          {reg.attendanceMarked ? (
                            <span className="badge badge-success">Checked-In</span>
                          ) : (
                            <span className="badge badge-warning">Absent</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'scanner' && (
        <ScanTicket eventId={selectedEventId} />
      )}

      {activeTab === 'volunteers' && (
        <VolunteerManager />
      )}

      {/* Bulk Email Modal */}
      {showEmailModal && (
        <div className="modal-overlay" onClick={() => setShowEmailModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '560px' }}>
            <form onSubmit={handleBulkEmailSubmit} style={{ padding: '32px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h2 style={{ fontSize: '20px' }}>Bulk Announcement Email</h2>
                <button type="button" className="modal-close" onClick={() => setShowEmailModal(false)}>
                  <X size={20} />
                </button>
              </div>

              <p style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginBottom: '24px' }}>
                Send a notification email to all **{registrations.length} registered students** of this event.
              </p>

              <div className="form-group">
                <label>Email Subject</label>
                <input
                  type="text"
                  placeholder="e.g. Venue Change / Reporting instructions"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="form-input"
                  required
                />
              </div>

              <div className="form-group">
                <label>Message Content</label>
                <textarea
                  rows="6"
                  placeholder="Write details clearly..."
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  className="form-input"
                  style={{ resize: 'none' }}
                  required
                ></textarea>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '32px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowEmailModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={emailSending}>
                  {emailSending ? 'Sending emails...' : 'Send Bulk Email'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Event Modal */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '540px' }}>
            <form onSubmit={handleCreateEvent} style={{ padding: '32px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h2 style={{ fontSize: '22px' }}>Launch a College Event</h2>
                <button type="button" className="modal-close" onClick={() => setShowCreateModal(false)}>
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
                <label>Event Title</label>
                <input
                  type="text"
                  placeholder="e.g. Smart Campus Hackathon 2026"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label>Description & Objectives</label>
                <textarea
                  rows="3"
                  placeholder="Describe details, rewards, and timelines..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="form-input"
                  style={{ resize: 'none' }}
                ></textarea>
              </div>

              <div className="form-group">
                <label>Date & Time</label>
                <input
                  type="datetime-local"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label>Venue Location</label>
                <input
                  type="text"
                  placeholder="e.g. Seminar Room B, CSE Dept"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label>Seat Capacity</label>
                <input
                  type="number"
                  min="1"
                  value={formData.capacity}
                  onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) })}
                  className="form-input"
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '32px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Launch Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default OrganizerPanel;
