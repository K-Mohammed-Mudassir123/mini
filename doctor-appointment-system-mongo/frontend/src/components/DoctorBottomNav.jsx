import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

const DoctorBottomNav = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    {
      icon: '🏠',
      label: 'Home',
      path: '/doctor-home',
      active: location.pathname === '/doctor-home'
    },
    {
      icon: '📅',
      label: 'Appointments',
      path: '/appointments',
      active: location.pathname === '/appointments'
    },
    {
      icon: '👤',
      label: 'Profile',
      path: '/profile',
      active: location.pathname === '/profile' || location.pathname === '/availability'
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
              className={`flex flex-col items-center justify-center w-24 py-2 rounded-lg transition-all ${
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

export default DoctorBottomNav;
