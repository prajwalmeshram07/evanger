import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../store/authSlice';

const Sidebar = () => {
  const location = useLocation();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  const onLogout = () => {
    dispatch(logout());
  };

  const menuItems = [
    { name: user?.role === 'student' ? 'Home' : 'Dashboard', icon: '📊', path: user?.role === 'student' ? '/dashboard/student' : `/dashboard/${user?.role}` },
    { name: 'Events', icon: '📅', path: '/events' },
    { name: 'Community', icon: '💬', path: '/community' },
    ...(user?.role === 'student' ? [
      { name: 'My Registrations', icon: '🎫', path: '/my-registrations' },
      { name: 'My Teams', icon: '🤝', path: '/my-teams' },
      { name: 'Certificates', icon: '🎓', path: '/certificates' }
    ] : []),
    ...(user?.role !== 'student' ? [
      { name: 'Participants', icon: '👥', path: '/participants' },
      { name: 'Volunteers', icon: '🙌', path: '/volunteers' },
      { name: 'Analytics', icon: '📈', path: '/analytics' },
    ] : [])
  ];

  return (
    <div className="w-64 bg-brand-dark text-white flex flex-col h-full border-r border-gray-800">
      <div className="p-6">
        <h2 className="text-2xl font-bold tracking-tight">Evanger</h2>
        <p className="text-xs text-gray-400 mt-1 uppercase tracking-wider">Premium Management</p>
      </div>

      <nav className="flex-1 px-4 space-y-2 mt-4">
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.name}
              to={item.path}
              className={`flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-colors ${
                isActive 
                  ? 'bg-[#c6d7cd] text-brand-dark' 
                  : 'text-gray-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="mr-3">{item.icon}</span>
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-gray-800">
        <button 
          onClick={onLogout}
          className="flex items-center px-4 py-3 text-sm font-medium rounded-xl text-gray-300 hover:bg-white/10 hover:text-white w-full transition-colors"
        >
          <span className="mr-3">🚪</span> Logout
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
