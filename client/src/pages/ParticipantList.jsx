import React, { useEffect, useState, useMemo } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useParams, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';
import HeroBanner from '../components/HeroBanner';
import EventThumbnail from '../components/EventThumbnail';
import {
  IconParticipants,
  IconCheckCircle,
  IconClock,
  IconCalendar,
  IconMapPin,
  IconSearch,
  IconDownload,
} from '../components/Icons';

const PAGE_SIZE = 10;

const ParticipantList = () => {
  const { eventId } = useParams();
  const { token, user } = useSelector((state) => state.auth);

  const [eventInfo, setEventInfo] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedIds, setSelectedIds] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [viewParticipant, setViewParticipant] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);

  useEffect(() => {
    const fetchParticipants = async () => {
      try {
        const authToken = token || localStorage.getItem('eventflow_token');
        const config = { headers: { Authorization: `Bearer ${authToken}` } };

        const [eventRes, regRes, teamRes] = await Promise.all([
          axios.get(`http://localhost:5000/api/events/${eventId}`).catch(() => ({ data: { data: null } })),
          axios.get(`http://localhost:5000/api/registrations/event/${eventId}`, config),
          axios.get(`http://localhost:5000/api/teams/event/${eventId}`, config),
        ]);

        setEventInfo(eventRes.data.data);
        setParticipants(regRes.data.data || []);
        setTeams(teamRes.data.data || []);
      } catch (err) {
        console.error(err);
        setErrorMsg(err.response?.data?.message || err.message || 'Failed to load participants');
      }
      setLoading(false);
    };
    fetchParticipants();
  }, [eventId, token]);

  const filteredParticipants = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return participants.filter((p) => {
      const nameMatch = (p.student?.name || '').toLowerCase().includes(q);
      const ticketMatch = (p.ticketNumber || '').toLowerCase().includes(q);
      const teamMatch = (p.teamName || '').toLowerCase().includes(q);
      const statusMatch = filterStatus === 'all' || p.registrationStatus === filterStatus;
      return (!q || nameMatch || ticketMatch || teamMatch) && statusMatch;
    });
  }, [participants, searchTerm, filterStatus]);

  const filteredTeams = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return teams.filter((t) => {
      if (!q) return true;
      return (
        (t.teamName || '').toLowerCase().includes(q) ||
        (t.leader?.name || '').toLowerCase().includes(q)
      );
    });
  }, [teams, searchTerm]);

  const registeredCount = useMemo(
    () => participants.filter((p) => p.registrationStatus === 'registered').length,
    [participants]
  );
  const waitlistedCount = useMemo(
    () => participants.filter((p) => p.registrationStatus === 'waitlisted').length,
    [participants]
  );

  const activeListLength =
    filterStatus === 'teams' ? filteredTeams.length : filteredParticipants.length;
  const totalPages = Math.max(1, Math.ceil(activeListLength / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const pagedParticipants = filteredParticipants.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );
  const pagedTeams = filteredTeams.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterStatus, searchTerm]);

  const toggleSelectAll = () => {
    if (selectedIds.length === pagedParticipants.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(pagedParticipants.map((p) => p._id));
    }
  };

  const toggleSelectRow = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const exportCSV = () => {
    const rows = [
      ['Ticket Number', 'Name', 'Email', 'Participation Type', 'Team Name', 'Status'],
      ...(selectedIds.length > 0
        ? participants.filter((p) => selectedIds.includes(p._id))
        : participants
      ).map((p) => [
        p.ticketNumber || '',
        `"${(p.student?.name || '').replace(/"/g, '""')}"`,
        p.student?.email || '',
        p.participationType || '',
        `"${(p.teamName || 'N/A').replace(/"/g, '""')}"`,
        p.registrationStatus || '',
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `participants_${eventInfo?.title || eventId}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardLayout>
      <div className="max-w-[1380px] mx-auto">
        <HeroBanner
          icon={<IconParticipants className="w-6 h-6" />}
          titlePrefix="Participant"
          titleHighlight="Management"
          subtitle="View and manage all registered attendees for this event."
        />

        {/* Event Info + 4 Real KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 mb-6">
          {/* Event Card */}
          <div className="sm:col-span-2 xl:col-span-1 bg-white rounded-2xl border border-[#ebe9e1] p-4 shadow-[0_2px_10px_rgba(11,33,19,0.03)] flex items-center gap-3.5">
            <EventThumbnail event={eventInfo} className="w-16 h-14 rounded-xl" />
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-[#111c14] truncate">
                {eventInfo?.title || 'Event'}
              </p>
              {eventInfo?.date && (
                <p className="text-[11px] text-[#68756b] flex items-center gap-1 mt-1">
                  <IconCalendar className="w-3 h-3 text-[#47a426]" />
                  {new Date(eventInfo.date).toLocaleDateString()}
                </p>
              )}
              {eventInfo?.venue && (
                <p className="text-[11px] text-[#68756b] flex items-center gap-1 mt-0.5 truncate">
                  <IconMapPin className="w-3 h-3 text-[#47a426]" />
                  {eventInfo.venue}
                </p>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#ebe9e1] p-4 shadow-[0_2px_10px_rgba(11,33,19,0.03)] flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#edf6df] text-[#2c5c19] flex items-center justify-center shrink-0">
              <IconParticipants className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-[#111c14] leading-none">{participants.length}</p>
              <p className="text-xs font-medium text-[#68756b] mt-1">Total Participants</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#ebe9e1] p-4 shadow-[0_2px_10px_rgba(11,33,19,0.03)] flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#edf6df] text-[#2c5c19] flex items-center justify-center shrink-0">
              <IconCheckCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-[#111c14] leading-none">{registeredCount}</p>
              <p className="text-xs font-medium text-[#68756b] mt-1">Registered</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#ebe9e1] p-4 shadow-[0_2px_10px_rgba(11,33,19,0.03)] flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#edf6df] text-[#2c5c19] flex items-center justify-center shrink-0">
              <IconParticipants className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-[#111c14] leading-none">{teams.length}</p>
              <p className="text-xs font-medium text-[#68756b] mt-1">Teams</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#ebe9e1] p-4 shadow-[0_2px_10px_rgba(11,33,19,0.03)] flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <IconClock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-[#111c14] leading-none">{waitlistedCount}</p>
              <p className="text-xs font-medium text-[#68756b] mt-1">Waitlisted</p>
            </div>
          </div>
        </div>

        {/* Table Card */}
        <div className="bg-white border border-[#ebe9e1] rounded-2xl shadow-[0_2px_12px_rgba(11,33,19,0.04)] overflow-visible flex flex-col">
          {/* Search + Filter Pills + Export CSV */}
          <div className="p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-[#f0eee6]">
            <div className="relative flex-1 max-w-md">
              <IconSearch className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search by name or ticket number..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-[#faf9f5] border border-[#e5e3da] rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium text-[#111c14] placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#a8e86b]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { key: 'all', label: `All (${participants.length})` },
                { key: 'registered', label: `Registered (${registeredCount})` },
                { key: 'teams', label: `Teams (${teams.length})` },
                { key: 'waitlisted', label: `Waitlisted (${waitlistedCount})` },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilterStatus(tab.key)}
                  className={`px-3.5 py-2 rounded-full text-xs font-bold transition-all ${
                    filterStatus === tab.key
                      ? 'bg-[#0b2113] text-white shadow-sm'
                      : 'bg-[#f5f4ef] text-[#4b594e] hover:bg-[#eae8df]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}

              <button
                type="button"
                onClick={exportCSV}
                disabled={participants.length === 0}
                className="ml-1 flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#e5e3da] hover:bg-[#f7f6f1] text-xs font-bold text-[#111c14] shadow-sm disabled:opacity-50 transition-colors"
              >
                <IconDownload className="w-3.5 h-3.5 text-[#286313]" />
                <span>{selectedIds.length > 0 ? `Export (${selectedIds.length})` : 'Export CSV'}</span>
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="flex-1 overflow-x-auto">
            {filterStatus === 'teams' ? (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f9f8f4] border-b border-[#efede6] text-[10.5px] font-extrabold uppercase tracking-wider text-[#6f7b72]">
                    <th className="py-3.5 px-6">Team Name</th>
                    <th className="py-3.5 px-6">Leader</th>
                    <th className="py-3.5 px-6">Size</th>
                    <th className="py-3.5 px-6">Deadline</th>
                    <th className="py-3.5 px-6">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f2f0e9] text-sm">
                  {pagedTeams.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="py-12 text-center text-gray-500 text-xs">
                        No teams found.
                      </td>
                    </tr>
                  ) : (
                    pagedTeams.map((t) => (
                      <tr key={t._id} className="hover:bg-[#faf9f5] transition-colors">
                        <td className="py-4 px-6 font-bold text-[#111c14]">{t.teamName}</td>
                        <td className="py-4 px-6 text-xs text-[#59655c]">{t.leader?.name || '-'}</td>
                        <td className="py-4 px-6 text-xs font-bold text-[#111c14]">{t.teamSize}</td>
                        <td className="py-4 px-6 text-xs text-[#59655c]">
                          {t.status === 'pending'
                            ? new Date(t.approvalDeadline).toLocaleString()
                            : '-'}
                        </td>
                        <td className="py-4 px-6">
                          <span
                            className={`text-[10.5px] font-extrabold px-2.5 py-1 rounded-full uppercase ${
                              t.status === 'confirmed'
                                ? 'bg-[#e6f5d5] text-[#286313]'
                                : t.status === 'expired'
                                ? 'bg-red-50 text-red-600'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {t.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f9f8f4] border-b border-[#efede6] text-[10.5px] font-extrabold uppercase tracking-wider text-[#6f7b72]">
                    <th className="py-3.5 px-5 w-10">
                      <input
                        type="checkbox"
                        checked={
                          pagedParticipants.length > 0 &&
                          selectedIds.length === pagedParticipants.length
                        }
                        onChange={toggleSelectAll}
                        className="rounded border-gray-300 text-[#286313] focus:ring-[#a8e86b]"
                      />
                    </th>
                    <th className="py-3.5 px-4">Ticket Number</th>
                    <th className="py-3.5 px-4">Name</th>
                    <th className="py-3.5 px-4">Type</th>
                    <th className="py-3.5 px-4">Team</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-6 text-right">Actions</th>
                  </tr>
                </thead>

                {loading ? (
                  <tbody>
                    <tr>
                      <td colSpan="7" className="py-12 text-center text-gray-500 text-xs">
                        Loading participants...
                      </td>
                    </tr>
                  </tbody>
                ) : errorMsg ? (
                  <tbody>
                    <tr>
                      <td colSpan="7" className="py-12 text-center text-red-500 font-bold text-xs">
                        Error: {errorMsg}
                      </td>
                    </tr>
                  </tbody>
                ) : pagedParticipants.length === 0 ? (
                  <tbody>
                    <tr>
                      <td colSpan="7" className="py-12 text-center text-gray-500 text-xs">
                        {participants.length === 0
                          ? 'No registrations yet.'
                          : 'No participants match your search.'}
                      </td>
                    </tr>
                  </tbody>
                ) : (
                  <tbody className="divide-y divide-[#f2f0e9] text-sm">
                    {pagedParticipants.map((p) => {
                      const name = p.student?.name || 'Student';
                      return (
                        <tr key={p._id} className="hover:bg-[#faf9f5] transition-colors">
                          <td className="py-3.5 px-5">
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(p._id)}
                              onChange={() => toggleSelectRow(p._id)}
                              className="rounded border-gray-300 text-[#286313] focus:ring-[#a8e86b]"
                            />
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#47544a]">
                            {p.ticketNumber || 'PENDING'}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-[#12311d] text-white font-bold text-xs flex items-center justify-center shrink-0">
                                {name.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <p className="font-bold text-xs text-[#111c14]">{name}</p>
                                <p className="text-[11px] text-[#78837a]">{p.student?.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f5f4ef] text-[11px] font-bold text-[#3c4a3f] capitalize">
                              {p.participationType === 'team' ? '👥' : '👤'} {p.participationType}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-xs font-medium text-[#59655c]">
                            {p.teamName || '-'}
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-flex items-center gap-1 text-[10.5px] font-extrabold px-2.5 py-1 rounded-full uppercase ${
                                p.registrationStatus === 'registered'
                                  ? 'bg-[#e6f5d5] text-[#286313]'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {p.registrationStatus === 'registered' ? '✓ ' : ''}
                              {p.registrationStatus}
                            </span>
                          </td>
                          <td className="py-3.5 px-6">
                            <div className="flex items-center justify-end gap-2 relative">
                              <button
                                type="button"
                                onClick={() => setViewParticipant(p)}
                                className="px-3 py-1.5 rounded-lg border border-[#e5e3da] bg-white hover:bg-[#f7f6f1] text-xs font-bold text-[#111c14] flex items-center gap-1.5 transition-colors"
                              >
                                <span>👁</span> View
                              </button>
                              <div className="relative">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setOpenMenuId(openMenuId === p._id ? null : p._id)
                                  }
                                  className="w-8 h-8 rounded-lg border border-[#e5e3da] bg-white hover:bg-[#0b2113] hover:text-white text-xs font-bold flex items-center justify-center transition-colors"
                                >
                                  •••
                                </button>
                                {openMenuId === p._id && (
                                  <div className="absolute right-0 mt-1.5 w-44 bg-white rounded-xl border border-[#e5e3da] shadow-xl py-1.5 z-30 text-left">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        setViewParticipant(p);
                                      }}
                                      className="w-full text-left px-3.5 py-2 text-xs font-semibold text-[#111c14] hover:bg-[#f7f6f1]"
                                    >
                                      View Full Details
                                    </button>
                                    {p.ticketNumber && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          navigator.clipboard?.writeText(p.ticketNumber);
                                          setOpenMenuId(null);
                                        }}
                                        className="w-full text-left px-3.5 py-2 text-xs font-semibold text-[#111c14] hover:bg-[#f7f6f1]"
                                      >
                                        Copy Ticket Number
                                      </button>
                                    )}
                                    <Link
                                      to={`/events/${eventId}/scanner`}
                                      onClick={() => setOpenMenuId(null)}
                                      className="block px-3.5 py-2 text-xs font-semibold text-[#286313] hover:bg-[#f1f8e9]"
                                    >
                                      Open QR Scanner
                                    </Link>
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                )}
              </table>
            )}
          </div>

          {/* Pagination Footer */}
          {!loading && activeListLength > 0 && (
            <div className="bg-[#faf9f5] border-t border-[#efede6] px-6 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-[#647066]">
              <span>
                Showing {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, activeListLength)} of {activeListLength} results
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="w-8 h-8 rounded-lg border border-[#e5e3da] bg-white hover:bg-[#f7f6f1] disabled:opacity-40 font-bold"
                >
                  ‹
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setCurrentPage(page)}
                    className={`w-8 h-8 rounded-lg font-bold text-xs ${
                      page === safePage
                        ? 'bg-[#0b2113] text-white'
                        : 'border border-[#e5e3da] bg-white hover:bg-[#f7f6f1] text-[#111c14]'
                    }`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={safePage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="w-8 h-8 rounded-lg border border-[#e5e3da] bg-white hover:bg-[#f7f6f1] disabled:opacity-40 font-bold"
                >
                  ›
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Participant Details Modal */}
      {viewParticipant && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#ebe9e1] max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-extrabold text-[#111c14]">
                  {viewParticipant.student?.name}
                </h3>
                <p className="text-xs text-[#6c776e]">{viewParticipant.student?.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setViewParticipant(null)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-xs"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs mb-4">
              <div className="bg-[#f7f6f1] rounded-xl p-3">
                <p className="text-[10px] font-bold uppercase text-gray-400">Ticket Number</p>
                <p className="font-mono font-bold text-[#111c14] mt-0.5">
                  {viewParticipant.ticketNumber || 'N/A'}
                </p>
              </div>
              <div className="bg-[#f7f6f1] rounded-xl p-3">
                <p className="text-[10px] font-bold uppercase text-gray-400">Type</p>
                <p className="font-bold text-[#111c14] capitalize mt-0.5">
                  {viewParticipant.participationType}
                </p>
              </div>
              {viewParticipant.enrollmentNumber && (
                <div className="bg-[#f7f6f1] rounded-xl p-3">
                  <p className="text-[10px] font-bold uppercase text-gray-400">Enrollment</p>
                  <p className="font-bold text-[#111c14] mt-0.5">
                    {viewParticipant.enrollmentNumber}
                  </p>
                </div>
              )}
              {viewParticipant.branch && (
                <div className="bg-[#f7f6f1] rounded-xl p-3">
                  <p className="text-[10px] font-bold uppercase text-gray-400">Branch</p>
                  <p className="font-bold text-[#111c14] mt-0.5">{viewParticipant.branch}</p>
                </div>
              )}
            </div>

            {viewParticipant.participationType === 'team' && viewParticipant.teamMembers?.length > 0 && (
              <div className="bg-[#f7f8f3] border border-[#e5ebd9] rounded-xl p-3.5 mb-4">
                <p className="text-[10.5px] font-extrabold uppercase text-[#286313] mb-2">
                  Team: {viewParticipant.teamName} ({viewParticipant.teamSize})
                </p>
                <ul className="space-y-1 text-xs text-[#2a3b2e]">
                  {viewParticipant.teamMembers.map((m, i) => (
                    <li key={i}>
                      • {m.name} {m.rollNumber ? `(${m.rollNumber})` : ''}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {viewParticipant.qrCode && (
              <div className="text-center mb-4">
                <img
                  src={viewParticipant.qrCode}
                  alt="Participant QR"
                  className="w-32 h-32 mx-auto rounded-xl border border-[#ebe9e1] p-1.5"
                />
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setViewParticipant(null)}
                className="px-5 py-2 rounded-xl bg-[#0b2113] text-white text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default ParticipantList;
