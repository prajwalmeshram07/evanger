import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { 
  Calendar, 
  MapPin, 
  Users, 
  Clock, 
  AlertCircle, 
  Search, 
  X, 
  CheckCircle,
  HelpCircle
} from 'lucide-react';
import confetti from 'canvas-confetti';

const EventsList = () => {
  const { user, token } = useAuth();
  const socket = useSocket();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null);
  
  // Seat locking state
  const [lockTimeLeft, setLockTimeLeft] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [lockError, setLockError] = useState('');

  // Fetch events
  const fetchEvents = async () => {
    try {
      const response = await fetch('/api/events');
      const data = await response.json();
      if (data.success) {
        setEvents(data.events);
      }
    } catch (err) {
      console.error('Failed to load events:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  // Socket listener for capacity updates
  useEffect(() => {
    if (!socket) return;

    socket.on('capacity_update', (data) => {
      setEvents(prevEvents => prevEvents.map(evt => {
        if (evt._id === data.eventId) {
          return { ...evt, registeredUsers: new Array(data.registeredCount).fill(null) };
        }
        return evt;
      }));

      // Update selected event if it's open
      setSelectedEvent(prevSelected => {
        if (prevSelected && prevSelected._id === data.eventId) {
          return { ...prevSelected, registeredUsers: new Array(data.registeredCount).fill(null) };
        }
        return prevSelected;
      });
    });

    return () => {
      socket.off('capacity_update');
    };
  }, [socket]);

  // Seat Lock Timer countdown
  useEffect(() => {
    if (lockTimeLeft <= 0) {
      if (isLocked) {
        setIsLocked(false);
        setLockError('Your 2-minute seat lock has expired. Please try locking again.');
      }
      return;
    }

    const timer = setTimeout(() => {
      setLockTimeLeft(lockTimeLeft - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [lockTimeLeft, isLocked]);

  const handleLockSeat = async (eventId) => {
    setLockError('');
    try {
      const response = await fetch(`/api/events/${eventId}/lock`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();

      if (data.success) {
        setIsLocked(true);
        // Calculate remaining seconds based on returned expiration
        setLockTimeLeft(120);
      } else {
        setLockError(data.message || 'Could not lock seat.');
      }
    } catch (err) {
      setLockError('Server error. Failed to lock seat.');
    }
  };

  const handleRegister = async (eventId) => {
    try {
      const response = await fetch(`/api/events/${eventId}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();

      if (data.success) {
        // Success celebration
        confetti({
          particleCount: 150,
          spread: 80,
          origin: { y: 0.6 }
        });
        
        setIsLocked(false);
        setLockTimeLeft(0);
        
        // Dynamically update selectedEvent state to display immediate feedback
        setSelectedEvent(prev => {
          if (!prev) return null;
          if (data.waitlist) {
            return {
              ...prev,
              waitlistUsers: [...(prev.waitlistUsers || []), user.id]
            };
          } else {
            return {
              ...prev,
              registeredUsers: [...(prev.registeredUsers || []), user.id]
            };
          }
        });
        
        fetchEvents();
      } else {
        setLockError(data.message || 'Registration failed.');
      }
    } catch (err) {
      setLockError('Server error. Registration failed.');
    }
  };

  const handleCancelRegistration = async (eventId) => {
    if (!window.confirm('Are you sure you want to cancel your registration?')) return;
    
    try {
      const response = await fetch(`/api/events/${eventId}/cancel`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();

      if (data.success) {
        alert(data.message);
        
        // Dynamically update selectedEvent state to clear registration UI
        setSelectedEvent(prev => {
          if (!prev) return null;
          return {
            ...prev,
            registeredUsers: (prev.registeredUsers || []).filter(id => id !== user.id),
            waitlistUsers: (prev.waitlistUsers || []).filter(id => id !== user.id)
          };
        });
        
        fetchEvents();
      } else {
        alert(data.message || 'Cancellation failed.');
      }
    } catch (err) {
      alert('Server error. Failed to cancel registration.');
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // Filters and search logic
  const filteredEvents = events.filter(evt => {
    const matchesSearch = evt.title.toLowerCase().includes(search.toLowerCase()) || 
                          evt.description.toLowerCase().includes(search.toLowerCase()) ||
                          evt.location.toLowerCase().includes(search.toLowerCase());
    
    if (!matchesSearch) return false;
    
    if (filter === 'all') return true;
    if (filter === 'registered') {
      return evt.registeredUsers.includes(user.id) || (evt.waitlistUsers && evt.waitlistUsers.includes(user.id));
    }
    return evt.status === filter;
  });

  return (
    <div style={{ animation: 'fadeIn 0.4s ease-in-out' }}>
      {/* Header */}
      <div className="content-header">
        <div className="header-title">
          <h1>Events Portal</h1>
          <p>Book seats, register for workshops, and view waitlist statuses.</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="glass" style={{
        padding: '20px',
        borderRadius: '16px',
        display: 'flex',
        flexWrap: 'wrap',
        gap: '20px',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '40px',
        border: '1px solid var(--color-overlay)'
      }}>
        {/* Status Tabs */}
        <div style={{ display: 'flex', gap: '8px' }}>
          {['all', 'registered', 'upcoming', 'ongoing', 'completed'].map(status => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: filter === status ? 'var(--color-primary)' : 'transparent',
                color: filter === status ? '#FFFFFF' : 'var(--color-text-muted)',
                fontWeight: '600',
                fontSize: '14px',
                cursor: 'pointer',
                transition: 'all 0.2s',
                textTransform: 'capitalize'
              }}
            >
              {status}
            </button>
          ))}
        </div>

        {/* Search */}
        <div style={{ position: 'relative', width: '320px' }}>
          <Search size={18} style={{ position: 'absolute', left: '16px', top: '12px', color: 'var(--color-text-muted)' }} />
          <input
            type="text"
            placeholder="Search events..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="form-input"
            style={{ paddingLeft: '44px', width: '100%' }}
          />
        </div>
      </div>

      {/* Loading state */}
      {loading ? (
        <div style={{ display: 'flex', minHeight: '50vh', alignItems: 'center', justifyContent: 'center' }}>
          <h2 style={{ fontFamily: 'var(--font-headings)' }}>Fetching College Events...</h2>
        </div>
      ) : filteredEvents.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '64px 0' }}>
          <HelpCircle size={48} color="var(--color-text-muted)" style={{ marginBottom: '16px' }} />
          <h3>No events found</h3>
          <p style={{ color: 'var(--color-text-muted)' }}>Try adjusting your filters or search keywords.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '32px' }}>
          {filteredEvents.map(evt => {
            const slotsLeft = Math.max(0, evt.capacity - evt.registeredUsers.length);
            const isFull = slotsLeft === 0;
            const isRegistered = evt.registeredUsers.includes(user.id);
            const isWaitlist = evt.waitlistUsers.includes(user.id);

            return (
              <div key={evt._id} className="glass hover-scale" style={{
                borderRadius: '20px',
                overflow: 'hidden',
                border: '1px solid var(--color-overlay)',
                backgroundColor: 'var(--color-card)',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: 'var(--shadow-sm)'
              }}>
                {/* Event Cover Glimpse */}
                <div style={{
                  height: '140px',
                  background: evt.status === 'completed'
                    ? 'linear-gradient(135deg, #7F8C8D 0%, #95A5A6 100%)'
                    : 'linear-gradient(135deg, var(--color-primary) 0%, var(--color-secondary) 100%)',
                  padding: '24px',
                  color: '#FFFFFF',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <span className="badge badge-info" style={{ backgroundColor: 'rgba(255,255,255,0.2)', color: '#FFFFFF' }}>
                      {evt.status}
                    </span>
                    {isRegistered && (
                      <span className="badge badge-success" style={{ backgroundColor: 'var(--color-success)', color: '#FFFFFF' }}>
                        Registered
                      </span>
                    )}
                    {isWaitlist && (
                      <span className="badge badge-warning" style={{ backgroundColor: 'var(--color-warning)', color: '#000000' }}>
                        Waitlisted
                      </span>
                    )}
                  </div>
                  
                  <div>
                    <h3 style={{ color: '#FFFFFF', fontSize: '20px', fontWeight: '700', textShadow: '0 2px 4px rgba(0,0,0,0.2)' }}>
                      {evt.title}
                    </h3>
                  </div>
                </div>

                {/* Content */}
                <div style={{ padding: '24px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <p style={{
                    fontSize: '14px',
                    color: 'var(--color-text-muted)',
                    lineHeight: '1.6',
                    marginBottom: '20px',
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    flex: 1
                  }}>
                    {evt.description}
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px', borderTop: '1px solid var(--color-overlay)', paddingTop: '16px', marginBottom: '20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <Calendar size={16} color="var(--color-secondary)" />
                      <span style={{ fontWeight: '500' }}>{new Date(evt.date).toLocaleString()}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <MapPin size={16} color="var(--color-secondary)" />
                      <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{evt.location}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <Users size={16} color="var(--color-secondary)" />
                      <span style={{ fontWeight: '500' }}>
                        {isFull ? 'No Seats Available' : `${slotsLeft} / ${evt.capacity} Seats Free`}
                      </span>
                    </div>
                  </div>

                  <button
                    className="btn btn-primary"
                    onClick={() => {
                      setSelectedEvent(evt);
                      setIsLocked(false);
                      setLockTimeLeft(0);
                      setLockError('');
                    }}
                    style={{ width: '100%', fontWeight: '700' }}
                  >
                    View & Register
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Registration Details Modal */}
      {selectedEvent && (
        <div className="modal-overlay" onClick={() => {
          if (!isLocked) setSelectedEvent(null);
        }}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '640px' }}>
            <div style={{ padding: '32px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
                <h2 style={{ fontSize: '24px', fontWeight: '700' }}>{selectedEvent.title}</h2>
                {!isLocked && (
                  <button className="modal-close" onClick={() => setSelectedEvent(null)}>
                    <X size={24} />
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
                <p style={{ color: 'var(--color-text-muted)', fontSize: '15px', lineHeight: '1.6' }}>
                  {selectedEvent.description}
                </p>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '16px',
                  backgroundColor: 'var(--color-bg)',
                  padding: '16px',
                  borderRadius: '12px',
                  fontSize: '14px'
                }}>
                  <div>
                    <strong>Date & Time:</strong>
                    <p style={{ marginTop: '4px' }}>{new Date(selectedEvent.date).toLocaleString()}</p>
                  </div>
                  <div>
                    <strong>Venue Location:</strong>
                    <p style={{ marginTop: '4px' }}>{selectedEvent.location}</p>
                  </div>
                  <div style={{ marginTop: '10px' }}>
                    <strong>Capacity:</strong>
                    <p style={{ marginTop: '4px' }}>{selectedEvent.capacity} Seats total</p>
                  </div>
                  <div style={{ marginTop: '10px' }}>
                    <strong>Registered users:</strong>
                    <p style={{ marginTop: '4px' }}>{selectedEvent.registeredUsers?.length || 0} confirmed</p>
                  </div>
                </div>

                {/* Show waitlist size */}
                {selectedEvent.waitlistUsers?.length > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-warning)' }}>
                    <AlertCircle size={16} />
                    <span style={{ fontSize: '13px', fontWeight: '600' }}>
                      Currently {selectedEvent.waitlistUsers.length} student(s) in waitlist queue
                    </span>
                  </div>
                )}
              </div>

              {/* Action buttons with countdown timer */}
              <div style={{ borderTop: '1px solid var(--color-overlay)', paddingTop: '24px' }}>
                {lockError && (
                  <div style={{
                    backgroundColor: 'rgba(231, 76, 60, 0.1)',
                    color: 'var(--color-danger)',
                    padding: '12px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    marginBottom: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}>
                    <AlertCircle size={16} />
                    <span>{lockError}</span>
                  </div>
                )}

                {/* If already registered */}
                {selectedEvent.registeredUsers.includes(user.id) ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div style={{
                      backgroundColor: 'var(--color-success-light)',
                      color: 'var(--color-success)',
                      padding: '16px',
                      borderRadius: '12px',
                      fontSize: '14px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      fontWeight: '600'
                    }}>
                      <CheckCircle size={20} />
                      You have a confirmed registration for this event!
                    </div>
                    <button
                      className="btn btn-danger"
                      onClick={() => handleCancelRegistration(selectedEvent._id)}
                      style={{ width: '100%' }}
                    >
                      Cancel Booking
                    </button>
                  </div>
                ) : selectedEvent.waitlistUsers.includes(user.id) ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div style={{
                      backgroundColor: 'var(--color-warning-light)',
                      color: 'var(--color-warning)',
                      padding: '16px',
                      borderRadius: '12px',
                      fontSize: '14px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      fontWeight: '600'
                    }}>
                      <AlertCircle size={20} />
                      You are in the waitlist. You will be auto-promoted when a seat frees up.
                    </div>
                    <button
                      className="btn btn-danger"
                      onClick={() => handleCancelRegistration(selectedEvent._id)}
                      style={{ width: '100%' }}
                    >
                      Cancel Waitlist Spot
                    </button>
                  </div>
                ) : selectedEvent.status === 'completed' ? (
                  <button className="btn btn-secondary" style={{ width: '100%', cursor: 'not-allowed' }} disabled>
                    Event Completed
                  </button>
                ) : (
                  /* Initial Action: Register or Join Waitlist */
                  <div>
                    {selectedEvent.registeredUsers.length >= selectedEvent.capacity ? (
                      /* Waitlist mode directly */
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <p style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginBottom: '8px' }}>
                          This event has reached capacity. Registering now will place you in the waitlist queue.
                        </p>
                        <button
                          className="btn btn-primary"
                          onClick={() => handleRegister(selectedEvent._id)}
                          style={{ width: '100%', background: 'linear-gradient(135deg, var(--color-warning), #C19A6B)', color: '#FFFFFF', boxShadow: 'none' }}
                        >
                          Join Waitlist Queue
                        </button>
                      </div>
                    ) : (
                      /* Direct instant registration */
                      <button
                        className="btn btn-primary"
                        onClick={() => handleRegister(selectedEvent._id)}
                        style={{ width: '100%', padding: '16px', fontSize: '15px' }}
                      >
                        Register for Event
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EventsList;
