# Quick Start Guide - Doctor Appointment System

## System Status
✅ Backend Server: Running on http://localhost:4000
✅ Frontend Server: Running on http://localhost:3000
✅ Database: Seeded with sample data

## Test Credentials

### Admin User
- Email: admin@college.edu
- Password: admin123
- Access: Admin verification queue

### Sample Doctors (any of these)
- Email: john.smith@clinic.com
- Email: emily.johnson@medical.com
- Email: michael.brown@hospital.com
- Email: sarah.davis@wellness.com
- Email: robert.wilson@familycare.com
- Password: password123 (for all)
- Access: Doctor profile and license upload

### Sample Patients (any of these)
- Email: alice.johnson@email.com
- Email: bob.smith@email.com
- Email: carol.williams@email.com
- Email: david.brown@email.com
- Email: emma.davis@email.com
- Password: password123 (for all)
- Access: View doctors and book appointments

## How to Test the System

1. **Patient Flow:**
   - Login as a patient
   - Browse verified doctors at /doctors
   - Click "Book Appointment" on any verified doctor
   - Select date and time
   - Confirm booking

2. **Doctor Flow:**
   - Register a new doctor account (or login as existing)
   - Upload license document at /profile or /doctors/signup
   - System will auto-verify or send to manual review
   - View verification status

3. **Admin Flow:**
   - Login as admin
   - Visit /admin/queue
   - Review pending doctor verifications
   - Approve or reject doctors

## API Endpoints

Base URL: http://localhost:4000/api

### Authentication
- POST /auth/register - Register new user
- POST /auth/login - Login user
- GET /auth/profile - Get user profile

### Doctors
- GET /doctors - Get all doctors (add ?verified=true for verified only)
- GET /doctors/:id - Get doctor by ID
- POST /doctors/upload/:doctorId/license - Upload license (requires auth)

### Admin
- GET /admin/queue - Get pending verifications (admin only)
- POST /admin/approve - Approve/reject doctor (admin only)

### Appointments
- POST /appointments - Book appointment (patient only)
- GET /appointments/patient/:patientId - Get patient appointments
- GET /appointments/doctor/:doctorId - Get doctor appointments

## Notes

- All passwords in seed data are "password123" or "admin123" for admin
- Doctor verification is automated with a stub OCR system
- Verification scores >= 80 are auto-approved
- Scores < 80 go to manual review queue
- To make any user an admin: `node scripts/make-admin.js <email>`