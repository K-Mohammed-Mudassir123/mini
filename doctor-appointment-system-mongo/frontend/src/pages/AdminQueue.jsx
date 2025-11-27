import React, { useState, useEffect } from 'react';
import axios from 'axios';

const AdminQueue = () => {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(null);

  useEffect(() => {
    fetchPendingVerifications();
  }, []);

  const fetchPendingVerifications = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get('/api/admin/queue', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDoctors(response.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch pending verifications');
    } finally {
      setLoading(false);
    }
  };

  const handleApproval = async (doctorId, approve, reason = '') => {
    setActionLoading(doctorId);
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        '/api/admin/approve',
        { doctorId, approve, reason },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      // Remove approved/rejected doctor from the list
      setDoctors(doctors.filter(doctor => doctor._id !== doctorId));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to process approval');
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto bg-white p-8 rounded-lg shadow-md mt-10">
      <h2 className="text-2xl font-bold text-center text-blue-600 mb-6">Verification Queue</h2>
      
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}
      
      {doctors.length === 0 ? (
        <div className="text-center py-10">
          <p className="text-gray-600">No pending verifications at this time.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {doctors.map((doctor) => (
            <div key={doctor._id} className="border border-gray-200 rounded-lg p-6">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-xl font-semibold text-gray-800">{doctor.name}</h3>
                  <p className="text-blue-600 font-medium">{doctor.specialty}</p>
                  <p className="text-gray-600 mt-1">{doctor.clinic_name}</p>
                  <div className="mt-2">
                    <p className="text-sm text-gray-600">Email: {doctor.email}</p>
                    <p className="text-sm text-gray-600">Phone: {doctor.phone}</p>
                    <p className="text-sm text-gray-600">License: {doctor.license_number} ({doctor.license_country})</p>
                  </div>
                </div>
                <span className={`text-xs font-semibold px-2.5 py-0.5 rounded ${
                  doctor.verification_status === 'pending' 
                    ? 'bg-yellow-100 text-yellow-800' 
                    : 'bg-orange-100 text-orange-800'
                }`}>
                  {doctor.verification_status === 'pending' ? 'Pending' : 'Manual Review'}
                </span>
              </div>
              
              <div className="mt-6 flex space-x-4">
                <button
                  onClick={() => handleApproval(doctor._id, true)}
                  disabled={actionLoading === doctor._id}
                  className="flex-1 bg-green-600 text-white py-2 px-4 rounded hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50"
                >
                  {actionLoading === doctor._id ? 'Approving...' : 'Approve'}
                </button>
                <button
                  onClick={() => handleApproval(doctor._id, false, 'License verification failed')}
                  disabled={actionLoading === doctor._id}
                  className="flex-1 bg-red-600 text-white py-2 px-4 rounded hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50"
                >
                  {actionLoading === doctor._id ? 'Rejecting...' : 'Reject'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminQueue;