import React, { useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';

const CreateEvent = () => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Conference',
    date: '',
    time: '',
    venue: '',
    capacity: '',
    registrationDeadline: '',
    bannerImage: null,
    certificateTemplate: null
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { token } = useSelector(state => state.auth);

  const onChange = (e) => {
    if (e.target.name === 'bannerImage' || e.target.name === 'certificateTemplate') {
      setFormData({ ...formData, [e.target.name]: e.target.files[0] });
    } else {
      setFormData({ ...formData, [e.target.name]: e.target.value });
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const config = { headers: { 
        Authorization: `Bearer ${token}`,
        'Content-Type': 'multipart/form-data'
      }};
      
      const submitData = new FormData();
      for (const key in formData) {
        submitData.append(key, formData[key]);
      }

      await axios.post('http://localhost:5000/api/events', submitData, config);
      navigate('/dashboard/organizer');
    } catch (err) {
      console.error(err);
      alert('Error submitting proposal: ' + (err.response?.data?.error || err.message));
    }
    setLoading(false);
  };

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto py-8">
        <h1 className="text-3xl font-bold tracking-tight mb-2 text-brand-dark">Event Proposal</h1>
        <p className="text-gray-500 mb-8">Submit a new event proposal for admin review. Once approved, it will be visible to students.</p>

        <form onSubmit={onSubmit} className="bg-white border border-gray-200 rounded-3xl p-8 shadow-sm space-y-6">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Event Title</label>
            <input type="text" name="title" required value={formData.title} onChange={onChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-brand-accent focus:ring focus:ring-brand-accent focus:ring-opacity-50" placeholder="e.g., Global Tech Summit" />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Event Poster / Banner</label>
            <input type="file" name="bannerImage" accept="image/*" onChange={onChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-brand-accent focus:ring focus:ring-brand-accent focus:ring-opacity-50" />
            <p className="text-xs text-gray-500 mt-1">Optional. JPG, PNG formats up to 5MB.</p>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Custom Certificate Template</label>
            <input type="file" name="certificateTemplate" accept="image/*" onChange={onChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-brand-accent focus:ring focus:ring-brand-accent focus:ring-opacity-50" />
            <p className="text-xs text-gray-500 mt-1">Optional. Upload a blank certificate image. The student's name will be printed centrally over it.</p>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Description</label>
            <textarea name="description" required rows="4" value={formData.description} onChange={onChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-brand-accent focus:ring focus:ring-brand-accent focus:ring-opacity-50" placeholder="Detailed description of the event..."></textarea>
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
              <input type="text" name="venue" required value={formData.venue} onChange={onChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-brand-accent focus:ring focus:ring-brand-accent focus:ring-opacity-50" placeholder="e.g., Main Auditorium" />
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
              <input type="number" name="capacity" required min="1" value={formData.capacity} onChange={onChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-brand-accent focus:ring focus:ring-brand-accent focus:ring-opacity-50" placeholder="e.g., 500" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Registration Deadline</label>
              <input type="date" name="registrationDeadline" required value={formData.registrationDeadline} onChange={onChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-brand-accent focus:ring focus:ring-brand-accent focus:ring-opacity-50" />
            </div>
          </div>

          <div className="pt-6 flex justify-end">
            <button type="button" onClick={() => navigate(-1)} className="px-6 py-3 mr-4 text-sm font-bold text-gray-500 hover:text-brand-dark">Cancel</button>
            <button type="submit" disabled={loading} className="bg-brand-dark text-white px-8 py-3 rounded-xl text-sm font-bold shadow-md hover:bg-opacity-90 disabled:opacity-50 transition-colors">
              {loading ? 'Submitting...' : 'Submit Proposal'}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default CreateEvent;
