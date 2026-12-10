import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { IconLostFound, IconShield } from './Icons';
import { AnimatedCounter } from './Interactive3D';
import { lostFoundApi } from '../utils/lostFoundApi';

const CLAIM_COLORS = ['#286313', '#d97706', '#dc2626', '#8A9A86'];

const AdminLostFoundSection = ({ showAdminManager = false }) => {
  const { token } = useSelector((state) => state.auth);
  const [range, setRange] = useState('all');
  const [data, setData] = useState(null);
  const [lfAdmins, setLfAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newAdmin, setNewAdmin] = useState({
    name: '',
    email: '',
    password: '',
    collegeId: '',
    department: 'Lost & Found Department',
  });
  const [submitting, setSubmitting] = useState(false);

  const loadOverview = async () => {
    setLoading(true);
    try {
      const promises = [lostFoundApi.getMainAdminLFAnalytics(range, token)];
      if (showAdminManager) {
        promises.push(lostFoundApi.getLostFoundAdmins(token));
      }
      const [analyticsRes, adminsRes] = await Promise.all(promises);
      setData(analyticsRes.data.data);
      if (adminsRes) {
        setLfAdmins(adminsRes.data.data || []);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load Lost & Found overview');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, [range, showAdminManager, token]);

  const handleCreateLFAdmin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      await lostFoundApi.createLostFoundAdmin(newAdmin, token);
      setShowCreateModal(false);
      setNewAdmin({
        name: '',
        email: '',
        password: '',
        collegeId: '',
        department: 'Lost & Found Department',
      });
      setSuccessMsg('Lost & Found Admin account created and activated.');
      loadOverview();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create Lost & Found Admin');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (adminRecord) => {
    setError('');
    try {
      await lostFoundApi.updateLostFoundAdmin(
        adminRecord._id,
        { isActive: !adminRecord.isActive },
        token
      );
      setSuccessMsg(
        `Lost & Found Admin ${adminRecord.userId?.name || ''} ${
          adminRecord.isActive ? 'deactivated' : 'activated'
        }.`
      );
      loadOverview();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update status');
    }
  };

  const handleDeleteAdmin = async (adminRecord) => {
    if (!window.confirm(`Delete Lost & Found Admin account for ${adminRecord.userId?.name || 'this user'}?`)) {
      return;
    }
    try {
      await lostFoundApi.deleteLostFoundAdmin(adminRecord._id, token);
      setSuccessMsg('Lost & Found Admin account removed.');
      loadOverview();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete Lost & Found Admin');
    }
  };

  const kpis = data?.kpis || {};
  const monthlyRecoveryTrends = data?.monthlyRecoveryTrends || [];
  const claimDistribution = data?.claimDistribution || [];

  return (
    <section className="space-y-6">
      <div className="bg-white rounded-3xl border border-[#ebe9e1] p-6 shadow-[0_2px_12px_rgba(11,33,19,0.04)] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#f0eee6] pb-4">
          <div>
            <h2 className="text-xl font-extrabold text-[#111c14] flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-[#e6f5d5] text-[#286313] flex items-center justify-center">
                <IconLostFound className="w-4 h-4" />
              </span>
              <span>Lost &amp; Found Overview</span>
            </h2>
            <p className="text-xs text-[#6c776e] mt-1">
              Read-only campus-wide performance summary of the independent Lost &amp; Found Department.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-[#faf9f5] border border-[#e5e3da] text-xs font-bold text-[#111c14]"
            >
              <option value="all">All Time</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
            </select>
            {showAdminManager && (
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="px-4 py-2 rounded-xl bg-[#0b2113] hover:bg-[#143520] text-white text-xs font-bold"
              >
                + Add L&amp;F Admin
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
            {error}
          </div>
        )}
        {successMsg && (
          <div className="p-3.5 rounded-xl bg-[#e6f5d5] border border-[#cde7b0] text-[#286313] text-xs font-semibold">
            {successMsg}
          </div>
        )}

        {loading ? (
          <p className="py-10 text-center text-xs text-gray-500">Loading Lost &amp; Found analytics...</p>
        ) : (
          <>
            {/* 7 KPI Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
              <div className="p-4 rounded-2xl bg-[#faf9f5] border border-[#efede6]">
                <p className="text-[11px] font-bold text-[#68756b]">Found Items</p>
                <p className="text-2xl font-extrabold text-[#111c14] mt-1">
                  <AnimatedCounter value={kpis.totalFoundItems || 0} />
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-[#faf9f5] border border-[#efede6]">
                <p className="text-[11px] font-bold text-[#68756b]">Lost Reports</p>
                <p className="text-2xl font-extrabold text-[#111c14] mt-1">
                  <AnimatedCounter value={kpis.totalLostReports || 0} />
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-[#faf9f5] border border-[#efede6]">
                <p className="text-[11px] font-bold text-[#68756b]">AI Matches</p>
                <p className="text-2xl font-extrabold text-[#286313] mt-1">
                  <AnimatedCounter value={kpis.totalAIMatches || 0} />
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-[#faf9f5] border border-[#efede6]">
                <p className="text-[11px] font-bold text-[#68756b]">Pending Claims</p>
                <p className="text-2xl font-extrabold text-amber-700 mt-1">
                  <AnimatedCounter value={kpis.pendingClaims || 0} />
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-[#faf9f5] border border-[#efede6]">
                <p className="text-[11px] font-bold text-[#68756b]">Recoveries</p>
                <p className="text-2xl font-extrabold text-[#286313] mt-1">
                  <AnimatedCounter value={kpis.completedRecoveries || 0} />
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-[#faf9f5] border border-[#efede6]">
                <p className="text-[11px] font-bold text-[#68756b]">Rejected Claims</p>
                <p className="text-2xl font-extrabold text-red-600 mt-1">
                  <AnimatedCounter value={kpis.rejectedClaims || 0} />
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-[#0b2113] text-white">
                <p className="text-[11px] font-bold text-[#a5bcae]">Recovery Rate</p>
                <p className="text-2xl font-extrabold text-[#a8e86b] mt-1">
                  {kpis.recoveryRate || 0}%
                </p>
              </div>
            </div>

            {/* Monthly Recovery Trend + Claim Status Distribution (Matches Screen 7) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="p-5 rounded-2xl bg-[#faf9f5] border border-[#efede6]">
                <h3 className="text-sm font-extrabold text-[#111c14] mb-4">Monthly Recovery Trend</h3>
                <div className="h-[220px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyRecoveryTrends}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8e5dc" />
                      <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6c776e' }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6c776e' }} axisLine={false} tickLine={false} />
                      <Tooltip />
                      <Bar dataKey="recoveries" fill="#3e8c22" radius={[6, 6, 0, 0]} name="Completed Recoveries" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-[#faf9f5] border border-[#efede6]">
                <h3 className="text-sm font-extrabold text-[#111c14] mb-4">Claim Status Distribution</h3>
                {(kpis.totalClaims || 0) === 0 ? (
                  <div className="h-[220px] flex items-center justify-center text-xs text-gray-500">
                    No claims submitted yet.
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row items-center gap-6">
                    <div className="relative w-44 h-44 shrink-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={claimDistribution}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={50}
                            outerRadius={74}
                            paddingAngle={2}
                          >
                            {claimDistribution.map((_, idx) => (
                              <Cell key={idx} fill={CLAIM_COLORS[idx % CLAIM_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className="text-xl font-extrabold text-[#111c14]">{kpis.totalClaims || 0}</span>
                        <span className="text-[10px] font-semibold text-[#6c776e]">Claims</span>
                      </div>
                    </div>
                    <div className="flex-1 w-full space-y-2.5 text-xs">
                      {claimDistribution.map((item, idx) => (
                        <div key={item.name} className="flex items-center justify-between">
                          <span className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: CLAIM_COLORS[idx % CLAIM_COLORS.length] }}
                            />
                            <span className="font-semibold text-[#111c14]">{item.name}</span>
                          </span>
                          <span className="font-bold text-[#2C362B]">
                            {item.percent}% ({item.value})
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Lost & Found Admin Accounts Management (Main Admin Only) */}
      {showAdminManager && (
        <div className="bg-white rounded-3xl border border-[#ebe9e1] p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#f0eee6] pb-4">
            <div>
              <h3 className="text-lg font-extrabold text-[#111c14] flex items-center gap-2">
                <IconShield className="w-5 h-5 text-[#3e8c22]" />
                <span>Lost &amp; Found Department Administrators</span>
              </h3>
              <p className="text-xs text-[#6c776e] mt-0.5">
                Create, activate, deactivate, or remove independent LOST_FOUND_ADMIN accounts.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-2.5 rounded-xl bg-[#0b2113] text-white text-xs font-bold shrink-0"
            >
              + Create Lost &amp; Found Admin
            </button>
          </div>

          {lfAdmins.length === 0 ? (
            <div className="p-10 text-center text-xs text-gray-500">
              No Lost &amp; Found Admin accounts created yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#f9f8f4] border-b border-[#efede6] text-[10.5px] font-extrabold uppercase text-[#6f7b72]">
                    <th className="py-3 px-4">Administrator</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Staff ID / Dept</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f2f0e9]">
                  {lfAdmins.map((rec) => (
                    <tr key={rec._id} className="hover:bg-[#faf9f5]">
                      <td className="py-3.5 px-4 font-bold text-[#111c14]">{rec.userId?.name}</td>
                      <td className="py-3.5 px-4 text-[#536056]">{rec.userId?.email}</td>
                      <td className="py-3.5 px-4 text-[#536056]">
                        {rec.userId?.collegeId || 'LF-STAFF'} • {rec.userId?.department || 'Lost & Found'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-[10.5px] font-bold px-2.5 py-1 rounded-full ${
                            rec.isActive
                              ? 'bg-[#e6f5d5] text-[#286313]'
                              : 'bg-red-50 text-red-700'
                          }`}
                        >
                          {rec.isActive ? 'Active' : 'Deactivated'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleActive(rec)}
                            className={`px-3 py-1.5 rounded-lg font-bold ${
                              rec.isActive
                                ? 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                                : 'bg-[#e6f5d5] text-[#286313] hover:bg-[#d7edc0]'
                            }`}
                          >
                            {rec.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAdmin(rec)}
                            className="px-3 py-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 font-bold"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Create Lost & Found Admin Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 animate-ev-backdrop">
          <form
            onSubmit={handleCreateLFAdmin}
            className="bg-white rounded-3xl border border-[#ebe9e1] max-w-md w-full p-6 shadow-2xl space-y-4 animate-ev-modal"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#111c14]">Create Lost &amp; Found Admin</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-sm"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-[#6c776e]">
              This account receives the isolated <code>LOST_FOUND_ADMIN</code> role and cannot access event creation or main admin controls.
            </p>
            <div className="space-y-3 text-xs">
              <input
                type="text"
                required
                value={newAdmin.name}
                onChange={(e) => setNewAdmin({ ...newAdmin, name: e.target.value })}
                placeholder="Full Name *"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da]"
              />
              <input
                type="email"
                required
                value={newAdmin.email}
                onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
                placeholder="Staff Email *"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da]"
              />
              <input
                type="password"
                required
                minLength={6}
                value={newAdmin.password}
                onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
                placeholder="Initial Password (min 6 chars) *"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da]"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={newAdmin.collegeId}
                  onChange={(e) => setNewAdmin({ ...newAdmin, collegeId: e.target.value })}
                  placeholder="Staff ID (Optional)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da]"
                />
                <input
                  type="text"
                  value={newAdmin.department}
                  onChange={(e) => setNewAdmin({ ...newAdmin, department: e.target.value })}
                  placeholder="Department"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 rounded-xl bg-gray-100 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-xl bg-[#0b2113] text-white text-xs font-bold disabled:opacity-60"
              >
                {submitting ? 'Creating...' : 'Create Account'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};

export default AdminLostFoundSection;
