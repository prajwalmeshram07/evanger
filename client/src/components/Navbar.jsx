import React, { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { toggleDrawer, fetchNotifications, addRealtimeNotification } from '../store/notificationSlice';
import { io } from 'socket.io-client';

const Navbar = () => {
  const { user } = useSelector((state) => state.auth);
  const { unreadCount } = useSelector((state) => state.notifications);
  const dispatch = useDispatch();

  useEffect(() => {
    if (user) {
      dispatch(fetchNotifications());

      const socket = io('http://localhost:5000');
      
      socket.on('connect', () => {
        socket.emit('join_user', user._id || user.id);
      });

      socket.on('new_notification', (data) => {
        dispatch(addRealtimeNotification(data));
      });

      return () => {
        socket.disconnect();
      };
    }
  }, [user, dispatch]);

  return (
    <header className="bg-brand-light border-b border-gray-200 h-20 flex items-center justify-between px-8">
      <div className="flex-1 max-w-xl">
        <div className="relative">
          <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-gray-400">
            🔍
          </span>
          <input 
            type="text" 
            placeholder="Search events, communities..." 
            className="w-full bg-gray-100 border-none rounded-full py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-brand-accent transition-all"
          />
        </div>
      </div>

      <div className="flex items-center ml-4 space-x-6">
        <button 
          onClick={() => dispatch(toggleDrawer())} 
          className="text-gray-500 hover:text-brand-dark relative p-1"
        >
          <span className="text-xl">🔔</span>
          {unreadCount > 0 && (
            <span className="absolute top-0 right-0 transform translate-x-1/4 -translate-y-1/4 bg-red-500 text-white text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center border-2 border-white shadow-sm">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>
        <div className="flex items-center pl-6 border-l border-gray-200">
          <div className="text-right mr-3 hidden md:block">
            <p className="text-sm font-bold text-brand-dark">{user?.name}</p>
            <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-brand-accent flex items-center justify-center text-white font-bold text-sm">
            {user?.name?.charAt(0) || 'U'}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
