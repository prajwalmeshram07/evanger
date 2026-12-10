import axios from 'axios';
import { API_BASE_URL, getAuthConfig } from './api';

export const LF_CATEGORIES = [
  'Wallet',
  'Electronics',
  'Accessories',
  'Bags',
  'Documents',
  'Keys',
  'Clothing',
  'Others',
];

export function resolveMediaUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  const base = API_BASE_URL || 'http://localhost:5000';
  return `${base}${url.startsWith('/') ? url : `/${url}`}`;
}

export function getStatusBadgeStyle(status) {
  switch (status) {
    case 'AVAILABLE':
    case 'COMPLETED':
    case 'MATCH_FOUND':
      return 'bg-[#e6f5d5] text-[#286313] border border-[#cde7b0]';
    case 'CLAIM_IN_PROGRESS':
    case 'CLAIM_PENDING':
      return 'bg-amber-50 text-amber-800 border border-amber-200';
    case 'RETURNED':
    case 'CLOSED':
      return 'bg-[#e9ece6] text-[#2C362B] border border-[#d6ddd1]';
    case 'REJECTED':
      return 'bg-red-50 text-red-700 border border-red-200';
    case 'EXPIRED':
    case 'ARCHIVED':
      return 'bg-gray-100 text-gray-600 border border-gray-200';
    default:
      return 'bg-[#edf6df] text-[#286313] border border-[#dcecc6]';
  }
}

export function formatStatusLabel(status) {
  if (!status) return '';
  return status
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function formatDateShort(value) {
  if (!value) return 'N/A';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

const baseUrl = () => `${API_BASE_URL || 'http://localhost:5000'}/api`;

export const lostFoundApi = {
  getAIHealth: (token) => axios.get(`${baseUrl()}/lost-found/ai/health`, getAuthConfig(token)),

  // Found Items
  getFoundItems: (params, token) =>
    axios.get(`${baseUrl()}/lost-found/found`, { ...getAuthConfig(token), params }),
  getFoundItemById: (id, token) =>
    axios.get(`${baseUrl()}/lost-found/found/${id}`, getAuthConfig(token)),
  createFoundItem: (formData, token) => {
    const cfg = getAuthConfig(token);
    return axios.post(`${baseUrl()}/lost-found/found`, formData, {
      headers: { ...cfg.headers, 'Content-Type': 'multipart/form-data' },
    });
  },
  updateFoundItem: (id, payload, token) =>
    axios.patch(`${baseUrl()}/lost-found/found/${id}`, payload, getAuthConfig(token)),
  archiveFoundItem: (id, token) =>
    axios.patch(`${baseUrl()}/lost-found/found/${id}/archive`, {}, getAuthConfig(token)),

  // Lost Reports
  getLostItems: (params, token) =>
    axios.get(`${baseUrl()}/lost-found/lost`, { ...getAuthConfig(token), params }),
  getLostItemById: (id, token) =>
    axios.get(`${baseUrl()}/lost-found/lost/${id}`, getAuthConfig(token)),
  createLostItem: (formData, token) => {
    const cfg = getAuthConfig(token);
    return axios.post(`${baseUrl()}/lost-found/lost`, formData, {
      headers: { ...cfg.headers, 'Content-Type': 'multipart/form-data' },
    });
  },

  // AI Matching
  runMatching: (lostItemId, body, token) =>
    axios.post(`${baseUrl()}/lost-found/matches/${lostItemId}`, body || {}, getAuthConfig(token)),

  // Claims & Token Verification
  createClaim: (payload, token) =>
    axios.post(`${baseUrl()}/lost-found/claims`, payload, getAuthConfig(token)),
  getMyClaims: (token) =>
    axios.get(`${baseUrl()}/lost-found/claims/my`, getAuthConfig(token)),
  getClaimById: (id, token) =>
    axios.get(`${baseUrl()}/lost-found/claims/${id}`, getAuthConfig(token)),
  getAllClaims: (params, token) =>
    axios.get(`${baseUrl()}/lost-found/claims`, { ...getAuthConfig(token), params }),
  verifyToken: (tokenString, authToken) =>
    axios.post(`${baseUrl()}/lost-found/claims/verify-token`, { token: tokenString }, getAuthConfig(authToken)),
  approveClaim: (id, payload, token) =>
    axios.post(`${baseUrl()}/lost-found/claims/${id}/approve`, payload, getAuthConfig(token)),
  rejectClaim: (id, rejectionReason, token) =>
    axios.post(`${baseUrl()}/lost-found/claims/${id}/reject`, { rejectionReason }, getAuthConfig(token)),

  // Analytics
  getLFAnalytics: (range, token) =>
    axios.get(`${baseUrl()}/lost-found/analytics`, { ...getAuthConfig(token), params: { range } }),
  getMainAdminLFAnalytics: (range, token) =>
    axios.get(`${baseUrl()}/admin/analytics/lost-found`, { ...getAuthConfig(token), params: { range } }),

  // Main Admin -> Lost & Found Admin management
  getLostFoundAdmins: (token) =>
    axios.get(`${baseUrl()}/lost-found-admin`, getAuthConfig(token)),
  createLostFoundAdmin: (payload, token) =>
    axios.post(`${baseUrl()}/lost-found-admin`, payload, getAuthConfig(token)),
  updateLostFoundAdmin: (id, payload, token) =>
    axios.patch(`${baseUrl()}/lost-found-admin/${id}`, payload, getAuthConfig(token)),
  deleteLostFoundAdmin: (id, token) =>
    axios.delete(`${baseUrl()}/lost-found-admin/${id}`, getAuthConfig(token)),
};
