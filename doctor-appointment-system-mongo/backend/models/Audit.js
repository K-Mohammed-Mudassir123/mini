const mongoose = require('mongoose');

const auditSchema = new mongoose.Schema({
  entity: {
    type: String,
    required: true,
    enum: ['doctor', 'patient', 'appointment', 'user']
  },
  entity_id: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },
  action: {
    type: String,
    required: true
  },
  by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  notes: {
    type: String
  },
  ts: {
    type: Date,
    default: Date.now
  }
});

// Index for faster queries
auditSchema.index({ entity: 1, entity_id: 1 });
auditSchema.index({ by: 1 });

module.exports = mongoose.model('Audit', auditSchema);