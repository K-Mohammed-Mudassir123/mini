import React, { useState, useEffect } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import moment from 'moment';

const QRScanner = () => {
  const [scanning, setScanning] = useState(false);
  const [doctor, setDoctor] = useState(null);
  const [availableDates, setAvailableDates] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (scanning) {
      const scanner = new Html5QrcodeScanner(
        "qr-reader",
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0
        },
        false
      );

      scanner.render(onScanSuccess, onScanFailure);

      return () => {
        scanner.clear().catch(error => {
          console.error("Failed to clear scanner:", error);
        });
      };
    }
  }, [scanning]);

  const onScanSuccess = async (decodedText) => {
    try {
      setLoading(true);
      setError('');
      
      // Parse QR code data
      const qrData = JSON.parse(decodedText);
      
      if (!qrData.doctorId) {
        setError('Invalid QR code format');
        return;
      }

      // Fetch doctor details
      const response = await axios.get(`/doctors/${qrData.doctorId}`);
      setDoctor(response.data);
      
      // Calculate next available dates
      const dates = [];
      for (let i = 0; i < 7; i++) {
        const date = moment().add(i, 'days');
        const dayOfWeek = date.day();
        
        // Check if doctor has availability on this day
        const hasAvailability = response.data.availability?.some(
          a => a.dayOfWeek === dayOfWeek
        );
        
        if (hasAvailability) {
          dates.push({
            date: date.format('YYYY-MM-DD'),
            dayName: date.format('dddd, MMMM D, YYYY')
          });
        }
      }
      
      setAvailableDates(dates);
      setScanning(false); // Stop scanning after successful scan
    } catch (err) {
      console.error('QR scan error:', err);
      setError('Failed to load doctor information. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const onScanFailure = (error) => {
    // Ignore scan failures (they happen frequently)
    // console.warn(`QR scan error: ${error}`);
  };

  const handleBookAppointment = (date) => {
    navigate(`/appointments/book/${doctor._id}?date=${date}`);
  };

  const handleStartScanning = () => {
    setScanning(true);
    setDoctor(null);
    setAvailableDates([]);
    setError('');
  };

  if (!scanning && !doctor) {
    return (
      <div className="max-w-2xl mx-auto bg-white p-8 rounded-lg shadow-md mt-10">
        <h2 className="text-2xl font-bold text-center text-blue-600 mb-6">
          Scan Doctor QR Code
        </h2>
        
        <div className="text-center mb-8">
          <div className="mb-6">
            <svg
              className="mx-auto h-32 w-32 text-blue-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"
              />
            </svg>
          </div>
          
          <p className="text-gray-600 mb-6">
            Scan a doctor's QR code to view their information and available appointment slots
          </p>
          
          <button
            onClick={handleStartScanning}
            className="bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
          >
            Start Scanning
          </button>
        </div>

        <div className="bg-blue-50 border-l-4 border-blue-400 p-4 mt-8">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-blue-700">
                <strong>How it works:</strong> Point your camera at the doctor's QR code displayed at their clinic or office. You'll instantly see their details, specialty, and available appointment dates.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (scanning) {
    return (
      <div className="max-w-2xl mx-auto bg-white p-8 rounded-lg shadow-md mt-10">
        <h2 className="text-2xl font-bold text-center text-blue-600 mb-6">
          Scanning QR Code...
        </h2>

        {error && (
          <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">
            {error}
          </div>
        )}

        {loading && (
          <div className="text-center mb-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading doctor information...</p>
          </div>
        )}

        <div id="qr-reader" className="mb-6"></div>

        <div className="text-center">
          <button
            onClick={() => setScanning(false)}
            className="text-gray-600 hover:text-gray-800 underline"
          >
            Cancel Scanning
          </button>
        </div>
      </div>
    );
  }

  if (doctor) {
    return (
      <div className="max-w-4xl mx-auto bg-white p-8 rounded-lg shadow-md mt-10">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-blue-600">
            Doctor Information
          </h2>
          <button
            onClick={handleStartScanning}
            className="text-blue-600 hover:text-blue-800 text-sm underline"
          >
            Scan Another QR Code
          </button>
        </div>

        {/* Doctor Details Card */}
        <div className="border border-gray-200 rounded-lg p-6 mb-6 bg-gradient-to-r from-blue-50 to-white">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="text-3xl font-bold text-gray-800 mb-2">
                {doctor.name}
              </h3>
              <p className="text-xl text-blue-600 font-semibold mb-1">
                {doctor.specialty}
              </p>
              <p className="text-gray-600 mb-3">
                📍 {doctor.clinic_name}
              </p>
              
              {doctor.verification_status === 'verified' && (
                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                  <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  Verified Doctor
                </span>
              )}
            </div>
          </div>

          {doctor.bio && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <p className="text-gray-700">{doctor.bio}</p>
            </div>
          )}

          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="flex items-center">
              <svg className="w-5 h-5 text-blue-600 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
              </svg>
              <div>
                <div className="text-gray-500 text-xs">Experience</div>
                <div className="font-semibold">{doctor.experience_years} years</div>
              </div>
            </div>

            <div className="flex items-center">
              <svg className="w-5 h-5 text-blue-600 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
              </svg>
              <div>
                <div className="text-gray-500 text-xs">Medical License</div>
                <div className="font-semibold">{doctor.license_number}</div>
              </div>
            </div>

            <div className="flex items-center">
              <svg className="w-5 h-5 text-blue-600 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM4.332 8.027a6.012 6.012 0 011.912-2.706C6.512 5.73 6.974 6 7.5 6A1.5 1.5 0 019 7.5V8a2 2 0 004 0 2 2 0 011.523-1.943A5.977 5.977 0 0116 10c0 .34-.028.675-.083 1H15a2 2 0 00-2 2v2.197A5.973 5.973 0 0110 16v-2a2 2 0 00-2-2 2 2 0 01-2-2 2 2 0 00-1.668-1.973z" clipRule="evenodd" />
              </svg>
              <div>
                <div className="text-gray-500 text-xs">Languages</div>
                <div className="font-semibold">{doctor.languages?.join(', ') || 'English'}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Available Dates */}
        <div className="mb-6">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">
            📅 Available Appointment Dates
          </h3>

          {availableDates.length === 0 ? (
            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
              <p className="text-yellow-700">
                No available dates in the next 7 days. The doctor may not have set their availability yet.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {availableDates.map((dateInfo, index) => (
                <button
                  key={index}
                  onClick={() => handleBookAppointment(dateInfo.date)}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors text-left"
                >
                  <div>
                    <div className="font-medium text-gray-800">
                      {dateInfo.dayName}
                    </div>
                    <div className="text-sm text-gray-500 mt-1">
                      Click to view time slots
                    </div>
                  </div>
                  <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Additional Information */}
        <div className="bg-gray-50 rounded-lg p-6">
          <h4 className="font-semibold text-gray-800 mb-3">📋 Booking Information</h4>
          <ul className="space-y-2 text-sm text-gray-600">
            <li className="flex items-start">
              <span className="mr-2">•</span>
              <span>Select a date above to view available time slots</span>
            </li>
            <li className="flex items-start">
              <span className="mr-2">•</span>
              <span>Appointments can be cancelled up to 24 hours before the scheduled time</span>
            </li>
            <li className="flex items-start">
              <span className="mr-2">•</span>
              <span>You will receive confirmation after booking</span>
            </li>
            {doctor.usesOnlineBooking === false && (
              <li className="flex items-start text-yellow-700 bg-yellow-50 p-2 rounded">
                <span className="mr-2">⚠️</span>
                <span>This doctor requires phone confirmation for appointments</span>
              </li>
            )}
          </ul>
        </div>
      </div>
    );
  }

  return null;
};

export default QRScanner;
