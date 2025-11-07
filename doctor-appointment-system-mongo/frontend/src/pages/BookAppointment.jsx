import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import DateSlots from '../components/DateSlots';

const BookAppointment = () => {
  const { doctorId } = useParams();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (doctorId) {
      fetchDoctorDetails();
    }
  }, [doctorId]);

  const fetchDoctorDetails = async () => {
    try {
      const response = await axios.get(`/doctors/${doctorId}`);
      setDoctor(response.data);
    } catch (err) {
      setError('Failed to load doctor details');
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

  if (error || !doctor) {
    return (
      <div className="max-w-4xl mx-auto bg-white p-8 rounded-lg shadow-md mt-10">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error || 'Doctor not found'}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto mt-10">
      {/* Doctor Info Card */}
      <div className="bg-white p-6 rounded-lg shadow-md mb-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h2 className="text-2xl font-bold text-gray-800">{doctor.name}</h2>
            <p className="text-blue-600 font-medium text-lg">{doctor.specialty}</p>
            <p className="text-gray-600 mt-1">{doctor.clinic_name}</p>
          </div>
        </div>
        
        {doctor.bio && (
          <p className="mt-4 text-gray-700 border-t pt-4">{doctor.bio}</p>
        )}
        
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <strong className="text-gray-700">Experience:</strong>
            <span className="ml-2 text-gray-600">{doctor.experience_years} years</span>
          </div>
          <div>
            <strong className="text-gray-700">Languages:</strong>
            <span className="ml-2 text-gray-600">{doctor.languages?.join(', ') || 'English'}</span>
          </div>
        </div>
      </div>

      {/* Date Slots Component */}
      <DateSlots 
        doctorId={doctorId} 
        doctorName={doctor.name}
      />

      <div className="mt-6 text-center">
        <button
          onClick={() => navigate('/doctors')}
          className="text-blue-600 hover:underline"
        >
          ← Back to Doctors List
        </button>
      </div>
    </div>
  );
};

export default BookAppointment;