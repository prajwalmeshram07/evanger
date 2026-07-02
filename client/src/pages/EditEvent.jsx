import React, { useState, useEffect } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';

const EditEvent = () => {
  const { id } = useParams();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Conference',
    date: '',
    time: '',
    venue: '',
    capacity: '',
    registrationDeadline: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();
  const { token, user } = useSelector(state => state.auth);

  useEffect(() => {
    const fetchEvent = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/events/${id}`);
        const ev = res.data.data;
        // Format dates for input fields
        const formattedDate = new Date(ev.date).toISOString().split('T')[0];
        const formattedDeadline = new Date(ev.registrationDeadline).toISOString().split('T')[0];

        setFormData({
          title: ev.title,
          description: ev.description,
          category: ev.category,
          date: formattedDate,
          time: ev.time,
          venue: ev.venue,
          capacity: ev.capacity,
          registrationDeadline: formattedDeadline
        });
      } catch (err) {
        console.error(err);
        alert('Error loading event');
      }
      setLoading(false);
    };
    fetchEvent();
  }, [id]);

  const onChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const config = { headers: { Authorization: `Bearer ${token || localStorage.getItem('eventflow_token')}` } };
      await axios.put(`http://localhost:5000/api/events/${id}`, formData, config);
      navigate('/dashboard/organizer');
    } catch (err) {
      console.error(err);
      alert('Error updating event: ' + (err.response?.data?.error || err.message));
    }
    setSaving(false);
  };

  if (loading) return <DashboardLayout><div className="p-8">Loading...</div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto py-8">
        <h1 className="text-3xl font-bold tracking-tight mb-2 text-brand-dark">Edit Event</h1>
        <p className="text-gray-500 mb-8">Update your event details. These changes will reflect immediately.</p>

        <form onSubmit={onSubmit} className="bg-white border border-gray-200 rounded-3xl p-8 shadow-sm space-y-6">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Event Title</label>
            <input type="text" name="title" required value={formData.title} onChange={onChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-brand-accent focus:ring focus:ring-brand-accent focus:ring-opacity-50" />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Description</label>
            <textarea name="description" required rows="4" value={formData.description} onChange={onChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-brand-accent focus:ring focus:ring-brand-accent focus:ring-opacity-50"></textarea>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Category</label>
              <select name="category" value={formData.category} onChange={onChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-brand-accent focus:ring focus:ring-brand-accent focus:ring-opacity-50">
                <option>Conference</option>
                <option>Workshop</option>
                <option>Hackathon</option>
                <option>Seminar</option>
                <option>Cultural</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Venue</label>
              <input type="text" name="venue" required value={formData.venue} onChange={onChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-brand-accent focus:ring focus:ring-brand-accent focus:ring-opacity-50" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Date</label>
              <input type="date" name="date" required value={formData.date} onChange={onChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-brand-accent focus:ring focus:ring-brand-accent focus:ring-opacity-50" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Time</label>
              <input type="time" name="time" required value={formData.time} onChange={onChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-brand-accent focus:ring focus:ring-brand-accent focus:ring-opacity-50" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Capacity</label>
              <input type="number" name="capacity" required min="1" value={formData.capacity} onChange={onChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-brand-accent focus:ring focus:ring-brand-accent focus:ring-opacity-50" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Registration Deadline</label>
              <input type="date" name="registrationDeadline" required value={formData.registrationDeadline} onChange={onChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-brand-accent focus:ring focus:ring-brand-accent focus:ring-opacity-50" />
            </div>
          </div>

          <div className="pt-6 flex justify-end">
            <button type="button" onClick={() => navigate(-1)} className="px-6 py-3 mr-4 text-sm font-bold text-gray-500 hover:text-brand-dark">Cancel</button>
            <button type="submit" disabled={saving} className="bg-brand-dark text-white px-8 py-3 rounded-xl text-sm font-bold shadow-md hover:bg-opacity-90 disabled:opacity-50 transition-colors">
              {saving ? 'Saving...' : 'Update Event'}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default EditEvent;
