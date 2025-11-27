import React, { useState, useEffect } from 'react';
import axios from 'axios';
import moment from 'moment';
import { useNavigate } from 'react-router-dom';

const DoctorHome = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    todayAppointments: 0,
    upcomingAppointments: 0,
    totalPatients: 0
  });
  const [currentAdIndex, setCurrentAdIndex] = useState(0);
  const [doctorId, setDoctorId] = useState(null);
  const [isAvailable, setIsAvailable] = useState(false);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);

  const ads = [
    {
      title: "Welcome to Your Practice Dashboard",
      description: "Manage your appointments efficiently and grow your practice",
      bgColor: "bg-gradient-to-r from-blue-500 to-blue-600",
      icon: "👨‍⚕️"
    },
    {
      title: "Online Appointments Made Easy",
      description: "Patients can now book appointments 24/7 through our platform",
      bgColor: "bg-gradient-to-r from-green-500 to-green-600",
      icon: "📱"
    },
    {
      title: "Grow Your Practice",
      description: "Reach more patients and expand your medical practice online",
      bgColor: "bg-gradient-to-r from-purple-500 to-purple-600",
      icon: "📈"
    },
    {
      title: "Patient Management System",
      description: "Keep track of all your patients and their appointment history",
      bgColor: "bg-gradient-to-r from-orange-500 to-orange-600",
      icon: "📋"
    }
  ];

  useEffect(() => {
    fetchStats();
    fetchDoctorId();
    
    // Auto-rotate ads every 5 seconds
    const interval = setInterval(() => {
      setCurrentAdIndex((prevIndex) => (prevIndex + 1) % ads.length);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (doctorId) {
      fetchAvailabilityStatus();
    }
  }, [doctorId]);

  const fetchDoctorId = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('/api/auth/profile', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDoctorId(response.data.user.associated_id);
    } catch (error) {
      console.error('Error fetching doctor ID:', error);
    }
  };

  const fetchAvailabilityStatus = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`/api/doctors/${doctorId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const doctor = response.data;
      // Check if doctor has availability set and online booking is enabled
      setIsAvailable(
        doctor.usesOnlineBooking && 
        doctor.availability && 
        doctor.availability.length > 0
      );
    } catch (error) {
      console.error('Error fetching availability status:', error);
    }
  };

  const toggleAvailability = async () => {
    try {
      setAvailabilityLoading(true);
      const token = localStorage.getItem('token');
      
      if (!isAvailable) {
        // Turn ON - set default availability (Mon-Fri, 9am-5pm)
        const defaultAvailability = [
          { dayOfWeek: 1, startTime: '09:00', endTime: '17:00', slotDurationMins: 30 },
          { dayOfWeek: 2, startTime: '09:00', endTime: '17:00', slotDurationMins: 30 },
          { dayOfWeek: 3, startTime: '09:00', endTime: '17:00', slotDurationMins: 30 },
          { dayOfWeek: 4, startTime: '09:00', endTime: '17:00', slotDurationMins: 30 },
          { dayOfWeek: 5, startTime: '09:00', endTime: '17:00', slotDurationMins: 30 }
        ];
        
        await axios.post(
          `/api/doctors/${doctorId}/availability`,
          {
            availability: defaultAvailability,
            usesOnlineBooking: true,
            maxDailyAppointments: 20,
            cancellationWindowHours: 24
          },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setIsAvailable(true);
      } else {
        // Turn OFF - disable online booking
        await axios.post(
          `/api/doctors/${doctorId}/availability`,
          { usesOnlineBooking: false },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setIsAvailable(false);
      }
    } catch (error) {
      console.error('Error toggling availability:', error);
      alert('Failed to update availability. Please try again.');
    } finally {
      setAvailabilityLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('/api/appointments', {
        headers: { Authorization: `Bearer ${token}` }
      });

      const appointments = response.data.appointments || [];
      const today = moment().format('YYYY-MM-DD');
      
      const todayCount = appointments.filter(apt => 
        moment(apt.slotStart).format('YYYY-MM-DD') === today &&
        ['pending', 'confirmed'].includes(apt.status)
      ).length;

      const upcomingCount = appointments.filter(apt =>
        moment(apt.slotStart).isAfter(moment()) &&
        ['pending', 'confirmed'].includes(apt.status)
      ).length;

      // Count unique patients
      const uniquePatients = new Set(appointments.map(apt => apt.patient.id));

      setStats({
        todayAppointments: todayCount,
        upcomingAppointments: upcomingCount,
        totalPatients: uniquePatients.size
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-24 p-4">
      {/* Ad Carousel */}
      <div className="max-w-4xl mx-auto mb-6">
        <div className="relative overflow-hidden rounded-xl shadow-lg" style={{ height: '200px' }}>
          {ads.map((ad, index) => (
            <div
              key={index}
              className={`absolute inset-0 transition-transform duration-500 ease-in-out ${
                index === currentAdIndex ? 'translate-x-0' : 'translate-x-full'
              } ${ad.bgColor} text-white p-8 flex flex-col justify-center items-center`}
              style={{
                transform: `translateX(${(index - currentAdIndex) * 100}%)`
              }}
            >
              <div className="text-6xl mb-4">{ad.icon}</div>
              <h2 className="text-2xl font-bold mb-2 text-center">{ad.title}</h2>
              <p className="text-center text-white/90">{ad.description}</p>
            </div>
          ))}
        </div>

        {/* Ad Indicators */}
        <div className="flex justify-center mt-4 space-x-2">
          {ads.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentAdIndex(index)}
              className={`w-2 h-2 rounded-full transition-all ${
                index === currentAdIndex
                  ? 'bg-blue-600 w-8'
                  : 'bg-gray-300'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Availability Toggle */}
      <div className="max-w-4xl mx-auto mb-6">
        <div className={`rounded-lg shadow-lg p-6 ${
          isAvailable 
            ? 'bg-gradient-to-r from-green-500 to-green-600' 
            : 'bg-gradient-to-r from-gray-400 to-gray-500'
        }`}>
          <div className="flex items-center justify-between">
            <div className="text-white">
              <h3 className="text-2xl font-bold mb-2">
                {isAvailable ? '✅ Online Booking Active' : '⏸️ Online Booking Inactive'}
              </h3>
              <p className="text-white/90">
                {isAvailable 
                  ? 'Patients can book appointments with you'
                  : 'Turn on to accept online appointments'}
              </p>
            </div>
            <button
              onClick={toggleAvailability}
              disabled={availabilityLoading}
              className={`relative inline-flex items-center h-16 w-32 rounded-full transition-colors focus:outline-none focus:ring-4 focus:ring-white/50 ${
                isAvailable ? 'bg-white' : 'bg-gray-300'
              } ${availabilityLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <span
                className={`inline-block h-12 w-12 transform rounded-full transition-transform ${
                  isAvailable 
                    ? 'translate-x-16 bg-green-600' 
                    : 'translate-x-2 bg-gray-500'
                }`}
              >
                <span className="flex items-center justify-center h-full text-xl">
                  {isAvailable ? '✓' : '○'}
                </span>
              </span>
              <span className={`absolute text-xs font-bold ${
                isAvailable ? 'left-3 text-green-600' : 'right-3 text-gray-600'
              }`}>
                {isAvailable ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>
          {isAvailable && (
            <div className="mt-4 pt-4 border-t border-white/30">
              <button
                onClick={() => navigate('/availability')}
                className="bg-white text-green-600 px-4 py-2 rounded-lg hover:bg-green-50 transition-colors font-medium text-sm"
              >
                ⚙️ Customize Schedule
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Quick Stats */}
      <div className="max-w-4xl mx-auto">
        <h3 className="text-xl font-bold text-gray-800 mb-4">Quick Overview</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-blue-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Today's Appointments</p>
                <p className="text-3xl font-bold text-gray-800">{stats.todayAppointments}</p>
              </div>
              <div className="text-4xl">📅</div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-green-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Upcoming</p>
                <p className="text-3xl font-bold text-gray-800">{stats.upcomingAppointments}</p>
              </div>
              <div className="text-4xl">⏰</div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-purple-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Total Patients</p>
                <p className="text-3xl font-bold text-gray-800">{stats.totalPatients}</p>
              </div>
              <div className="text-4xl">👥</div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h4 className="text-lg font-semibold text-gray-800 mb-4">Quick Actions</h4>
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => navigate('/appointments')}
              className="bg-blue-500 text-white p-4 rounded-lg hover:bg-blue-600 transition-colors flex flex-col items-center"
            >
              <span className="text-3xl mb-2">📋</span>
              <span className="font-medium">View Appointments</span>
            </button>
            
            <button
              onClick={() => navigate('/availability')}
              className="bg-green-500 text-white p-4 rounded-lg hover:bg-green-600 transition-colors flex flex-col items-center"
            >
              <span className="text-3xl mb-2">⏰</span>
              <span className="font-medium">Manage Schedule</span>
            </button>
            
            <button
              onClick={() => navigate('/profile')}
              className="bg-purple-500 text-white p-4 rounded-lg hover:bg-purple-600 transition-colors flex flex-col items-center"
            >
              <span className="text-3xl mb-2">👤</span>
              <span className="font-medium">Edit Profile</span>
            </button>
            
            <button
              onClick={() => navigate('/profile')}
              className="bg-orange-500 text-white p-4 rounded-lg hover:bg-orange-600 transition-colors flex flex-col items-center"
            >
              <span className="text-3xl mb-2">📱</span>
              <span className="font-medium">My QR Code</span>
            </button>
          </div>
        </div>

        {/* QR Code Quick View */}
        {doctorId && (
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg shadow-md p-6">
            <div className="text-center">
              <h4 className="text-lg font-semibold text-gray-800 mb-2">📱 Your QR Code</h4>
              <p className="text-sm text-gray-600 mb-4">
                Display this at your clinic for easy patient bookings
              </p>
              <button
                onClick={() => navigate('/profile')}
                className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium inline-flex items-center"
              >
                <span className="mr-2">📱</span>
                View & Download QR Code
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DoctorHome;
