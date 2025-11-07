# Appointment System - Quick Start Guide

## 🚀 Quick Start

### Prerequisites
- Node.js (v14+)
- MongoDB (running on localhost:27017)
- npm or yarn

### 1. Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Start MongoDB
```bash
# Make sure MongoDB is running
mongod
```

### 3. Seed Database (Optional but Recommended)
```bash
cd seed
node import-seed.js
```

This creates:
- 15 verified Indian doctors
- 20 patients
- 15 sample appointments
- 1 admin user

**Test Credentials:**
- Doctor: `rajesh.kumar@hospital.in` / `password123`
- Patient: `rahul.malhotra@email.com` / `password123`
- Admin: `admin@college.edu` / `admin123`

### 4. Start Backend Server
```bash
cd backend
npm start
```

Server runs on: `http://localhost:4000`

### 5. Start Frontend Dev Server
```bash
cd frontend
npm run dev
```

Frontend runs on: `http://localhost:3000`

---

## 📋 Feature Overview

### For Doctors:
1. **Set Availability** - `/availability`
   - Define weekly recurring schedule
   - Set slot duration (15, 30, 45, 60 minutes)
   - Configure max daily appointments
   - Add date-specific exceptions (blocked days/extra hours)

2. **Manage Appointments** - `/appointments`
   - View upcoming, past, cancelled appointments
   - Cancel appointments
   - Contact patients
   - Real-time notifications for new bookings

### For Patients:
1. **Browse Doctors** - `/doctors`
   - Search by name, specialty, or clinic
   - View doctor profiles with fees, experience, languages

2. **Book Appointments** - `/appointments/book/:doctorId`
   - Select date and view available time slots
   - Color-coded slots (green=available, red=booked, gray=blocked)
   - Book with optional notes

3. **Manage Bookings** - `/appointments`
   - View all appointments
   - Cancel appointments (24+ hours before)
   - Contact doctors

### For Admins:
1. **Verification Queue** - `/admin/queue`
   - Review doctor license uploads
   - Approve/reject doctor profiles

2. **Force Cancel** - Admin override for any appointment

---

## 🧪 Testing the System

### Test 1: Doctor Sets Availability

**As Doctor (rajesh.kumar@hospital.in):**

1. Login at `/login`
2. Navigate to `/availability`
3. Add availability:
   - Select days (e.g., Monday-Friday)
   - Set times (e.g., 9:00 AM - 5:00 PM)
   - Set slot duration (e.g., 30 minutes)
   - Set max appointments per day (e.g., 20)
4. Add exception:
   - Select future date
   - Choose "Blocked" type
   - Save
5. Watch real-time update notification

**Expected Result:** Availability saved, exception added

### Test 2: Patient Books Appointment

**As Patient (rahul.malhotra@email.com):**

1. Login at `/login`
2. Navigate to `/doctors`
3. Click "Book Appointment" on a verified doctor
4. Select tomorrow's date
5. View color-coded time slots
6. Click an available (green) slot
7. Add optional notes
8. Confirm booking

**Expected Result:**
- Appointment confirmed
- Slot turns red/booked
- Real-time notification sent to doctor
- Appointment appears in patient's list

### Test 3: View and Cancel

**As Patient:**

1. Go to `/appointments`
2. See "Upcoming" tab with new appointment
3. Click "Cancel" button
4. Provide reason
5. Confirm cancellation

**Expected Result:**
- Status changes to "Cancelled"
- Slot becomes available again
- Doctor receives notification

### Test 4: Real-Time Updates

**Setup:** Open two browser windows
- Window 1: Doctor logged in, viewing `/availability`
- Window 2: Patient booking appointment

**Actions:**
1. Patient books appointment in Window 2
2. Doctor should see notification in Window 1 (without refresh)

**Expected Result:** Real-time notification via Socket.io

---

## 🔍 API Testing with cURL

### Get Available Slots
```bash
curl "http://localhost:4000/api/doctors/DOCTOR_ID/availability?date=2025-11-01"
```

