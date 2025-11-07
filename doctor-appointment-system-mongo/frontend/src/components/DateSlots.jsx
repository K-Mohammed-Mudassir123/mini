import React, { useState, useEffect } from 'react';
import axios from 'axios';
import moment from 'moment';
import BookModal from './BookModal';

const DateSlots = ({ doctorId, doctorName }) => {
  const [selectedDate, setSelectedDate] = useState(moment().format('YYYY-MM-DD'));
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [showBookModal, setShowBookModal] = useState(false);

  useEffect(() => {
    if (doctorId && selectedDate) {
      fetchSlots();
    }
  }, [doctorId, selectedDate]);

  const fetchSlots = async () => {
    try {
      setLoading(true);
      setError('');
      
      const response = await axios.get(
        `/doctors/${doctorId}/availability?date=${selectedDate}`
      );
      
      setSlots(response.data.slots || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch available slots');
      setSlots([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSlotClick = (slot) => {
    if (slot.available && slot.status === 'free') {
      setSelectedSlot(slot);
      setShowBookModal(true);
    }
  };

  const handleBookingSuccess = () => {
    setShowBookModal(false);
    setSelectedSlot(null);
    fetchSlots(); // Refresh slots
  };

  const handleDateChange = (days) => {
    const newDate = moment(selectedDate).add(days, 'days');
    if (newDate.isSameOrAfter(moment(), 'day')) {
      setSelectedDate(newDate.format('YYYY-MM-DD'));
    }
  };

  const groupSlotsByPeriod = (slots) => {
    const morning = [];
    const afternoon = [];
    const evening = [];

    slots.forEach(slot => {
      const hour = moment(slot.start).hour();
      if (hour < 12) {
        morning.push(slot);
      } else if (hour < 17) {
        afternoon.push(slot);
      } else {
        evening.push(slot);
      }
    });

    return { morning, afternoon, evening };
  };

  const getSlotColor = (slot) => {
    if (slot.status === 'blocked') return 'bg-gray-300 text-gray-600 cursor-not-allowed';
    if (slot.status === 'booked' || !slot.available) return 'bg-red-100 text-red-700 cursor-not-allowed';
    return 'bg-green-100 text-green-700 hover:bg-green-200 cursor-pointer';
  };

  const { morning, afternoon, evening } = groupSlotsByPeriod(slots);

  return (
    <div className="max-w-4xl mx-auto bg-white p-6 rounded-lg shadow-md">
      <h3 className="text-xl font-bold text-gray-800 mb-4">
        Select Appointment Time
      </h3>

      {/* Date Selector */}
      <div className="mb-6 flex items-center justify-between">
        <button
          onClick={() => handleDateChange(-1)}
          disabled={moment(selectedDate).isSame(moment(), 'day')}
          className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          ← Previous Day
        </button>
        
        <div className="text-center">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            min={moment().format('YYYY-MM-DD')}
            className="px-4 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <div className="mt-1 text-sm text-gray-600">
            {moment(selectedDate).format('dddd, MMMM D, YYYY')}
          </div>
        </div>
        
        <button
          onClick={() => handleDateChange(1)}
          className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
        >
          Next Day →
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-4 p-4 bg-yellow-50 border-l-4 border-yellow-400 rounded">
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-yellow-800">Doctor Availability Not Set</h3>
              <div className="mt-2 text-sm text-yellow-700">
                <p>This doctor hasn't configured their availability schedule yet.</p>
                <p className="mt-1">Please contact the doctor directly or try again later.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading available slots...</p>
        </div>
      )}

      {/* Slots Display */}
      {!loading && slots.length === 0 && !error && (
        <div className="text-center py-8 text-gray-600">
          No available slots for this date
        </div>
      )}

      {!loading && slots.length > 0 && (
        <div className="space-y-6">
          {/* Morning Slots */}
          {morning.length > 0 && (
            <div>
              <h4 className="font-semibold text-gray-700 mb-3 flex items-center">
                <span className="mr-2">🌅</span> Morning (Before 12 PM)
              </h4>
              <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                {morning.map((slot, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSlotClick(slot)}
                    disabled={!slot.available || slot.status !== 'free'}
                    className={`px-3 py-2 rounded text-sm font-medium transition-colors ${getSlotColor(slot)}`}
                  >
                    {moment(slot.start).format('HH:mm')}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Afternoon Slots */}
          {afternoon.length > 0 && (
            <div>
              <h4 className="font-semibold text-gray-700 mb-3 flex items-center">
                <span className="mr-2">☀️</span> Afternoon (12 PM - 5 PM)
              </h4>
              <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                {afternoon.map((slot, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSlotClick(slot)}
                    disabled={!slot.available || slot.status !== 'free'}
                    className={`px-3 py-2 rounded text-sm font-medium transition-colors ${getSlotColor(slot)}`}
                  >
                    {moment(slot.start).format('HH:mm')}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Evening Slots */}
          {evening.length > 0 && (
            <div>
              <h4 className="font-semibold text-gray-700 mb-3 flex items-center">
                <span className="mr-2">🌙</span> Evening (After 5 PM)
              </h4>
              <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                {evening.map((slot, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSlotClick(slot)}
                    disabled={!slot.available || slot.status !== 'free'}
                    className={`px-3 py-2 rounded text-sm font-medium transition-colors ${getSlotColor(slot)}`}
                  >
                    {moment(slot.start).format('HH:mm')}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Legend */}
          <div className="mt-6 pt-4 border-t flex gap-4 text-sm">
            <div className="flex items-center">
              <div className="w-4 h-4 bg-green-100 border border-green-300 rounded mr-2"></div>
              <span>Available</span>
            </div>
            <div className="flex items-center">
              <div className="w-4 h-4 bg-red-100 border border-red-300 rounded mr-2"></div>
              <span>Booked</span>
            </div>
            <div className="flex items-center">
              <div className="w-4 h-4 bg-gray-300 border border-gray-400 rounded mr-2"></div>
              <span>Blocked</span>
            </div>
          </div>
        </div>
      )}

      {/* Book Modal */}
      {showBookModal && selectedSlot && (
        <BookModal
          doctorId={doctorId}
          doctorName={doctorName}
          slot={selectedSlot}
          onClose={() => {
            setShowBookModal(false);
            setSelectedSlot(null);
          }}
          onSuccess={handleBookingSuccess}
        />
      )}
    </div>
  );
};

export default DateSlots;
