import React from 'react';
import { ShieldAlert, Users, Percent, Info } from 'lucide-react';

const AttendanceStatus = ({ stats, status }) => {
  const { totalCheckedIn = 0, totalRegistered = 0, attendanceRate = 0 } = stats || {};

  // Status mapping to colors and messages
  const getStatusConfig = () => {
    switch (status) {
      case 'idle':
        return {
          bg: 'var(--color-bg)',
          border: 'var(--color-overlay)',
          color: 'var(--color-text)',
          label: 'Scanner Standby',
          desc: 'Awaiting QR ticket scan'
        };
      case 'scanning':
        return {
          bg: 'rgba(94, 113, 83, 0.08)',
          border: 'var(--color-accent)',
          color: 'var(--color-accent)',
          label: 'Processing Ticket',
          desc: 'Reading payload & validating authorization...',
          className: 'pulse-animation'
        };
      case 'success':
        return {
          bg: 'var(--color-success-light)',
          border: 'var(--color-success)',
          color: 'var(--color-success)',
          label: 'Check-In Confirmed',
          desc: 'Student registered successfully'
        };
      case 'duplicate':
        return {
          bg: 'var(--color-warning-light)',
          border: 'var(--color-warning)',
          color: 'var(--color-warning)',
          label: 'Already Checked In',
          desc: 'Duplicate scan detected'
        };
      case 'event_mismatch':
        return {
          bg: 'rgba(163, 78, 54, 0.1)',
          border: 'var(--color-danger)',
          color: 'var(--color-danger)',
          label: 'Incorrect Event',
          desc: 'Ticket belongs to a different event'
        };
      case 'invalid_ticket':
      default:
        return {
          bg: 'rgba(163, 78, 54, 0.1)',
          border: 'var(--color-danger)',
          color: 'var(--color-danger)',
          label: 'Invalid Ticket',
          desc: 'Non-authentic ticket payload'
        };
    }
  };

  const statusConfig = getStatusConfig();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* Top Banner / Event Scan Status */}
      <div style={{
        backgroundColor: statusConfig.bg,
        border: `1px solid ${statusConfig.border}`,
        borderRadius: '16px',
        padding: '16px 20px',
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
        transition: 'all 0.3s ease',
        className: statusConfig.className || ''
      }}>
        <div style={{
          width: '36px',
          height: '36px',
          borderRadius: '50%',
          backgroundColor: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: 'var(--shadow-sm)',
          border: `1px solid ${statusConfig.border}`,
          color: statusConfig.color
        }}>
          {status === 'success' ? '✓' : status === 'idle' ? '•' : status === 'scanning' ? '⌛' : '⚠️'}
        </div>
        <div>
          <h4 style={{ fontWeight: '700', color: 'var(--color-primary)', fontSize: '15px', marginBottom: '2px' }}>
            {statusConfig.label}
          </h4>
          <p style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>{statusConfig.desc}</p>
        </div>
      </div>

      {/* Metrics Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '16px'
      }}>
        {/* Total Checked-In */}
        <div className="glass" style={{
          padding: '16px',
          borderRadius: '16px',
          border: '1px solid var(--color-overlay)',
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '10px',
            backgroundColor: 'rgba(94, 113, 83, 0.1)',
            color: 'var(--color-accent)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Users size={20} />
          </div>
          <div>
            <span style={{ display: 'block', fontSize: '11px', color: 'var(--color-text-muted)', fontWeight: '600', textTransform: 'uppercase' }}>Checked In</span>
            <h4 style={{ fontSize: '18px', fontWeight: '800' }}>
              {totalCheckedIn} <span style={{ fontSize: '13px', fontWeight: '500', color: 'var(--color-text-muted)' }}>/ {totalRegistered}</span>
            </h4>
          </div>
        </div>

        {/* Attendance Rate */}
        <div className="glass" style={{
          padding: '16px',
          borderRadius: '16px',
          border: '1px solid var(--color-overlay)',
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '10px',
            backgroundColor: 'rgba(0, 180, 216, 0.1)',
            color: 'var(--color-accent)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Percent size={20} />
          </div>
          <div>
            <span style={{ display: 'block', fontSize: '11px', color: 'var(--color-text-muted)', fontWeight: '600', textTransform: 'uppercase' }}>Check-In Rate</span>
            <h4 style={{ fontSize: '18px', fontWeight: '800' }}>
              {Math.round(attendanceRate)}%
            </h4>
          </div>
        </div>
      </div>

    </div>
  );
};

export default AttendanceStatus;