### Book Appointment (requires login)
```bash
# First, login to get token
TOKEN=$(curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"rahul.malhotra@email.com","password":"password123"}' \
  | jq -r '.token')

# Then book
curl -X POST http://localhost:4000/api/appointments \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "doctorId": "DOCTOR_ID",
    "slotStart": "2025-11-01T09:00:00.000Z",
    "slotEnd": "2025-11-01T09:30:00.000Z",
    "notes": "Test booking"
  }'
```

### Get My Appointments
```bash
curl -X GET http://localhost:4000/api/appointments \
  -H "Authorization: Bearer $TOKEN"
```

---

## 🎨 UI Features

### Color Coding
- **Green** - Available slots
- **Red** - Booked slots
- **Gray** - Blocked (doctor unavailable)
- **Yellow** - Pending verification
- **Blue** - Completed appointments

### Real-Time Indicators
- 🔴 Live updates badge
- ⚡ Instant slot refresh
- 🔔 Browser notifications (if enabled)

### Responsive Design
- Mobile-friendly slot picker
- Touch-optimized date selector
- Collapsible filters

---

## 🐛 Troubleshooting

### Issue: No slots showing
**Solution:**
1. Check if doctor has set availability (`/availability`)
2. Ensure doctor's `usesOnlineBooking` is `true`
3. Verify doctor is verified (check `verification_status`)

### Issue: "Slot already booked" error
**Cause:** Another patient booked the same slot first (race condition handled)
**Solution:** Refresh slots and select another time

### Issue: Cannot cancel appointment
**Causes:**
- Less than 24 hours before appointment
- Appointment already cancelled/completed
**Solution:** Contact doctor or admin for special cancellation

### Issue: Real-time updates not working
**Solution:**
1. Check browser console for Socket.io errors
2. Verify backend Socket.io is running (check server logs)
3. Ensure correct Socket.io URL in frontend

### Issue: "Too many requests" (429 error)
**Cause:** Rate limit exceeded (3 bookings/minute)
**Solution:** Wait 60 seconds and try again

---

## 📊 Database Schema Reference

### Doctor Model
```javascript
{
  name, email, phone, specialty, clinic_name,
  license_number, license_country,
  experience_years, consultation_fee,
  availability: [{ dayOfWeek, startTime, endTime, slotDurationMins }],
  exceptions: [{ date, type, startTime, endTime }],
  maxDailyAppointments, usesOnlineBooking,
  cancellationWindowHours, verification_status
}
```

### Appointment Model
```javascript
{
  doctor_id, patient_id,
  slotStart, slotEnd,  // ISO Date objects
  status: "pending"|"confirmed"|"cancelled"|"completed",
  cancelledBy, cancellationReason,
  notes, createdAt, updatedAt
}
```

---

## 🔐 Security Features

1. **JWT Authentication** - All protected endpoints
2. **Rate Limiting** - Prevents booking spam
3. **Authorization Checks** - Role-based access control
4. **Input Validation** - Sanitized user inputs
5. **Overlap Prevention** - Database-level constraints
6. **Audit Trail** - All actions logged

---

## 📈 Performance Tips

1. **Index Usage:** Appointments indexed by doctor_id, patient_id, slotStart
2. **Pagination:** Consider adding pagination for large appointment lists
3. **Caching:** Consider Redis for frequently accessed doctor availability
4. **Connection Pooling:** MongoDB connection pool configured

---

## 🚢 Deployment

### Backend (Production)
```bash
# Set environment variables
export MONGODB_URI="mongodb+srv://..."
export JWT_SECRET="your-secure-secret"
export FRONTEND_URL="https://yourdomain.com"

# Start with PM2
pm2 start backend/server.js --name "appointment-api"
```

### Frontend (Production)
```bash
# Build
cd frontend
npm run build

# Serve with nginx/apache or deploy to Vercel/Netlify
```

---

## 📚 Additional Resources

- [API Documentation](./API_DOCUMENTATION.md) - Complete API reference
- [Dataset Info](./DATASET_INFO.md) - Seeding and data details
- [README](./README.md) - Project overview

---

## 🆘 Support

For issues:
1. Check browser console for errors
2. Check backend server logs
3. Verify MongoDB is running
4. Ensure all dependencies are installed
5. Review API Documentation for correct request format

---

**Happy Booking! 🎉**
