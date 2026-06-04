import React from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  CalendarDays, 
  MessageSquare, 
  MessageCircle,
  Ticket, 
  GraduationCap, 
  ShieldAlert, 
  Settings, 
  LogOut
} from 'lucide-react';

const Navbar = ({ currentPage, setCurrentPage }) => {
  const { user, logout } = useAuth();

  if (!user) return null;

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['student', 'organizer', 'admin'] },
    { id: 'events', label: 'Events Portal', icon: CalendarDays, roles: ['student', 'organizer', 'admin'] },
    { id: 'chat', label: 'Community Chats', icon: MessageCircle, roles: ['student', 'organizer', 'admin'] },
    { id: 'qa', label: 'Q&A Forum', icon: MessageSquare, roles: ['student', 'organizer', 'admin'] },
    { id: 'tickets', label: 'My Tickets', icon: Ticket, roles: ['student'] },
    { id: 'placement', label: 'Practice Zone', icon: GraduationCap, roles: ['student'] },
    { id: 'organizer', label: 'Organizer Hub', icon: ShieldAlert, roles: ['organizer', 'admin'] },
    { id: 'admin', label: 'System Admin', icon: Settings, roles: ['admin'] }
  ];

  const filteredItems = menuItems.filter(item => item.roles.includes(user.role));

  const getInitials = (name) => {
    return name
      .split(' ')
      .map(n => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  return (
    <aside className="sidebar">
      {/* Brand Header */}
      <div className="logo-container">
        <div className="logo-icon">E</div>
        <div className="logo-text">
          <h2>Evanger</h2>
          <span>Event & Transport</span>
        </div>
      </div>

      {/* Navigation List */}
      <nav style={{ flex: 1 }}>
        <ul className="nav-links">
          {filteredItems.map(item => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <li key={item.id} className={`nav-item ${isActive ? 'active' : ''}`}>
                <a 
                  href={`#${item.id}`} 
                  onClick={(e) => {
                    e.preventDefault();
                    setCurrentPage(item.id);
                  }}
                >
                  <Icon size={20} />
                  <span>{item.label}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* User Profile Footer */}
      <div className="user-profile-summary">
        <div className="avatar">
          {user.photo ? (
            <img src={user.photo} alt={user.name} />
          ) : (
            getInitials(user.name)
          )}
        </div>
        <div className="user-info">
          <h4>{user.name}</h4>
          <span>{user.role}</span>
        </div>
        <button className="logout-btn" onClick={logout} title="Log Out">
          <LogOut size={20} />
        </button>
      </div>
    </aside>
  );
};

export default Navbar;
