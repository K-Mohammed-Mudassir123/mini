import React, { useState, useEffect } from 'react';
import axios from 'axios';
import moment from 'moment';

const AppointmentHistory = ({ userId, userRole }) => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all'); // all, completed, cancelled

  useEffect(() => {
    fetchHistory();
  }, [filter]);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      let url = '/appointments';
      if (filter !== 'all') {
        url += `?status=${filter}`;
      }
      
      const response = await axios.get(url, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Filter to show only past appointments or cancelled ones
      const pastAppointments = response.data.appointments.filter(apt => {
        const isPast = new Date(apt.slotStart) < new Date();
        const isCancelled = apt.status === 'cancelled';
        const isCompleted = apt.status === 'completed';
        
        if (filter === 'all') {
          return isPast || isCancelled || isCompleted;
        } else if (filter === 'completed') {
          return isCompleted;
        } else if (filter === 'cancelled') {
          return isCancelled;
        }
        return false;
      });
      
      // Sort by date (newest first)
      pastAppointments.sort((a, b) => new Date(b.slotStart) - new Date(a.slotStart));
      
      setHistory(pastAppointments);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching history:', err);
      setError('Failed to load appointment history');
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'cancelled':
        return 'bg-red-100 text-red-800 border-red-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading history...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto p-4 pb-24">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Appointment History</h2>
      
      {/* Filter Tabs */}
      <div className="flex space-x-2 mb-6 border-b">
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-2 font-medium ${
            filter === 'all'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-600 hover:text-blue-600'
          }`}
        >
          All
        </button>
        <button
          onClick={() => setFilter('completed')}
          className={`px-4 py-2 font-medium ${
            filter === 'completed'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-600 hover:text-blue-600'
          }`}
        >
          Completed
        </button>
        <button
          onClick={() => setFilter('cancelled')}
          className={`px-4 py-2 font-medium ${
            filter === 'cancelled'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-600 hover:text-blue-600'
          }`}
        >
          Cancelled
        </button>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {history.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">📜</div>
          <h3 className="text-xl font-semibold text-gray-700 mb-2">No History Found</h3>
          <p className="text-gray-500">
            {filter === 'all' 
              ? 'You have no past appointments yet.'
              : `You have no ${filter} appointments.`}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {history.map((appointment) => (
            <div
              key={appointment.id}
              className="bg-white rounded-lg shadow-md border border-gray-200 p-4 hover:shadow-lg transition-shadow"
            >
              <div className="flex justify-between items-start mb-3">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-800">
                    {userRole === 'patient' ? appointment.doctor.name : appointment.patient.name}
                  </h3>
                  {userRole === 'patient' && (
                    <p className="text-sm text-gray-600">
                      {appointment.doctor.specialty} • {appointment.doctor.clinic}
                    </p>
                  )}
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold border ${getStatusColor(
                    appointment.status
                  )}`}
                >
                  {appointment.status.toUpperCase()}
                </span>
              </div>

              <div className="space-y-2 text-sm text-gray-700">
                <div className="flex items-center">
                  <span className="font-medium w-20">Date:</span>
                  <span>{moment(appointment.slotStart).format('MMMM DD, YYYY')}</span>
                </div>
                <div className="flex items-center">
                  <span className="font-medium w-20">Time:</span>
                  <span>
                    {moment(appointment.slotStart).format('h:mm A')} -{' '}
                    {moment(appointment.slotEnd).format('h:mm A')}
                  </span>
                </div>
                
                {appointment.status === 'cancelled' && (
                  <div className="mt-3 p-3 bg-red-50 rounded border border-red-200">
                    <p className="text-sm text-red-800">
                      <span className="font-semibold">Cancelled by:</span> {appointment.cancelledBy}
                    </p>
                    {appointment.cancellationReason && (
                      <p className="text-sm text-red-700 mt-1">
                        <span className="font-semibold">Reason:</span> {appointment.cancellationReason}
                      </p>
                    )}
                  </div>
                )}
                
                {appointment.notes && (
                  <div className="mt-3 p-3 bg-blue-50 rounded border border-blue-200">
                    <p className="text-sm text-blue-800">
                      <span className="font-semibold">Notes:</span> {appointment.notes}
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-3 pt-3 border-t border-gray-200">
                <p className="text-xs text-gray-500">
                  Booked on: {moment(appointment.createdAt).format('MMM DD, YYYY')}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AppointmentHistory;
