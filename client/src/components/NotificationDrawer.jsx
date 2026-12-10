import React, { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { closeDrawer, markAsRead, markAllAsRead, fetchNotifications } from '../store/notificationSlice';

const getRoleBadge = (role) => {
  switch (role) {
    case 'organizer': return <span className="text-[10px] bg-green-50 text-green-700 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider flex items-center border border-green-200"><span className="mr-1">🟢</span> Organizer</span>;
    case 'admin': return <span className="text-[10px] bg-red-50 text-red-700 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider flex items-center border border-red-200"><span className="mr-1">🔴</span> Admin</span>;
    case 'LOST_FOUND_ADMIN': return <span className="text-[10px] bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider flex items-center border border-emerald-200"><span className="mr-1">🛡</span> L&amp;F Admin</span>;
    case 'volunteer': return <span className="text-[10px] bg-orange-50 text-orange-700 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider flex items-center border border-orange-200"><span className="mr-1">🟠</span> Volunteer</span>;
    default: return <span className="text-[10px] bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider flex items-center border border-gray-200"><span className="mr-1">⚪</span> Student</span>;
  }
};

const formatTimeAgo = (dateString) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);
  
  if (diffInSeconds < 60) return `${diffInSeconds} seconds ago`;
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes} minutes ago`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours} hours ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays === 1) return 'Yesterday';
  return `${diffInDays} days ago`;
};

const NotificationDrawer = () => {
  const dispatch = useDispatch();
  const { isDrawerOpen, items, unreadCount, loading } = useSelector(state => state.notifications);
  const drawerRef = useRef(null);

  // Close drawer on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (drawerRef.current && !drawerRef.current.contains(event.target)) {
        dispatch(closeDrawer());
      }
    };
    if (isDrawerOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isDrawerOpen, dispatch]);

  if (!isDrawerOpen) return null;

  return (
    <>
      {/* Backdrop overlay */}
      <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40 transition-opacity" />
      
      {/* Slide-out Drawer */}
      <div 
        ref={drawerRef}
        className="fixed inset-y-0 right-0 z-50 w-full max-w-sm bg-[#FAF9F6] dark:bg-[#08160d] shadow-2xl flex flex-col transform transition-transform duration-300 ease-in-out border-l border-[#E8E4D9] dark:border-[#1b3625] animate-ev-dropdown"
      >
        <div className="p-5 border-b border-[#E8E4D9] dark:border-[#1b3625] bg-white dark:bg-[#0c1d13] flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-[#2C362B] dark:text-[#eef5ef] flex items-center">
              Notifications
              {unreadCount > 0 && (
                <span className="ml-3 bg-[#2C362B] dark:bg-[#a8e86b] text-[#FAF9F6] dark:text-[#07140c] text-xs font-bold px-2 py-1 rounded-full">
                  {unreadCount} New
                </span>
              )}
            </h2>
          </div>
          <button 
            onClick={() => dispatch(closeDrawer())}
            className="text-gray-400 hover:text-gray-600 bg-gray-50 hover:bg-gray-100 p-2 rounded-full transition-colors"
          >
            ✕
          </button>
        </div>

        {unreadCount > 0 && (
          <div className="px-5 py-3 border-b border-[#E8E4D9] flex justify-between items-center bg-[#fcfbf9]">
            <span className="text-sm font-medium text-gray-500">Mark everything as read?</span>
            <button 
              onClick={() => dispatch(markAllAsRead())}
              className="text-xs font-bold text-[#8A9A86] hover:text-[#2C362B] transition-colors"
            >
              Mark All Read
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto bg-[#FAF9F6]">
          {loading && items.length === 0 ? (
            <div className="p-8 text-center text-gray-500">Loading notifications...</div>
          ) : items.length === 0 ? (
            <div className="p-12 flex flex-col items-center justify-center text-center">
              <span className="text-4xl mb-4">📭</span>
              <h3 className="text-lg font-bold text-[#2C362B] mb-1">You're all caught up!</h3>
              <p className="text-sm text-gray-500">No new notifications right now.</p>
            </div>
          ) : (
            <div className="divide-y divide-[#E8E4D9]">
              {items.map(notif => (
                <div 
                  key={notif._id} 
                  className={`p-5 transition-colors relative hover:bg-white ${notif.isRead ? 'opacity-70 bg-[#FAF9F6]' : 'bg-white'}`}
                  onClick={() => !notif.isRead && dispatch(markAsRead(notif._id))}
                >
                  {!notif.isRead && (
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#8A9A86]" />
                  )}
                  
                  <div className="flex items-start gap-4">
                    {notif.senderId ? (
                      <div className="relative">
                        <img 
                          src={notif.senderId.profilePic || `https://ui-avatars.com/api/?name=${encodeURIComponent(notif.senderId.name)}&background=8A9A86&color=fff`} 
                          alt="Avatar" 
                          className="w-12 h-12 rounded-full object-cover border-2 border-[#E8E4D9]"
                        />
                        <div className="absolute -bottom-2 -right-2">
                          {getRoleBadge(notif.senderId.role)}
                        </div>
                      </div>
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-[#E8E4D9] flex items-center justify-center text-xl">
                        🤖
                      </div>
                    )}
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start mb-1">
                        <h4 className="font-bold text-[#2C362B] text-sm truncate pr-2">
                          {notif.senderId ? notif.senderId.name : 'System'}
                        </h4>
                        <span className="text-[10px] font-medium text-gray-400 whitespace-nowrap">
                          {formatTimeAgo(notif.createdAt)}
                        </span>
                      </div>
                      
                      <p className="text-xs font-bold text-[#2C362B] mb-1">{notif.title}</p>
                      <p className="text-sm text-gray-600 line-clamp-2 leading-relaxed">{notif.message}</p>
                      
                      {notif.actionUrl && (
                        <Link 
                          to={notif.actionUrl}
                          onClick={() => dispatch(closeDrawer())}
                          className="mt-3 inline-block text-xs font-bold text-[#8A9A86] hover:text-[#2C362B] hover:underline"
                        >
                          View Details →
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-[#E8E4D9] bg-white text-center">
          <Link 
            to="/notifications" 
            onClick={() => dispatch(closeDrawer())}
            className="text-sm font-bold text-[#2C362B] hover:text-[#8A9A86] transition-colors"
          >
            View All Notifications
          </Link>
        </div>
      </div>
    </>
  );
};

export default NotificationDrawer;
