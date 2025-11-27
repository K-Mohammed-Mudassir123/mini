const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/firestore/User');
const Doctor = require('../models/firestore/Doctor');
const Patient = require('../models/firestore/Patient');

const router = express.Router();

// Generate JWT token
const generateToken = (user) => {
  return jwt.sign(
    { 
      id: user.id, 
      email: user.email, 
      role: user.role,
      associated_id: user.associated_id,
      associated_model: user.associated_model
    },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

// Register endpoint - Automatically adds new doctors/patients to database
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, ...roleData } = req.body;

    // Check if user already exists in User collection
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return res.status(400).json({ message: 'Email already registered. Please use a different email or login.' });
    }

    // Check if email already exists in Doctor or Patient collection
    if (role === 'doctor') {
      const existingDoctor = await Doctor.findByEmail(email);
      if (existingDoctor) {
        return res.status(400).json({ message: 'This email is already registered as a doctor. Please login or use a different email.' });
      }
    } else if (role === 'patient') {
      const existingPatient = await Patient.findByEmail(email);
      if (existingPatient) {
        return res.status(400).json({ message: 'This email is already registered as a patient. Please login or use a different email.' });
      }
    }

    let associated_id = null;
    let associated_model = null;
    
    // Handle role-specific data with automatic database addition
    if (role === 'doctor') {
      // Create comprehensive doctor profile
      const doctorData = {
        name,
        email,
        phone: roleData.phone,
        specialty: roleData.specialty || 'General Medicine',
        clinic_name: roleData.clinic_name || 'Private Practice',
        license_number: roleData.license_number,
        license_country: roleData.license_country || 'India',
        experience_years: roleData.experience_years || 0,
        available_days: roleData.available_days || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        available_time_start: roleData.available_time_start || '09:00',
        available_time_end: roleData.available_time_end || '17:00',
        bio: roleData.bio || 'Experienced medical professional',
        languages: roleData.languages || ['English', 'Hindi'],
        verification_status: 'pending', // New doctors start as pending verification
        availability: [],
        exceptions: [],
        maxDailyAppointments: 20,
        usesOnlineBooking: true,
        cancellationWindowHours: 24
      };
      
      const savedDoctor = await Doctor.create(doctorData);
      associated_id = savedDoctor.id;
      associated_model = 'Doctor';
      
      console.log(`✅ New doctor registered: ${name} (${savedDoctor.specialty}) - ID: ${savedDoctor.id}`);
    } else if (role === 'patient') {
      // Create patient profile with additional details
      const patientData = {
        name,
        email,
        phone: roleData.phone,
        date_of_birth: roleData.date_of_birth,
        gender: roleData.gender,
        address: roleData.address,
        blood_group: roleData.blood_group,
        emergency_contact: roleData.emergency_contact
      };
      
      const savedPatient = await Patient.create(patientData);
      associated_id = savedPatient.id;
      associated_model = 'Patient';
      
      console.log(`✅ New patient registered: ${name} - ID: ${savedPatient.id}`);
    }
    
    // Create user
    const user = await User.create({ 
      name, 
      email, 
      password, 
      role,
      associated_id,
      associated_model
    });
    
    const token = generateToken(user);
    
    res.status(201).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        associated_id: user.associated_id
      },
      message: role === 'doctor' 
        ? 'Doctor registration successful! Your profile is pending verification.'
        : 'Patient registration successful!'
    });
  } catch (error) {
    console.error('Registration error:', error);
    
    res.status(500).json({ 
      message: 'Registration failed. Please try again.', 
      error: error.message 
    });
  }
});

// Login endpoint
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user
    const user = await User.findByEmail(email);
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Check password
    const isMatch = await User.comparePassword(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const token = generateToken(user);
    
    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        associated_id: user.associated_id
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user profile (requires authentication)
router.get('/profile', async (req, res) => {
  try {
    // Get token from header
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Get user
    const user = await User.findById(decoded.id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Remove password from response
    delete user.password;

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        associated_id: user.associated_id,
        associated_model: user.associated_model
      }
    });
  } catch (error) {
    console.error('Profile error:', error);
    res.status(401).json({ message: 'Invalid token' });
  }
});

module.exports = router;