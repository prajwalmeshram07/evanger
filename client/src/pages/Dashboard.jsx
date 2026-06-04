import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { 
  Calendar, 
  MapPin, 
  MessageSquare, 
  Trophy, 
  ArrowRight, 
  Activity, 
  Sparkles,
  Users,
  CheckCircle,
  Clock
} from 'lucide-react';

const Dashboard = ({ setCurrentPage }) => {
  const { user, token } = useAuth();
  const socket = useSocket();
  const [events, setEvents] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [myRegistrations, setMyRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch Dashboard data
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch events
        const eventsRes = await fetch('/api/events');
        const eventsData = await eventsRes.json();
        if (eventsData.success) {
          setEvents(eventsData.events);
        }

        // Fetch forum questions
        const questionsRes = await fetch('/api/questions', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const questionsData = await questionsRes.json();
        if (questionsData.success) {
          setQuestions(questionsData.questions.slice(0, 3)); // Top 3
        }

        // Fetch my registrations
        if (user.role === 'student') {
          const regRes = await fetch('/api/registrations/my', {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          const regData = await regRes.json();
          if (regData.success) {
            setMyRegistrations(regData.registrations);
          }
        }

        // Buses fetch removed
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [token, user]);

  // Socket listener for real-time seat capacity updates, bus locations, and attendance scanning
  useEffect(() => {
    if (!socket) return;

    socket.on('capacity_update', (data) => {
      setEvents(prevEvents => prevEvents.map(evt => {
        if (evt._id === data.eventId) {
          return { 
            ...evt, 
            registeredCount: data.registeredCount,
            registeredUsers: new Array(data.registeredCount)
          };
        }
        return evt;
      }));
    });

    socket.on('attendance_update', (data) => {
      setEvents(prevEvents => prevEvents.map(evt => {
        if (evt._id === data.eventId) {
          return {
            ...evt,
            checkedInCount: data.totalCheckedIn,
            registeredCount: data.totalRegistered,
            registeredUsers: new Array(data.totalRegistered)
          };
        }
        return evt;
      }));
    });

    socket.on('attendance_marked', (data) => {
      if (user.role === 'student' && data.userId === user.id) {
        setMyRegistrations(prevRegs => prevRegs.map(reg => {
          if (reg._id === data.registrationId || (reg.eventId && (reg.eventId._id === data.eventId || reg.eventId === data.eventId))) {
            return { ...reg, attendanceMarked: true };
          }
          return reg;
        }));
      }

      setEvents(prevEvents => prevEvents.map(evt => {
        if (evt._id === data.eventId) {
          const currentCheckedIn = (evt.checkedInCount || 0) + (data.attendanceMarked ? 1 : 0);
          return { ...evt, checkedInCount: currentCheckedIn };
        }
        return evt;
      }));
    });

    return () => {
      socket.off('capacity_update');
      socket.off('attendance_update');
      socket.off('attendance_marked');
    };
  }, [socket, user]);

  // Filter events
  const upcomingEvents = events.filter(e => e.status === 'upcoming').slice(0, 4);
  const activeEvents = events.filter(e => e.status === 'ongoing');
  const completedEvents = events.filter(e => e.status === 'completed');

  // Role-based stats calculation
  const isStudent = user.role === 'student';
  const totalUpcoming = events.filter(e => e.status === 'upcoming').length;
  
  const managedEvents = !isStudent
    ? (user.role === 'admin' ? events : events.filter(e => e.organizer && (e.organizer._id === user.id || e.organizer === user.id)))
    : [];

  const totalRegistrations = isStudent 
    ? myRegistrations.length 
    : managedEvents.reduce((acc, curr) => acc + (curr.registeredUsers ? curr.registeredUsers.length : 0), 0);

  const checkedInCount = isStudent
    ? myRegistrations.filter(r => r.attendanceMarked).length
    : managedEvents.reduce((acc, curr) => acc + (curr.checkedInCount || 0), 0);

  const checkInRate = totalRegistrations > 0
    ? Math.round((checkedInCount / totalRegistrations) * 100)
    : 0;

  const waitlistedCount = isStudent
    ? events.filter(e => e.waitlistUsers && e.waitlistUsers.includes(user.id)).length
    : managedEvents.reduce((acc, curr) => acc + (curr.waitlistUsers ? curr.waitlistUsers.length : 0), 0);

  if (loading) {
    return (
      <div style={{ display: 'flex', minHeight: '80vh', alignItems: 'center', justifyContent: 'center' }}>
        <h2 style={{ fontFamily: 'var(--font-headings)', color: 'var(--color-primary)' }}>Loading Dashboard...</h2>
      </div>
    );
  }

  return (
    <div style={{ animation: 'fadeIn 0.5s ease-in-out' }}>
      {/* Header */}
      <div className="content-header">
        <div className="header-title">
          <h1>Welcome back, {user.name.split(' ')[0]} 👋</h1>
          <p>Here is what's happening at your campus today.</p>
        </div>
        <div className="header-actions">
          <span className="badge badge-info" style={{ padding: '8px 16px', fontSize: '12px' }}>
            ID: {user.collegeId}
          </span>
          <span className="badge badge-success" style={{ padding: '8px 16px', fontSize: '12px' }}>
            {user.department} Dept
          </span>
        </div>
      </div>

      {/* Discover Banner */}
      <div style={{
        background: 'linear-gradient(135deg, var(--color-primary) 0%, #1B263B 100%)',
        borderRadius: '24px',
        padding: '40px',
        color: '#FFFFFF',
        position: 'relative',
        overflow: 'hidden',
        marginBottom: '40px',
        boxShadow: 'var(--shadow-lg)'
      }}>
        {/* Glow */}
        <div style={{
          position: 'absolute',
          top: '-50%',
          right: '-10%',
          width: '350px',
          height: '350px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, var(--color-accent) 0%, transparent 70%)',
          opacity: 0.4,
          pointerEvents: 'none'
        }}></div>

        <div style={{ position: 'relative', zIndex: 1, maxWidth: '600px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <Sparkles size={18} color="var(--color-accent)" className="pulse-animation" />
            <span style={{ fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '2px', color: 'var(--color-accent)' }}>
              Evanger Hub
            </span>
          </div>
          <h2 style={{ color: '#FFFFFF', fontSize: '32px', fontWeight: '700', marginBottom: '12px', fontFamily: 'var(--font-headings)' }}>
            Discover and Register for Elite Campus Events
          </h2>
          <p style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '15px', marginBottom: '24px', lineHeight: '1.6' }}>
            Book seats in real-time, connect with coordinators in the Q&A Portal, and generate placement-ready credentials instantly.
          </p>
          <button 
            className="btn btn-primary"
            onClick={() => setCurrentPage('events')}
            style={{ fontWeight: '700' }}
          >
            Explore Events <ArrowRight size={16} />
          </button>
        </div>
      </div>

      {/* Statistics Summary */}
      <div className="grid-stats">
        <div className="stat-card glass hover-scale">
          <div className="stat-icon" style={{ backgroundColor: 'rgba(0, 180, 216, 0.1)', color: 'var(--color-accent)' }}>
            <Calendar size={24} />
          </div>
          <div className="stat-details">
            <h3>{totalUpcoming}</h3>
            <p>Upcoming Events</p>
          </div>
        </div>

        <div className="stat-card glass hover-scale">
          <div className="stat-icon" style={{ backgroundColor: 'rgba(46, 204, 113, 0.1)', color: 'var(--color-success)' }}>
            <CheckCircle size={24} />
          </div>
          <div className="stat-details">
            <h3>{totalRegistrations}</h3>
            <p>{user.role === 'student' ? 'My Bookings' : 'Total Registrations'}</p>
          </div>
        </div>



        {user.role === 'student' && (
          <div className="stat-card glass hover-scale">
            <div className="stat-icon" style={{ backgroundColor: 'rgba(13, 27, 42, 0.1)', color: 'var(--color-primary)' }}>
              <Trophy size={24} />
            </div>
            <div className="stat-details">
              <h3>{checkedInCount}</h3>
              <p>Attended & Certified</p>
            </div>
          </div>
        )}
      </div>

      {/* Main Grid */}
      <div className="dashboard-grid">
        {/* Left Column: Events & Transit */}
        <div>
          {/* Featured Upcoming Events Panel */}
          <div className="panel glass" style={{ marginBottom: '32px' }}>
            <div className="panel-header">
              <h3>Featured Campus Events</h3>
              <button 
                onClick={() => setCurrentPage('events')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--color-accent)',
                  fontWeight: '600',
                  fontSize: '14px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                View All <ArrowRight size={14} />
              </button>
            </div>

            {upcomingEvents.length === 0 ? (
              <p style={{ color: 'var(--color-text-muted)', textAlign: 'center', padding: '24px 0' }}>
                No upcoming events scheduled at this moment. Check back later!
              </p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
                {upcomingEvents.map(evt => {
                  const slotsLeft = Math.max(0, evt.capacity - evt.registeredUsers.length);
                  const isFull = slotsLeft === 0;
                  return (
                    <div key={evt._id} className="glass hover-scale" style={{
                      borderRadius: '16px',
                      overflow: 'hidden',
                      border: '1px solid var(--color-overlay)',
                      backgroundColor: 'var(--color-card)',
                      display: 'flex',
                      flexDirection: 'column',
                      height: '100%'
                    }}>
                      <div style={{
                        height: '8px',
                        background: isFull 
                          ? 'linear-gradient(90deg, var(--color-danger), #FF6B6B)'
                          : 'linear-gradient(90deg, var(--color-accent), #0077B6)'
                      }}></div>
                      <div style={{ padding: '24px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                        <span className="badge badge-info" style={{ marginBottom: '12px', alignSelf: 'flex-start' }}>
                          {isFull ? 'Waitlist Open' : `${slotsLeft} Seats Left`}
                        </span>
                        <h4 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '8px', color: 'var(--color-primary)' }}>
                          {evt.title}
                        </h4>
                        <p style={{
                          color: 'var(--color-text-muted)',
                          fontSize: '13px',
                          marginBottom: '16px',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          flex: 1
                        }}>
                          {evt.description}
                        </p>
                        
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', borderTop: '1px solid var(--color-overlay)', paddingTop: '12px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-text)' }}>
                            <Calendar size={14} color="var(--color-secondary)" />
                            <span>{new Date(evt.date).toLocaleDateString()}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-text)' }}>
                            <MapPin size={14} color="var(--color-secondary)" />
                            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {evt.location}
                            </span>
                          </div>
                        </div>

                        <button 
                          className="btn btn-secondary"
                          onClick={() => setCurrentPage('events')}
                          style={{ width: '100%', marginTop: '16px', fontWeight: '600' }}
                        >
                          Book Ticket
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>


        </div>

        {/* Right Column: Q&A Preview & Analytics Chart */}
        <div>
          {/* Live Ratios SVG Chart */}
          <div className="panel glass" style={{ marginBottom: '32px' }}>
            <h3 style={{ marginBottom: '20px' }}>Attendance Ratios</h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' }}>
              {/* Circular SVG Progress */}
              <div style={{ position: 'relative', width: '160px', height: '160px' }}>
                <svg width="100%" height="100%" viewBox="0 0 40 40" style={{ transform: 'rotate(-90deg)' }}>
                  <circle
                    cx="20"
                    cy="20"
                    r="16"
                    fill="transparent"
                    stroke="var(--color-overlay)"
                    strokeWidth="3.5"
                  />
                  <circle
                    cx="20"
                    cy="20"
                    r="16"
                    fill="transparent"
                    stroke="var(--color-accent)"
                    strokeWidth="3.5"
                    strokeDasharray={`${checkInRate} 100`}
                    style={{ transition: 'stroke-dasharray 1s ease-in-out' }}
                  />
                </svg>
                <div style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  textAlign: 'center'
                }}>
                  <h2 style={{ fontSize: '24px', fontWeight: '700' }}>
                    {totalRegistrations > 0 
                      ? `${checkInRate}%` 
                      : 'N/A'
                    }
                  </h2>
                  <p style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>Check-in Rate</p>
                </div>
              </div>

              <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-text)' }}>
                  <span>{isStudent ? 'Registered Events:' : 'Managed Registrations:'}</span>
                  <span style={{ fontWeight: '600' }}>{totalRegistrations}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-text)' }}>
                  <span>{isStudent ? 'Attended Events:' : 'Total Checked-In:'}</span>
                  <span style={{ fontWeight: '600', color: 'var(--color-success)' }}>{checkedInCount}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-text)' }}>
                  <span>{isStudent ? 'Waitlisted Events:' : 'Queue Waitlist:'}</span>
                  <span style={{ fontWeight: '600', color: 'var(--color-warning)' }}>{waitlistedCount}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Mini Q&A Preview */}
          <div className="panel glass">
            <div className="panel-header">
              <h3>Community Q&A</h3>
              <button 
                onClick={() => setCurrentPage('qa')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--color-accent)',
                  fontWeight: '600',
                  fontSize: '14px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                Go to Forum <ArrowRight size={14} />
              </button>
            </div>

            {questions.length === 0 ? (
              <p style={{ color: 'var(--color-text-muted)', textAlign: 'center', padding: '20px 0' }}>
                No questions asked yet. Be the first to start a thread!
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {questions.map(q => (
                  <div key={q._id} className="glass" style={{
                    borderRadius: '10px',
                    padding: '16px',
                    border: '1px solid var(--color-overlay)',
                    cursor: 'pointer'
                  }} onClick={() => setCurrentPage('qa')}>
                    <h4 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '6px', color: 'var(--color-primary)' }}>
                      {q.title}
                    </h4>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px', color: 'var(--color-text-muted)' }}>
                      <span>By {q.askedBy?.name}</span>
                      <span className="badge badge-info" style={{ fontSize: '9px' }}>
                        {q.answers.length} {q.answers.length === 1 ? 'Answer' : 'Answers'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
