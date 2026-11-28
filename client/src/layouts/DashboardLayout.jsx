import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';
import NotificationDrawer from '../components/NotificationDrawer';

const DashboardLayout = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const mainRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    const el = mainRef.current;
    if (!el) return;
    el.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  const handleScroll = () => {
    if (!mainRef.current) return;
    setShowScrollTop(mainRef.current.scrollTop > 280);
  };

  const scrollToTop = () => {
    mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex h-screen bg-[#f7f6f1] dark:bg-[#07140c] dark:bg-[radial-gradient(ellipse_at_top_right,rgba(62,140,34,0.12),transparent_55%)] overflow-hidden transition-colors duration-300">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="flex-1 flex flex-col h-screen overflow-hidden min-w-0 relative">
        <Navbar onToggleSidebar={() => setMobileOpen((v) => !v)} />
        <NotificationDrawer />
        <main
          ref={mainRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto px-5 py-6 lg:px-10 lg:py-7 pb-16 scroll-smooth"
        >
          <div key={location.pathname} className="animate-ev-page">
            {children}
          </div>
        </main>

        {/* Smooth Floating Scroll-to-Top 3D Pill */}
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Scroll to top"
          className={`fixed bottom-6 right-6 z-30 w-11 h-11 rounded-full bg-[#0b2113] text-[#a8e86b] border border-[#a8e86b]/35 shadow-[0_10px_25px_rgba(11,33,19,0.28)] flex items-center justify-center transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(11,33,19,0.36)] active:scale-95 ${
            showScrollTop
              ? 'opacity-100 translate-y-0 pointer-events-auto'
              : 'opacity-0 translate-y-4 pointer-events-none'
          }`}
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="18 15 12 9 6 15" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default DashboardLayout;
