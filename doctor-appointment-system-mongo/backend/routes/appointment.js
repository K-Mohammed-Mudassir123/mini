const express = require('express');
const moment = require('moment');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');
const Appointment = require('../models/Appointment');
const Audit = require('../models/Audit');
const { verifyToken, authorize } = require('../middleware/auth');
const { hasOverlap, isSlotWithinAvailability, countAppointmentsOnDate } = require('../utils/slotGenerator');
const { RateLimiterMemory } = require('rate-limiter-flexible');

const router = express.Router();

// Rate limiter: max 3 bookings per minute per user
const bookingRateLimiter = new RateLimiterMemory({
  points: 3,
  duration: 60
});

/**
 * POST /api/appointments
 * Book a new appointment
 */
router.post('/', verifyToken, authorize(['patient']), async (req, res) => {
  try {
    // Rate limiting
    try {
      await bookingRateLimiter.consume(req.user.id);
    } catch (rateLimitError) {
      return res.status(429).json({ 
        message: 'Too many booking requests. Please wait a moment and try again.' 
      });
    }
    
    const { doctorId, slotStart, slotEnd, notes } = req.body;
    
    if (!doctorId || !slotStart || !slotEnd) {
      return res.status(400).json({ 
        message: 'doctorId, slotStart, and slotEnd are required' 
      });
    }
    
    // Get doctor
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }
    
    // Check if doctor accepts online bookings
    if (!doctor.usesOnlineBooking) {
      return res.status(403).json({ 
        message: 'This doctor does not accept online bookings' 
      });
    }
    
    // Check if doctor is verified
    if (doctor.verification_status !== 'verified') {
      return res.status(403).json({ 
        message: 'This doctor is not verified for appointments' 
      });
    }
    
    // Validate slot times
    const slotStartDate = new Date(slotStart);
    const slotEndDate = new Date(slotEnd);
    
    if (slotStartDate >= slotEndDate) {
      return res.status(400).json({ message: 'Invalid slot times' });
    }
    
    // Check if slot is in the future
    if (slotStartDate < new Date()) {
      return res.status(400).json({ message: 'Cannot book appointments in the past' });
    }
    
    // Check if slot falls within doctor's availability
    if (!isSlotWithinAvailability(slotStartDate, slotEndDate, doctor)) {
      return res.status(400).json({ 
        message: 'Selected slot is not within doctor\'s available hours' 
      });
    }
    
    // Get patient
    const patient = await Patient.findById(req.user.associated_id);
    if (!patient) {
      return res.status(404).json({ message: 'Patient profile not found' });
    }
    
    // Check for overlapping appointments for this doctor
    const dateStr = moment(slotStartDate).format('YYYY-MM-DD');
    const doctorAppointments = await Appointment.find({
      doctor_id: doctorId,
      status: { $in: ['pending', 'confirmed'] },
      slotStart: {
        $gte: new Date(`${dateStr}T00:00:00.000Z`),
        $lt: new Date(`${dateStr}T23:59:59.999Z`)
      }
    });
    
    if (hasOverlap(slotStartDate, slotEndDate, doctorAppointments)) {
      return res.status(409).json({ 
        message: 'This slot is already booked. Please select another time.' 
      });
    }
    
    // Check max daily appointments limit
    const dailyCount = countAppointmentsOnDate(doctorAppointments, dateStr);
    if (dailyCount >= doctor.maxDailyAppointments) {
      return res.status(409).json({ 
        message: 'Doctor has reached maximum appointments for this day' 
      });
    }
    
    // Check for patient's overlapping appointments
    const patientAppointments = await Appointment.find({
      patient_id: patient._id,
      status: { $in: ['pending', 'confirmed'] },
      slotStart: {
        $gte: slotStartDate,
        $lte: slotEndDate
      }
    });
    
    if (patientAppointments.length > 0) {
      return res.status(409).json({ 
        message: 'You already have an appointment at this time' 
      });
    }
    
    // Create appointment
    const appointment = new Appointment({
      doctor_id: doctorId,
      patient_id: patient._id,
      slotStart: slotStartDate,
      slotEnd: slotEndDate,
      status: 'confirmed', // Auto-confirm for verified doctors
      notes,
      date: slotStartDate // Backward compatibility
    });
    
    await appointment.save();
    
    // Audit log
    await Audit.create({
      entity: 'appointment',
      entity_id: appointment._id,
      action: 'created',
      by: req.user.id,
      notes: `Appointment booked for ${moment(slotStartDate).format('YYYY-MM-DD HH:mm')}`
    });
    
    // Emit real-time update
    if (req.app.io) {
      req.app.io.to(`doctor:${doctorId}`).emit('new_booking', {
        appointmentId: appointment._id,
        patientName: patient.name,
        slotStart,
        slotEnd
      });
    }
    
    // Populate for response
    await appointment.populate('doctor_id', 'name specialty clinic_name');
    await appointment.populate('patient_id', 'name email phone');
    
    res.status(201).json({
      message: 'Appointment booked successfully',
      appointmentId: appointment._id,
      status: appointment.status,
      appointment: {
        id: appointment._id,
        doctor: {
          name: appointment.doctor_id.name,
          specialty: appointment.doctor_id.specialty,
          clinic: appointment.doctor_id.clinic_name
        },
        patient: {
          name: appointment.patient_id.name
        },
        slotStart: appointment.slotStart,
        slotEnd: appointment.slotEnd,
        status: appointment.status
      }
    });
  } catch (error) {
    console.error('Booking error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

/**
 * PUT /api/appointments/:id/cancel
 * Cancel an appointment
 */
router.put('/:id/cancel', verifyToken, authorize(['patient', 'doctor', 'admin']), async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    
    const appointment = await Appointment.findById(id)
      .populate('doctor_id', 'name cancellationWindowHours')
      .populate('patient_id', 'name');
    
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }
    
    // Check if already cancelled or completed
    if (appointment.status === 'cancelled') {
      return res.status(400).json({ message: 'Appointment is already cancelled' });
    }
    
    if (appointment.status === 'completed') {
      return res.status(400).json({ message: 'Cannot cancel completed appointment' });
    }
    
    // Authorization check
    const userRole = req.user.role;
    const userId = req.user.associated_id?.toString();
    const doctorId = appointment.doctor_id._id.toString();
    const patientId = appointment.patient_id._id.toString();
    
    if (userRole === 'patient' && userId !== patientId) {
      return res.status(403).json({ message: 'Not authorized to cancel this appointment' });
    }
    
    if (userRole === 'doctor' && userId !== doctorId) {
      return res.status(403).json({ message: 'Not authorized to cancel this appointment' });
    }
    
    // Check cancellation window (only for patients)
    if (userRole === 'patient') {
      const cancellationWindowHours = appointment.doctor_id.cancellationWindowHours || 24;
      const hoursUntilAppointment = moment(appointment.slotStart).diff(moment(), 'hours');
      
      if (hoursUntilAppointment < cancellationWindowHours) {
        return res.status(400).json({ 
          message: `Cancellation must be done at least ${cancellationWindowHours} hours before the appointment`,
          requiresAdminApproval: true
        });
      }
    }
    
    // Update appointment
    appointment.status = 'cancelled';
    appointment.cancelledBy = userRole;
    appointment.cancellationReason = reason || 'No reason provided';
    appointment.cancellationDate = new Date();
    
    await appointment.save();
    
    // Audit log
    await Audit.create({
      entity: 'appointment',
      entity_id: appointment._id,
      action: 'cancelled',
      by: req.user.id,
      notes: `Cancelled by ${userRole}: ${reason || 'No reason'}`
    });
    
    // Emit real-time update
    if (req.app.io) {
      req.app.io.to(`doctor:${doctorId}`).emit('appointment_cancelled', {
        appointmentId: appointment._id,
        cancelledBy: userRole
      });
      
      req.app.io.to(`patient:${patientId}`).emit('appointment_cancelled', {
        appointmentId: appointment._id,
        cancelledBy: userRole
      });
    }
    
    res.json({
      message: 'Appointment cancelled successfully',
      appointment: {
        id: appointment._id,
        status: appointment.status,
        cancelledBy: appointment.cancelledBy,
        cancellationReason: appointment.cancellationReason
      }
    });
  } catch (error) {
    console.error('Cancel appointment error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

/**
 * GET /api/appointments
 * Get appointments with filters
 */
router.get('/', verifyToken, async (req, res) => {
  try {
    const { doctorId, patientId, date, status } = req.query;
    const userRole = req.user.role;
    const userId = req.user.associated_id?.toString();
    
    let filter = {};
    
    // Apply filters based on user role
    if (userRole === 'patient') {
      const patient = await Patient.findById(userId);
      if (!patient) {
        return res.status(404).json({ message: 'Patient not found' });
      }
      filter.patient_id = patient._id;
    } else if (userRole === 'doctor') {
      const doctor = await Doctor.findById(userId);
      if (!doctor) {
        return res.status(404).json({ message: 'Doctor not found' });
      }
      filter.doctor_id = doctor._id;
    }
    
    // Admin or explicit filters
    if (doctorId && (userRole === 'admin' || userRole === 'doctor')) {
      filter.doctor_id = doctorId;
    }
    
    if (patientId && (userRole === 'admin' || userRole === 'patient')) {
      filter.patient_id = patientId;
    }
    
    if (date) {
      filter.slotStart = {
        $gte: new Date(`${date}T00:00:00.000Z`),
        $lt: new Date(`${date}T23:59:59.999Z`)
      };
    }
    
    if (status) {
      filter.status = status;
    }
    
    const appointments = await Appointment.find(filter)
      .populate('doctor_id', 'name specialty clinic_name email phone')
      .populate('patient_id', 'name email phone')
      .sort({ slotStart: 1 });
    
    res.json({
      count: appointments.length,
      appointments: appointments.map(apt => ({
        id: apt._id,
        doctor: {
          id: apt.doctor_id._id,
          name: apt.doctor_id.name,
          specialty: apt.doctor_id.specialty,
          clinic: apt.doctor_id.clinic_name,
          email: apt.doctor_id.email,
          phone: apt.doctor_id.phone
        },
        patient: {
          id: apt.patient_id._id,
          name: apt.patient_id.name,
          email: apt.patient_id.email,
          phone: apt.patient_id.phone
        },
        slotStart: apt.slotStart,
        slotEnd: apt.slotEnd,
        status: apt.status,
        cancelledBy: apt.cancelledBy,
        cancellationReason: apt.cancellationReason,
        notes: apt.notes,
        createdAt: apt.createdAt
      }))
    });
  } catch (error) {
    console.error('Get appointments error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

/**
 * POST /api/admin/appointments/:id/force-cancel
 * Admin force cancel
 */
router.post('/admin/:id/force-cancel', verifyToken, authorize(['admin']), async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    
    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }
    
    appointment.status = 'cancelled';
    appointment.cancelledBy = 'admin';
    appointment.cancellationReason = reason || 'Admin override';
    appointment.cancellationDate = new Date();
    
    await appointment.save();
    
    // Audit log
    await Audit.create({
      entity: 'appointment',
      entity_id: appointment._id,
      action: 'force_cancelled',
      by: req.user.id,
      notes: `Force cancelled: ${reason || 'No reason'}`
    });
    
    res.json({ message: 'Appointment force cancelled', appointment });
  } catch (error) {
    console.error('Force cancel error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
