import React, { useEffect, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { Link } from 'react-router-dom';
import HeroBanner from '../components/HeroBanner';
import EventThumbnail from '../components/EventThumbnail';
import {
  IconParticipants,
  IconCalendar,
  IconCheckCircle,
  IconClock,
} from '../components/Icons';

const MyTeamDashboard = () => {
  const { token, user } = useSelector((state) => state.auth);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [selectedEventModal, setSelectedEventModal] = useState(null);

  useEffect(() => {
    const fetchTeams = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/teams/my-teams', {
          headers: {
            Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}`,
          },
        });
        setTeams(res.data.data || []);
      } catch (err) {
        console.error('Failed to load teams', err);
      }
      setLoading(false);
    };
    fetchTeams();
  }, [token]);

  return (
    <DashboardLayout>
      <div className="max-w-[1380px] mx-auto">
        <HeroBanner
          icon={<IconParticipants className="w-6 h-6" />}
          titlePrefix="My"
          titleHighlight="Teams"
          subtitle="Track your team registrations and pending approvals."
        />

        {loading ? (
          <div className="bg-white rounded-2xl border border-[#ebe9e1] p-12 text-center text-sm text-gray-500">
            Loading teams...
          </div>
        ) : teams.length === 0 ? (
          <div className="bg-white rounded-2xl p-14 text-center border border-dashed border-[#d8d5ca]">
            <h3 className="text-lg font-extrabold text-[#111c14] mb-1">No Teams Found</h3>
            <p className="text-xs text-gray-500 mb-6">
              You are not part of any team registrations yet.
            </p>
            <Link
              to="/events"
              className="inline-block bg-[#0b2113] text-white px-5 py-2.5 rounded-xl text-xs font-bold"
            >
              Browse Events →
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {teams.map((team) => {
              const approvedCount = team.members.filter(
                (m) => m.approvalStatus === 'approved'
              ).length;
              const isLeader =
                team.members.find((m) => m.userId?._id === user?._id)?.role === 'leader';
              const progressPct = Math.min(
                100,
                Math.round((approvedCount / (team.teamSize || 1)) * 100)
              );

              const statusBadge =
                team.status === 'confirmed'
                  ? 'bg-[#e6f5d5] text-[#286313]'
                  : team.status === 'expired'
                  ? 'bg-red-50 text-red-600'
                  : 'bg-amber-50 text-amber-700';

              const barColor =
                team.status === 'confirmed'
                  ? 'bg-gradient-to-r from-[#5db62c] to-[#9be259]'
                  : team.status === 'expired'
                  ? 'bg-red-500'
                  : 'bg-amber-400';

              return (
                <div
                  key={team._id}
                  className="bg-white border border-[#ebe9e1] rounded-2xl shadow-[0_2px_12px_rgba(11,33,19,0.04)] overflow-hidden"
                >
                  {/* Header */}
                  <div className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#f0eee6]">
                    <div className="flex items-center gap-4">
                      <EventThumbnail event={team.event} className="w-16 h-16 rounded-2xl" />
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5 mb-1">
                          <h2 className="text-xl font-extrabold text-[#111c14]">{team.teamName}</h2>
                          <span
                            className={`px-3 py-0.5 text-[10.5px] font-extrabold rounded-full uppercase tracking-wider ${statusBadge}`}
                          >
                            {team.status}
                          </span>
                        </div>
                        <p className="text-xs text-[#59655c] flex items-center gap-1.5">
                          <IconCalendar className="w-3.5 h-3.5 text-[#47a426]" />
                          Event: <strong className="text-[#111c14]">{team.event?.title}</strong>
                        </p>
                        <p className="text-xs text-[#727d74] mt-0.5">
                          Role: <strong className="text-[#111c14]">{isLeader ? 'Leader' : 'Member'}</strong>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setSelectedEventModal(team.event)}
                        className="px-4 py-2 rounded-xl border border-[#e5e3da] bg-white hover:bg-[#f7f6f1] text-xs font-bold text-[#111c14] transition-colors"
                      >
                        👁 View Event
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedTeam(team)}
                        className="px-4 py-2 rounded-xl bg-[#edf6df] hover:bg-[#dff0c8] text-xs font-bold text-[#286313] transition-colors"
                      >
                        👥 Team Details
                      </button>
                    </div>
                  </div>

                  {/* Body: Approval Progress & Members */}
                  <div className="p-6 bg-[#fcfcf9] space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                      <div className="flex items-center gap-3 min-w-[200px]">
                        <div className="w-9 h-9 rounded-xl bg-[#edf6df] text-[#286313] flex items-center justify-center shrink-0">
                          <IconCheckCircle className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-[11px] font-bold text-[#6c776e] uppercase tracking-wider">
                            Approval Progress
                          </p>
                          <p className="text-sm font-extrabold text-[#111c14]">
                            {approvedCount} / {team.teamSize} Approved
                          </p>
                        </div>
                      </div>

                      <div className="flex-1 flex items-center gap-3">
                        <div className="flex-1 h-2.5 bg-[#e9e7de] rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                        <span
                          className={`text-xs font-extrabold px-2.5 py-1 rounded-full ${statusBadge}`}
                        >
                          {progressPct}%
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col lg:flex-row lg:items-start gap-4">
                      <div className="flex items-center gap-2 min-w-[200px] pt-2 text-xs font-bold text-[#111c14]">
                        <IconParticipants className="w-4 h-4 text-[#47a426]" />
                        <span>Team Members ({team.members.length})</span>
                      </div>

                      <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                        {team.members.map((member, idx) => {
                          const approved = member.approvalStatus === 'approved';
                          const rejected = member.approvalStatus === 'rejected';
                          const displayName =
                            member.userId?.name || member.email.split('@')[0];

                          return (
                            <div
                              key={idx}
                              className={`p-4 rounded-xl border transition-all flex items-start gap-3 ${
                                approved
                                  ? 'bg-[#f4f9ec] border-[#cde7b0]'
                                  : 'bg-white border-[#ebe9e1]'
                              }`}
                            >
                              <div className="w-9 h-9 rounded-full bg-[#12311d] text-white font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                                {displayName.charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2 mb-0.5">
                                  <span
                                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${
                                      member.role === 'leader'
                                        ? 'bg-[#dff0c8] text-[#286313]'
                                        : 'bg-gray-100 text-gray-600'
                                    }`}
                                  >
                                    {member.role}
                                  </span>
                                  <span
                                    className={`text-xs font-bold ${
                                      approved
                                        ? 'text-[#286313]'
                                        : rejected
                                        ? 'text-red-500'
                                        : 'text-amber-500'
                                    }`}
                                  >
                                    {approved ? '✓' : rejected ? '✕' : '⏳'}
                                  </span>
                                </div>
                                <p className="text-xs font-extrabold text-[#111c14] truncate">
                                  {displayName}
                                </p>
                                <p className="text-[11px] text-[#6d786f] truncate mb-2">
                                  {member.email}
                                </p>
                                <span
                                  className={`inline-block text-[10px] font-extrabold uppercase px-2 py-0.5 rounded ${
                                    approved
                                      ? 'bg-[#d9efc0] text-[#225810]'
                                      : rejected
                                      ? 'bg-red-50 text-red-600'
                                      : 'bg-amber-50 text-amber-700'
                                  }`}
                                >
                                  {member.approvalStatus}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Team Details Modal */}
      {selectedTeam && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#ebe9e1] max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold text-[#111c14]">{selectedTeam.teamName}</h3>
              <button
                type="button"
                onClick={() => setSelectedTeam(null)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-xs"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="bg-[#f7f6f1] rounded-xl p-3">
                <p className="text-[10px] font-bold uppercase text-gray-400">Event</p>
                <p className="font-bold text-[#111c14] mt-0.5">{selectedTeam.event?.title}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[#f7f6f1] rounded-xl p-3">
                  <p className="text-[10px] font-bold uppercase text-gray-400">Status</p>
                  <p className="font-bold text-[#111c14] uppercase mt-0.5">{selectedTeam.status}</p>
                </div>
                <div className="bg-[#f7f6f1] rounded-xl p-3">
                  <p className="text-[10px] font-bold uppercase text-gray-400">Team Size</p>
                  <p className="font-bold text-[#111c14] mt-0.5">{selectedTeam.teamSize} Members</p>
                </div>
              </div>
              <div className="bg-[#f7f6f1] rounded-xl p-3">
                <p className="text-[10px] font-bold uppercase text-gray-400 flex items-center gap-1">
                  <IconClock className="w-3 h-3" /> Approval Deadline
                </p>
                <p className="font-bold text-[#111c14] mt-0.5">
                  {new Date(selectedTeam.approvalDeadline).toLocaleString()}
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Link
                to="/my-registrations"
                className="px-4 py-2 rounded-xl bg-[#edf6df] text-[#286313] text-xs font-bold"
              >
                My Registrations
              </Link>
              <button
                type="button"
                onClick={() => setSelectedTeam(null)}
                className="px-4 py-2 rounded-xl bg-[#0b2113] text-white text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Event Info Modal */}
      {selectedEventModal && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#ebe9e1] max-w-md w-full overflow-hidden shadow-2xl">
            <div className="relative h-36 bg-[#0b2113]">
              <EventThumbnail event={selectedEventModal} className="w-full h-full rounded-none" />
              <button
                type="button"
                onClick={() => setSelectedEventModal(null)}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/50 text-white flex items-center justify-center text-xs"
              >
                ✕
              </button>
            </div>
            <div className="p-6">
              <h3 className="text-lg font-extrabold text-[#111c14] mb-1">
                {selectedEventModal.title}
              </h3>
              <p className="text-xs text-[#59655c] mb-4">
                {selectedEventModal.date
                  ? new Date(selectedEventModal.date).toLocaleDateString()
                  : ''}{' '}
                • {selectedEventModal.venue}
              </p>
              <div className="flex justify-end gap-2">
                <Link
                  to={`/events/${selectedEventModal._id}/forum`}
                  className="px-4 py-2 rounded-xl bg-[#f7f6f1] text-[#111c14] text-xs font-bold"
                >
                  Q&A Forum
                </Link>
                <Link
                  to="/events"
                  className="px-4 py-2 rounded-xl bg-[#0b2113] text-white text-xs font-bold"
                >
                  All Events →
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default MyTeamDashboard;
