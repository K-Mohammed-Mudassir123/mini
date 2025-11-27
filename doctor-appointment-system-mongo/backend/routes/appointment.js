const express = require('express');
const moment = require('moment');
const Doctor = require('../models/firestore/Doctor');
const Patient = require('../models/firestore/Patient');
const Appointment = require('../models/firestore/Appointment');
const Audit = require('../models/firestore/Audit');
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
    const startOfDay = new Date(`${dateStr}T00:00:00.000Z`).toISOString();
    const endOfDay = new Date(`${dateStr}T23:59:59.999Z`).toISOString();
    
    const doctorAppointments = await Appointment.findByDoctorAndDateRange(
      doctorId, 
      startOfDay, 
      endOfDay
    );
    
    // Filter only active appointments
    const activeAppointments = doctorAppointments.filter(apt => 
      apt.status === 'pending' || apt.status === 'confirmed'
    );
    
    if (hasOverlap(slotStartDate, slotEndDate, activeAppointments)) {
      return res.status(409).json({ 
        message: 'This slot is already booked. Please select another time.' 
      });
    }
    
    // Check max daily appointments limit
    const dailyCount = countAppointmentsOnDate(activeAppointments, dateStr);
    if (dailyCount >= doctor.maxDailyAppointments) {
      return res.status(409).json({ 
        message: 'Doctor has reached maximum appointments for this day' 
      });
    }
    
    // Check for patient's overlapping appointments
    const patientAppointments = await Appointment.findByPatientId(patient.id);
    const patientActiveApts = patientAppointments.filter(apt => {
      const aptStart = new Date(apt.slotStart);
      const aptEnd = new Date(apt.slotEnd);
      return (apt.status === 'pending' || apt.status === 'confirmed') &&
             aptStart >= slotStartDate && aptEnd <= slotEndDate;
    });
    
    if (patientActiveApts.length > 0) {
      return res.status(409).json({ 
        message: 'You already have an appointment at this time' 
      });
    }
    
    // Create appointment
    const appointmentData = {
      doctor_id: doctorId,
      patient_id: patient.id,
      slotStart: slotStartDate.toISOString(),
      slotEnd: slotEndDate.toISOString(),
      status: 'confirmed', // Auto-confirm for verified doctors
      notes,
      date: slotStartDate.toISOString(), // Backward compatibility
      cancelledBy: null,
      cancellationReason: null,
      cancellationDate: null
    };
    
    const appointment = await Appointment.create(appointmentData);
    
    // Audit log
    await Audit.create({
      entity: 'appointment',
      entity_id: appointment.id,
      action: 'created',
      by: req.user.id,
      notes: `Appointment booked for ${moment(slotStartDate).format('YYYY-MM-DD HH:mm')}`
    });
    
    // Emit real-time update
    if (req.app.io) {
      req.app.io.to(`doctor:${doctorId}`).emit('new_booking', {
        appointmentId: appointment.id,
        patientName: patient.name,
        slotStart,
        slotEnd
      });
    }
    
    res.status(201).json({
      message: 'Appointment booked successfully',
      appointmentId: appointment.id,
      status: appointment.status,
      appointment: {
        id: appointment.id,
        doctor: {
          name: doctor.name,
          specialty: doctor.specialty,
          clinic: doctor.clinic_name
        },
        patient: {
          name: patient.name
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
    
    const appointment = await Appointment.findById(id);
    
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }
    
    // Get doctor and patient info
    const doctor = await Doctor.findById(appointment.doctor_id);
    const patient = await Patient.findById(appointment.patient_id);
    
    if (!doctor || !patient) {
      return res.status(404).json({ message: 'Doctor or patient not found' });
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
    const doctorId = doctor.id.toString();
    const patientId = patient.id.toString();
    
    if (userRole === 'patient' && userId !== patientId) {
      return res.status(403).json({ message: 'Not authorized to cancel this appointment' });
    }
    
    if (userRole === 'doctor' && userId !== doctorId) {
      return res.status(403).json({ message: 'Not authorized to cancel this appointment' });
    }
    
    // Check cancellation window (only for patients)
    if (userRole === 'patient') {
      const cancellationWindowHours = doctor.cancellationWindowHours || 24;
      const hoursUntilAppointment = moment(appointment.slotStart).diff(moment(), 'hours');
      
      if (hoursUntilAppointment < cancellationWindowHours) {
        return res.status(400).json({ 
          message: `Cancellation must be done at least ${cancellationWindowHours} hours before the appointment`,
          requiresAdminApproval: true
        });
      }
    }
    
    // Update appointment
    const updatedAppointment = await Appointment.cancelAppointment(
      id,
      userRole,
      reason || 'No reason provided'
    );
    
    // Audit log
    await Audit.create({
      entity: 'appointment',
      entity_id: id,
      action: 'cancelled',
      by: req.user.id,
      notes: `Cancelled by ${userRole}: ${reason || 'No reason'}`
    });
    
    // Emit real-time update
    if (req.app.io) {
      req.app.io.to(`doctor:${doctorId}`).emit('appointment_cancelled', {
        appointmentId: id,
        cancelledBy: userRole
      });
      
      req.app.io.to(`patient:${patientId}`).emit('appointment_cancelled', {
        appointmentId: id,
        cancelledBy: userRole
      });
    }
    
    res.json({
      message: 'Appointment cancelled successfully',
      appointment: {
        id: updatedAppointment.id,
        status: updatedAppointment.status,
        cancelledBy: updatedAppointment.cancelledBy,
        cancellationReason: updatedAppointment.cancellationReason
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
    
    let appointments = [];
    
    // Apply filters based on user role
    if (userRole === 'patient') {
      const patient = await Patient.findById(userId);
      if (!patient) {
        return res.status(404).json({ message: 'Patient not found' });
      }
      appointments = await Appointment.findByPatientId(patient.id);
    } else if (userRole === 'doctor') {
      const doctor = await Doctor.findById(userId);
      if (!doctor) {
        return res.status(404).json({ message: 'Doctor not found' });
      }
      appointments = await Appointment.findByDoctorId(doctor.id);
    } else if (userRole === 'admin') {
      // Admin can see all
      if (doctorId) {
        appointments = await Appointment.findByDoctorId(doctorId);
      } else if (patientId) {
        appointments = await Appointment.findByPatientId(patientId);
      } else {
        appointments = await Appointment.findAll();
      }
    }
    
    // Apply additional filters
    if (date) {
      const startOfDay = new Date(`${date}T00:00:00.000Z`).toISOString();
      const endOfDay = new Date(`${date}T23:59:59.999Z`).toISOString();
      appointments = appointments.filter(apt => 
        apt.slotStart >= startOfDay && apt.slotStart <= endOfDay
      );
    }
    
    if (status) {
      appointments = appointments.filter(apt => apt.status === status);
    }
    
    // Sort by slot start time
    appointments.sort((a, b) => new Date(a.slotStart) - new Date(b.slotStart));
    
    // Fetch doctor and patient details for each appointment
    const enrichedAppointments = await Promise.all(
      appointments.map(async (apt) => {
        const doctor = await Doctor.findById(apt.doctor_id);
        const patient = await Patient.findById(apt.patient_id);
        
        return {
          id: apt.id,
          doctor: doctor ? {
            id: doctor.id,
            name: doctor.name,
            specialty: doctor.specialty,
            clinic: doctor.clinic_name,
            email: doctor.email,
            phone: doctor.phone
          } : null,
          patient: patient ? {
            id: patient.id,
            name: patient.name,
            email: patient.email,
            phone: patient.phone
          } : null,
          slotStart: apt.slotStart,
          slotEnd: apt.slotEnd,
          status: apt.status,
          cancelledBy: apt.cancelledBy,
          cancellationReason: apt.cancellationReason,
          notes: apt.notes,
          createdAt: apt.createdAt
        };
      })
    );
    
    res.json({
      count: enrichedAppointments.length,
      appointments: enrichedAppointments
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
    
    const updatedAppointment = await Appointment.cancelAppointment(
      id,
      'admin',
      reason || 'Admin override'
    );
    
    // Audit log
    await Audit.create({
      entity: 'appointment',
      entity_id: id,
      action: 'force_cancelled',
      by: req.user.id,
      notes: `Force cancelled: ${reason || 'No reason'}`
    });
    
    res.json({ message: 'Appointment force cancelled', appointment: updatedAppointment });
  } catch (error) {
    console.error('Force cancel error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
