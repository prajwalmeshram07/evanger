import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import axios from 'axios';
import DashboardLayout from '../../layouts/DashboardLayout';
import HeroBanner from '../../components/HeroBanner';
import { IconLostFound, IconSearch, IconUpload } from '../../components/Icons';
import { API_BASE_URL } from '../../utils/api';
import {
  LF_CATEGORIES,
  lostFoundApi,
  resolveMediaUrl,
  getStatusBadgeStyle,
  formatStatusLabel,
  formatDateShort,
} from '../../utils/lostFoundApi';

const EMPTY_FORM = {
  title: '',
  category: 'Wallet',
  color: '',
  brand: '',
  description: '',
  eventId: '',
  storageLocation: '',
};

const FoundItemsManager = () => {
  const { user, token } = useSelector((state) => state.auth);
  const isLFAdmin = user?.role === 'LOST_FOUND_ADMIN';
  const currentUserId = String(user?._id || user?.id || '');
  const [items, setItems] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [showAddModal, setShowAddModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [detailItem, setDetailItem] = useState(null);
  const [editItem, setEditItem] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [itemsRes, eventsRes] = await Promise.all([
        lostFoundApi.getFoundItems(
          {
            search: search.trim() || undefined,
            category: categoryFilter,
            status: statusFilter,
          },
          token
        ),
        axios
          .get(`${API_BASE_URL || 'http://localhost:5000'}/api/events?status=all`)
          .catch(() => ({ data: { data: [] } })),
      ]);
      setItems(itemsRes.data.data || []);
      setEvents(eventsRes.data.data || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to fetch found items');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [categoryFilter, statusFilter]);

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || []).slice(0, 5);
    setFiles(selected);
    setPreviews(selected.map((f) => URL.createObjectURL(f)));
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (files.length === 0) {
      setError('Please upload at least one clear photograph of the found item.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (v !== '' && v !== null && v !== undefined) {
          fd.append(k, v);
        }
      });
      files.forEach((f) => fd.append('images', f));

      await lostFoundApi.createFoundItem(fd, token);
      setShowAddModal(false);
      setForm(EMPTY_FORM);
      setFiles([]);
      setPreviews([]);
      setSuccessMsg('Found item published and local OpenCLIP embedding generated.');
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to upload found item');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editItem) return;
    setSubmitting(true);
    try {
      await lostFoundApi.updateFoundItem(
        editItem._id,
        {
          title: editItem.title,
          category: editItem.category,
          color: editItem.color,
          brand: editItem.brand,
          description: editItem.description,
          storageLocation: editItem.storageLocation,
          eventId: editItem.eventId?._id || editItem.eventId || '',
        },
        token
      );
      setEditItem(null);
      setSuccessMsg('Found item details updated.');
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update item');
    } finally {
      setSubmitting(false);
    }
  };

  const handleArchiveToggle = async (item) => {
    try {
      await lostFoundApi.archiveFoundItem(item._id, token);
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update archive status');
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-[1380px] mx-auto space-y-6">
        <HeroBanner
          icon={<IconLostFound className="w-6 h-6" />}
          titlePrefix="Found"
          titleHighlight="Items"
          subtitle={
            isLFAdmin
              ? 'Items found on campus or during events. Local OpenCLIP embeddings are generated automatically on upload.'
              : 'Upload items found at your events for local OpenCLIP AI matching. Claim verification & handover remain with the Lost & Found Department.'
          }
          rightContent={
            <button
              type="button"
              onClick={() => {
                setError('');
                setShowAddModal(true);
              }}
              className="inline-flex items-center gap-2 bg-[#a8e86b] hover:brightness-105 text-[#0b2113] px-5 py-2.5 rounded-xl font-bold text-xs shadow-lg transition-all"
            >
              <span>+ Add Found Item</span>
            </button>
          }
        />

        {error && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex justify-between">
            <span>{error}</span>
            <button type="button" onClick={() => setError('')}>✕</button>
          </div>
        )}

        {successMsg && (
          <div className="p-4 rounded-2xl bg-[#e6f5d5] border border-[#cde7b0] text-[#286313] text-xs font-semibold flex justify-between">
            <span>{successMsg}</span>
            <button type="button" onClick={() => setSuccessMsg('')}>✕</button>
          </div>
        )}

        {/* Search & Filter Toolbar */}
        <div className="bg-white rounded-2xl border border-[#ebe9e1] p-4 shadow-sm flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadData();
            }}
            className="flex-1 relative flex items-center gap-2"
          >
            <IconSearch className="w-4 h-4 text-gray-400 absolute left-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by item name, category, color, location..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da] text-xs text-[#111c14] focus:outline-none focus:ring-2 focus:ring-[#a8e86b]"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-[#0b2113] text-white text-xs font-bold shrink-0"
            >
              Search
            </button>
          </form>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da] text-xs font-semibold text-[#111c14]"
          >
            <option value="ALL">All Categories</option>
            {LF_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da] text-xs font-semibold text-[#111c14]"
          >
            <option value="ALL">All Status</option>
            <option value="AVAILABLE">Available</option>
            <option value="CLAIM_IN_PROGRESS">Claim In Progress</option>
            <option value="RETURNED">Returned</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </div>

        {/* Found Items Table */}
        <div className="bg-white rounded-2xl border border-[#ebe9e1] shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-sm text-gray-500">Loading found items...</div>
          ) : items.length === 0 ? (
            <div className="p-14 text-center">
              <p className="text-base font-extrabold text-[#111c14] mb-1">No Found Items Recorded</p>
              <p className="text-xs text-[#6c776e] mb-4">
                Upload found items with clear photographs to enable local AI matching.
              </p>
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="px-5 py-2.5 rounded-xl bg-[#0b2113] text-white text-xs font-bold"
              >
                + Add First Found Item
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f9f8f4] border-b border-[#efede6] text-[10.5px] font-extrabold uppercase tracking-wider text-[#6f7b72]">
                    <th className="py-3.5 px-5">#</th>
                    <th className="py-3.5 px-4">Item</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Found On</th>
                    <th className="py-3.5 px-4">Location</th>
                    <th className="py-3.5 px-4">Storage Ref</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f2f0e9] text-xs">
                  {items.map((item, idx) => (
                    <tr key={item._id} className="hover:bg-[#faf9f5] transition-colors">
                      <td className="py-3.5 px-5 font-bold text-[#6c776e]">{idx + 1}</td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={resolveMediaUrl(item.imageUrls?.[0])}
                            alt={item.title}
                            className="w-12 h-10 rounded-lg object-cover border border-[#ebe9e1] bg-[#f7f6f1]"
                          />
                          <div>
                            <p className="font-bold text-[#111c14]">{item.title}</p>
                            <p className="text-[11px] text-[#6c776e]">
                              {item.color} {item.brand ? `• ${item.brand}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#2C362B]">{item.category}</td>
                      <td className="py-3.5 px-4 text-[#536056]">{formatDateShort(item.foundDate)}</td>
                      <td className="py-3.5 px-4 text-[#536056]">{item.foundLocation || '—'}</td>
                      <td className="py-3.5 px-4 font-mono text-[11px] text-[#2C362B]">
                        {item.storageLocation || 'L&F Desk'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`text-[10.5px] font-bold px-2.5 py-1 rounded-full ${getStatusBadgeStyle(item.status)}`}>
                          {formatStatusLabel(item.status)}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setDetailItem(item)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#f5f4ef] hover:bg-[#e6f5d5] text-[#111c14] font-bold"
                          >
                            View
                          </button>
                          {(isLFAdmin || String(item.uploadedBy?._id || item.uploadedBy) === currentUserId) && (
                            <>
                              <button
                                type="button"
                                onClick={() => setEditItem({ ...item })}
                                className="px-2.5 py-1.5 rounded-lg bg-[#f5f4ef] hover:bg-[#e6f5d5] text-[#111c14] font-bold"
                              >
                                Edit
                              </button>
                              {item.status !== 'RETURNED' && (
                                <button
                                  type="button"
                                  onClick={() => handleArchiveToggle(item)}
                                  className="px-2.5 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold"
                                >
                                  {item.status === 'ARCHIVED' ? 'Restore' : 'Archive'}
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Add Found Item Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-ev-backdrop">
          <div className="bg-white rounded-3xl border border-[#ebe9e1] max-w-2xl w-full p-6 sm:p-7 shadow-2xl my-auto max-h-[92vh] overflow-y-auto animate-ev-modal">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-xl font-extrabold text-[#111c14]">Upload Found Item</h2>
                <p className="text-xs text-[#6c776e] mt-0.5">
                  Images are embedded locally via OpenCLIP ViT-B/32 for instant similarity matching.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              {/* Multiple Image Upload */}
              <div>
                <label className="block text-xs font-bold text-[#2b3b2f] mb-1.5">
                  Item Photographs (1-5 images) <span className="text-red-500">*</span>
                </label>
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#cde7b0] rounded-2xl p-4 bg-[#faf9f5] hover:bg-[#f2f8ea] cursor-pointer transition-colors">
                  <IconUpload className="w-6 h-6 text-[#3e8c22] mb-1.5" />
                  <span className="text-xs font-bold text-[#111c14]">Click to select JPG, PNG or WEBP photos</span>
                  <span className="text-[11px] text-[#6c776e]">Max 5MB per photo, up to 5 photos</span>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp"
                    multiple
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
                {previews.length > 0 && (
                  <div className="flex flex-wrap gap-2.5 mt-3">
                    {previews.map((src, i) => (
                      <img
                        key={i}
                        src={src}
                        alt={`Preview ${i + 1}`}
                        className="w-16 h-16 rounded-xl object-cover border border-[#ebe9e1]"
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#2b3b2f] mb-1">Item Name *</label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Black Leather Wallet"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2b3b2f] mb-1">Category *</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da] text-xs"
                  >
                    {LF_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2b3b2f] mb-1">Color *</label>
                  <input
                    type="text"
                    required
                    value={form.color}
                    onChange={(e) => setForm({ ...form, color: e.target.value })}
                    placeholder="e.g. Black"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2b3b2f] mb-1">Brand (Optional)</label>
                  <input
                    type="text"
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    placeholder="e.g. Fossil"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2b3b2f] mb-1">Associated Event (Optional)</label>
                  <select
                    value={form.eventId}
                    onChange={(e) => setForm({ ...form, eventId: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da] text-xs"
                  >
                    <option value="">General Campus (No Specific Event)</option>
                    {events.map((ev) => (
                      <option key={ev._id} value={ev._id}>{ev.title}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2b3b2f] mb-1">Storage Location / Room Ref *</label>
                  <input
                    type="text"
                    required
                    value={form.storageLocation}
                    onChange={(e) => setForm({ ...form, storageLocation: e.target.value })}
                    placeholder="e.g. L&F Room 102, Locker B4"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da] text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2b3b2f] mb-1">Public Description *</label>
                <textarea
                  rows={2}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe visible characteristics without exposing secret verification details..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da] text-xs"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-gray-600 bg-gray-100 hover:bg-gray-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#0b2113] text-white hover:bg-[#143520] disabled:opacity-60"
                >
                  {submitting ? 'Generating AI Embedding & Saving...' : 'Publish Found Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {detailItem && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 animate-ev-backdrop">
          <div className="bg-white rounded-3xl border border-[#ebe9e1] max-w-lg w-full p-6 shadow-2xl animate-ev-modal">
            <div className="flex items-start justify-between mb-4">
              <div>
                <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${getStatusBadgeStyle(detailItem.status)}`}>
                  {formatStatusLabel(detailItem.status)}
                </span>
                <h3 className="text-lg font-extrabold text-[#111c14] mt-2">{detailItem.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailItem(null)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-sm"
              >
                ✕
              </button>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2 mb-4">
              {detailItem.imageUrls?.map((u, i) => (
                <img
                  key={i}
                  src={resolveMediaUrl(u)}
                  alt={detailItem.title}
                  className="w-28 h-24 rounded-xl object-cover border border-[#ebe9e1] shrink-0"
                />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs mb-4">
              <div className="bg-[#faf9f5] p-3 rounded-xl">
                <p className="text-[10px] uppercase font-bold text-gray-400">Category / Color</p>
                <p className="font-bold text-[#111c14] mt-0.5">{detailItem.category} • {detailItem.color}</p>
              </div>
              <div className="bg-[#faf9f5] p-3 rounded-xl">
                <p className="text-[10px] uppercase font-bold text-gray-400">
                  {detailItem.foundLocation ? 'Found Location & Date' : 'Logged Date'}
                </p>
                <p className="font-bold text-[#111c14] mt-0.5">
                  {detailItem.foundLocation
                    ? `${detailItem.foundLocation} (${formatDateShort(detailItem.foundDate)})`
                    : formatDateShort(detailItem.foundDate)}
                </p>
              </div>
              <div className="bg-[#faf9f5] p-3 rounded-xl">
                <p className="text-[10px] uppercase font-bold text-gray-400">Storage Location</p>
                <p className="font-mono font-bold text-[#111c14] mt-0.5">{detailItem.storageLocation}</p>
              </div>
              <div className="bg-[#faf9f5] p-3 rounded-xl">
                <p className="text-[10px] uppercase font-bold text-gray-400">Event</p>
                <p className="font-bold text-[#111c14] mt-0.5">{detailItem.eventId?.title || 'General Campus'}</p>
              </div>
            </div>
            <p className="text-xs text-[#536056] mb-3">{detailItem.description}</p>
            {detailItem.privateDetails && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 mb-4">
                <p className="font-extrabold uppercase text-[10px] text-amber-700 mb-0.5">
                  Private Verification Details
                </p>
                <p>{detailItem.privateDetails}</p>
              </div>
            )}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setDetailItem(null)}
                className="px-4 py-2 rounded-xl bg-[#0b2113] text-white text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editItem && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 animate-ev-backdrop">
          <div className="bg-white rounded-3xl border border-[#ebe9e1] max-w-lg w-full p-6 shadow-2xl animate-ev-modal">
            <h3 className="text-lg font-extrabold text-[#111c14] mb-4">Edit Found Item</h3>
            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              <input
                type="text"
                required
                value={editItem.title}
                onChange={(e) => setEditItem({ ...editItem, title: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da]"
                placeholder="Title"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={editItem.category}
                  onChange={(e) => setEditItem({ ...editItem, category: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da]"
                >
                  {LF_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input
                  type="text"
                  required
                  value={editItem.color}
                  onChange={(e) => setEditItem({ ...editItem, color: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da]"
                  placeholder="Color"
                />
              </div>
              <input
                type="text"
                required
                value={editItem.storageLocation}
                onChange={(e) => setEditItem({ ...editItem, storageLocation: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da]"
                placeholder="Storage Location"
              />
              <textarea
                rows={2}
                value={editItem.description}
                onChange={(e) => setEditItem({ ...editItem, description: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da]"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditItem(null)}
                  className="px-4 py-2 rounded-xl bg-gray-100 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-[#0b2113] text-white font-bold"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default FoundItemsManager;
