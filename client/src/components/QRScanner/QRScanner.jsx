import React, { useState, useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, VideoOff, SwitchCamera, Zap, ZapOff, RefreshCw } from 'lucide-react';

const QRScanner = ({ onScanSuccess, onScanError }) => {
  const [cameras, setCameras] = useState([]);
  const [selectedCameraId, setSelectedCameraId] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [hasTorch, setHasTorch] = useState(false);
  const [torchActive, setTorchActive] = useState(false);
  const [initError, setInitError] = useState('');
  
  const scannerRef = useRef(null);
  const scannerContainerId = 'qr-viewfinder-element';

  // 1. Fetch available cameras on mount
  useEffect(() => {
    Html5Qrcode.getCameras()
      .then((devices) => {
        if (devices && devices.length > 0) {
          setCameras(devices);
          // Auto select rear camera if available on mobile, otherwise select first one
          const rearCam = devices.find(d => d.label.toLowerCase().includes('back') || d.label.toLowerCase().includes('rear'));
          setSelectedCameraId(rearCam ? rearCam.id : devices[0].id);
        } else {
          setInitError('No camera devices found on this device.');
        }
      })
      .catch((err) => {
        console.error('Error fetching cameras:', err);
        setInitError('Camera access permission is required to scan tickets.');
      });

    // Cleanup: Make sure scanner is stopped on unmount
    return () => {
      stopScanner();
    };
  }, []);

  // 2. Start Scanner
  const startScanner = async () => {
    if (isScanning || !selectedCameraId) return;
    setInitError('');
    setTorchActive(false);
    setHasTorch(false);

    try {
      const html5Qrcode = new Html5Qrcode(scannerContainerId);
      scannerRef.current = html5Qrcode;

      await html5Qrcode.start(
        selectedCameraId,
        {
          fps: 15,
          qrbox: (width, height) => {
            // Responsive box sizing
            const size = Math.min(width, height) * 0.7;
            return { width: size, height: size };
          },
          aspectRatio: 1.0
        },
        (decodedText) => {
          onScanSuccess(decodedText);
        },
        (scanError) => {
          if (onScanError) onScanError(scanError);
        }
      );

      setIsScanning(true);

      // Check for torch capability (Flashlight)
      setTimeout(() => {
        try {
          if (scannerRef.current) {
            const track = scannerRef.current.getRunningTrack();
            const capabilities = track.getCapabilities();
            setHasTorch('torch' in capabilities);
          }
        } catch (e) {
          console.warn('Torch detection not supported by device constraints:', e);
        }
      }, 800);

    } catch (err) {
      console.error('Failed to start scanner:', err);
      setInitError('Could not initialize camera feed. Make sure no other apps are using it.');
    }
  };

  // 3. Stop Scanner
  const stopScanner = async () => {
    if (!scannerRef.current) return;
    
    try {
      if (scannerRef.current.isScanning) {
        await scannerRef.current.stop();
      }
      scannerRef.current = null;
      setIsScanning(false);
      setHasTorch(false);
      setTorchActive(false);
    } catch (err) {
      console.error('Error stopping scanner:', err);
    }
  };

  // 4. Toggle Flashlight
  const toggleTorch = async () => {
    if (!scannerRef.current || !hasTorch) return;
    
    try {
      const nextTorchState = !torchActive;
      const track = scannerRef.current.getRunningTrack();
      await track.applyConstraints({
        advanced: [{ torch: nextTorchState }]
      });
      setTorchActive(nextTorchState);
    } catch (err) {
      console.error('Flashlight toggle failed:', err);
    }
  };

  // 5. Switch front/rear camera
  const toggleCamera = () => {
    if (cameras.length <= 1) return;
    
    const currentIndex = cameras.findIndex(c => c.id === selectedCameraId);
    const nextIndex = (currentIndex + 1) % cameras.length;
    const nextCameraId = cameras[nextIndex].id;
    
    setSelectedCameraId(nextCameraId);
    
    // If currently scanning, restart scanner with new camera
    if (isScanning) {
      stopScanner().then(() => {
        // Yield execution briefly to let canvas clear
        setTimeout(() => {
          startScanner();
        }, 150);
      });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* Viewfinder Lens Area */}
      <div style={{
        position: 'relative',
        width: '100%',
        paddingTop: '100%', // 1:1 Aspect ratio box
        borderRadius: '24px',
        backgroundColor: '#000000',
        overflow: 'hidden',
        border: '3px solid var(--color-primary)',
        boxShadow: 'var(--shadow-md)',
      }}>
        {/* html5-qrcode element mount */}
        <div 
          id={scannerContainerId} 
          style={{ 
            position: 'absolute', 
            top: 0, 
            left: 0, 
            width: '100%', 
            height: '100%', 
            objectFit: 'cover' 
          }}
        />

        {/* Viewfinder Target Lens Guidelines overlay */}
        {!isScanning && (
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'rgba(255, 255, 255, 0.6)',
            backgroundColor: 'rgba(0,0,0,0.5)',
            zIndex: 2,
            textAlign: 'center',
            padding: '24px'
          }}>
            <VideoOff size={48} style={{ marginBottom: '16px', opacity: 0.8 }} />
            <h4 style={{ color: '#FFFFFF', fontWeight: '700', marginBottom: '8px' }}>Camera Viewfinder Standby</h4>
            <p style={{ fontSize: '12px', lineHeight: '1.5' }}>
              Click "Start Camera" to initialize the check-in camera portal.
            </p>
          </div>
        )}

        {/* Start camera indicator / scan guide lines */}
        {isScanning && (
          <div className="scanner-laser" style={{
            position: 'absolute',
            top: '15%',
            left: '15%',
            right: '15%',
            bottom: '15%',
            border: '2px dashed var(--color-success)',
            borderRadius: '16px',
            pointerEvents: 'none',
            zIndex: 2,
            boxShadow: '0 0 0 4000px rgba(0,0,0,0.3)' // Dim outer margins
          }}>
            {/* Animated Laser beam */}
            <div style={{
              position: 'absolute',
              top: '50%',
              left: 0,
              width: '100%',
              height: '3px',
              backgroundColor: 'var(--color-success)',
              boxShadow: '0 0 8px var(--color-success)',
              animation: 'scanLaser 2s infinite ease-in-out'
            }} />
          </div>
        )}
      </div>

      {/* Camera Control Buttons */}
      <div className="glass" style={{
        padding: '16px 20px',
        borderRadius: '16px',
        border: '1px solid var(--color-overlay)',
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '12px'
      }}>
        {/* Device Select Dropdown */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '180px' }}>
          <Camera size={18} color="var(--color-secondary)" />
          <select
            value={selectedCameraId}
            onChange={(e) => {
              setSelectedCameraId(e.target.value);
              if (isScanning) {
                stopScanner().then(() => setTimeout(() => startScanner(), 150));
              }
            }}
            className="form-input"
            style={{ padding: '6px 12px', fontSize: '13px', width: '100%' }}
            disabled={cameras.length === 0}
          >
            {cameras.map((c) => (
              <option key={c.id} value={c.id}>{c.label || `Camera ${cameras.indexOf(c) + 1}`}</option>
            ))}
          </select>
        </div>

        {/* Scan Actions */}
        <div style={{ display: 'flex', gap: '8px' }}>
          {/* Toggle camera front/rear */}
          {cameras.length > 1 && (
            <button
              onClick={toggleCamera}
              className="btn btn-secondary"
              title="Switch Front/Rear Lens"
              style={{ padding: '10px' }}
            >
              <SwitchCamera size={16} />
            </button>
          )}

          {/* Toggle torch/flash */}
          {hasTorch && (
            <button
              onClick={toggleTorch}
              className="btn btn-secondary"
              title={torchActive ? 'Turn Off Flashlight' : 'Turn On Flashlight'}
              style={{ padding: '10px', color: torchActive ? 'var(--color-warning)' : 'inherit' }}
            >
              {torchActive ? <ZapOff size={16} /> : <Zap size={16} />}
            </button>
          )}

          {/* Start/Stop scans */}
          {isScanning ? (
            <button onClick={stopScanner} className="btn btn-danger" style={{ fontWeight: '700' }}>
              Stop Camera
            </button>
          ) : (
            <button 
              onClick={startScanner} 
              className="btn btn-primary" 
              style={{ fontWeight: '700' }}
              disabled={cameras.length === 0}
            >
              Start Camera
            </button>
          )}
        </div>
      </div>

      {initError && (
        <div style={{
          backgroundColor: 'rgba(163, 78, 54, 0.1)',
          color: 'var(--color-danger)',
          padding: '12px',
          borderRadius: '8px',
          fontSize: '13px',
          display: 'flex',
          gap: '8px',
          alignItems: 'center'
        }}>
          <span>⚠️ {initError}</span>
        </div>
      )}
    </div>
  );
};

export default QRScanner;
