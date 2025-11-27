const express = require('express');
const Doctor = require('../models/firestore/Doctor');
const Appointment = require('../models/firestore/Appointment');
const Audit = require('../models/firestore/Audit');
const { verifyToken, authorize } = require('../middleware/auth');
const { generateSlots, isSlotWithinAvailability, hasOverlap, countAppointmentsOnDate } = require('../utils/slotGenerator');

const router = express.Router();

/**
 * POST /api/doctors/:doctorId/availability
 * Set or update weekly availability for a doctor
 */
router.post('/:doctorId/availability', verifyToken, authorize(['doctor', 'admin']), async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { availability, maxDailyAppointments, usesOnlineBooking, cancellationWindowHours } = req.body;
    
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }
    
    // Authorization check: doctor can only update their own, admin can update any
    if (req.user.role === 'doctor' && req.user.associated_id.toString() !== doctorId) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    // Validate availability structure
    if (availability) {
      for (const slot of availability) {
        if (slot.dayOfWeek < 0 || slot.dayOfWeek > 6) {
          return res.status(400).json({ message: 'Invalid dayOfWeek' });
        }
        if (!slot.startTime || !slot.endTime) {
          return res.status(400).json({ message: 'startTime and endTime required' });
        }
      }
    }
    
    // Prepare update object
    const updateData = {};
    if (availability) updateData.availability = availability;
    if (maxDailyAppointments !== undefined) updateData.maxDailyAppointments = maxDailyAppointments;
    if (usesOnlineBooking !== undefined) updateData.usesOnlineBooking = usesOnlineBooking;
    if (cancellationWindowHours !== undefined) updateData.cancellationWindowHours = cancellationWindowHours;
    
    const updatedDoctor = await Doctor.updateById(doctorId, updateData);
    
    // Audit log
    await Audit.create({
      entity: 'doctor',
      entity_id: doctorId,
      action: 'availability_updated',
      by: req.user.id,
      notes: 'Updated availability settings'
    });
    
    // Emit real-time update
    if (req.app.io) {
      req.app.io.to(`doctor:${doctorId}`).emit('availability_updated', {
        doctorId,
        availability: updatedDoctor.availability
      });
    }
    
    res.json({
      message: 'Availability updated successfully',
      doctor: {
        id: updatedDoctor.id,
        name: updatedDoctor.name,
        availability: updatedDoctor.availability,
        maxDailyAppointments: updatedDoctor.maxDailyAppointments,
        usesOnlineBooking: updatedDoctor.usesOnlineBooking,
        cancellationWindowHours: updatedDoctor.cancellationWindowHours
      }
    });
  } catch (error) {
    console.error('Update availability error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

/**
 * POST /api/doctors/:doctorId/availability/exception
 * Add date-specific exception (blocked or extra availability)
 */
router.post('/:doctorId/availability/exception', verifyToken, authorize(['doctor', 'admin']), async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { date, type, startTime, endTime } = req.body;
    
    if (!date || !type || !startTime || !endTime) {
      return res.status(400).json({ message: 'date, type, startTime, and endTime are required' });
    }
    
    if (!['blocked', 'extra'].includes(type)) {
      return res.status(400).json({ message: 'type must be "blocked" or "extra"' });
    }
    
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }
    
    // Authorization check
    if (req.user.role === 'doctor' && req.user.associated_id.toString() !== doctorId) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    // Remove existing exception for this date if any
    let exceptions = doctor.exceptions || [];
    exceptions = exceptions.filter(e => e.date !== date);
    
    // Add new exception
    exceptions.push({ date, type, startTime, endTime });
    
    const updatedDoctor = await Doctor.updateById(doctorId, { exceptions });
    
    // Audit log
    await Audit.create({
      entity: 'doctor',
      entity_id: doctorId,
      action: 'exception_added',
      by: req.user.id,
      notes: `Added ${type} exception for ${date}`
    });
    
    // Emit real-time update
    if (req.app.io) {
      req.app.io.to(`doctor:${doctorId}`).emit('exception_updated', {
        doctorId,
        date,
        type
      });
    }
    
    res.json({
      message: 'Exception added successfully',
      exception: { date, type, startTime, endTime }
    });
  } catch (error) {
    console.error('Add exception error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

/**
 * DELETE /api/doctors/:doctorId/availability/exception/:date
 * Remove date-specific exception
 */
router.delete('/:doctorId/availability/exception/:date', verifyToken, authorize(['doctor', 'admin']), async (req, res) => {
  try {
    const { doctorId, date } = req.params;
    
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }
    
    // Authorization check
    if (req.user.role === 'doctor' && req.user.associated_id.toString() !== doctorId) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    const exceptions = (doctor.exceptions || []).filter(e => e.date !== date);
    await Doctor.updateById(doctorId, { exceptions });
    
    // Audit log
    await Audit.create({
      entity: 'doctor',
      entity_id: doctorId,
      action: 'exception_removed',
      by: req.user.id,
      notes: `Removed exception for ${date}`
    });
    
    res.json({ message: 'Exception removed successfully' });
  } catch (error) {
    console.error('Remove exception error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

/**
 * GET /api/doctors/:doctorId/availability?date=YYYY-MM-DD
 * Get available slots for a specific date (public endpoint)
 */
router.get('/:doctorId/availability', async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { date } = req.query;
    
    if (!date) {
      return res.status(400).json({ message: 'date query parameter required (YYYY-MM-DD)' });
    }
    
    // Validate date format
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ message: 'Invalid date format. Use YYYY-MM-DD' });
    }
    
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }
    
    if (!doctor.usesOnlineBooking) {
      return res.status(403).json({ message: 'This doctor does not accept online bookings' });
    }
    
    // Get existing confirmed/pending appointments for this doctor on this date
    const startOfDay = new Date(`${date}T00:00:00.000Z`).toISOString();
    const endOfDay = new Date(`${date}T23:59:59.999Z`).toISOString();
    
    const allAppointments = await Appointment.findByDoctorAndDateRange(
      doctorId,
      startOfDay,
      endOfDay
    );
    
    // Filter to only active appointments
    const existingAppointments = allAppointments.filter(apt => 
      apt.status === 'pending' || apt.status === 'confirmed'
    );
    
    // Generate slots
    const slots = generateSlots(doctor, date, existingAppointments);
    
    res.json({
      date,
      doctorId,
      doctorName: doctor.name,
      slots,
      maxDailyAppointments: doctor.maxDailyAppointments,
      currentBookings: existingAppointments.length
    });
  } catch (error) {
    console.error('Get availability error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
