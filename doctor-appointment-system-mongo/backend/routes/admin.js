const express = require('express');
const Doctor = require('../models/Doctor');
const Audit = require('../models/Audit');
const { verifyToken, authorize } = require('../middleware/auth');

const router = express.Router();

// Get pending verifications (admin only)
router.get('/queue', verifyToken, authorize(['admin']), async (req, res) => {
  try {
    const pendingDoctors = await Doctor.find({
      verification_status: { $in: ['pending', 'manual_review'] }
    });
    
    res.json(pendingDoctors);
  } catch (error) {
    console.error('Get verification queue error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Approve/reject doctor verification (admin only)
router.post('/approve', verifyToken, authorize(['admin']), async (req, res) => {
  try {
    const { doctorId, approve, reason } = req.body;
    
    // Validate input
    if (!doctorId || typeof approve !== 'boolean') {
      return res.status(400).json({ message: 'doctorId and approve are required' });
    }
    
    // Find doctor
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }
    
    // Update verification status
    doctor.verification_status = approve ? 'verified' : 'rejected';
    doctor.verified_by = req.user.id;
    doctor.verified_at = new Date();
    
    await doctor.save();
    
    // Log audit
    await Audit.create({
      entity: 'doctor',
      entity_id: doctor._id,
      action: approve ? 'verification_approved' : 'verification_rejected',
      by: req.user.id,
      notes: reason || (approve ? 'Approved by admin' : 'Rejected by admin')
    });
    
    res.json({
      message: `Doctor ${approve ? 'approved' : 'rejected'} successfully`,
      doctor: {
        id: doctor._id,
        name: doctor.name,
        verification_status: doctor.verification_status
      }
    });
  } catch (error) {
    console.error('Approve doctor error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;