import React, { useState, useEffect } from 'react';
import axios from 'axios';
import moment from 'moment';

const DoctorAppointmentGrid = () => {
  const [selectedDate, setSelectedDate] = useState(moment().format('YYYY-MM-DD'));
  const [appointments, setAppointments] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchAppointments();
  }, [selectedDate]);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get(`/appointments?date=${selectedDate}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAppointments(response.data.appointments || []);
    } catch (error) {
      console.error('Error fetching appointments:', error);
    } finally {
      setLoading(false);
    }
  };

  // Generate time slots - configurable for more appointments
  const generateTimeSlots = () => {
    const slots = [];
    const startHour = 8;  // Start at 8 AM
    const endHour = 20;   // End at 8 PM
    const intervalMinutes = 15; // 15-minute slots for more capacity
    
    for (let hour = startHour; hour < endHour; hour++) {
      for (let minute = 0; minute < 60; minute += intervalMinutes) {
        const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        slots.push(time);
      }
    }
    return slots; // This generates 48 slots (8 AM - 8 PM, 15-min intervals)
  };

  const timeSlots = generateTimeSlots();

  // Get appointment for a specific time slot
  const getAppointmentForSlot = (time) => {
    return appointments.find(apt => {
      const slotTime = moment(apt.slotStart).format('HH:mm');
      return slotTime === time && ['pending', 'confirmed'].includes(apt.status);
    });
  };

  const getSlotStatus = (time) => {
    const appointment = getAppointmentForSlot(time);
    if (appointment) {
      return appointment.status === 'confirmed' ? 'booked' : 'pending';
    }
    
    // Check if slot is in the past
    const slotDateTime = moment(`${selectedDate} ${time}`);
    if (slotDateTime.isBefore(moment())) {
      return 'past';
    }
    
    return 'available';
  };

  const getSlotColor = (status) => {
    switch (status) {
      case 'booked':
        return 'bg-green-500 text-white hover:bg-green-600';
      case 'pending':
        return 'bg-yellow-400 text-gray-800 hover:bg-yellow-500';
      case 'past':
        return 'bg-gray-300 text-gray-500 cursor-not-allowed';
      default:
        return 'bg-white border-2 border-gray-300 text-gray-700 hover:border-blue-500';
    }
  };

  const handleSlotClick = (time) => {
    const appointment = getAppointmentForSlot(time);
    const status = getSlotStatus(time);
    
    if (status === 'past') return;
    
    if (appointment) {
      setSelectedSlot(appointment);
    } else {
      setSelectedSlot(null);
    }
  };

  const getNextDays = (count = 7) => {
    const days = [];
    for (let i = 0; i < count; i++) {
      const date = moment().add(i, 'days');
      days.push({
        date: date.format('YYYY-MM-DD'),
        label: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : date.format('ddd, MMM D')
      });
    }
    return days;
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-24 p-4">
      <div className="max-w-6xl mx-auto">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Appointment Schedule</h2>

        {/* Date Selector */}
        <div className="bg-white rounded-lg shadow-md p-4 mb-6 overflow-x-auto">
          <div className="flex space-x-2">
            {getNextDays().map((day) => (
              <button
                key={day.date}
                onClick={() => setSelectedDate(day.date)}
                className={`px-4 py-2 rounded-lg whitespace-nowrap font-medium transition-colors ${
                  selectedDate === day.date
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {day.label}
              </button>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="bg-white rounded-lg shadow-md p-4 mb-6">
          <h3 className="font-semibold text-gray-800 mb-3">Legend:</h3>
          <div className="flex flex-wrap gap-4">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-white border-2 border-gray-300 rounded mr-2"></div>
              <span className="text-sm">Available</span>
            </div>
            <div className="flex items-center">
              <div className="w-8 h-8 bg-yellow-400 rounded mr-2"></div>
              <span className="text-sm">Pending</span>
            </div>
            <div className="flex items-center">
              <div className="w-8 h-8 bg-green-500 rounded mr-2"></div>
              <span className="text-sm">Confirmed</span>
            </div>
            <div className="flex items-center">
              <div className="w-8 h-8 bg-gray-300 rounded mr-2"></div>
              <span className="text-sm">Past/Unavailable</span>
            </div>
          </div>
        </div>

        {/* Time Slots Grid */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold text-gray-800">
              {moment(selectedDate).format('dddd, MMMM D, YYYY')}
            </h3>
            <div className="flex gap-2">
              <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
                Total: {appointments.length} appointments
              </span>
              <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
                Confirmed: {appointments.filter(a => a.status === 'confirmed').length}
              </span>
            </div>
          </div>
          
          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            </div>
          ) : (
            <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-2">
              {timeSlots.map((time, index) => {
                const status = getSlotStatus(time);
                const slotNumber = index + 1;
                
                return (
                  <button
                    key={time}
                    onClick={() => handleSlotClick(time)}
                    disabled={status === 'past'}
                    className={`relative p-3 rounded-lg font-medium transition-all ${getSlotColor(status)}`}
                  >
                    <div className="text-lg font-bold">{slotNumber}</div>
                    <div className="text-xs mt-1">{time}</div>
                    {status === 'booked' && (
                      <div className="absolute top-1 right-1">
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Patient Details Modal */}
        {selectedSlot && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold text-gray-800">Patient Details</h3>
                <button
                  onClick={() => setSelectedSlot(null)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <span className="text-gray-600 font-medium">Patient Name:</span>
                  <p className="text-lg font-semibold text-gray-800">{selectedSlot.patient.name}</p>
                </div>
                
                <div>
                  <span className="text-gray-600 font-medium">Email:</span>
                  <p className="text-gray-800">{selectedSlot.patient.email}</p>
                </div>
                
                <div>
                  <span className="text-gray-600 font-medium">Phone:</span>
                  <p className="text-gray-800">{selectedSlot.patient.phone}</p>
                </div>
                
                <div>
                  <span className="text-gray-600 font-medium">Appointment Time:</span>
                  <p className="text-gray-800">
                    {moment(selectedSlot.slotStart).format('h:mm A')} - {moment(selectedSlot.slotEnd).format('h:mm A')}
                  </p>
                </div>
                
                <div>
                  <span className="text-gray-600 font-medium">Status:</span>
                  <span className={`ml-2 px-3 py-1 rounded-full text-sm font-semibold ${
                    selectedSlot.status === 'confirmed' 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {selectedSlot.status.toUpperCase()}
                  </span>
                </div>
                
                {selectedSlot.notes && (
                  <div>
                    <span className="text-gray-600 font-medium">Notes:</span>
                    <p className="text-gray-800 bg-gray-50 p-3 rounded mt-1">{selectedSlot.notes}</p>
                  </div>
                )}
              </div>

              <div className="mt-6 flex space-x-3">
                <button
                  onClick={() => setSelectedSlot(null)}
                  className="flex-1 bg-gray-200 text-gray-800 px-4 py-2 rounded-lg hover:bg-gray-300"
                >
                  Close
                </button>
                {selectedSlot.status === 'pending' && (
                  <button
                    className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
                  >
                    Confirm
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DoctorAppointmentGrid;
