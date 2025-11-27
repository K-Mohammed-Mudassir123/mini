import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import DoctorQRCode from '../components/DoctorQRCode';

const DoctorProfile = () => {
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    available_time_start: '',
    available_time_end: '',
    available_days: [],
    maxDailyAppointments: 20
  });

  useEffect(() => {
    fetchDoctorProfile();
  }, []);

  const fetchDoctorProfile = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      // Get user profile first
      const userResponse = await axios.get('/api/auth/profile', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const doctorId = userResponse.data.user.associated_id;
      
      // Get doctor details
      const doctorResponse = await axios.get(`/api/doctors/${doctorId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setDoctor(doctorResponse.data);
      setFormData({
        available_time_start: doctorResponse.data.available_time_start || '09:00',
        available_time_end: doctorResponse.data.available_time_end || '17:00',
        available_days: doctorResponse.data.available_days || [],
        maxDailyAppointments: doctorResponse.data.maxDailyAppointments || 20
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch profile');
    } finally {
      setLoading(false);
    }
  };

  const handleTimingChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleDayToggle = (day) => {
    setFormData(prev => ({
      ...prev,
      available_days: prev.available_days.includes(day)
        ? prev.available_days.filter(d => d !== day)
        : [...prev.available_days, day]
    }));
  };

  const handleSaveTiming = async () => {
    try {
      setSaving(true);
      const token = localStorage.getItem('token');
      const doctorId = doctor.id || doctor._id;
      
      await axios.post(
        `/api/doctors/${doctorId}/availability`,
        {
          available_time_start: formData.available_time_start,
          available_time_end: formData.available_time_end,
          available_days: formData.available_days,
          maxDailyAppointments: parseInt(formData.maxDailyAppointments)
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      alert('Schedule updated successfully!');
      setEditMode(false);
      fetchDoctorProfile();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update schedule');
    } finally {
      setSaving(false);
    }
  };

  const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto bg-white p-8 rounded-lg shadow-md mt-10">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto bg-white p-8 rounded-lg shadow-md mt-10 pb-24">
      <h2 className="text-2xl font-bold text-center text-blue-600 mb-6">Doctor Profile</h2>
      
      {doctor && (
        <div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div>
              <h3 className="text-lg font-semibold text-gray-700 mb-2">Personal Information</h3>
              <div className="space-y-2">
                <p><span className="font-medium">Name:</span> {doctor.name}</p>
                <p><span className="font-medium">Email:</span> {doctor.email}</p>
                <p><span className="font-medium">Phone:</span> {doctor.phone}</p>
              </div>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold text-gray-700 mb-2">Professional Information</h3>
              <div className="space-y-2">
                <p><span className="font-medium">Specialty:</span> {doctor.specialty}</p>
                <p><span className="font-medium">Clinic:</span> {doctor.clinic_name}</p>
                <p><span className="font-medium">License Number:</span> {doctor.license_number}</p>
                <p><span className="font-medium">License Country:</span> {doctor.license_country}</p>
              </div>
            </div>
          </div>
          
          {/* Timing/Schedule Section */}
          <div className="mb-8 bg-white border-2 border-gray-200 rounded-xl p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-800">⏰ Working Hours & Schedule</h3>
              {!editMode ? (
                <button
                  onClick={() => setEditMode(true)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm font-medium"
                >
                  Edit Schedule
                </button>
              ) : (
                <div className="flex space-x-2">
                  <button
                    onClick={() => setEditMode(false)}
                    className="bg-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-400 text-sm font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveTiming}
                    disabled={saving}
                    className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 text-sm font-medium disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              )}
            </div>

            {editMode ? (
              <div className="space-y-6">
                {/* Working Hours */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">Working Hours</label>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-gray-600 mb-2">Start Time</label>
                      <input
                        type="time"
                        name="available_time_start"
                        value={formData.available_time_start}
                        onChange={handleTimingChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-600 mb-2">End Time</label>
                      <input
                        type="time"
                        name="available_time_end"
                        value={formData.available_time_end}
                        onChange={handleTimingChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Working Days */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">Working Days</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {weekDays.map(day => (
                      <button
                        key={day}
                        type="button"
                        onClick={() => handleDayToggle(day)}
                        className={`px-4 py-3 rounded-lg font-medium transition-all ${
                          formData.available_days.includes(day)
                            ? 'bg-blue-600 text-white border-2 border-blue-600'
                            : 'bg-white text-gray-700 border-2 border-gray-300 hover:border-blue-400'
                        }`}
                      >
                        {day.slice(0, 3)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Max Daily Appointments */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Max Appointments Per Day</label>
                  <input
                    type="number"
                    name="maxDailyAppointments"
                    value={formData.maxDailyAppointments}
                    onChange={handleTimingChange}
                    min="1"
                    max="100"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Display Mode */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <p className="text-sm text-gray-600 mb-1">Working Hours</p>
                    <p className="text-lg font-semibold text-gray-800">
                      {doctor.available_time_start || '09:00'} - {doctor.available_time_end || '17:00'}
                    </p>
                  </div>
                  <div className="bg-green-50 p-4 rounded-lg">
                    <p className="text-sm text-gray-600 mb-1">Max Appointments/Day</p>
                    <p className="text-lg font-semibold text-gray-800">
                      {doctor.maxDailyAppointments || 20} patients
                    </p>
                  </div>
                </div>
                
                <div>
                  <p className="text-sm text-gray-600 mb-2">Working Days</p>
                  <div className="flex flex-wrap gap-2">
                    {weekDays.map(day => (
                      <span
                        key={day}
                        className={`px-4 py-2 rounded-lg text-sm font-medium ${
                          (doctor.available_days || []).includes(day)
                            ? 'bg-blue-100 text-blue-800 border border-blue-300'
                            : 'bg-gray-100 text-gray-400 border border-gray-200'
                        }`}
                      >
                        {day}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mt-4">
                  <p className="text-sm text-yellow-700">
                    💡 <strong>Tip:</strong> Keep your schedule updated to help patients book appointments at convenient times.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* QR Code Section - Prominent Display */}
          <div className="mb-8 bg-gradient-to-r from-blue-50 to-purple-50 p-6 rounded-xl">
            <h3 className="text-xl font-bold text-gray-800 mb-2 text-center">📱 Your Personal QR Code</h3>
            <p className="text-center text-gray-600 mb-4">Display this at your clinic for easy patient bookings</p>
            <DoctorQRCode doctorId={doctor._id || doctor.id} />
          </div>
          
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-700 mb-2">Verification Status</h3>
            <div className={`p-4 rounded-lg ${
              doctor.verification_status === 'verified' 
                ? 'bg-green-100 border border-green-300' 
                : doctor.verification_status === 'rejected'
                ? 'bg-red-100 border border-red-300'
                : 'bg-yellow-100 border border-yellow-300'
            }`}>
              <div className="flex justify-between items-center">
                <span className={`font-semibold ${
                  doctor.verification_status === 'verified' 
                    ? 'text-green-700' 
                    : doctor.verification_status === 'rejected'
                    ? 'text-red-700'
                    : 'text-yellow-700'
                }`}>
                  {doctor.verification_status.charAt(0).toUpperCase() + 
                   doctor.verification_status.slice(1).replace('_', ' ')}
                </span>
                {doctor.verification_score && (
                  <span className="font-medium">Score: {doctor.verification_score}%</span>
                )}
              </div>
              
              {doctor.verification_status === 'verified' && (
                <p className="mt-2 text-green-700">Your profile is visible to patients</p>
              )}
              
              {doctor.verification_status === 'pending' && (
                <p className="mt-2 text-yellow-700">Your license is being verified. Please check back later.</p>
              )}
              
              {doctor.verification_status === 'manual_review' && (
                <p className="mt-2 text-yellow-700">Your license is under manual review. This usually takes 24 hours.</p>
              )}
              
              {doctor.verification_status === 'rejected' && (
                <p className="mt-2 text-red-700">Your license was rejected. Please contact support.</p>
              )}
            </div>
          </div>
          
          <div className="flex flex-col space-y-3">
            <button
              onClick={() => navigate('/availability')}
              className="bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 font-medium"
            >
              ⏰ Advanced Schedule Management
            </button>
            <Link
              to="/appointments"
              className="bg-blue-600 text-white text-center py-3 px-4 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              📅 View Appointments
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorProfile;