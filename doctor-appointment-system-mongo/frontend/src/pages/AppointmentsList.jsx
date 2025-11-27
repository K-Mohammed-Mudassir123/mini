import React, { useState, useEffect } from 'react';
import axios from 'axios';
import moment from 'moment';
import io from 'socket.io-client';

const AppointmentsList = ({ userRole, userId }) => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [cancelModal, setCancelModal] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    fetchAppointments();
    
    // Setup socket connection for real-time updates
    const newSocket = io(import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:4000');
    setSocket(newSocket);

    if (userRole === 'doctor') {
      newSocket.emit('join_doctor', userId);
    } else if (userRole === 'patient') {
      newSocket.emit('join_patient', userId);
    }

    // Listen for real-time updates
    newSocket.on('new_booking', () => {
      fetchAppointments();
    });

    newSocket.on('appointment_cancelled', () => {
      fetchAppointments();
    });

    return () => {
      newSocket.close();
    };
  }, [userId, userRole]);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      const response = await axios.get('/api/appointments', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setAppointments(response.data.appointments || []);
    } catch (error) {
      console.error('Fetch appointments error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelClick = (appointment) => {
    setCancelModal(appointment);
    setCancelReason('');
  };

  const handleConfirmCancel = async () => {
    if (!cancelModal) return;

    try {
      const token = localStorage.getItem('token');
      
      await axios.put(
        `/api/appointments/${cancelModal.id}/cancel`,
        { reason: cancelReason },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      setCancelModal(null);
      setCancelReason('');
      fetchAppointments();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to cancel appointment');
    }
  };

  const getFilteredAppointments = () => {
    const now = moment();
    
    switch (filter) {
      case 'upcoming':
        return appointments.filter(apt => 
          moment(apt.slotStart).isAfter(now) && 
          ['pending', 'confirmed'].includes(apt.status)
        );
      case 'past':
        return appointments.filter(apt => 
          moment(apt.slotStart).isBefore(now) || 
          apt.status === 'completed'
        );
      case 'cancelled':
        return appointments.filter(apt => apt.status === 'cancelled');
      default:
        return appointments;
    }
  };

  const canCancel = (appointment) => {
    const hoursUntil = moment(appointment.slotStart).diff(moment(), 'hours');
    return hoursUntil >= 24 && ['pending', 'confirmed'].includes(appointment.status);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'confirmed': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredAppointments = getFilteredAppointments();

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto bg-white p-6 rounded-lg shadow-md pb-24">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">
        My Appointments
      </h2>

      {/* Filter Tabs */}
      <div className="mb-6 flex gap-2 border-b">
        {['all', 'upcoming', 'past', 'cancelled'].map(filterType => (
          <button
            key={filterType}
            onClick={() => setFilter(filterType)}
            className={`px-4 py-2 font-medium capitalize ${
              filter === filterType
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            {filterType}
            <span className="ml-2 text-sm">
              ({appointments.filter(apt => {
                const now = moment();
                switch (filterType) {
                  case 'upcoming':
                    return moment(apt.slotStart).isAfter(now) && ['pending', 'confirmed'].includes(apt.status);
                  case 'past':
                    return moment(apt.slotStart).isBefore(now) || apt.status === 'completed';
                  case 'cancelled':
                    return apt.status === 'cancelled';
                  default:
                    return true;
                }
              }).length})
            </span>
          </button>
        ))}
      </div>

      {/* Appointments List */}
      {filteredAppointments.length === 0 ? (
        <div className="text-center py-12 text-gray-600">
          No {filter !== 'all' ? filter : ''} appointments found
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAppointments.map(appointment => (
            <div
              key={appointment.id}
              className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-semibold text-gray-800">
                      {userRole === 'patient' 
                        ? appointment.doctor.name
                        : appointment.patient.name}
                    </h3>
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${getStatusColor(appointment.status)}`}>
                      {appointment.status.toUpperCase()}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-gray-600">
                    {userRole === 'patient' && (
                      <>
                        <div>
                          <strong>Specialty:</strong> {appointment.doctor.specialty}
                        </div>
                        <div>
                          <strong>Clinic:</strong> {appointment.doctor.clinic}
                        </div>
                      </>
                    )}
                    {userRole === 'doctor' && (
                      <>
                        <div>
                          <strong>Patient Email:</strong> {appointment.patient.email}
                        </div>
                        <div>
                          <strong>Patient Phone:</strong> {appointment.patient.phone}
                        </div>
                      </>
                    )}
                  </div>

                  <div className="mt-3 flex items-center gap-4">
                    <div className="flex items-center text-blue-600">
                      <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      {moment(appointment.slotStart).format('MMM D, YYYY')}
                    </div>
                    <div className="flex items-center text-green-600">
                      <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      {moment(appointment.slotStart).format('h:mm A')} - {moment(appointment.slotEnd).format('h:mm A')}
                    </div>
                  </div>

                  {appointment.notes && (
                    <div className="mt-3 p-2 bg-gray-50 rounded text-sm">
                      <strong>Notes:</strong> {appointment.notes}
                    </div>
                  )}

                  {appointment.status === 'cancelled' && (
                    <div className="mt-3 p-2 bg-red-50 rounded text-sm text-red-700">
                      <strong>Cancelled by:</strong> {appointment.cancelledBy} | 
                      <strong> Reason:</strong> {appointment.cancellationReason || 'No reason provided'}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-2 ml-4">
                  {canCancel(appointment) && (
                    <button
                      onClick={() => handleCancelClick(appointment)}
                      className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 text-sm"
                    >
                      Cancel
                    </button>
                  )}
                  
                  {userRole === 'doctor' && ['pending', 'confirmed'].includes(appointment.status) && (
                    <a
                      href={`tel:${appointment.patient.phone}`}
                      className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm text-center"
                    >
                      Call Patient
                    </a>
                  )}
                  
                  {userRole === 'patient' && ['pending', 'confirmed'].includes(appointment.status) && (
                    <a
                      href={`tel:${appointment.doctor.phone}`}
                      className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm text-center"
                    >
                      Call Doctor
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Cancel Modal */}
      {cancelModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-gray-800 mb-4">
              Cancel Appointment
            </h3>

            <p className="mb-4 text-gray-600">
              Are you sure you want to cancel your appointment with{' '}
              <strong>
                {userRole === 'patient' ? cancelModal.doctor.name : cancelModal.patient.name}
              </strong>{' '}
              on {moment(cancelModal.slotStart).format('MMM D, YYYY [at] h:mm A')}?
            </p>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reason for cancellation (optional)
              </label>
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                rows="3"
                placeholder="Please provide a reason..."
                className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setCancelModal(null)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded hover:bg-gray-50"
              >
                Keep Appointment
              </button>
              <button
                onClick={handleConfirmCancel}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
              >
                Cancel Appointment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppointmentsList;
