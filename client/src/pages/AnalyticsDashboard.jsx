import React, { useEffect, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const AnalyticsDashboard = () => {
  const { token } = useSelector(state => state.auth);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  
  const [selectedEventId, setSelectedEventId] = useState('');
  const [eventAnalytics, setEventAnalytics] = useState(null);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` } };
        const res = await axios.get('http://localhost:5000/api/analytics/overview', config);
        setData(res.data.data);
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    };
    fetchAnalytics();
  }, [token]);

  useEffect(() => {
    const fetchEventAnalytics = async () => {
      if (!selectedEventId) {
        setEventAnalytics(null);
        return;
      }
      try {
        const config = { headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` } };
        const res = await axios.get(`http://localhost:5000/api/analytics/event/${selectedEventId}`, config);
        setEventAnalytics(res.data.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchEventAnalytics();
  }, [selectedEventId, token]);

  if (loading) return <DashboardLayout><div className="p-8">Loading Analytics...</div></DashboardLayout>;
  if (!data) return <DashboardLayout><div className="p-8">No data available</div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2 text-brand-dark">Analytics Dashboard</h1>
            <p className="text-gray-500">Comprehensive performance metrics for all your events.</p>
          </div>
          <select 
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="border border-gray-300 rounded-xl px-4 py-2 text-sm bg-white shadow-sm focus:ring-brand-accent focus:border-brand-accent"
          >
            <option value="">All Events (Overview)</option>
            {data?.trends?.map(t => (
              <option key={t._id} value={t._id}>{t.name}</option>
            ))}
          </select>
        </div>

        {!selectedEventId ? (
          <>
            {/* Top Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm">
            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-2">Total Events</h3>
            <p className="text-4xl font-black text-brand-dark">{data.totalEvents}</p>
          </div>
          <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm">
            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-2">Registrations</h3>
            <div className="flex items-baseline">
              <p className="text-4xl font-black text-brand-dark">{data.totalRegistered}</p>
              <span className="text-sm text-gray-400 ml-2">/ {data.totalCapacity}</span>
            </div>
          </div>
          <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm">
            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-2">Total Attendance</h3>
            <p className="text-4xl font-black text-brand-dark">{data.totalAttendance}</p>
          </div>
          <div className="bg-brand-dark rounded-3xl p-6 shadow-sm text-white">
            <h3 className="text-sm font-bold text-gray-300 uppercase tracking-widest mb-2">Turnout Rate</h3>
            <p className="text-4xl font-black">{data.attendancePercentage}%</p>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-white border border-gray-200 rounded-3xl p-8 shadow-sm">
            <h3 className="text-lg font-bold text-brand-dark mb-6">Registration vs Capacity Trends</h3>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.trends} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E8E4D9" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#8A9A86' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#8A9A86' }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: '#f4f3f0' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }} />
                  <Bar dataKey="capacity" fill="#E8E4D9" radius={[4, 4, 0, 0]} name="Capacity" />
                  <Bar dataKey="registrations" fill="#2C362B" radius={[4, 4, 0, 0]} name="Registrations" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-[#f4f3f0] rounded-3xl p-8 border border-dashed border-gray-300 flex flex-col justify-center">
            <h3 className="text-lg font-bold text-brand-dark mb-2">Most Popular Event</h3>
            <p className="text-2xl font-black text-brand-dark mb-8">{data.popularEvent}</p>
            
            <button onClick={() => window.print()} className="w-full bg-white text-brand-dark border border-gray-200 px-6 py-4 rounded-xl text-sm font-bold shadow-sm hover:bg-gray-50 transition-colors">
              Export PDF Report
            </button>
          </div>
        </div>
        </>
        ) : eventAnalytics ? (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm">
                <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-2">Event Status</h3>
                <p className="text-3xl font-black text-brand-dark uppercase">{eventAnalytics.status}</p>
              </div>
              <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm">
                <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-2">Registrations</h3>
                <div className="flex items-baseline">
                  <p className="text-4xl font-black text-brand-dark">{eventAnalytics.totalRegistrations}</p>
                  <span className="text-sm text-gray-400 ml-2">/ {eventAnalytics.capacity}</span>
                </div>
              </div>
              <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm">
                <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-2">Total Attendance</h3>
                <p className="text-4xl font-black text-brand-dark">{eventAnalytics.totalCheckedIn}</p>
              </div>
              <div className="bg-brand-dark rounded-3xl p-6 shadow-sm text-white">
                <h3 className="text-sm font-bold text-gray-300 uppercase tracking-widest mb-2">Turnout Rate</h3>
                <p className="text-4xl font-black">{eventAnalytics.turnoutRate}%</p>
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-3xl p-8 shadow-sm">
              <h2 className="text-xl font-bold text-brand-dark mb-4">{eventAnalytics.eventTitle} - Checked-In Attendees</h2>
              
              {eventAnalytics.teamsPresent.length > 0 && (
                <div className="mb-8">
                  <h3 className="font-bold text-gray-700 bg-gray-100 px-4 py-2 rounded-lg inline-block mb-4">Teams Present ({eventAnalytics.teamsPresent.length})</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {eventAnalytics.teamsPresent.map((t, idx) => (
                      <div key={idx} className="border border-brand-accent/20 bg-brand-light/30 rounded-xl p-4">
                        <div className="flex justify-between mb-2">
                          <span className="font-black text-brand-dark">{t.teamName}</span>
                          <span className="text-xs bg-brand-accent text-white px-2 py-1 rounded">Size: {t.teamSize}</span>
                        </div>
                        <ul className="text-sm text-gray-600 space-y-1">
                          {t.members.map((m, i) => (
                            <li key={i}>• {m.name} <span className="text-xs text-gray-400">({m.branch} - {m.rollNumber})</span></li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {eventAnalytics.solosPresent.length > 0 && (
                <div>
                  <h3 className="font-bold text-gray-700 bg-gray-100 px-4 py-2 rounded-lg inline-block mb-4">Solo Attendees ({eventAnalytics.solosPresent.length})</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {eventAnalytics.solosPresent.map((s, idx) => (
                      <div key={idx} className="border border-gray-200 rounded-xl p-4 bg-gray-50">
                        <p className="font-bold text-brand-dark">{s.studentName}</p>
                        <p className="text-xs text-gray-500 truncate">{s.email}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {eventAnalytics.teamsPresent.length === 0 && eventAnalytics.solosPresent.length === 0 && (
                <p className="text-center text-gray-500 py-8">No attendees have been checked in yet for this event.</p>
              )}
            </div>
          </div>
        ) : (
          <div className="p-8 text-center text-gray-500">Loading Event Details...</div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AnalyticsDashboard;
