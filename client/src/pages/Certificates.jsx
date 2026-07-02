import React, { useEffect, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useSelector } from 'react-redux';
import axios from 'axios';

const Certificates = () => {
  const { token } = useSelector(state => state.auth);
  const [certs, setCerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCerts = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` } };
        const res = await axios.get('http://localhost:5000/api/certificates/me', config);
        setCerts(res.data.data);
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    };
    fetchCerts();
  }, [token]);

  const handleDownload = (url) => {
    window.open(`http://localhost:5000${url}`, '_blank');
  };

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight mb-2 text-brand-dark">My Certificates</h1>
          <p className="text-gray-500">View and download your official event certificates.</p>
        </div>

        {loading ? (
          <p className="text-gray-500">Loading certificates...</p>
        ) : certs.length === 0 ? (
          <div className="text-center py-16 bg-[#f4f3f0] border border-dashed border-gray-300 rounded-3xl">
            <span className="text-4xl mb-4 block">🎓</span>
            <h2 className="text-xl font-bold text-brand-dark mb-2">No Certificates Yet</h2>
            <p className="text-gray-500 text-sm">Attend an event and have your QR code scanned to earn a certificate.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {certs.map(cert => (
              <div key={cert._id} className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm flex flex-col relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-brand-accent opacity-5 rounded-bl-[100px] -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>
                
                <span className="text-4xl mb-4 block relative z-10">📜</span>
                <h3 className="text-xl font-bold text-brand-dark mb-2 relative z-10">{cert.eventId?.title || 'Unknown Event'}</h3>
                
                <div className="text-sm text-gray-500 mb-6 space-y-1 relative z-10 flex-grow">
                  <p><strong>Verified ID:</strong> <span className="font-mono">{cert.certificateId}</span></p>
                  <p><strong>Issued:</strong> {new Date(cert.createdAt).toLocaleDateString()}</p>
                </div>

                <button 
                  onClick={() => handleDownload(cert.certificateUrl)}
                  className="w-full bg-brand-dark text-white px-4 py-3 rounded-xl text-sm font-bold shadow-md hover:bg-opacity-90 transition-all relative z-10 flex items-center justify-center gap-2"
                >
                  <span>⬇️</span> Download PDF
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Certificates;
