import React, { useEffect, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';

const TeamApproval = () => {
  const { token: inviteToken } = useParams();
  const navigate = useNavigate();
  const { token, user } = useSelector(state => state.auth);

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [approving, setApproving] = useState(false);

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/teams/invitation/${inviteToken}`, {
          headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` }
        });
        setDetails(res.data.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Invalid or expired invitation link.');
      }
      setLoading(false);
    };
    fetchDetails();
  }, [inviteToken, token]);

  const handleApprove = async () => {
    setApproving(true);
    try {
      await axios.post(`http://localhost:5000/api/teams/invitation/${inviteToken}/approve`, {}, {
        headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` }
      });
      alert('Approval successful! You are now a confirmed member of the team.');
      navigate('/my-teams');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to approve invitation.');
      setApproving(false);
    }
  };

  if (loading) return <DashboardLayout><div className="p-8">Loading invitation details...</div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto py-12 px-4">
        {error ? (
          <div className="bg-white rounded-3xl p-10 text-center border border-red-200 shadow-sm">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6 text-4xl">
              ⚠️
            </div>
            <h1 className="text-3xl font-black text-brand-dark mb-4">Cannot Load Invitation</h1>
            <p className="text-gray-500 mb-8">{error}</p>
            <button onClick={() => navigate('/events')} className="bg-brand-dark text-white px-6 py-3 rounded-xl font-bold hover:bg-opacity-90">
              Browse Events
            </button>
          </div>
        ) : (
          <div className="bg-white border border-gray-200 rounded-3xl p-8 md:p-12 shadow-md">
            <div className="text-center mb-8">
              <span className="bg-blue-100 text-blue-800 text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full mb-4 inline-block">
                Team Invitation
              </span>
              <h1 className="text-3xl font-black text-brand-dark mb-2">You're Invited!</h1>
              <p className="text-gray-500">
                <span className="font-bold text-gray-800">{details.leader.name}</span> has invited you to join their team.
              </p>
            </div>

            <div className="bg-gray-50 rounded-2xl p-6 mb-8 border border-gray-100">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Team Name</p>
                  <p className="font-bold text-gray-800">{details.teamName}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Team Size</p>
                  <p className="font-bold text-gray-800">{details.teamSize} Members</p>
                </div>
                <div className="col-span-2 mt-2 pt-4 border-t border-gray-200">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Event</p>
                  <p className="font-black text-lg text-brand-dark">{details.event.title}</p>
                  <p className="text-sm text-gray-500">{new Date(details.event.date).toLocaleDateString()} • {details.event.venue}</p>
                </div>
              </div>
            </div>

            <div className="bg-orange-50 border border-orange-200 rounded-2xl p-5 mb-8 flex items-start gap-4">
              <div className="text-2xl">⏳</div>
              <div>
                <h4 className="font-bold text-orange-800 mb-1">Approval Required</h4>
                <p className="text-sm text-orange-700">
                  You must approve this invitation before <span className="font-bold">{new Date(details.approvalDeadline).toLocaleTimeString()}</span>. 
                  If all members do not approve by this deadline, the entire team registration will be cancelled.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-4">
              <button 
                onClick={handleApprove} 
                disabled={approving}
                className="w-full bg-brand-dark text-white px-6 py-4 rounded-xl font-bold text-lg shadow-md hover:bg-opacity-90 disabled:opacity-50 transition-colors"
              >
                {approving ? 'Processing...' : 'Approve & Join Team'}
              </button>
              <button 
                onClick={() => navigate('/events')} 
                className="w-full bg-white border-2 border-gray-200 text-gray-600 px-6 py-3 rounded-xl font-bold hover:bg-gray-50 transition-colors"
              >
                Decline / Ignore
              </button>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default TeamApproval;
