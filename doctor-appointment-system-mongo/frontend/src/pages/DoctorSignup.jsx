import React, { useState } from 'react';
import axios from 'axios';

const DoctorSignup = () => {
  const [licenseFile, setLicenseFile] = useState(null);
  const [uploadStatus, setUploadStatus] = useState('');
  const [verificationStatus, setVerificationStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleFileChange = (e) => {
    setLicenseFile(e.target.files[0]);
    setUploadStatus('');
    setVerificationStatus(null);
  };

  const handleUpload = async () => {
    if (!licenseFile) {
      setUploadStatus('Please select a file first');
      return;
    }

    setLoading(true);
    setUploadStatus('');

    try {
      // Get doctor ID from token or user context
      // In a real app, you would get this from the authenticated user context
      const token = localStorage.getItem('token');
      const userResponse = await axios.get('/auth/profile', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const doctorId = userResponse.data.user.associated_id;

      // Create FormData for file upload
      const formData = new FormData();
      formData.append('license', licenseFile);

      // Upload license
      const response = await axios.post(
        `/doctors/upload/${doctorId}/license`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
            Authorization: `Bearer ${token}`
          }
        }
      );

      setVerificationStatus(response.data.doctor);
      setUploadStatus('License uploaded successfully!');
    } catch (err) {
      setUploadStatus(err.response?.data?.message || 'An error occurred during upload');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-white p-8 rounded-lg shadow-md mt-10">
      <h2 className="text-2xl font-bold text-center text-blue-600 mb-6">Doctor Registration</h2>
      
      <div className="mb-8">
        <h3 className="text-xl font-semibold mb-4">Upload License Document</h3>
        <p className="text-gray-600 mb-4">
          Please upload a clear scan or photo of your medical license for verification.
        </p>
        
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center mb-4">
          <input
            type="file"
            id="license-upload"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <label
            htmlFor="license-upload"
            className="cursor-pointer flex flex-col items-center justify-center"
          >
            <svg
              className="w-12 h-12 text-gray-400 mb-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              ></path>
            </svg>
            <p className="text-gray-600">
              {licenseFile ? licenseFile.name : 'Click to upload license document'}
            </p>
            <p className="text-sm text-gray-500 mt-1">PNG, JPG up to 5MB</p>
          </label>
        </div>
        
        {uploadStatus && (
          <div className={`p-3 rounded mb-4 ${
            uploadStatus.includes('success') 
              ? 'bg-green-100 text-green-700' 
              : 'bg-red-100 text-red-700'
          }`}>
            {uploadStatus}
          </div>
        )}
        
        <button
          onClick={handleUpload}
          disabled={!licenseFile || loading}
          className="w-full bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
        >
          {loading ? 'Uploading...' : 'Upload License'}
        </button>
      </div>
      
      {verificationStatus && (
        <div className="border-t pt-6">
          <h3 className="text-xl font-semibold mb-4">Verification Status</h3>
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-gray-600">Status</p>
                <p className={`font-semibold ${
                  verificationStatus.verification_status === 'verified' 
                    ? 'text-green-600' 
                    : verificationStatus.verification_status === 'rejected'
                    ? 'text-red-600'
                    : 'text-yellow-600'
                }`}>
                  {verificationStatus.verification_status.charAt(0).toUpperCase() + 
                   verificationStatus.verification_status.slice(1).replace('_', ' ')}
                </p>
              </div>
              <div>
                <p className="text-gray-600">Score</p>
                <p className="font-semibold">
                  {verificationStatus.verification_score}%
                </p>
              </div>
            </div>
            
            <div className="mt-4">
              <p className="text-gray-600">Next Steps</p>
              <ul className="list-disc pl-5 mt-2 space-y-1">
                {verificationStatus.verification_status === 'verified' ? (
                  <>
                    <li className="text-green-600">Your profile is now visible to patients</li>
                    <li>You can start accepting appointments</li>
                  </>
                ) : verificationStatus.verification_status === 'manual_review' ? (
                  <>
                    <li className="text-yellow-600">Your license is under manual review</li>
                    <li>Please wait for admin approval (usually within 24 hours)</li>
                  </>
                ) : verificationStatus.verification_status === 'rejected' ? (
                  <>
                    <li className="text-red-600">Your license was rejected</li>
                    <li>Please contact support or upload a new license</li>
                  </>
                ) : (
                  <>
                    <li>Verification in progress</li>
                    <li>Please check back later for status updates</li>
                  </>
                )}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorSignup;