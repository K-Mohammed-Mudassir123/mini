const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
  doctor_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Doctor',
    required: true,
    index: true
  },
  patient_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true,
    index: true
  },
  slotStart: {
    type: Date,
    required: true,
    index: true
  },
  slotEnd: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'cancelled', 'completed'],
    default: 'pending',
    index: true
  },
  cancelledBy: {
    type: String,
    enum: ['patient', 'doctor', 'admin', null],
    default: null
  },
  cancellationReason: {
    type: String,
    default: null
  },
  cancellationDate: {
    type: Date,
    default: null
  },
  notes: {
    type: String
  },
  // Legacy field for backward compatibility
  date: {
    type: Date
  }
}, {
  timestamps: true
});

// Compound index to prevent double booking
appointmentSchema.index(
  { doctor_id: 1, slotStart: 1, status: 1 },
  { 
    unique: true,
    partialFilterExpression: { 
      status: { $in: ['pending', 'confirmed'] } 
    }
  }
);

// Index for efficient queries
appointmentSchema.index({ patient_id: 1, slotStart: 1 });
appointmentSchema.index({ doctor_id: 1, slotStart: 1, slotEnd: 1 });

// Virtual for backward compatibility
appointmentSchema.virtual('date_computed').get(function() {
  return this.slotStart;
});

module.exports = mongoose.model('Appointment', appointmentSchema);