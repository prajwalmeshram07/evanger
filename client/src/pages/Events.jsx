import React, { useEffect, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

const Events = () => {
  const { user, token } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        // Fetches accepted events by default per our controller logic
        const res = await axios.get('http://localhost:5000/api/events');
        setEvents(res.data.data);
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    };
    fetchEvents();
  }, []);

  const handleRegister = (eventId) => {
    navigate(`/events/${eventId}/register`);
  };

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight mb-2 text-brand-dark">Upcoming Events</h1>
          <p className="text-gray-500">Discover and register for amazing experiences.</p>
        </div>

        {loading ? (
          <p className="text-gray-500 text-sm">Loading events...</p>
        ) : events.length === 0 ? (
          <div className="text-center py-12 bg-[#f4f3f0] rounded-2xl border border-dashed border-gray-300">
             <p className="text-gray-500 text-sm">No upcoming events available at the moment.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map(event => {
              const imgUrl = event.bannerImage && event.bannerImage.startsWith('/uploads') 
                ? `http://localhost:5000${event.bannerImage}` 
                : (event.bannerImage !== 'no-photo.jpg' ? event.bannerImage : null);

              return (
              <div key={event._id} className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col h-full overflow-hidden">
                {imgUrl && (
                  <div className="h-40 -mx-6 -mt-6 mb-4 relative">
                    <img src={imgUrl} alt={event.title} className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="flex justify-between items-start mb-4">
                  <span className="bg-[#d4e4ce] text-[#586755] text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider">{event.category}</span>
                  <span className="text-xs font-bold text-gray-500">{new Date(event.date).toLocaleDateString()}</span>
                </div>
                <h2 className="text-xl font-bold text-brand-dark mb-2">{event.title}</h2>
                <p className="text-sm text-gray-600 mb-6 flex-grow">{event.description}</p>
                
                <div className="border-t border-gray-100 pt-4 mt-auto">
                  <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
                    <p className="text-gray-500 text-sm mb-4">{new Date(event.date).toLocaleDateString()} at {event.venue}</p>
                  </div>
              
                <div className="flex justify-between items-center mb-6">
                  <div className="text-sm">
                    <span className="font-bold text-brand-dark">{event.registeredCount || 0}</span>
                    <span className="text-gray-500"> / {event.capacity} Registered</span>
                  </div>
                  <div className="text-sm font-bold text-green-600">
                    {Math.max(0, event.capacity - (event.registeredCount || 0))} Remaining
                  </div>
                </div>

                <div className="flex gap-2 mb-4">
                  <Link to={`/events/${event._id}/forum`} className="flex-1 bg-gray-100 text-brand-dark text-center px-3 py-2 rounded-xl text-xs font-bold hover:bg-gray-200 transition-colors">
                    💬 Q&A Forum
                  </Link>
                  <Link to={`/events/${event._id}/bus`} className="flex-1 bg-gray-100 text-brand-dark text-center px-3 py-2 rounded-xl text-xs font-bold hover:bg-gray-200 transition-colors">
                    🚌 Track Bus
                  </Link>
                </div>

                  {user?.role === 'student' ? (
                <div>
                  {event.status === 'ended' ? (
                    <button disabled className="w-full bg-gray-200 text-gray-500 px-4 py-3 rounded-xl text-sm font-bold shadow-sm cursor-not-allowed">
                      Event Ended
                    </button>
                  ) : event.isRegistrationClosed ? (
                    <button disabled className="w-full bg-red-100 text-red-500 px-4 py-3 rounded-xl text-sm font-bold shadow-sm cursor-not-allowed border border-red-200">
                      Registration Closed
                    </button>
                  ) : !event.isRegistrationPublished ? (
                    <button disabled className="w-full bg-gray-200 text-gray-500 px-4 py-3 rounded-xl text-sm font-bold shadow-sm cursor-not-allowed">
                      Coming Soon
                    </button>
                  ) : (
                    <button 
                      onClick={() => handleRegister(event._id)}
                      className={`w-full text-white px-4 py-3 rounded-xl text-sm font-bold shadow-md transition-colors ${(event.registeredCount || 0) >= event.capacity ? 'bg-orange-500 hover:bg-orange-600' : 'bg-brand-dark hover:bg-opacity-90'}`}
                    >
                      {(event.registeredCount || 0) >= event.capacity ? 'Join Waitlist' : 'Register Now'}
                    </button>
                  )}
                </div>
                  ) : (
                    <button disabled className="w-full bg-gray-100 text-gray-400 px-4 py-3 rounded-xl text-sm font-bold cursor-not-allowed">
                      Students Only
                    </button>
                  )}
                </div>
              </div>
            )})}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Events;
