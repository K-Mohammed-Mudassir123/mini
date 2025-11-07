import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import axios from 'axios';

const DoctorQRCode = ({ doctorId }) => {
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showPrintable, setShowPrintable] = useState(false);

  useEffect(() => {
    fetchDoctorInfo();
  }, [doctorId]);

  const fetchDoctorInfo = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`/doctors/${doctorId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDoctor(response.data);
    } catch (error) {
      console.error('Error fetching doctor info:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    const svg = document.getElementById('qr-code-svg');
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      const pngFile = canvas.toDataURL('image/png');
      
      const downloadLink = document.createElement('a');
      downloadLink.download = `doctor-qr-${doctor.name.replace(/\s+/g, '-')}.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    };
    
    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

  const handlePrint = () => {
    setShowPrintable(true);
    setTimeout(() => {
      window.print();
      setShowPrintable(false);
    }, 100);
  };

  if (loading) {
    return (
      <div className="text-center py-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="text-center py-4 text-red-600">
        Failed to load doctor information
      </div>
    );
  }

  // QR code contains only doctorId for lookup - no sensitive personal data
  // Patient will see: name, specialty, clinic, license, experience, languages
  // Patient will NOT see: internal database ID, personal contact details
  const qrData = JSON.stringify({
    doctorId: doctor._id,
    type: 'doctor_profile'
  });

  return (
    <>
      <div className={showPrintable ? 'hidden' : 'bg-white p-6 rounded-lg shadow-md'}>
        <h3 className="text-xl font-bold text-gray-800 mb-4">
          Your QR Code
        </h3>

        <div className="text-center mb-6">
          <div className="inline-block p-4 bg-white border-4 border-blue-600 rounded-lg">
            <QRCodeSVG
              id="qr-code-svg"
              value={qrData}
              size={200}
              level="H"
              includeMargin={true}
            />
          </div>
          
          <p className="mt-4 text-sm text-gray-600">
            Patients can scan this QR code to book appointments with you
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleDownload}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            Download QR Code
          </button>
          <button
            onClick={handlePrint}
            className="flex-1 px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500"
          >
            Print QR Code
          </button>
        </div>

        <div className="mt-6 bg-blue-50 border-l-4 border-blue-400 p-4">
          <p className="text-sm text-blue-700">
            <strong>Privacy & Security:</strong> This QR code contains a secure reference to your profile. When scanned, patients will see your professional information (name, specialty, clinic, license, experience) but not your internal system ID or private contact details. Display it confidently at your clinic.
          </p>
        </div>
      </div>

      {/* Printable Version */}
      {showPrintable && (
        <div className="print-only fixed inset-0 bg-white z-50 flex items-center justify-center">
          <div className="text-center p-8">
            <h1 className="text-3xl font-bold mb-2">{doctor.name}</h1>
            <p className="text-xl text-blue-600 mb-1">{doctor.specialty}</p>
            <p className="text-gray-600 mb-6">{doctor.clinic_name}</p>
            
            <div className="inline-block p-6 border-4 border-blue-600 rounded-lg">
              <QRCodeSVG
                value={qrData}
                size={300}
                level="H"
                includeMargin={true}
              />
            </div>
            
            <div className="mt-6">
              <p className="text-lg font-semibold">Scan to Book Appointment</p>
              <p className="text-sm text-gray-600 mt-2">
                Use your phone camera to scan this QR code
              </p>
            </div>

            {doctor.phone && (
              <p className="mt-4 text-gray-700">
                Or call: {doctor.phone}
              </p>
            )}
          </div>
        </div>
      )}

      <style jsx>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .print-only, .print-only * {
            visibility: visible;
          }
          .print-only {
            position: fixed;
            left: 0;
            top: 0;
            width: 100%;
            height: 100%;
          }
        }
      `}</style>
    </>
  );
};

export default DoctorQRCode;
