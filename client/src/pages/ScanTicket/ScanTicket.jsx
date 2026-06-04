import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import QRScanner from '../../components/QRScanner/QRScanner';
import StudentDetailsCard from '../../components/StudentDetailsCard/StudentDetailsCard';
import AttendanceStatus from '../../components/AttendanceStatus/AttendanceStatus';
import ScanResultModal from '../../components/ScanResultModal/ScanResultModal';
import { scanTicket, getAttendanceStats } from '../../services/attendanceService';
import { useAttendanceSocket } from '../../sockets/attendance.socket';
import { QrCode, Sparkles, Clock, Calendar } from 'lucide-react';

const ScanTicket = ({ eventId }) => {
  const { token } = useAuth();
  
  const [stats, setStats] = useState({
    totalCheckedIn: 0,
    totalRegistered: 0,
    attendanceRate: 0,
    liveParticipantList: []
  });
  
  const [scanStatus, setScanStatus] = useState('idle'); // 'idle', 'scanning', 'success', 'duplicate', 'invalid_ticket', 'event_mismatch'
  const [scannedStudent, setScannedStudent] = useState(null);
  const [scanResult, setScanResult] = useState(null);
  const [loading, setLoading] = useState(true);

  // 1. Fetch initial statistics
  const fetchStats = useCallback(async () => {
    if (!eventId || !token) return;
    try {
      const data = await getAttendanceStats(eventId, token);
      if (data.success) {
        setStats(data.stats);
      }
    } catch (err) {
      console.error('Failed to load check-in stats:', err);
    } finally {
      setLoading(false);
    }
  }, [eventId, token]);

  useEffect(() => {
    setLoading(true);
    fetchStats();
  }, [eventId, fetchStats]);

  // 2. Real-time WebSocket updates listener
  const handleSocketStatsUpdate = useCallback((data) => {
    setStats((prevStats) => ({
      ...prevStats,
      totalCheckedIn: data.totalCheckedIn,
      totalRegistered: data.totalRegistered,
      attendanceRate: data.attendanceRate,
      // Prepend last scanned user to the live list
      liveParticipantList: [
        {
          name: data.lastScannedUser.name,
          collegeId: data.lastScannedUser.collegeId,
          photo: data.lastScannedUser.photo,
          checkedInAt: data.lastScannedUser.scannedAt
        },
        ...prevStats.liveParticipantList.slice(0, 4) // Keep top 5
      ]
    }));
  }, []);

  useAttendanceSocket(eventId, handleSocketStatsUpdate);

  // 3. Scan success handler (triggered by QRScanner)
  const handleScanSuccess = async (decodedText) => {
    // Avoid double trigger if modal is open or processing
    if (scanStatus === 'scanning' || scanResult) return;
    
    setScanStatus('scanning');
    
    try {
      const response = await scanTicket(eventId, decodedText, token);
      
      if (response.success) {
        setScanStatus('success');
        setScannedStudent(response.studentDetails);
        setScanResult(response);
        // Refresh full metrics list
        fetchStats();
      } else {
        setScanStatus(response.status || 'invalid_ticket');
        setScanResult(response);
        if (response.studentDetails) {
          setScannedStudent(response.studentDetails);
        }
      }
    } catch (err) {
      setScanStatus('invalid_ticket');
      setScanResult({
        success: false,
        status: 'invalid_ticket',
        message: 'Network error or invalid QR payload'
      });
    }
  };

  // 4. Scan error handler (silent throttle)
  const handleScanError = (err) => {
    // html5-qrcode scans continuously, we can ignore common frame read failures
  };

  // 5. Close results modal
  const handleCloseModal = () => {
    setScanResult(null);
    setScanStatus('idle');
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', height: '200px', alignItems: 'center', justifyContent: 'center' }}>
        <h3 style={{ color: 'var(--color-primary)', fontFamily: 'var(--font-headings)' }}>
          Loading gate scanner portal...
        </h3>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '40px', alignItems: 'start' }}>
      
      {/* Left Column: Camera Viewfinder */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        
        {/* Scanner Viewfinder Card */}
        <div className="glass panel" style={{ margin: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              backgroundColor: 'rgba(94, 113, 83, 0.1)',
              color: 'var(--color-accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <QrCode size={22} />
            </div>
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: '800', margin: 0 }}>Live Camera Scanner</h2>
              <p style={{ fontSize: '11px', color: 'var(--color-text-muted)', margin: 0 }}>
                Align the attendee's ticket QR inside the scanner frame
              </p>
            </div>
          </div>

          <QRScanner onScanSuccess={handleScanSuccess} onScanError={handleScanError} />
        </div>

        {/* Live checked in feed */}
        <div className="glass panel" style={{ margin: 0 }}>
          <h3 style={{ fontSize: '15px', fontWeight: '800', marginBottom: '16px' }}>Live Check-In Activity</h3>
          {stats.liveParticipantList && stats.liveParticipantList.length === 0 ? (
            <p style={{ fontStyle: 'italic', fontSize: '13px', color: 'var(--color-text-muted)', textAlign: 'center', padding: '16px 0' }}>
              No check-ins recorded yet for this event.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {stats.liveParticipantList.slice(0, 3).map((participant, index) => (
                <div key={index} style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px',
                  borderRadius: '12px',
                  backgroundColor: 'var(--color-bg)',
                  border: '1px solid var(--color-overlay)',
                  animation: 'fadeIn 0.3s ease-in-out'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', overflow: 'hidden' }}>
                      <img src={participant.photo} alt="Student avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                    <div>
                      <h4 style={{ fontSize: '13px', fontWeight: '700', margin: 0 }}>{participant.name}</h4>
                      <span style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>{participant.collegeId}</span>
                    </div>
                  </div>
                  <span style={{ fontSize: '11px', color: 'var(--color-success)', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Clock size={12} /> {new Date(participant.checkedInAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* Right Column: Live stats and Student Card */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        
        {/* Real-time stats card */}
        <div className="glass panel" style={{ margin: 0 }}>
          <h3 style={{ fontSize: '15px', fontWeight: '800', marginBottom: '16px' }}>Event Check-In Metrics</h3>
          <AttendanceStatus stats={stats} status={scanStatus} />
        </div>

        {/* Profile Card */}
        <StudentDetailsCard student={scannedStudent} />
      </div>

      {/* Result feedback Modal */}
      {scanResult && (
        <ScanResultModal result={scanResult} onClose={handleCloseModal} />
      )}

    </div>
  );
};

export default ScanTicket;
