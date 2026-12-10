import React, { useEffect } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useDispatch, useSelector } from 'react-redux';
import { fetchNotifications, markAsRead, markAllAsRead } from '../store/notificationSlice';
import { Link } from 'react-router-dom';

const NotificationsPage = () => {
  const dispatch = useDispatch();
  const { items, loading, unreadCount } = useSelector(state => state.notifications);

  useEffect(() => {
    dispatch(fetchNotifications());
  }, [dispatch]);

  const getRoleBadge = (role) => {
    switch (role) {
      case 'organizer': return <span className="text-xs bg-green-50 text-green-700 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider flex items-center border border-green-200 w-fit"><span className="mr-1.5">🟢</span> Organizer</span>;
      case 'admin': return <span className="text-xs bg-red-50 text-red-700 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider flex items-center border border-red-200 w-fit"><span className="mr-1.5">🔴</span> Admin</span>;
      case 'LOST_FOUND_ADMIN': return <span className="text-xs bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider flex items-center border border-emerald-200 w-fit"><span className="mr-1.5">🛡</span> L&amp;F Admin</span>;
      case 'volunteer': return <span className="text-xs bg-orange-50 text-orange-700 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider flex items-center border border-orange-200 w-fit"><span className="mr-1.5">🟠</span> Volunteer</span>;
      default: return <span className="text-xs bg-gray-100 text-gray-700 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider flex items-center border border-gray-200 w-fit"><span className="mr-1.5">⚪</span> Student</span>;
    }
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' at ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-[#2C362B] mb-2">Notification Center</h1>
            <p className="text-gray-500">View and manage all your alerts and updates.</p>
          </div>
          <div className="flex space-x-3">
            {unreadCount > 0 && (
              <button 
                onClick={() => dispatch(markAllAsRead())}
                className="bg-[#FAF9F6] text-[#2C362B] border border-[#E8E4D9] px-4 py-2 rounded-lg font-bold text-sm hover:bg-[#E8E4D9] transition-colors shadow-sm"
              >
                Mark all as read
              </button>
            )}
            <button className="bg-[#2C362B] text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-opacity-90 transition-colors shadow-sm">
              Notification Settings
            </button>
          </div>
        </div>

        <div className="bg-white border border-[#E8E4D9] rounded-2xl shadow-sm overflow-hidden">
          {loading && items.length === 0 ? (
            <div className="p-12 text-center text-gray-500">Loading notifications...</div>
          ) : items.length === 0 ? (
            <div className="p-20 flex flex-col items-center justify-center text-center">
              <span className="text-6xl mb-6">📭</span>
              <h3 className="text-2xl font-bold text-[#2C362B] mb-2">You're all caught up!</h3>
              <p className="text-gray-500">You don't have any notifications yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-[#E8E4D9]">
              {items.map(notif => (
                <div 
                  key={notif._id} 
                  className={`p-6 md:p-8 flex flex-col md:flex-row gap-6 transition-colors ${notif.isRead ? 'bg-[#FAF9F6]' : 'bg-white'}`}
                >
                  <div className="flex-shrink-0 relative">
                    {notif.senderId ? (
                      <img 
                        src={notif.senderId.profilePic || `https://ui-avatars.com/api/?name=${encodeURIComponent(notif.senderId.name)}&background=8A9A86&color=fff`} 
                        alt="Avatar" 
                        className="w-16 h-16 rounded-full object-cover shadow-sm border-2 border-[#E8E4D9]"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-full bg-[#E8E4D9] flex items-center justify-center text-3xl shadow-sm">
                        🤖
                      </div>
                    )}
                    {!notif.isRead && (
                      <div className="absolute top-0 right-0 w-4 h-4 bg-red-500 rounded-full border-2 border-white shadow-sm" />
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-2 mb-3">
                      <div>
                        {notif.senderId ? (
                          <div className="flex items-center gap-3 mb-2">
                            <h4 className="font-bold text-lg text-[#2C362B]">{notif.senderId.name}</h4>
                            {getRoleBadge(notif.senderId.role)}
                          </div>
                        ) : (
                          <div className="flex items-center gap-3 mb-2">
                            <h4 className="font-bold text-lg text-[#2C362B]">System</h4>
                            {getRoleBadge('admin')}
                          </div>
                        )}
                        <h5 className="font-bold text-[#2C362B] mb-1">{notif.title}</h5>
                      </div>
                      <span className="text-sm font-medium text-[#8A9A86] whitespace-nowrap">
                        {formatTime(notif.createdAt)}
                      </span>
                    </div>
                    
                    <p className="text-gray-600 leading-relaxed mb-4">{notif.message}</p>
                    
                    <div className="flex items-center gap-4">
                      {notif.actionUrl && (
                        <Link 
                          to={notif.actionUrl}
                          className="bg-[#FAF9F6] text-[#2C362B] border border-[#E8E4D9] px-4 py-2 rounded-lg font-bold text-xs hover:bg-[#E8E4D9] transition-colors shadow-sm"
                        >
                          View Details
                        </Link>
                      )}
                      
                      {!notif.isRead && (
                        <button 
                          onClick={() => dispatch(markAsRead(notif._id))}
                          className="text-[#8A9A86] hover:text-[#2C362B] font-bold text-xs transition-colors"
                        >
                          Mark as read
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default NotificationsPage;
