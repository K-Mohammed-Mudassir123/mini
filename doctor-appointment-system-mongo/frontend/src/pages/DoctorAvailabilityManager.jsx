import React, { useState, useEffect } from 'react';
import axios from 'axios';
import moment from 'moment';

const DoctorAvailabilityManager = ({ doctorId }) => {
  const [availability, setAvailability] = useState([]);
  const [exceptions, setExceptions] = useState([]);
  const [maxDailyAppointments, setMaxDailyAppointments] = useState(20);
  const [usesOnlineBooking, setUsesOnlineBooking] = useState(true);
  const [cancellationWindowHours, setCancellationWindowHours] = useState(24);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  
  const [newException, setNewException] = useState({
    date: '',
    type: 'blocked',
    startTime: '09:00',
    endTime: '17:00'
  });

  const daysOfWeek = [
    { value: 0, label: 'Sunday' },
    { value: 1, label: 'Monday' },
    { value: 2, label: 'Tuesday' },
    { value: 3, label: 'Wednesday' },
    { value: 4, label: 'Thursday' },
    { value: 5, label: 'Friday' },
    { value: 6, label: 'Saturday' }
  ];

  useEffect(() => {
    fetchDoctorDetails();
  }, [doctorId]);

  const fetchDoctorDetails = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`/doctors/${doctorId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const doctor = response.data;
      setAvailability(doctor.availability || []);
      setExceptions(doctor.exceptions || []);
      setMaxDailyAppointments(doctor.maxDailyAppointments || 20);
      setUsesOnlineBooking(doctor.usesOnlineBooking !== false);
      setCancellationWindowHours(doctor.cancellationWindowHours || 24);
    } catch (error) {
      console.error('Fetch doctor error:', error);
    }
  };

  const handleAddDay = (dayOfWeek) => {
    if (availability.find(a => a.dayOfWeek === dayOfWeek)) {
      return; // Already exists
    }
    
    setAvailability([
      ...availability,
      {
        dayOfWeek,
        startTime: '09:00',
        endTime: '17:00',
        slotDurationMins: 30
      }
    ]);
  };

  const handleRemoveDay = (dayOfWeek) => {
    setAvailability(availability.filter(a => a.dayOfWeek !== dayOfWeek));
  };

  const handleUpdateDay = (dayOfWeek, field, value) => {
    setAvailability(availability.map(a => 
      a.dayOfWeek === dayOfWeek ? { ...a, [field]: value } : a
    ));
  };

  const handleSaveAvailability = async () => {
    try {
      setLoading(true);
      setMessage('');
      
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `/doctors/${doctorId}/availability`,
        {
          availability,
          maxDailyAppointments,
          usesOnlineBooking,
          cancellationWindowHours
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      
      setMessage('Availability updated successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to update availability');
    } finally {
      setLoading(false);
    }
  };

  const handleAddException = async () => {
    try {
      if (!newException.date) {
        setMessage('Please select a date for the exception');
        return;
      }
      
      setLoading(true);
      const token = localStorage.getItem('token');
      
      await axios.post(
        `/doctors/${doctorId}/availability/exception`,
        newException,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      
      setExceptions([...exceptions, newException]);
      setNewException({
        date: '',
        type: 'blocked',
        startTime: '09:00',
        endTime: '17:00'
      });
      
      setMessage('Exception added successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to add exception');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveException = async (date) => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      await axios.delete(
        `/doctors/${doctorId}/availability/exception/${date}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      
      setExceptions(exceptions.filter(e => e.date !== date));
      setMessage('Exception removed successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to remove exception');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto bg-white p-8 rounded-lg shadow-md mt-10">
      <h2 className="text-2xl font-bold text-center text-blue-600 mb-6">
        Manage Availability
      </h2>

      {message && (
        <div className={`mb-4 p-3 rounded ${
          message.includes('success') 
            ? 'bg-green-100 text-green-700' 
            : 'bg-red-100 text-red-700'
        }`}>
          {message}
        </div>
      )}

      {/* General Settings */}
      <div className="mb-8 p-6 border rounded-lg">
        <h3 className="text-xl font-semibold mb-4">General Settings</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="block text-gray-700 font-medium mb-2">
              Max Daily Appointments
            </label>
            <input
              type="number"
              value={maxDailyAppointments}
              onChange={(e) => setMaxDailyAppointments(parseInt(e.target.value))}
              min="1"
              max="100"
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <div>
            <label className="block text-gray-700 font-medium mb-2">
              Cancellation Window (hours)
            </label>
            <input
              type="number"
              value={cancellationWindowHours}
              onChange={(e) => setCancellationWindowHours(parseInt(e.target.value))}
              min="0"
              max="168"
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <div>
            <label className="flex items-center mt-8">
              <input
                type="checkbox"
                checked={usesOnlineBooking}
                onChange={(e) => setUsesOnlineBooking(e.target.checked)}
                className="mr-2 h-4 w-4"
              />
              <span className="text-gray-700 font-medium">Accept Online Booking</span>
            </label>
          </div>
        </div>
      </div>

      {/* Weekly Availability */}
      <div className="mb-8 p-6 border rounded-lg">
        <h3 className="text-xl font-semibold mb-4">Weekly Schedule</h3>
        
        <div className="space-y-4">
          {daysOfWeek.map(({ value, label }) => {
            const dayAvail = availability.find(a => a.dayOfWeek === value);
            
            return (
              <div key={value} className="flex items-center gap-4">
                <div className="w-32">
                  {dayAvail ? (
                    <button
                      onClick={() => handleRemoveDay(value)}
                      className="text-red-600 hover:text-red-800 font-medium"
                    >
                      ✓ {label}
                    </button>
                  ) : (
                    <button
                      onClick={() => handleAddDay(value)}
                      className="text-gray-400 hover:text-blue-600"
                    >
                      + {label}
                    </button>
                  )}
                </div>
                
                {dayAvail && (
                  <>
                    <div className="flex items-center gap-2">
                      <input
                        type="time"
                        value={dayAvail.startTime}
                        onChange={(e) => handleUpdateDay(value, 'startTime', e.target.value)}
                        className="px-2 py-1 border rounded"
                      />
                      <span>to</span>
                      <input
                        type="time"
                        value={dayAvail.endTime}
                        onChange={(e) => handleUpdateDay(value, 'endTime', e.target.value)}
                        className="px-2 py-1 border rounded"
                      />
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <label className="text-sm text-gray-600">Slot duration:</label>
                      <select
                        value={dayAvail.slotDurationMins}
                        onChange={(e) => handleUpdateDay(value, 'slotDurationMins', parseInt(e.target.value))}
                        className="px-2 py-1 border rounded text-sm"
                      >
                        <option value={15}>15 min</option>
                        <option value={30}>30 min</option>
                        <option value={45}>45 min</option>
                        <option value={60}>60 min</option>
                      </select>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Date Exceptions */}
      <div className="mb-8 p-6 border rounded-lg">
        <h3 className="text-xl font-semibold mb-4">Date-Specific Exceptions</h3>
        
        <div className="mb-4 grid grid-cols-1 md:grid-cols-5 gap-2">
          <input
            type="date"
            value={newException.date}
            onChange={(e) => setNewException({ ...newException, date: e.target.value })}
            min={moment().format('YYYY-MM-DD')}
            className="px-3 py-2 border rounded"
          />
          
          <select
            value={newException.type}
            onChange={(e) => setNewException({ ...newException, type: e.target.value })}
            className="px-3 py-2 border rounded"
          >
            <option value="blocked">Blocked (Off)</option>
            <option value="extra">Extra Hours</option>
          </select>
          
          <input
            type="time"
            value={newException.startTime}
            onChange={(e) => setNewException({ ...newException, startTime: e.target.value })}
            className="px-2 py-1 border rounded"
          />
          
          <input
            type="time"
            value={newException.endTime}
            onChange={(e) => setNewException({ ...newException, endTime: e.target.value })}
            className="px-2 py-1 border rounded"
          />
          
          <button
            onClick={handleAddException}
            disabled={loading}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Add
          </button>
        </div>
        
        {exceptions.length > 0 && (
          <div className="mt-4 space-y-2">
            <h4 className="font-medium text-gray-700">Current Exceptions:</h4>
            {exceptions.map((exc, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                <div>
                  <span className="font-medium">{moment(exc.date).format('MMM D, YYYY')}</span>
                  <span className={`ml-3 px-2 py-1 rounded text-sm ${
                    exc.type === 'blocked' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                  }`}>
                    {exc.type === 'blocked' ? 'Blocked' : 'Extra Hours'}
                  </span>
                  <span className="ml-3 text-gray-600">
                    {exc.startTime} - {exc.endTime}
                  </span>
                </div>
                <button
                  onClick={() => handleRemoveException(exc.date)}
                  className="text-red-600 hover:text-red-800"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Save Button */}
      <div className="text-center">
        <button
          onClick={handleSaveAvailability}
          disabled={loading}
          className="bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 font-medium"
        >
          {loading ? 'Saving...' : 'Save Availability'}
        </button>
      </div>
    </div>
  );
};

export default DoctorAvailabilityManager;
