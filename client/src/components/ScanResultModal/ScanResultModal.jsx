import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { X, CheckCircle, AlertTriangle, AlertOctagon, Mail, Phone, Calendar, User, ShieldAlert } from 'lucide-react';

const ScanResultModal = ({ result, onClose }) => {
  if (!result) return null;

  const { status, message, studentDetails, checkedInAt, scannedBy } = result;

  // Trigger celebration on success scan
  useEffect(() => {
    if (status === 'success') {
      confetti({
        particleCount: 120,
        spread: 70,
        origin: { y: 0.6 }
      });
    }
  }, [status]);

  // Modal styles mapping
  const getModalConfig = () => {
    switch (status) {
      case 'success':
        return {
          icon: <CheckCircle size={44} color="var(--color-success)" />,
          title: 'Check-In Success',
          titleColor: 'var(--color-success)',
          bannerBg: 'var(--color-success-light)'
        };
      case 'duplicate':
        return {
          icon: <AlertTriangle size={44} color="var(--color-warning)" />,
          title: 'Already Checked In',
          titleColor: 'var(--color-warning)',
          bannerBg: 'var(--color-warning-light)'
        };
      case 'event_mismatch':
        return {
          icon: <ShieldAlert size={44} color="var(--color-danger)" />,
          title: 'Incorrect Event',
          titleColor: 'var(--color-danger)',
          bannerBg: 'rgba(163, 78, 54, 0.1)'
        };
      case 'invalid_ticket':
      default:
        return {
          icon: <AlertOctagon size={44} color="var(--color-danger)" />,
          title: 'Invalid Ticket',
          titleColor: 'var(--color-danger)',
          bannerBg: 'rgba(163, 78, 54, 0.1)'
        };
    }
  };

  const config = getModalConfig();

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div 
        className="modal-content" 
        onClick={(e) => e.stopPropagation()} 
        style={{ 
          maxWidth: '540px', 
          overflow: 'hidden', 
          borderRadius: '24px',
          border: '1px solid var(--color-overlay)' 
        }}
      >
        {/* Banner header indicator */}
        <div style={{
          backgroundColor: config.bannerBg,
          padding: '24px 32px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid var(--color-overlay)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            {config.icon}
            <div>
              <h2 style={{ fontSize: '20px', fontWeight: '800', color: config.titleColor, margin: 0 }}>
                {config.title}
              </h2>
              <p style={{ fontSize: '12px', color: 'var(--color-text-muted)', margin: 0, marginTop: '2px' }}>
                {message}
              </p>
            </div>
          </div>
          <button className="modal-close" onClick={onClose} style={{ top: 0, right: 0, position: 'relative' }}>
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ padding: '32px' }}>
          
          {/* Detailed Info for Duplicate scan */}
          {status === 'duplicate' && (
            <div style={{
              backgroundColor: 'var(--color-bg)',
              padding: '16px',
              borderRadius: '16px',
              border: '1.5px dashed var(--color-warning)',
              fontSize: '13px',
              marginBottom: '24px',
              color: 'var(--color-primary)'
            }}>
              <h4 style={{ fontWeight: '700', marginBottom: '8px', color: 'var(--color-warning)' }}>Checked-In Record:</h4>
              <p style={{ margin: '4px 0' }}>
                <strong>Organizer:</strong> {scannedBy || 'System/Seeded'}
              </p>
              <p style={{ margin: '0' }}>
                <strong>Timestamp:</strong> {checkedInAt ? new Date(checkedInAt).toLocaleString() : 'N/A'}
              </p>
            </div>
          )}

          {/* Student Profile details */}
          {studentDetails ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              
              {/* Photo & Basic details */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                <div style={{
                  width: '80px',
                  height: '80px',
                  borderRadius: '50%',
                  overflow: 'hidden',
                  border: '2.5px solid var(--color-accent)',
                  flexShrink: 0
                }}>
                  <img 
                    src={studentDetails.photo || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'} 
                    alt="Attendee avatar" 
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                  />
                </div>
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--color-primary)', marginBottom: '4px' }}>
                    {studentDetails.name}
                  </h3>
                  <span className="badge badge-info" style={{ display: 'inline-block' }}>
                    {studentDetails.collegeId}
                  </span>
                </div>
              </div>

              {/* Specific event metadata */}
              <div style={{
                backgroundColor: 'var(--color-bg)',
                padding: '16px',
                borderRadius: '16px',
                border: '1px solid var(--color-overlay)',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '12px',
                fontSize: '13px'
              }}>
                <div>
                  <span style={{ display: 'block', fontSize: '10px', color: 'var(--color-text-muted)', fontWeight: '600', textTransform: 'uppercase' }}>Department</span>
                  <span style={{ fontWeight: '600' }}>{studentDetails.department}</span>
                </div>
                <div>
                  <span style={{ display: 'block', fontSize: '10px', color: 'var(--color-text-muted)', fontWeight: '600', textTransform: 'uppercase' }}>Academic Year</span>
                  <span style={{ fontWeight: '600' }}>{studentDetails.year}</span>
                </div>
                <div style={{ marginTop: '4px' }}>
                  <span style={{ display: 'block', fontSize: '10px', color: 'var(--color-text-muted)', fontWeight: '600', textTransform: 'uppercase' }}>Ticket ID</span>
                  <span style={{ fontFamily: 'monospace', fontWeight: '600', color: 'var(--color-accent)' }}>{studentDetails.ticketNumber}</span>
                </div>
                <div style={{ marginTop: '4px' }}>
                  <span style={{ display: 'block', fontSize: '10px', color: 'var(--color-text-muted)', fontWeight: '600', textTransform: 'uppercase' }}>Registration</span>
                  <span style={{ fontWeight: '600' }}>
                    {new Date(studentDetails.registrationTime).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* Contacts */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', borderTop: '1px solid var(--color-overlay)', paddingTop: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Mail size={14} color="var(--color-secondary)" />
                  <span>{studentDetails.email}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Phone size={14} color="var(--color-secondary)" />
                  <span>{studentDetails.phone || 'N/A'}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-danger)' }}>
                  <ShieldAlert size={14} />
                  <span>Emergency: {studentDetails.emergencyContact || 'N/A'}</span>
                </div>
              </div>

            </div>
          ) : (
            <div style={{
              textAlign: 'center',
              padding: '24px 0',
              color: 'var(--color-text-muted)'
            }}>
              <p style={{ fontSize: '14px', lineHeight: '1.5' }}>
                Unable to retrieve student profile. The ticket format might be corrupt or registered for an external system.
              </p>
            </div>
          )}

          {/* Action Close */}
          <button 
            className="btn btn-primary" 
            onClick={onClose}
            style={{ width: '100%', marginTop: '32px', fontWeight: '700', padding: '14px' }}
          >
            Scan Next Ticket
          </button>
        </div>
      </div>
    </div>
  );
};

export default ScanResultModal;
