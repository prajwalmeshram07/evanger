import React from 'react';
import { Mail, Phone, Calendar, User, Clipboard, GraduationCap, Building } from 'lucide-react';

const StudentDetailsCard = ({ student }) => {
  if (!student) {
    return (
      <div style={{
        display: 'flex',
        height: '100%',
        minHeight: '280px',
        alignItems: 'center',
        justifyContent: 'center',
        border: '2px dashed var(--color-overlay)',
        borderRadius: '24px',
        color: 'var(--color-text-muted)',
        textAlign: 'center',
        padding: '32px'
      }}>
        <div>
          <Clipboard size={40} style={{ margin: '0 auto 16px', opacity: 0.5 }} />
          <h4 style={{ fontWeight: '700', marginBottom: '8px' }}>Attendee Details Panel</h4>
          <p style={{ fontSize: '13px', lineHeight: '1.5' }}>
            Awaiting ticket scan. Successful swipe profile logs will display here.
          </p>
        </div>
      </div>
    );
  }

  const {
    name,
    photo,
    collegeId,
    department,
    year,
    email,
    phone,
    registrationTime,
    attendanceStatus,
    eventName,
    ticketNumber
  } = student;

  return (
    <div className="glass panel" style={{
      margin: 0,
      borderRadius: '24px',
      overflow: 'hidden',
      border: '1px solid var(--color-overlay)',
      animation: 'scaleIn 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
    }}>
      {/* Profile Header Card */}
      <div style={{
        textAlign: 'center',
        marginBottom: '24px',
        paddingBottom: '20px',
        borderBottom: '1px solid var(--color-overlay)'
      }}>
        {/* Photo avatar */}
        <div style={{
          position: 'relative',
          width: '100px',
          height: '100px',
          borderRadius: '50%',
          overflow: 'hidden',
          margin: '0 auto 16px',
          border: '3px solid var(--color-accent)',
          boxShadow: 'var(--shadow-sm)'
        }}>
          <img 
            src={photo || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'} 
            alt="Scanned Student" 
            style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
          />
        </div>

        <h3 style={{ fontSize: '20px', fontWeight: '700', color: 'var(--color-primary)', marginBottom: '4px' }}>
          {name}
        </h3>
        <span className="badge badge-info" style={{ fontWeight: '700', letterSpacing: '0.5px' }}>
          {collegeId}
        </span>
      </div>

      {/* Grid details */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '13px' }}>
        
        {/* Ticket details */}
        <div style={{
          backgroundColor: 'var(--color-bg)',
          padding: '12px 16px',
          borderRadius: '12px',
          border: '1px solid var(--color-overlay)',
          marginBottom: '8px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
            <span style={{ color: 'var(--color-text-muted)', fontWeight: '600' }}>Event:</span>
            <span style={{ fontWeight: '700', color: 'var(--color-primary)', maxWidth: '180px', textAlign: 'right', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {eventName}
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
            <span style={{ color: 'var(--color-text-muted)', fontWeight: '600' }}>Ticket No:</span>
            <span style={{ fontFamily: 'monospace', fontWeight: '700', color: 'var(--color-accent)' }}>
              {ticketNumber}
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--color-text-muted)', fontWeight: '600' }}>Status:</span>
            <span>
              {attendanceStatus ? (
                <strong style={{ color: 'var(--color-success)' }}>✓ Checked-In</strong>
              ) : (
                <strong style={{ color: 'var(--color-warning)' }}>Absent</strong>
              )}
            </span>
          </div>
        </div>

        {/* Student metadata */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Building size={16} color="var(--color-secondary)" />
          <div>
            <span style={{ color: 'var(--color-text-muted)', display: 'block', fontSize: '11px', textTransform: 'uppercase', fontWeight: '600' }}>Department</span>
            <span style={{ fontWeight: '600' }}>{department}</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <GraduationCap size={16} color="var(--color-secondary)" />
          <div>
            <span style={{ color: 'var(--color-text-muted)', display: 'block', fontSize: '11px', textTransform: 'uppercase', fontWeight: '600' }}>Academic Year</span>
            <span style={{ fontWeight: '600' }}>{year}</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Mail size={16} color="var(--color-secondary)" />
          <div>
            <span style={{ color: 'var(--color-text-muted)', display: 'block', fontSize: '11px', textTransform: 'uppercase', fontWeight: '600' }}>Email Address</span>
            <span style={{ fontWeight: '600', wordBreak: 'break-all' }}>{email}</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Phone size={16} color="var(--color-secondary)" />
          <div>
            <span style={{ color: 'var(--color-text-muted)', display: 'block', fontSize: '11px', textTransform: 'uppercase', fontWeight: '600' }}>Contact Phone</span>
            <span style={{ fontWeight: '600' }}>{phone || 'N/A'}</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Calendar size={16} color="var(--color-secondary)" />
          <div>
            <span style={{ color: 'var(--color-text-muted)', display: 'block', fontSize: '11px', textTransform: 'uppercase', fontWeight: '600' }}>Registration Date</span>
            <span style={{ fontWeight: '600' }}>
              {new Date(registrationTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
            </span>
          </div>
        </div>

      </div>
    </div>
  );
};

export default StudentDetailsCard;
