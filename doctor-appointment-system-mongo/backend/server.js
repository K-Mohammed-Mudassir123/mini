const express = require('express');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
require('dotenv').config();
const { initializeFirebase } = require('./config/firebase');

const authRoutes = require('./routes/auth');
const doctorRoutes = require('./routes/doctor');
const adminRoutes = require('./routes/admin');
const appointmentRoutes = require('./routes/appointment');
const availabilityRoutes = require('./routes/availability');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

const PORT = process.env.PORT || 4000;

// Make io accessible to routes
app.io = io;

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/doctors', availabilityRoutes);  // Availability routes
app.use('/api/doctors', doctorRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/appointments', appointmentRoutes);

// Profile endpoint
app.get('/api/auth/profile', require('./middleware/auth').verifyToken, async (req, res) => {
  try {
    const { FirestoreHelper, COLLECTIONS } = require('./models/firestore/collections');
    const userHelper = new FirestoreHelper(COLLECTIONS.USERS);
    const user = await userHelper.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Remove password from response
    delete user.password;
    res.json({ user });
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  // Join doctor-specific room
  socket.on('join_doctor', (doctorId) => {
    socket.join(`doctor:${doctorId}`);
    console.log(`Socket ${socket.id} joined doctor:${doctorId}`);
  });
  
  // Join patient-specific room
  socket.on('join_patient', (patientId) => {
    socket.join(`patient:${patientId}`);
    console.log(`Socket ${socket.id} joined patient:${patientId}`);
  });
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Initialize Firebase
try {
  initializeFirebase();
  console.log('Firebase initialized successfully');
  
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Socket.io enabled for real-time updates`);
    console.log(`Using Firebase Firestore for database`);
  });
} catch (error) {
  console.error('Firebase initialization error:', error);
  process.exit(1);
}

module.exports = { app, server, io };