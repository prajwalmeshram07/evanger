import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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
  LineChart,
  Line,
  AreaChart,
  Area,
  Legend,
} from 'recharts';
import DashboardLayout from '../../layouts/DashboardLayout';
import HeroBanner from '../../components/HeroBanner';
import {
  IconAnalytics,
  IconCheckCircle,
  IconClock,
  IconLostFound,
  IconQR,
  IconXCircle,
} from '../../components/Icons';
import { Tilt3DCard, AnimatedCounter } from '../../components/Interactive3D';
import {
  lostFoundApi,
  resolveMediaUrl,
  getStatusBadgeStyle,
  formatStatusLabel,
  formatDateShort,
} from '../../utils/lostFoundApi';

const CATEGORY_COLORS = ['#1B2820', '#439c25', '#8A9A86', '#f4b860', '#2C362B', '#a8e86b', '#5d8a68', '#c8d6c3'];

const LostFoundAdminDashboard = ({ mode = 'overview' }) => {
  const { token } = useSelector((state) => state.auth);
  const [range, setRange] = useState('30d');
  const [analytics, setAnalytics] = useState(null);
  const [aiHealth, setAiHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const [resAnalytics, resAi] = await Promise.all([
          lostFoundApi.getLFAnalytics(range, token),
          lostFoundApi.getAIHealth(token).catch(() => ({ data: { data: null } })),
        ]);
        if (!active) return;
        setAnalytics(resAnalytics.data.data);
        setAiHealth(resAi.data?.data || null);
      } catch (err) {
        if (!active) return;
        setError(err.response?.data?.error || 'Failed to load Lost & Found analytics.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [range, token]);

  const kpis = analytics?.kpis || {};
  const foundByCategory = analytics?.foundByCategory || [];
  const topLostCategories = analytics?.topLostCategories || [];
  const lostVsFoundTrends = analytics?.lostVsFoundTrends || [];
  const monthlyRecoveryTrends = analytics?.monthlyRecoveryTrends || [];
  const claimDistribution = analytics?.claimDistribution || [];
  const eventWiseStats = analytics?.eventWiseStats || [];
  const pendingVerifications = analytics?.pendingVerifications || [];
  const recentClaims = analytics?.recentClaims || [];

  const mostLostCat = topLostCategories[0]?.name || 'None';
  const highestEvent = eventWiseStats[0]?.eventName || 'General Campus';

  const isAnalyticsMode = mode === 'analytics';

  return (
    <DashboardLayout>
      <div className="max-w-[1380px] mx-auto space-y-6">
        <HeroBanner
          icon={isAnalyticsMode ? <IconAnalytics className="w-6 h-6" /> : <IconLostFound className="w-6 h-6" />}
          titlePrefix={isAnalyticsMode ? 'Lost & Found' : 'Lost & Found'}
          titleHighlight={isAnalyticsMode ? 'Analytics' : 'Dashboard'}
          subtitle={
            isAnalyticsMode
              ? 'Detailed insights of Lost & Found operations, recovery performance, and event trends.'
              : 'Manage found items, lost reports, AI matches, claim tokens, and physical handovers.'
          }
          rightContent={
            <div className="flex items-center gap-2.5">
              <select
                value={range}
                onChange={(e) => setRange(e.target.value)}
                className="bg-white text-[#111c14] border border-white/20 rounded-xl px-4 py-2.5 text-xs font-bold shadow-md focus:outline-none focus:ring-2 focus:ring-[#a8e86b]"
              >
                <option value="30d">Last 30 Days</option>
                <option value="90d">Last 90 Days</option>
                <option value="all">All Time</option>
              </select>
              <Link
                to="/lost-found-admin/verify-token"
                className="inline-flex items-center gap-2 bg-[#a8e86b] hover:brightness-105 text-[#0b2113] px-4 py-2.5 rounded-xl font-bold text-xs shadow-md transition-all"
              >
                <IconQR className="w-4 h-4" />
                <span>Verify Token</span>
              </Link>
            </div>
          }
        />

        {error && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
            {error}
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-2xl border border-[#ebe9e1] p-12 text-center text-sm text-gray-500">
            Loading Lost & Found department metrics...
          </div>
        ) : (
          <>
            {/* Overview Mode KPI Cards (6 KPIs) */}
            {!isAnalyticsMode ? (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
                <Tilt3DCard maxTilt={6} scale={1.02} className="bg-white rounded-2xl border border-[#ebe9e1] p-4 shadow-sm">
                  <p className="text-[11px] font-bold text-[#68756b]">Total Found Items</p>
                  <p className="text-2xl font-extrabold text-[#111c14] mt-1">
                    <AnimatedCounter value={kpis.totalFoundItems || 0} />
                  </p>
                  <span className="inline-block mt-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#e6f5d5] text-[#286313]">
                    {kpis.availableItems || 0} Available
                  </span>
                </Tilt3DCard>

                <Tilt3DCard maxTilt={6} scale={1.02} className="bg-white rounded-2xl border border-[#ebe9e1] p-4 shadow-sm">
                  <p className="text-[11px] font-bold text-[#68756b]">Total Lost Reports</p>
                  <p className="text-2xl font-extrabold text-[#111c14] mt-1">
                    <AnimatedCounter value={kpis.totalLostReports || 0} />
                  </p>
                  <span className="inline-block mt-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#f2f0e8] text-[#2C362B]">
                    {kpis.matchedLostReports || 0} Matched
                  </span>
                </Tilt3DCard>

                <Tilt3DCard maxTilt={6} scale={1.02} className="bg-white rounded-2xl border border-[#ebe9e1] p-4 shadow-sm">
                  <p className="text-[11px] font-bold text-[#68756b]">Pending Claims</p>
                  <p className="text-2xl font-extrabold text-amber-700 mt-1">
                    <AnimatedCounter value={kpis.pendingClaims || 0} />
                  </p>
                  <Link to="/lost-found-admin/pending-claims" className="inline-block mt-2 text-[10px] font-bold text-[#286313] hover:underline">
                    Review queue →
                  </Link>
                </Tilt3DCard>

                <Tilt3DCard maxTilt={6} scale={1.02} className="bg-white rounded-2xl border border-[#ebe9e1] p-4 shadow-sm">
                  <p className="text-[11px] font-bold text-[#68756b]">Successful Recoveries</p>
                  <p className="text-2xl font-extrabold text-[#286313] mt-1">
                    <AnimatedCounter value={kpis.successfulRecoveries || 0} />
                  </p>
                  <span className="inline-block mt-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#e6f5d5] text-[#286313]">
                    Handed Over
                  </span>
                </Tilt3DCard>

                <Tilt3DCard maxTilt={6} scale={1.02} className="bg-white rounded-2xl border border-[#ebe9e1] p-4 shadow-sm">
                  <p className="text-[11px] font-bold text-[#68756b]">Rejected Claims</p>
                  <p className="text-2xl font-extrabold text-red-600 mt-1">
                    <AnimatedCounter value={kpis.rejectedClaims || 0} />
                  </p>
                  <span className="inline-block mt-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-50 text-red-700">
                    {kpis.expiredClaims || 0} Expired
                  </span>
                </Tilt3DCard>

                <Tilt3DCard maxTilt={6} scale={1.02} className="bg-[#0b2113] rounded-2xl p-4 shadow-sm text-white">
                  <p className="text-[11px] font-bold text-[#a5bcae]">Available Items</p>
                  <p className="text-2xl font-extrabold text-[#a8e86b] mt-1">
                    <AnimatedCounter value={kpis.availableItems || 0} />
                  </p>
                  <span className="inline-block mt-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-white">
                    {kpis.recoveryRate || 0}% Recovery Rate
                  </span>
                </Tilt3DCard>
              </div>
            ) : (
              /* Analytics Mode Summary Cards (Screen 9) */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl border border-[#ebe9e1] p-5 shadow-sm">
                  <p className="text-xs font-semibold text-[#68756b]">Recovery Rate</p>
                  <p className="text-3xl font-extrabold text-[#286313] mt-1">{kpis.recoveryRate || 0}%</p>
                  <p className="text-[11px] text-[#6c776e] mt-1">
                    {kpis.successfulRecoveries || 0} of {kpis.totalFoundItems || 0} found items returned
                  </p>
                </div>
                <div className="bg-white rounded-2xl border border-[#ebe9e1] p-5 shadow-sm">
                  <p className="text-xs font-semibold text-[#68756b]">Avg. Recovery Time</p>
                  <p className="text-3xl font-extrabold text-[#111c14] mt-1">{kpis.avgRecoveryDays || 0} Days</p>
                  <p className="text-[11px] text-[#6c776e] mt-1">From claim submission to handover</p>
                </div>
                <div className="bg-white rounded-2xl border border-[#ebe9e1] p-5 shadow-sm">
                  <p className="text-xs font-semibold text-[#68756b]">Most Lost Category</p>
                  <p className="text-2xl font-extrabold text-[#111c14] mt-1 truncate">{mostLostCat}</p>
                  <p className="text-[11px] text-[#6c776e] mt-1">
                    {topLostCategories[0]?.count || 0} reports in range
                  </p>
                </div>
                <div className="bg-[#0b2113] rounded-2xl p-5 shadow-sm text-white">
                  <p className="text-xs font-semibold text-[#a5bcae]">Highest L&F Event</p>
                  <p className="text-xl font-extrabold text-[#a8e86b] mt-1 truncate">{highestEvent}</p>
                  <p className="text-[11px] text-[#c7d8cb] mt-1">
                    Local AI: {aiHealth?.reachable ? `OpenCLIP (${aiHealth.device?.toUpperCase()})` : 'Stored Embeddings'}
                  </p>
                </div>
              </div>
            )}

            {/* Charts Row 1 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-[#ebe9e1] p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-extrabold text-[#111c14]">Lost vs Found Trends</h3>
                  <span className="text-[11px] font-bold text-[#68756b]">Monthly Volume</span>
                </div>
                <div className="h-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={lostVsFoundTrends}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#efede6" />
                      <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6c776e' }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6c776e' }} axisLine={false} tickLine={false} />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="found" stroke="#3e8c22" strokeWidth={2.5} name="Found Items" />
                      <Line type="monotone" dataKey="lost" stroke="#b45309" strokeWidth={2.5} name="Lost Reports" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-[#ebe9e1] p-6 shadow-sm">
                <h3 className="text-sm font-extrabold text-[#111c14] mb-4">
                  {isAnalyticsMode ? 'Monthly Recovery Trends' : 'Items by Category'}
                </h3>
                {isAnalyticsMode ? (
                  <div className="h-[240px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={monthlyRecoveryTrends}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#efede6" />
                        <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6c776e' }} axisLine={false} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6c776e' }} axisLine={false} tickLine={false} />
                        <Tooltip />
                        <Area
                          type="monotone"
                          dataKey="recoveries"
                          stroke="#286313"
                          fill="#a8e86b"
                          fillOpacity={0.45}
                          strokeWidth={2.5}
                          name="Completed Recoveries"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                ) : foundByCategory.length === 0 ? (
                  <div className="h-[240px] flex items-center justify-center text-xs text-gray-500">
                    No found items logged yet.
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row items-center gap-6">
                    <div className="relative w-48 h-48 shrink-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={foundByCategory}
                            dataKey="count"
                            nameKey="name"
                            innerRadius={54}
                            outerRadius={80}
                            paddingAngle={2}
                          >
                            {foundByCategory.map((_, idx) => (
                              <Cell key={idx} fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className="text-2xl font-extrabold text-[#111c14]">
                          {kpis.totalFoundItems || 0}
                        </span>
                        <span className="text-[11px] font-semibold text-[#6c776e]">Found</span>
                      </div>
                    </div>
                    <div className="flex-1 w-full space-y-2.5 text-xs">
                      {foundByCategory.map((cat, idx) => (
                        <div key={cat.name} className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: CATEGORY_COLORS[idx % CATEGORY_COLORS.length] }}
                            />
                            <span className="font-semibold text-[#111c14]">{cat.name}</span>
                          </span>
                          <span className="font-bold text-[#2C362B]">
                            {cat.percent}% ({cat.count})
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Charts Row 2 */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="bg-white rounded-2xl border border-[#ebe9e1] p-6 shadow-sm">
                <h3 className="text-sm font-extrabold text-[#111c14] mb-4">Most Commonly Lost Categories</h3>
                {topLostCategories.length === 0 ? (
                  <p className="text-xs text-gray-500 py-10 text-center">No lost reports yet.</p>
                ) : (
                  <div className="h-[220px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={topLostCategories.slice(0, 6)} layout="vertical" margin={{ left: 10, right: 16 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#efede6" />
                        <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10, fill: '#6c776e' }} />
                        <YAxis type="category" dataKey="name" width={85} tick={{ fontSize: 11, fill: '#111c14' }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#2e7d22" radius={[0, 6, 6, 0]} name="Lost Reports" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-[#ebe9e1] p-6 shadow-sm">
                <h3 className="text-sm font-extrabold text-[#111c14] mb-4">Claim Approval vs Rejection</h3>
                <div className="h-[220px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={claimDistribution}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#efede6" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6c776e' }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6c776e' }} axisLine={false} tickLine={false} />
                      <Tooltip />
                      <Bar dataKey="value" radius={[6, 6, 0, 0]} name="Claims">
                        {claimDistribution.map((entry, idx) => (
                          <Cell
                            key={entry.name}
                            fill={['#286313', '#d97706', '#dc2626', '#6b7280'][idx % 4]}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-[#ebe9e1] p-6 shadow-sm">
                <h3 className="text-sm font-extrabold text-[#111c14] mb-4">Event-wise Lost & Found Stats</h3>
                {eventWiseStats.length === 0 ? (
                  <p className="text-xs text-gray-500 py-10 text-center">No event-linked items yet.</p>
                ) : (
                  <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                    {eventWiseStats.map((ev) => (
                      <div
                        key={ev.eventId}
                        className="p-3 rounded-xl bg-[#faf9f5] border border-[#efede6] flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="font-bold text-[#111c14] truncate">{ev.eventName}</span>
                        <div className="flex items-center gap-2 shrink-0 text-[11px] font-bold">
                          <span className="px-2 py-0.5 rounded-full bg-[#e6f5d5] text-[#286313]">
                            {ev.found} Found
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800">
                            {ev.lost} Lost
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#0b2113] text-white">
                            {ev.returned} Ret
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Overview Mode Tables: Pending Verifications + Recent Activity */}
            {!isAnalyticsMode && (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                {/* Pending Verification Queue */}
                <div className="bg-white rounded-2xl border border-[#ebe9e1] shadow-sm overflow-hidden">
                  <div className="p-5 border-b border-[#f0eee6] flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-extrabold text-[#111c14] flex items-center gap-2">
                        <IconClock className="w-4 h-4 text-amber-600" />
                        Pending Verification Queue
                      </h3>
                      <p className="text-xs text-[#6c776e] mt-0.5">
                        Claims awaiting physical inspection at Lost & Found desk.
                      </p>
                    </div>
                    <Link
                      to="/lost-found-admin/pending-claims"
                      className="text-xs font-bold text-[#286313] hover:underline"
                    >
                      View All →
                    </Link>
                  </div>
                  {pendingVerifications.length === 0 ? (
                    <div className="p-8 text-center text-xs text-gray-500">
                      No pending claims awaiting verification.
                    </div>
                  ) : (
                    <div className="divide-y divide-[#f2f0e9]">
                      {pendingVerifications.map((c) => (
                        <div key={c._id} className="p-4 flex items-center justify-between gap-3 hover:bg-[#faf9f5]">
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={resolveMediaUrl(c.foundItemId?.imageUrls?.[0])}
                              alt={c.foundItemId?.title || 'Item'}
                              className="w-11 h-11 rounded-xl object-cover border border-[#ebe9e1] shrink-0 bg-[#f7f6f1]"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-[#111c14] truncate">
                                {c.foundItemId?.title || 'Found Item'}
                              </p>
                              <p className="text-[11px] text-[#6c776e] truncate">
                                {c.claimantId?.name} ({c.claimantId?.collegeId || c.claimantRole}) •{' '}
                                {Math.round(c.similarityScore || 0)}% AI Match
                              </p>
                            </div>
                          </div>
                          <Link
                            to="/lost-found-admin/verify-token"
                            className="shrink-0 px-3 py-1.5 rounded-lg bg-[#0b2113] text-white text-xs font-bold hover:bg-[#143520]"
                          >
                            Verify
                          </Link>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Recent Claim Activity */}
                <div className="bg-white rounded-2xl border border-[#ebe9e1] shadow-sm overflow-hidden">
                  <div className="p-5 border-b border-[#f0eee6] flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-extrabold text-[#111c14] flex items-center gap-2">
                        <IconCheckCircle className="w-4 h-4 text-[#3e8c22]" />
                        Recent Department Activity
                      </h3>
                      <p className="text-xs text-[#6c776e] mt-0.5">
                        Latest claim submissions, approvals, and rejections.
                      </p>
                    </div>
                    <Link
                      to="/lost-found-admin/found-items"
                      className="text-xs font-bold text-[#286313] hover:underline"
                    >
                      Found Items →
                    </Link>
                  </div>
                  {recentClaims.length === 0 ? (
                    <div className="p-8 text-center text-xs text-gray-500">
                      No claim activity recorded yet.
                    </div>
                  ) : (
                    <div className="divide-y divide-[#f2f0e9]">
                      {recentClaims.map((c) => (
                        <div key={c._id} className="p-4 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#111c14] truncate">
                              {c.foundItemId?.title || 'Item'} — {c.claimantId?.name || 'User'}
                            </p>
                            <p className="text-[11px] text-[#6c776e] mt-0.5">
                              {formatDateShort(c.updatedAt || c.createdAt)}
                              {c.reviewedBy ? ` • Reviewed by ${c.reviewedBy.name}` : ''}
                            </p>
                          </div>
                          <span className={`text-[10.5px] font-bold px-2.5 py-1 rounded-full shrink-0 ${getStatusBadgeStyle(c.status)}`}>
                            {formatStatusLabel(c.status)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default LostFoundAdminDashboard;
