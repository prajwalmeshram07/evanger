import React, { useState, useEffect } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useParams, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';
import HeroBanner from '../components/HeroBanner';
import VolunteerBusTrackingPanel from '../components/transport/VolunteerBusTrackingPanel';
import {
  IconVolunteer,
  IconParticipants,
  IconClock,
  IconQR,
  IconCommunity,
  IconEdit,
  IconLostFound,
} from '../components/Icons';

const VolunteerDashboard = () => {
  const { id } = useParams();
  const { token } = useSelector((state) => state.auth);

  const [event, setEvent] = useState(null);
  const [volunteerInfo, setVolunteerInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalParticipants: 0,
    checkedIn: 0,
    teamSize: 0,
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const authToken = token || localStorage.getItem('eventflow_token');
        const config = { headers: { Authorization: `Bearer ${authToken}` } };

        const [resEvent, resVols, myVolRes, resAttendance] = await Promise.all([
          axios.get(`http://localhost:5000/api/events/${id}`),
          axios.get(`http://localhost:5000/api/volunteers/event/${id}`, config),
          axios.get('http://localhost:5000/api/volunteers/me', config),
          axios
            .get(`http://localhost:5000/api/attendance/event/${id}`, config)
            .catch(() => ({ data: { count: 0 } })),
        ]);

        const eventData = resEvent.data.data;
        const team = resVols.data.data || [];
        const myInfo = (myVolRes.data.data || []).find(
          (v) => v.eventId?._id === id || v.eventId === id
        );

        setEvent(eventData);
        setVolunteerInfo(myInfo || null);

        setStats({
          totalParticipants: eventData?.registeredCount || 0,
          checkedIn: resAttendance.data?.count || 0,
          teamSize: team.length,
        });
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    };
    fetchData();
  }, [id, token]);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="p-12 text-center text-sm text-gray-500 font-bold">
          Loading Volunteer Panel...
        </div>
      </DashboardLayout>
    );
  }

  if (!event || !volunteerInfo) {
    return (
      <DashboardLayout>
        <div className="max-w-lg mx-auto my-12 bg-white rounded-2xl border border-[#ebe9e1] p-8 text-center">
          <h2 className="text-lg font-extrabold text-[#111c14] mb-2">Access Denied or Event Not Found</h2>
          <p className="text-xs text-gray-500 mb-5">
            You are not assigned as a volunteer for this event.
          </p>
          <Link to="/dashboard/student" className="px-5 py-2.5 bg-[#0b2113] text-white rounded-xl text-xs font-bold">
            Back to Home
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const titleWords = (event.title || '').split(' ');
  const titlePrefix = titleWords.slice(0, -1).join(' ') || event.title;
  const titleHighlight = titleWords.length > 1 ? titleWords[titleWords.length - 1] : '';
  const pendingCheckIns = Math.max(0, stats.totalParticipants - stats.checkedIn);

  return (
    <DashboardLayout>
      <div className="max-w-[1380px] mx-auto">
        <HeroBanner
          icon={<IconVolunteer className="w-6 h-6" />}
          titlePrefix={titlePrefix}
          titleHighlight={titleHighlight}
          subtitle={`Deployed as ${volunteerInfo.volunteerRole} on ${
            volunteerInfo.teamName || 'General Team'
          }.`}
          rightContent={
            volunteerInfo.permissions?.canScanQR ? (
              <Link
                to={`/events/${id}/scanner`}
                className="inline-flex items-center gap-2 bg-[#a8e86b] hover:brightness-105 text-[#0b2113] px-5 py-2.5 rounded-xl font-bold text-xs shadow-lg transition-all"
              >
                <IconQR className="w-4 h-4" />
                <span>Scan Attendance</span>
              </Link>
            ) : null
          }
        />

        {/* 3 Real KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-2xl border border-[#ebe9e1] p-5 shadow-[0_2px_10px_rgba(11,33,19,0.03)] flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#edf6df] text-[#2c5c19] flex items-center justify-center shrink-0">
              <IconParticipants className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[11px] font-extrabold text-[#68756b] uppercase tracking-wider">
                Total Participants
              </p>
              <p className="text-3xl font-extrabold text-[#111c14] leading-none mt-1">
                {stats.totalParticipants}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#ebe9e1] p-5 shadow-[0_2px_10px_rgba(11,33,19,0.03)] flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#edf6df] text-[#286313] flex items-center justify-center shrink-0">
              <IconClock className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[11px] font-extrabold text-[#68756b] uppercase tracking-wider">
                Pending Check-Ins
              </p>
              <p className="text-3xl font-extrabold text-[#286313] leading-none mt-1">
                {pendingCheckIns}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#ebe9e1] p-5 shadow-[0_2px_10px_rgba(11,33,19,0.03)] flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#edf6df] text-[#2c5c19] flex items-center justify-center shrink-0">
              <IconVolunteer className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[11px] font-extrabold text-[#68756b] uppercase tracking-wider">
                Volunteer Team
              </p>
              <p className="text-3xl font-extrabold text-[#1d4ed8] leading-none mt-1">
                {stats.teamSize}
              </p>
            </div>
          </div>
        </div>

        {/* Permissions Overview */}
        <div className="bg-white rounded-2xl border border-[#ebe9e1] p-6 shadow-[0_2px_12px_rgba(11,33,19,0.04)] mb-6">
          <h2 className="text-base font-extrabold text-[#111c14] flex items-center gap-2 mb-5">
            <span className="text-[#3e8c22]">🛡</span> Your Permissions Overview
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-[#faf9f5] border border-[#ebe9e1]">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#edf6df] text-[#286313] flex items-center justify-center shrink-0">
                  <IconQR className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-[#111c14]">QR Scanning Access</p>
                  <p className="text-xs text-[#6c776e] mt-0.5">Can mark attendance at the venue.</p>
                </div>
              </div>
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                  volunteerInfo.permissions?.canScanQR
                    ? 'bg-[#d9efc0] text-[#286313]'
                    : 'bg-red-100 text-red-600'
                }`}
              >
                {volunteerInfo.permissions?.canScanQR ? '✓' : '✕'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-[#faf9f5] border border-[#ebe9e1]">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#edf6df] text-[#286313] flex items-center justify-center shrink-0">
                  <IconParticipants className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-[#111c14]">Participant Data Access</p>
                  <p className="text-xs text-[#6c776e] mt-0.5">
                    Can view registered participants and attendance.
                  </p>
                </div>
              </div>
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                  volunteerInfo.permissions?.canViewParticipants
                    ? 'bg-[#d9efc0] text-[#286313]'
                    : 'bg-red-100 text-red-600'
                }`}
              >
                {volunteerInfo.permissions?.canViewParticipants ? '✓' : '✕'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-[#faf9f5] border border-[#ebe9e1]">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#edf6df] text-[#286313] flex items-center justify-center shrink-0">
                  <IconCommunity className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-[#111c14]">Volunteer Chat</p>
                  <p className="text-xs text-[#6c776e] mt-0.5">
                    Can communicate with organizers & team.
                  </p>
                </div>
              </div>
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                  volunteerInfo.permissions?.canAccessVolunteerChat
                    ? 'bg-[#d9efc0] text-[#286313]'
                    : 'bg-red-100 text-red-600'
                }`}
              >
                {volunteerInfo.permissions?.canAccessVolunteerChat ? '✓' : '✕'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-red-50/70 border border-red-100">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                  <IconEdit className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-[#111c14]">Event Modification</p>
                  <p className="text-xs text-[#6c776e] mt-0.5">
                    Cannot edit details, capacity or dates.
                  </p>
                </div>
              </div>
              <span className="w-7 h-7 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-xs font-bold shrink-0">
                ✕
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Quick Actions Bar */}
        <div className="bg-white rounded-2xl border border-[#ebe9e1] p-5 shadow-[0_2px_12px_rgba(11,33,19,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h3 className="text-base font-extrabold text-[#111c14] flex items-center gap-2">
            <span className="text-[#47a426]">⚡</span> Quick Actions
          </h3>
          <div className="flex flex-wrap items-center gap-3">
            {volunteerInfo.permissions?.canScanQR && (
              <Link
                to={`/events/${id}/scanner`}
                className="px-5 py-2.5 rounded-xl bg-[#0b2113] hover:bg-[#143520] text-white text-xs font-bold flex items-center gap-2 transition-colors"
              >
                <IconQR className="w-4 h-4 text-[#a8e86b]" />
                <span>Scan Attendance</span>
              </Link>
            )}
            {volunteerInfo.permissions?.canViewParticipants && (
              <Link
                to={`/events/${id}/participants`}
                className="px-5 py-2.5 rounded-xl border border-[#e5e3da] bg-white hover:bg-[#f7f6f1] text-[#111c14] text-xs font-bold flex items-center gap-2 transition-colors"
              >
                <IconParticipants className="w-4 h-4 text-[#286313]" />
                <span>View Participants</span>
              </Link>
            )}
            <Link
              to="/community"
              className="px-5 py-2.5 rounded-xl border border-[#e5e3da] bg-white hover:bg-[#f7f6f1] text-[#111c14] text-xs font-bold flex items-center gap-2 transition-colors"
            >
              <IconCommunity className="w-4 h-4 text-[#286313]" />
              <span>Open Chat</span>
            </Link>
            <Link
              to="/lost-found"
              className="px-5 py-2.5 rounded-xl border border-[#cde7b0] bg-[#edf6df] hover:bg-[#dff0c8] text-[#1B2820] text-xs font-bold flex items-center gap-2 transition-colors"
            >
              <IconLostFound className="w-4 h-4 text-[#286313]" />
              <span>Lost &amp; Found</span>
            </Link>
          </div>
        </div>

        {/* Dedicated Bus Tracking Section */}
        <div className="mt-6">
          <VolunteerBusTrackingPanel eventId={id} />
        </div>
      </div>
    </DashboardLayout>
  );
};

export default VolunteerDashboard;
