import React, { useState, useEffect, useRef } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';

const QRScanner = () => {
  const { eventId } = useParams();
  const { token } = useSelector(state => state.auth);
  const [scanResult, setScanResult] = useState(null);
  const [error, setError] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const scannerRef = useRef(null);

  useEffect(() => {
    scannerRef.current = new Html5Qrcode("reader");
    
    return () => {
      if (scannerRef.current) {
        try {
          scannerRef.current.stop().catch(e => { /* ignore async */ });
        } catch (err) {
          /* ignore sync */
        }
      }
    };
  }, []);

  const startCamera = async () => {
    try {
      await scannerRef.current.start(
        { facingMode: "environment" },
        { 
          fps: 20, 
          formatsToSupport: [ Html5QrcodeSupportedFormats.QR_CODE ] 
        },
        onScanSuccess,
        onScanFailure
      );
      setIsScanning(true);
    } catch (err) {
      console.error("Failed to start camera", err);
      alert("Failed to start camera. Please ensure camera permissions are granted.");
    }
  };

  const stopCamera = async () => {
    try {
      if (scannerRef.current) {
        await scannerRef.current.stop();
      }
    } catch (err) {
      console.error("Failed to stop camera", err);
    } finally {
      setIsScanning(false);
    }
  };

  const onScanSuccess = async (decodedText) => {
    // Pause scanning by stopping
    stopCamera();
    setError('');
    
    try {
      const config = { headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` } };
      const res = await axios.post('http://localhost:5000/api/attendance/scan', {
        qrData: decodedText,
        eventId: eventId
      }, config);
      
      setScanResult({
        success: true,
        data: res.data.data
      });
    } catch (err) {
      setScanResult({
        success: false,
        message: err.response?.data?.message || err.message,
        scannedAt: err.response?.data?.scannedAt
      });
    }
  };

  const onScanFailure = (error) => {
    // handle scan failure, usually better to ignore and keep scanning.
  };

  const resumeScanning = () => {
    setScanResult(null);
    setError('');
    startCamera();
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto py-8">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2 text-brand-dark">Event Scanner</h1>
            <p className="text-gray-500">Scan QR tickets to mark attendance.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white border border-gray-200 rounded-3xl p-8 shadow-sm flex flex-col">
            <div className="w-full rounded-2xl overflow-hidden border-2 border-dashed border-gray-300 min-h-[300px] flex items-center justify-center bg-gray-50 mb-6 relative">
              {!isScanning && <p className="text-gray-400 absolute z-10">Camera is off</p>}
              <div id="reader" className="w-full h-full"></div>
            </div>
            
            <div className="flex gap-4 mt-auto">
              {!isScanning ? (
                <button onClick={startCamera} className="flex-1 bg-brand-dark text-white px-4 py-3 rounded-xl font-bold hover:bg-opacity-90 transition-colors">
                  📷 Start Camera
                </button>
              ) : (
                <button onClick={stopCamera} className="flex-1 bg-red-500 text-white px-4 py-3 rounded-xl font-bold hover:bg-red-600 transition-colors">
                  ⏹ Stop Camera
                </button>
              )}
            </div>
            <p className="text-xs text-center text-gray-400 mt-4">Point the camera at the attendee's QR ticket.</p>
          </div>

          <div>
            {scanResult ? (
              <div className={`bg-white border ${scanResult.success ? 'border-green-200' : 'border-red-200'} rounded-3xl p-8 shadow-sm`}>
                {scanResult.success ? (
                  <>
                    <div className="text-center mb-6">
                      <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl">✓</div>
                      <h2 className="text-2xl font-bold text-brand-dark">Access Granted</h2>
                      <p className="text-green-600 font-bold">Attendance Marked</p>
                    </div>

                    <div className="bg-[#f4f3f0] p-6 rounded-2xl border border-gray-200 space-y-4">
                      <div className="flex items-center space-x-4 mb-4 pb-4 border-b border-gray-200">
                        <div className="w-16 h-16 bg-gray-300 rounded-full flex-shrink-0 flex items-center justify-center overflow-hidden">
                          {/* Placeholder Photo */}
                          <img src={`https://ui-avatars.com/api/?name=${scanResult.data.registration.student.name}&background=2C362B&color=fff`} alt="Student" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Student</p>
                          <p className="font-bold text-brand-dark text-lg">{scanResult.data.registration.student.name}</p>
                          <p className="text-sm text-gray-500">{scanResult.data.registration.student.email}</p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">College ID</p>
                          <p className="font-bold text-gray-700">Not Provided</p>
                        </div>
                        <div>
                          <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Department</p>
                          <p className="font-bold text-gray-700">Computer Science</p>
                        </div>
                        <div>
                          <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Year</p>
                          <p className="font-bold text-gray-700">3rd Year</p>
                        </div>
                        <div>
                          <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Phone</p>
                          <p className="font-bold text-gray-700">+91 9876543210</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 border-t border-gray-200 pt-4 mt-4">
                        <div>
                          <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Ticket Number</p>
                          <p className="font-mono text-sm font-bold text-gray-700">{scanResult.data.registration.ticketNumber}</p>
                        </div>
                        <div>
                          <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Registration Time</p>
                          <p className="text-sm font-bold text-gray-700">{new Date(scanResult.data.registration.createdAt).toLocaleString()}</p>
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-center">
                    <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl">✕</div>
                    <h2 className="text-2xl font-bold text-brand-dark mb-2">Access Denied</h2>
                    <p className="text-red-600 font-bold mb-4">{scanResult.message}</p>
                    {scanResult.scannedAt && (
                      <p className="text-sm text-gray-500 bg-gray-50 p-4 rounded-xl border border-gray-200">
                        This ticket was already scanned at:<br/>
                        <strong className="text-gray-700">{new Date(scanResult.scannedAt).toLocaleString()}</strong>
                      </p>
                    )}
                  </div>
                )}

                <button onClick={resumeScanning} className="w-full mt-8 bg-brand-dark text-white px-6 py-3 rounded-xl text-sm font-bold shadow-md hover:bg-opacity-90">
                  Scan Next Ticket
                </button>
              </div>
            ) : (
              <div className="bg-[#f4f3f0] border border-dashed border-gray-300 rounded-3xl p-8 flex flex-col items-center justify-center h-full text-center min-h-[300px]">
                <span className="text-4xl mb-4">📱</span>
                <h3 className="text-lg font-bold text-brand-dark mb-2">Waiting for scan...</h3>
                <p className="text-gray-500 text-sm">Student details will appear here once a valid ticket is scanned.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default QRScanner;
