const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { RateLimiterMemory } = require('rate-limiter-flexible');

const Doctor = require('../models/firestore/Doctor');
const Audit = require('../models/firestore/Audit');
const { verifyToken, authorize } = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    // Create directory for doctor uploads
    const doctorId = req.params.doctorId;
    const uploadPath = path.join(__dirname, '../uploads/doctors', doctorId);
    
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept only image files
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

// Rate limiter for upload endpoints
const rateLimiter = new RateLimiterMemory({
  points: 5, // 5 requests
  duration: 60 // per 60 seconds
});

// Upload license endpoint
router.post('/upload/:doctorId/license', 
  verifyToken, 
  authorize(['doctor', 'admin']),
  (req, res, next) => {
    rateLimiter.consume(req.user.id)
      .then(() => next())
      .catch(() => res.status(429).json({ message: 'Too many requests' }));
  },
  upload.single('license'), 
  async (req, res) => {
    try {
      const doctorId = req.params.doctorId;
      
      // Check if doctor exists
      const doctor = await Doctor.findById(doctorId);
      if (!doctor) {
        return res.status(404).json({ message: 'Doctor not found' });
      }
      
      // Check if user is authorized to upload for this doctor
      if (req.user.role === 'doctor' && doctor.email !== req.user.email) {
        return res.status(403).json({ message: 'Not authorized' });
      }
      
      // Update doctor with file path
      const verificationResult = await runVerification(doctor, req.file.path);
      
      const updatedDoctor = await Doctor.updateById(doctorId, {
        license_file_path: `/uploads/doctors/${doctorId}/${req.file.filename}`,
        verification_status: verificationResult.status,
        verification_score: verificationResult.score
      });
      
      // Log audit
      await Audit.create({
        entity: 'doctor',
        entity_id: doctorId,
        action: 'license_upload',
        by: req.user.id,
        notes: `License uploaded and verification status set to ${verificationResult.status}`
      });
      
      res.json({
        message: 'License uploaded successfully',
        doctor: {
          id: updatedDoctor.id,
          name: updatedDoctor.name,
          verification_status: updatedDoctor.verification_status,
          verification_score: updatedDoctor.verification_score
        }
      });
    } catch (error) {
      console.error('License upload error:', error);
      res.status(500).json({ message: 'Server error' });
    }
  }
);

// Get all doctors (with optional verification filter)
router.get('/', async (req, res) => {
  try {
    const { verified } = req.query;
    let doctors;
    
    if (verified === 'true') {
      doctors = await Doctor.findVerified();
    } else {
      doctors = await Doctor.findAll();
    }
    
    // Remove sensitive fields
    doctors = doctors.map(doc => {
      const { license_file_path, gov_id_file_path, ...rest } = doc;
      return rest;
    });
    
    res.json(doctors);
  } catch (error) {
    console.error('Get doctors error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get doctor by ID
router.get('/:id', async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }
    
    // Remove sensitive fields
    const { license_file_path, gov_id_file_path, ...doctorData } = doctor;
    
    res.json(doctorData);
  } catch (error) {
    console.error('Get doctor error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Stub verification function
const runVerification = async (doctor, filePath) => {
  // Check for duplicate license number
  const existingDoctor = await Doctor.findByLicenseNumber(doctor.license_number);
  
  if (existingDoctor && existingDoctor.id !== doctor.id) {
    return {
      status: 'manual_review',
      score: 50,
      reason: 'Duplicate license number found'
    };
  }
  
  // If Google Vision is enabled, use it for OCR
  if (process.env.GOOGLE_VISION_ENABLED === 'true') {
    try {
      // TODO: Implement Google Vision API call
      // This is where you would integrate with Google Vision API
      // For now, we'll return a stub result
      console.log('Google Vision API would be called here');
      return {
        status: 'verified',
        score: 95
      };
    } catch (error) {
      console.error('Google Vision error:', error);
      return {
        status: 'auto_failed',
        score: 0
      };
    }
  } else {
    // Simple text extraction rules (stub)
    // In a real implementation, you would extract text from the image
    // For now, we'll simulate a basic check
    const licenseValid = doctor.license_number && doctor.license_number.length > 5;
    
    if (licenseValid) {
      // Simulate a verification score based on some criteria
      const score = Math.min(100, 80 + Math.floor(Math.random() * 20));
      const status = score >= 80 ? 'verified' : 'manual_review';
      
      return {
        status,
        score
      };
    } else {
      return {
        status: 'auto_failed',
        score: 30
      };
    }
  }
};

module.exports = router;