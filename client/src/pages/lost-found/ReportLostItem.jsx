import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';
import DashboardLayout from '../../layouts/DashboardLayout';
import { IconUpload } from '../../components/Icons';
import { API_BASE_URL, getAuthConfig } from '../../utils/api';
import { LF_CATEGORIES, lostFoundApi } from '../../utils/lostFoundApi';

const ReportLostItem = () => {
  const { user, token } = useSelector((state) => state.auth);
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [hasVolunteerDuty, setHasVolunteerDuty] = useState(false);
  const [reporterContext, setReporterContext] = useState('student');

  const [form, setForm] = useState({
    title: '',
    category: 'Wallet',
    color: '',
    brand: '',
    lostDate: new Date().toISOString().split('T')[0],
    location: '',
    eventId: '',
    description: '',
  });
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [activePreviewIdx, setActivePreviewIdx] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const base = API_BASE_URL || 'http://localhost:5000';
    axios
      .get(`${base}/api/events?status=all`)
      .then((res) => setEvents(res.data.data || []))
      .catch(() => {});

    if (user?.role === 'volunteer') {
      setHasVolunteerDuty(true);
      setReporterContext('volunteer');
    } else if (user?.role === 'student') {
      axios
        .get(`${base}/api/volunteers/me`, getAuthConfig(token))
        .then((res) => {
          if ((res.data.data || []).length > 0) {
            setHasVolunteerDuty(true);
          }
        })
        .catch(() => {});
    }
  }, [user, token]);

  const handleFilesSelected = (e) => {
    const incoming = Array.from(e.target.files || []);
    if (incoming.length === 0) return;
    const merged = [...files, ...incoming].slice(0, 5);
    setFiles(merged);
    setPreviews(merged.map((f) => URL.createObjectURL(f)));
    setActivePreviewIdx(0);
  };

  const removeImage = (idx) => {
    const nextFiles = files.filter((_, i) => i !== idx);
    setFiles(nextFiles);
    setPreviews(nextFiles.map((f) => URL.createObjectURL(f)));
    setActivePreviewIdx(0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (files.length === 0) {
      setError('Please upload at least one photograph so local AI can search for matches.');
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
      fd.append('reporterContext', reporterContext);
      files.forEach((f) => fd.append('images', f));

      const res = await lostFoundApi.createLostItem(fd, token);
      const created = res.data.data;
      const initialMatches = res.data.initialMatches || [];
      navigate(`/lost-found/matches/${created._id}`, {
        state: { initialMatches, lostItem: created },
      });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit lost item report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-5">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs font-bold text-[#68756b]">
          <Link to="/lost-found" className="hover:text-[#1B2820]">
            ← Lost &amp; Found
          </Link>
          <span>›</span>
          <span className="text-[#1B2820]">Report Lost Item</span>
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111c14] tracking-tight">
            Report a Lost Item
          </h1>
          <p className="text-xs sm:text-sm text-[#68756b] mt-1">
            Provide item details and a clear photo so our local OpenCLIP AI can find the best match.
          </p>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
            {error}
          </div>
        )}

        {/* 2-Column Report Card (Matches Screen 2) */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl border border-[#ebe9e1] p-6 sm:p-8 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-7"
        >
          {/* Left Column: Image Upload + Previews */}
          <div className="lg:col-span-5 space-y-3">
            <div className="aspect-[4/3] rounded-2xl bg-[#f7f6f1] border-2 border-dashed border-[#d6e2d9] overflow-hidden flex items-center justify-center relative">
              {previews.length > 0 ? (
                <img
                  src={previews[activePreviewIdx]}
                  alt="Lost item preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer p-6 text-center hover:bg-[#edf6df]/40 transition-colors">
                  <div className="w-12 h-12 rounded-2xl bg-[#e6f5d5] text-[#286313] flex items-center justify-center mb-3">
                    <IconUpload className="w-6 h-6" />
                  </div>
                  <p className="text-xs font-extrabold text-[#111c14]">Upload Item Photograph</p>
                  <p className="text-[11px] text-[#6c776e] mt-1">
                    JPG, PNG or WEBP • Max 5MB (up to 5 photos)
                  </p>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp"
                    multiple
                    onChange={handleFilesSelected}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            {/* Thumbnail Strip + '+' Slot */}
            <div className="flex items-center gap-2.5 flex-wrap">
              {previews.map((src, idx) => (
                <div key={idx} className="relative group">
                  <button
                    type="button"
                    onClick={() => setActivePreviewIdx(idx)}
                    className={`w-16 h-16 rounded-xl overflow-hidden border-2 transition-all ${
                      activePreviewIdx === idx ? 'border-[#286313] scale-105' : 'border-[#ebe9e1]'
                    }`}
                  >
                    <img src={src} alt={`Thumb ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center opacity-90 hover:opacity-100"
                    title="Remove photo"
                  >
                    ✕
                  </button>
                </div>
              ))}

              {files.length < 5 && (
                <label className="w-16 h-16 rounded-xl border-2 border-dashed border-[#c7d6c9] bg-[#faf9f5] hover:bg-[#edf6df] flex items-center justify-center text-lg font-bold text-[#286313] cursor-pointer transition-colors">
                  +
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp"
                    multiple
                    onChange={handleFilesSelected}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            {hasVolunteerDuty && user?.role === 'student' && (
              <div className="p-3.5 rounded-2xl bg-[#F9F6F0] border border-[#ebe9e1] text-xs">
                <p className="font-bold text-[#1B2820] mb-1.5">Reporting Role Context</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setReporterContext('student')}
                    className={`flex-1 py-1.5 rounded-lg font-bold ${
                      reporterContext === 'student' ? 'bg-[#1B2820] text-white' : 'bg-white border border-[#ebe9e1] text-[#536056]'
                    }`}
                  >
                    Student
                  </button>
                  <button
                    type="button"
                    onClick={() => setReporterContext('volunteer')}
                    className={`flex-1 py-1.5 rounded-lg font-bold ${
                      reporterContext === 'volunteer' ? 'bg-[#1B2820] text-white' : 'bg-white border border-[#ebe9e1] text-[#536056]'
                    }`}
                  >
                    Volunteer
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Structured Form */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-[#2b3b2f] mb-1">
                  Item Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Wallet"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da] text-xs sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2b3b2f] mb-1">
                  Category <span className="text-red-500">*</span>
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da] text-xs sm:text-sm"
                >
                  {LF_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2b3b2f] mb-1">
                  Color <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.color}
                  onChange={(e) => setForm({ ...form, color: e.target.value })}
                  placeholder="e.g. Black"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da] text-xs sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2b3b2f] mb-1">
                  Brand (Optional)
                </label>
                <input
                  type="text"
                  value={form.brand}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                  placeholder="e.g. Fossil"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da] text-xs sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2b3b2f] mb-1">
                  Lost Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={form.lostDate}
                  onChange={(e) => setForm({ ...form, lostDate: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da] text-xs sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2b3b2f] mb-1">
                  Last Seen Location <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="e.g. CSE Block"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da] text-xs sm:text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#2b3b2f] mb-1">
                Associated Event (Optional)
              </label>
              <select
                value={form.eventId}
                onChange={(e) => setForm({ ...form, eventId: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da] text-xs sm:text-sm"
              >
                <option value="">General Campus / Not Event Specific</option>
                {events.map((ev) => (
                  <option key={ev._id} value={ev._id}>{ev.title}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#2b3b2f] mb-1">
                Description <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={3}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe distinguishing marks, stickers, compartments, or context..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf9f5] border border-[#e5e3da] text-xs sm:text-sm"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Link
                to="/lost-found"
                className="px-5 py-3 rounded-xl border border-[#e5e3da] bg-white hover:bg-[#faf9f5] text-xs font-bold text-[#2C362B]"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={submitting}
                className="ev-shimmer-hover px-6 py-3 rounded-xl bg-[#1B2820] hover:bg-[#2C362B] text-white text-xs font-bold shadow-md disabled:opacity-60"
              >
                {submitting ? 'Analyzing Photo with OpenCLIP...' : 'Submit Report & Find Matches'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default ReportLostItem;
