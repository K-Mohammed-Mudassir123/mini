import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';

const Register = ({ onLogin }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'patient',
    phone: '',
    // Doctor specific fields
    specialty: '',
    clinic_name: '',
    license_number: '',
    license_country: 'India',
    experience_years: '',
    consultation_fee: '',
    available_days: [],
    available_time_start: '09:00',
    available_time_end: '17:00',
    bio: '',
    languages: [],
    // Patient specific fields
    date_of_birth: '',
    gender: '',
    address: '',
    blood_group: '',
    emergency_contact: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    if (type === 'checkbox') {
      // Handle multi-select for available_days and languages
      const currentArray = formData[name] || [];
      if (checked) {
        setFormData({ ...formData, [name]: [...currentArray, value] });
      } else {
        setFormData({ ...formData, [name]: currentArray.filter(item => item !== value) });
      }
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const indianSpecialties = [
    'Cardiology', 'Pediatrics', 'Orthopedics', 'Dermatology', 'General Medicine',
    'Gynecology', 'Neurology', 'ENT', 'Psychiatry', 'Ophthalmology',
    'Urology', 'Endocrinology', 'Gastroenterology', 'Oncology', 'Pulmonology'
  ];

  const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const languageOptions = ['English', 'Hindi', 'Tamil', 'Telugu', 'Marathi', 'Bengali', 'Gujarati', 'Kannada', 'Malayalam', 'Punjabi'];
  const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      // Prepare data based on role
      const submitData = {
        name: formData.name,
        email: formData.email,
        password: formData.password,
        role: formData.role,
        phone: formData.phone
      };

      // Add role-specific data
      if (formData.role === 'doctor') {
        submitData.specialty = formData.specialty;
        submitData.clinic_name = formData.clinic_name;
        submitData.license_number = formData.license_number;
        submitData.license_country = formData.license_country;
        submitData.experience_years = formData.experience_years ? parseInt(formData.experience_years) : 0;
        submitData.consultation_fee = formData.consultation_fee ? parseInt(formData.consultation_fee) : 500;
        submitData.available_days = formData.available_days;
        submitData.available_time_start = formData.available_time_start;
        submitData.available_time_end = formData.available_time_end;
        submitData.bio = formData.bio;
        submitData.languages = formData.languages;
      } else if (formData.role === 'patient') {
        submitData.date_of_birth = formData.date_of_birth;
        submitData.gender = formData.gender;
        submitData.address = formData.address;
        submitData.blood_group = formData.blood_group;
        submitData.emergency_contact = formData.emergency_contact;
      }

      console.log('Submitting registration:', submitData);
      
      const response = await axios.post('/api/auth/register', submitData);
      
      console.log('Registration successful:', response.data);
      
      onLogin(response.data.token, response.data.user);
      
      // Redirect based on role
      if (response.data.user.role === 'doctor') {
        navigate('/doctor-home');
      } else {
        navigate('/doctors');
      }
    } catch (err) {
      console.error('Registration error:', err);
      const errorMessage = err.response?.data?.message || err.message || 'An error occurred during registration';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white p-8 rounded-lg shadow-md mt-10">
      <h2 className="text-2xl font-bold text-center text-blue-600 mb-6">Register</h2>
      
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}
      
      <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded mb-4">
        <p className="text-sm">
          {formData.role === 'doctor' 
            ? '🏥 Doctors: Fill in your details to join our network. Your profile will be automatically added and available after admin verification.'
            : '👤 Patients: Create your account to book appointments with verified doctors.'}
        </p>
      </div>
      
      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label htmlFor="name" className="block text-gray-700 font-medium mb-2">Full Name</label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        
        <div className="mb-4">
          <label htmlFor="email" className="block text-gray-700 font-medium mb-2">Email</label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        
        <div className="mb-4">
          <label htmlFor="password" className="block text-gray-700 font-medium mb-2">Password</label>
          <input
            type="password"
            id="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            required
            minLength="6"
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        
        <div className="mb-4">
          <label htmlFor="phone" className="block text-gray-700 font-medium mb-2">Phone</label>
          <input
            type="tel"
            id="phone"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        
        <div className="mb-4">
          <label htmlFor="role" className="block text-gray-700 font-medium mb-2">Role</label>
          <select
            id="role"
            name="role"
            value={formData.role}
            onChange={handleChange}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="patient">Patient</option>
            <option value="doctor">Doctor</option>
          </select>
        </div>
        
        {formData.role === 'doctor' && (
          <>
            <div className="mb-4">
              <label htmlFor="specialty" className="block text-gray-700 font-medium mb-2">Specialty *</label>
              <select
                id="specialty"
                name="specialty"
                value={formData.specialty}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select Specialty</option>
                {indianSpecialties.map(spec => (
                  <option key={spec} value={spec}>{spec}</option>
                ))}
              </select>
            </div>
            
            <div className="mb-4">
              <label htmlFor="clinic_name" className="block text-gray-700 font-medium mb-2">Clinic/Hospital Name *</label>
              <input
                type="text"
                id="clinic_name"
                name="clinic_name"
                value={formData.clinic_name}
                onChange={handleChange}
                placeholder="e.g., Apollo Hospitals, Max Healthcare"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div className="mb-4">
              <label htmlFor="license_number" className="block text-gray-700 font-medium mb-2">MCI License Number *</label>
              <input
                type="text"
                id="license_number"
                name="license_number"
                value={formData.license_number}
                onChange={handleChange}
                placeholder="e.g., MCI/2020/12345"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
              <div>
              <label htmlFor="experience_years" className="block text-gray-700 font-medium mb-2">Experience (Years)</label>
              <input
                type="number"
                id="experience_years"
                name="experience_years"
                value={formData.experience_years}
                onChange={handleChange}
                min="0"
                max="50"
                className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div className="mb-4">
              <label className="block text-gray-700 font-medium mb-2">Available Days</label>
              <div className="grid grid-cols-3 gap-2">
                {weekDays.map(day => (
                  <label key={day} className="flex items-center">
                    <input
                      type="checkbox"
                      name="available_days"
                      value={day}
                      checked={formData.available_days.includes(day)}
                      onChange={handleChange}
                      className="mr-2"
                    />
                    <span className="text-sm">{day.slice(0, 3)}</span>
                  </label>
                ))}
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label htmlFor="available_time_start" className="block text-gray-700 font-medium mb-2">Start Time</label>
                <input
                  type="time"
                  id="available_time_start"
                  name="available_time_start"
                  value={formData.available_time_start}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              <div>
                <label htmlFor="available_time_end" className="block text-gray-700 font-medium mb-2">End Time</label>
                <input
                  type="time"
                  id="available_time_end"
                  name="available_time_end"
                  value={formData.available_time_end}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            
            <div className="mb-4">
              <label className="block text-gray-700 font-medium mb-2">Languages Spoken</label>
              <div className="grid grid-cols-3 gap-2">
                {languageOptions.map(lang => (
                  <label key={lang} className="flex items-center">
                    <input
                      type="checkbox"
                      name="languages"
                      value={lang}
                      checked={formData.languages.includes(lang)}
                      onChange={handleChange}
                      className="mr-2"
                    />
                    <span className="text-sm">{lang}</span>
                  </label>
                ))}
              </div>
            </div>
            
            <div className="mb-6">
              <label htmlFor="bio" className="block text-gray-700 font-medium mb-2">Bio / Qualifications</label>
              <textarea
                id="bio"
                name="bio"
                value={formData.bio}
                onChange={handleChange}
                rows="3"
                placeholder="Brief description of your qualifications and experience..."
                className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </>
        )}
        
        {formData.role === 'patient' && (
          <>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label htmlFor="date_of_birth" className="block text-gray-700 font-medium mb-2">Date of Birth</label>
                <input
                  type="date"
                  id="date_of_birth"
                  name="date_of_birth"
                  value={formData.date_of_birth}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              <div>
                <label htmlFor="gender" className="block text-gray-700 font-medium mb-2">Gender</label>
                <select
                  id="gender"
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
            
            <div className="mb-4">
              <label htmlFor="address" className="block text-gray-700 font-medium mb-2">Address</label>
              <textarea
                id="address"
                name="address"
                value={formData.address}
                onChange={handleChange}
                rows="2"
                placeholder="Full address with city and pincode"
                className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div>
                <label htmlFor="blood_group" className="block text-gray-700 font-medium mb-2">Blood Group</label>
                <select
                  id="blood_group"
                  name="blood_group"
                  value={formData.blood_group}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select</option>
                  {bloodGroups.map(bg => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label htmlFor="emergency_contact" className="block text-gray-700 font-medium mb-2">Emergency Contact</label>
                <input
                  type="tel"
                  id="emergency_contact"
                  name="emergency_contact"
                  value={formData.emergency_contact}
                  onChange={handleChange}
                  placeholder="+91-XXXXXXXXXX"
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </>
        )}
        
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
        >
          {loading ? 'Registering...' : 'Register'}
        </button>
      </form>
      
      <div className="mt-4 text-center">
        <p className="text-gray-600">
          Already have an account?{' '}
          <Link to="/login" className="text-blue-600 hover:underline">
            Login here
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;