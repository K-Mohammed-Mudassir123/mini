import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

const BottomNav = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    {
      icon: '🏠',
      label: 'Home',
      path: '/doctors',
      active: location.pathname === '/doctors'
    },
    {
      icon: '📱',
      label: 'QR Scan',
      path: '/qr-scanner',
      active: location.pathname === '/qr-scanner'
    },
    {
      icon: '📅',
      label: 'Appointments',
      path: '/appointments',
      active: location.pathname === '/appointments'
    },
    {
      icon: '📜',
      label: 'History',
      path: '/history',
      active: location.pathname === '/history'
    }
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-50">
      <div className="max-w-md mx-auto">
        <div className="flex justify-around items-center py-2">
          {navItems.map((item, index) => (
            <button
              key={index}
              onClick={() => navigate(item.path)}
              className={`flex flex-col items-center justify-center w-20 py-2 rounded-lg transition-all ${
                item.active
                  ? 'text-blue-600 bg-blue-50'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <span className="text-2xl mb-1">{item.icon}</span>
              <span className="text-xs font-medium">{item.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default BottomNav;
