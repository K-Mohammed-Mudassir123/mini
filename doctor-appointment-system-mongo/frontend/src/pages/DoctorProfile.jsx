import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import DoctorQRCode from '../components/DoctorQRCode';

const DoctorProfile = () => {
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDoctorProfile();
  }, []);

  const fetchDoctorProfile = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      // Get user profile first
      const userResponse = await axios.get('/auth/profile', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const doctorId = userResponse.data.user.associated_id;
      
      // Get doctor details
      const doctorResponse = await axios.get(`/doctors/${doctorId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setDoctor(doctorResponse.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch profile');
    } finally {
      setLoading(false);
    }
  };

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
    <div className="max-w-2xl mx-auto bg-white p-8 rounded-lg shadow-md mt-10">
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
          
          {/* QR Code Section */}
          <div className="mb-8">
            <DoctorQRCode doctorId={doctor._id} />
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
          
          <div className="flex space-x-4">
            <Link
              to="/doctors/signup"
              className="flex-1 bg-blue-600 text-white text-center py-2 px-4 rounded hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              Update License
            </Link>
            <Link
              to="/appointments"
              className="flex-1 bg-gray-200 text-gray-800 text-center py-2 px-4 rounded hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500"
            >
              View Appointments
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorProfile;