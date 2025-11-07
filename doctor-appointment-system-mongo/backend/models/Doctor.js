const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  phone: {
    type: String,
    required: true,
    trim: true
  },
  specialty: {
    type: String,
    required: true,
    trim: true
  },
  clinic_name: {
    type: String,
    required: true,
    trim: true
  },
  license_number: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  license_country: {
    type: String,
    required: true,
    trim: true
  },
  experience_years: {
    type: Number,
    default: 0
  },
  available_days: {
    type: [String],
    default: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
  },
  available_time_start: {
    type: String,
    default: '09:00'
  },
  available_time_end: {
    type: String,
    default: '17:00'
  },
  bio: {
    type: String,
    trim: true
  },
  languages: {
    type: [String],
    default: ['English']
  },
  availability: [
    {
      dayOfWeek: {
        type: Number,
        required: true,
        min: 0,
        max: 6  // 0=Sunday, 6=Saturday
      },
      startTime: {
        type: String,
        required: true,
        match: /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/  // HH:MM format
      },
      endTime: {
        type: String,
        required: true,
        match: /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/
      },
      slotDurationMins: {
        type: Number,
        default: 30,
        min: 5,
        max: 120
      }
    }
  ],
  exceptions: [
    {
      date: {
        type: String,  // YYYY-MM-DD format
        required: true
      },
      type: {
        type: String,
        enum: ['blocked', 'extra'],
        required: true
      },
      startTime: {
        type: String,
        required: true
      },
      endTime: {
        type: String,
        required: true
      }
    }
  ],
  maxDailyAppointments: {
    type: Number,
    default: 20,
    min: 1,
    max: 100
  },
  usesOnlineBooking: {
    type: Boolean,
    default: true
  },
  cancellationWindowHours: {
    type: Number,
    default: 24,  // Patients must cancel 24 hours before
    min: 0
  },
  license_file_path: {
    type: String,
    trim: true
  },
  gov_id_file_path: {
    type: String,
    trim: true
  },
  verification_status: {
    type: String,
    enum: ['pending', 'auto_failed', 'manual_review', 'verified', 'rejected'],
    default: 'pending'
  },
  verification_score: {
    type: Number,
    min: 0,
    max: 100
  },
  verified_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verified_at: {
    type: Date
  },
  created_at: {
    type: Date,
    default: Date.now
  },
  updated_at: {
    type: Date,
    default: Date.now
  }
});

// Index for license number uniqueness
doctorSchema.index({ license_number: 1 }, { unique: true });

// Update updated_at before saving
doctorSchema.pre('save', function(next) {
  this.updated_at = Date.now();
  next();
});

module.exports = mongoose.model('Doctor', doctorSchema);