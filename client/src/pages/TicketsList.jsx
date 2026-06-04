import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Ticket, 
  Calendar, 
  MapPin, 
  Download, 
  CalendarPlus, 
  X, 
  AlertCircle, 
  QrCode, 
  Award,
  ArrowRight,
  CheckCircle2
} from 'lucide-react';

const TicketsList = ({ setCurrentPage }) => {
  const { user, token } = useAuth();
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState(null);
  
  // Certificate view state
  const [showCert, setShowCert] = useState(false);
  const [certEvent, setCertEvent] = useState(null);
  const svgRef = useRef(null);

  const fetchTickets = async () => {
    try {
      const response = await fetch('/api/registrations/my', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setRegistrations(data.registrations);
      }
    } catch (err) {
      console.error('Failed to fetch tickets:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const handleCancel = async (eventId) => {
    if (!window.confirm('Are you sure you want to cancel this booking? This will immediately promote someone from the waitlist.')) return;
    
    try {
      const response = await fetch(`/api/events/${eventId}/cancel`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();

      if (data.success) {
        alert('Booking cancelled successfully.');
        setSelectedTicket(null);
        fetchTickets();
      } else {
        alert(data.message || 'Failed to cancel registration.');
      }
    } catch (err) {
      alert('Error contacting server.');
    }
  };

  const handleGoogleCalendarSync = (event) => {
    // Generate simulated Google Calendar URL
    const title = encodeURIComponent(event.title);
    const details = encodeURIComponent(event.description);
    const location = encodeURIComponent(event.location);
    const startDate = new Date(event.date).toISOString().replace(/-|:|\.\d\d\d/g, "");
    const endDate = new Date(new Date(event.date).getTime() + 2 * 60 * 60 * 1000).toISOString().replace(/-|:|\.\d\d\d/g, ""); // 2 hours duration
    
    const googleCalendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${startDate}/${endDate}&details=${details}&location=${location}`;
    
    // Open in new tab
    window.open(googleCalendarUrl, '_blank');
    alert('Event added! Redirecting to Google Calendar...');
  };

  const handleDownloadCalendarInvite = (event) => {
    // Generate standard .ics file
    const icsContent = 
`BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Evanger//Event Hub//EN
BEGIN:VEVENT
UID:${event._id}
DTSTAMP:${new Date().toISOString().replace(/-|:|\.\d\d\d/g, "")}
DTSTART:${new Date(event.date).toISOString().replace(/-|:|\.\d\d\d/g, "")}
DTEND:${new Date(new Date(event.date).getTime() + 2 * 60 * 60 * 1000).toISOString().replace(/-|:|\.\d\d\d/g, "")}
SUMMARY:${event.title}
DESCRIPTION:${event.description.replace(/\n/g, "\\n")}
LOCATION:${event.location}
END:VEVENT
END:VCALENDAR`;

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${event.title.replace(/\s+/g, '_')}_invite.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadCertificate = () => {
    if (!svgRef.current) return;

    // Convert SVG to data URI and download
    const svgData = new XMLSerializer().serializeToString(svgRef.current);
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const svgUrl = URL.createObjectURL(svgBlob);
    const downloadLink = document.createElement('a');
    downloadLink.href = svgUrl;
    downloadLink.download = `Certificate_${certEvent.title.replace(/\s+/g, '_')}.svg`;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', minHeight: '50vh', alignItems: 'center', justifyContent: 'center' }}>
        <h2 style={{ fontFamily: 'var(--font-headings)' }}>Loading your tickets...</h2>
      </div>
    );
  }

  return (
    <div style={{ animation: 'fadeIn 0.4s ease-in-out' }}>
      {/* Header */}
      <div className="content-header">
        <div className="header-title">
          <h1>My Event Tickets</h1>
          <p>Scan QR codes at college venues, sync to calendars, and access certificates.</p>
        </div>
      </div>

      {registrations.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '64px 0' }} className="glass">
          <Ticket size={48} color="var(--color-text-muted)" style={{ marginBottom: '16px' }} />
          <h3>No active tickets</h3>
          <p style={{ color: 'var(--color-text-muted)', marginBottom: '24px' }}>
            You haven't registered for any upcoming events yet.
          </p>
          <button className="btn btn-primary" onClick={() => setCurrentPage('events')}>
            Browse Events Portal
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '32px' }}>
          {registrations.map(reg => {
            const event = reg.eventId;
            if (!event) return null;

            return (
              <div key={reg._id} className="glass hover-scale" style={{
                borderRadius: '24px',
                border: '1px solid var(--color-overlay)',
                backgroundColor: 'var(--color-card)',
                boxShadow: 'var(--shadow-sm)',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column'
              }}>
                {/* Event header info */}
                <div style={{
                  padding: '24px',
                  background: 'linear-gradient(135deg, var(--color-primary) 0%, #1B263B 100%)',
                  color: '#FFFFFF'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span className="badge" style={{ backgroundColor: 'rgba(255, 255, 255, 0.15)', color: '#FFFFFF' }}>
                      {event.status}
                    </span>
                    {reg.attendanceMarked ? (
                      <span className="badge badge-success">Attended</span>
                    ) : (
                      <span className="badge badge-warning">Active Booking</span>
                    )}
                  </div>
                  <h3 style={{ color: '#FFFFFF', fontSize: '18px', fontWeight: '700' }}>{event.title}</h3>
                </div>

                {/* Ticket Details body */}
                <div style={{ padding: '24px', flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Calendar size={14} color="var(--color-secondary)" />
                      <span>{new Date(event.date).toLocaleString()}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <MapPin size={14} color="var(--color-secondary)" />
                      <span>{event.location}</span>
                    </div>
                  </div>

                  {/* QR view toggle trigger */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '1px dashed var(--color-overlay)',
                    borderRadius: '16px',
                    padding: '16px',
                    backgroundColor: 'var(--color-bg)',
                    cursor: 'pointer'
                  }} onClick={() => setSelectedTicket(reg)}>
                    <QrCode size={36} color="var(--color-secondary)" style={{ marginRight: '12px' }} />
                    <div style={{ textAlign: 'left' }}>
                      <strong style={{ fontSize: '13px', display: 'block' }}>View Entry Ticket QR Code</strong>
                      <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>Click to scan at entrance gate</span>
                    </div>
                  </div>

                  {/* Buttons */}
                  <div style={{ display: 'flex', gap: '8px', marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid var(--color-overlay)' }}>
                    <button 
                      className="btn btn-secondary" 
                      onClick={() => handleGoogleCalendarSync(event)}
                      title="Sync with Google Calendar"
                      style={{ flex: 1, padding: '10px' }}
                    >
                      <CalendarPlus size={16} /> Sync
                    </button>
                    
                    <button 
                      className="btn btn-secondary"
                      onClick={() => handleDownloadCalendarInvite(event)}
                      title="Download .ics Invite File"
                      style={{ flex: 1, padding: '10px' }}
                    >
                      <Download size={16} /> ICS
                    </button>
                  </div>

                  {reg.attendanceMarked && (
                    <button
                      className="btn btn-primary"
                      onClick={() => {
                        setCertEvent(event);
                        setShowCert(true);
                      }}
                      style={{
                        width: '100%',
                        background: 'linear-gradient(135deg, #FF9F1C, #FF6B6B)',
                        boxShadow: 'none',
                        fontWeight: '700'
                      }}
                    >
                      <Award size={16} /> Claim Certificate
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Ticket QR Modal */}
      {selectedTicket && (
        <div className="modal-overlay" onClick={() => setSelectedTicket(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '400px', textAlign: 'center' }}>
            <div style={{ padding: '32px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h3 style={{ fontSize: '18px' }}>Gate Pass QR Ticket</h3>
                <button className="modal-close" onClick={() => setSelectedTicket(null)}>
                  <X size={20} />
                </button>
              </div>

              <div style={{
                backgroundColor: '#FFFFFF',
                padding: '24px',
                borderRadius: '16px',
                border: '1px solid var(--color-overlay)',
                display: 'inline-block',
                boxShadow: 'var(--shadow-sm)',
                marginBottom: '20px'
              }}>
                {/* Dynamically build QR server URL using registered token */}
                <img 
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(selectedTicket.qrCode)}`} 
                  alt="Entry Ticket QR"
                  style={{ display: 'block', width: '220px', height: '220px' }}
                />
              </div>

              <h4 style={{ fontWeight: '700', marginBottom: '4px' }}>{selectedTicket.eventId?.title}</h4>
              <p style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: '24px' }}>
                Ticket ID: {selectedTicket._id}
              </p>

              {selectedTicket.attendanceMarked ? (
                <div style={{ color: 'var(--color-success)', fontWeight: '700', fontSize: '14px' }}>
                  ✓ Attended & Swiped
                </div>
              ) : (
                <button 
                  className="btn btn-danger" 
                  onClick={() => handleCancel(selectedTicket.eventId?._id)}
                  style={{ width: '100%' }}
                >
                  Cancel Event Registration
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Automated Certificate Preview Modal */}
      {showCert && certEvent && (
        <div className="modal-overlay" onClick={() => setShowCert(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '720px' }}>
            <div style={{ padding: '32px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3 style={{ fontSize: '20px' }}>Digital Certificate of Attendance</h3>
                <button className="modal-close" onClick={() => setShowCert(false)}>
                  <X size={20} />
                </button>
              </div>

              {/* Certificate Card rendering */}
              <div style={{
                border: '1px solid var(--color-overlay)',
                borderRadius: '16px',
                overflow: 'hidden',
                boxShadow: 'var(--shadow-md)',
                marginBottom: '24px',
                backgroundColor: '#FFFFFF'
              }}>
                <svg
                  ref={svgRef}
                  width="100%"
                  height="100%"
                  viewBox="0 0 800 500"
                  style={{
                    display: 'block',
                    backgroundColor: '#FAF7F2',
                    fontFamily: "'Outfit', sans-serif"
                  }}
                >
                  {/* Decorative Borders */}
                  <rect x="15" y="15" width="770" height="470" fill="none" stroke="#0D1B2A" strokeWidth="3" />
                  <rect x="25" y="25" width="750" height="450" fill="none" stroke="#00B4D8" strokeWidth="1" />
                  
                  {/* Background Corner Decors */}
                  <path d="M 15 60 L 60 15 M 15 80 L 80 15" stroke="#00B4D8" strokeWidth="2" />
                  <path d="M 785 440 L 740 485 M 785 420 L 420 785" stroke="#00B4D8" strokeWidth="2" />

                  {/* Header Title */}
                  <text x="400" y="80" textAnchor="middle" fill="#0D1B2A" fontSize="24" fontWeight="800" letterSpacing="4">
                    EVANGER EVENT HUB
                  </text>
                  <text x="400" y="110" textAnchor="middle" fill="#778DA9" fontSize="12" fontWeight="600" letterSpacing="2">
                    SMART CAMPUS EVENT NETWORK
                  </text>

                  {/* Certificate Statement */}
                  <text x="400" y="180" textAnchor="middle" fill="#415A77" fontSize="16" fontStyle="italic">
                    This is to proudly certify that
                  </text>

                  {/* Student Name */}
                  <text x="400" y="235" textAnchor="middle" fill="#0D1B2A" fontSize="32" fontWeight="800" borderBottom="1px solid">
                    {user.name}
                  </text>
                  <line x1="250" y1="250" x2="550" y2="250" stroke="#0D1B2A" strokeWidth="1" />

                  {/* Event confirmation details */}
                  <text x="400" y="295" textAnchor="middle" fill="#415A77" fontSize="15">
                    has successfully attended the college event
                  </text>
                  <text x="400" y="335" textAnchor="middle" fill="#00B4D8" fontSize="22" fontWeight="700">
                    {certEvent.title}
                  </text>
                  <text x="400" y="370" textAnchor="middle" fill="#778DA9" fontSize="13">
                    Held on {new Date(certEvent.date).toLocaleDateString()} at {certEvent.location}
                  </text>

                  {/* Coordinator Signature Signoffs */}
                  <line x1="150" y1="430" x2="300" y2="430" stroke="#778DA9" strokeWidth="1" />
                  <text x="225" y="448" textAnchor="middle" fill="#415A77" fontSize="11" fontWeight="600">
                    CAMPUS DEAN
                  </text>

                  <line x1="500" y1="430" x2="650" y2="430" stroke="#778DA9" strokeWidth="1" />
                  <text x="575" y="448" textAnchor="middle" fill="#415A77" fontSize="11" fontWeight="600">
                    EVENT COORDINATOR
                  </text>

                  {/* Verification Emblem */}
                  <circle cx="400" cy="425" r="22" fill="#00B4D8" opacity="0.1" />
                  <circle cx="400" cy="425" r="18" fill="none" stroke="#00B4D8" strokeWidth="1" strokeDasharray="4 2" />
                  <text x="400" y="429" textAnchor="middle" fill="#00B4D8" fontSize="10" fontWeight="700">
                    VERIFIED
                  </text>
                </svg>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <button className="btn btn-secondary" onClick={() => setShowCert(false)}>
                  Close Preview
                </button>
                <button className="btn btn-primary" onClick={handleDownloadCertificate}>
                  <Download size={16} /> Download SVG Image
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TicketsList;
