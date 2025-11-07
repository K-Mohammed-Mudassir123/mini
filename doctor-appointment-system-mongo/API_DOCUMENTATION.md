# Appointment System API Documentation

## Overview
Interactive appointment booking system with real-time updates via Socket.io. All endpoints use UTC timestamps and require authentication where indicated.

**Base URL:** `http://localhost:4000/api`

---

## Authentication
Most endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <token>
```

---

## Availability Management (Doctor/Admin Only)

### 1. Set Weekly Availability
**POST** `/doctors/:doctorId/availability`

Set or update the weekly recurring availability schedule.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "availability": [
    {
      "dayOfWeek": 1,
      "startTime": "09:00",
      "endTime": "13:00",
      "slotDurationMins": 30
    },
    {
      "dayOfWeek": 2,
      "startTime": "14:00",
      "endTime": "18:00",
      "slotDurationMins": 15
    }
  ],
  "maxDailyAppointments": 20,
  "usesOnlineBooking": true,
  "cancellationWindowHours": 24
}
```

**cURL Example:**
```bash
curl -X POST http://localhost:4000/api/doctors/64fa12345678/availability \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "availability": [
      {
        "dayOfWeek": 1,
        "startTime": "09:00",
        "endTime": "17:00",
        "slotDurationMins": 30
      }
    ],
    "maxDailyAppointments": 20
  }'
```

**Response (200):**
```json
{
  "message": "Availability updated successfully",
  "doctor": {
    "id": "64fa12345678",
    "name": "Dr. John Smith",
    "availability": [...],
    "maxDailyAppointments": 20,
    "usesOnlineBooking": true,
    "cancellationWindowHours": 24
  }
}
```

---

### 2. Add Date Exception
**POST** `/doctors/:doctorId/availability/exception`

Add a date-specific exception (blocked day or extra hours).

**Request Body:**
```json
{
  "date": "2025-11-15",
  "type": "blocked",
  "startTime": "09:00",
  "endTime": "17:00"
}
```

**Types:**
- `blocked` - Doctor is unavailable
- `extra` - Additional hours beyond weekly schedule

**cURL Example:**
```bash
curl -X POST http://localhost:4000/api/doctors/64fa12345678/availability/exception \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "date": "2025-12-25",
    "type": "blocked",
    "startTime": "00:00",
    "endTime": "23:59"
  }'
```

**Response (200):**
```json
{
  "message": "Exception added successfully",
  "exception": {
    "date": "2025-12-25",
    "type": "blocked",
    "startTime": "00:00",
    "endTime": "23:59"
  }
}
```

---

### 3. Remove Date Exception
**DELETE** `/doctors/:doctorId/availability/exception/:date`

Remove a specific date exception.

**cURL Example:**
```bash
curl -X DELETE http://localhost:4000/api/doctors/64fa12345678/availability/exception/2025-12-25 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

### 4. Get Available Slots (Public)
**GET** `/doctors/:doctorId/availability?date=YYYY-MM-DD`

Get all available time slots for a specific date. This endpoint is public.

**Query Parameters:**
- `date` (required) - Date in YYYY-MM-DD format

**cURL Example:**
```bash
curl -X GET "http://localhost:4000/api/doctors/64fa12345678/availability?date=2025-11-01"
```

**Response (200):**
```json
{
  "date": "2025-11-01",
  "doctorId": "64fa12345678",
  "doctorName": "Dr. John Smith",
  "maxDailyAppointments": 20,
  "currentBookings": 5,
  "slots": [
    {
      "start": "2025-11-01T09:00:00.000Z",
      "end": "2025-11-01T09:30:00.000Z",
      "status": "free",
      "available": true
    },
    {
      "start": "2025-11-01T09:30:00.000Z",
      "end": "2025-11-01T10:00:00.000Z",
      "status": "booked",
      "available": false
    },
    {
      "start": "2025-11-01T10:00:00.000Z",
      "end": "2025-11-01T10:30:00.000Z",
      "status": "blocked",
      "available": false
    }
  ]
}
```

**Slot Status:**
- `free` - Available for booking
- `booked` - Already taken
- `blocked` - Doctor is unavailable (exception)

---

## Appointment Booking

### 5. Book Appointment (Patient Only)
**POST** `/appointments`

Create a new appointment booking.

**Rate Limit:** 3 requests per minute per user

**Request Body:**
```json
{
  "doctorId": "64fa12345678",
  "slotStart": "2025-11-01T09:00:00.000Z",
  "slotEnd": "2025-11-01T09:30:00.000Z",
  "notes": "Regular checkup"
}
```

**Validation Rules:**
1. Doctor must be verified
2. Doctor must accept online bookings
3. Slot must be in the future
4. Slot must fall within doctor's availability
5. No overlapping appointments for doctor or patient
6. Must not exceed maxDailyAppointments

**cURL Example:**
```bash
curl -X POST http://localhost:4000/api/appointments \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "doctorId": "64fa12345678",
    "slotStart": "2025-11-01T09:00:00.000Z",
    "slotEnd": "2025-11-01T09:30:00.000Z",
    "notes": "Follow-up consultation"
  }'
```

**Response (201):**
```json
{
  "message": "Appointment booked successfully",
  "appointmentId": "64fb98765432",
  "status": "confirmed",
  "appointment": {
    "id": "64fb98765432",
    "doctor": {
      "name": "Dr. John Smith",
      "specialty": "Cardiology",
      "clinic": "City Hospital"
    },
    "patient": {
      "name": "Jane Doe"
    },
    "slotStart": "2025-11-01T09:00:00.000Z",
    "slotEnd": "2025-11-01T09:30:00.000Z",
    "status": "confirmed"
  }
}
```

**Error Responses:**
- `400` - Invalid slot times or past appointment
- `403` - Doctor not verified or doesn't accept online bookings
- `404` - Doctor or patient not found
- `409` - Slot already booked or overlapping appointment
- `429` - Rate limit exceeded

---

### 6. Cancel Appointment
**PUT** `/appointments/:id/cancel`

Cancel an existing appointment.

**Request Body:**
```json
{
  "reason": "Personal emergency"
}
```

**Cancellation Rules:**
- Patients: Must cancel 24+ hours before (configurable per doctor)
- Doctors/Admins: Can cancel anytime
- Cannot cancel completed appointments

**cURL Example:**
```bash
curl -X PUT http://localhost:4000/api/appointments/64fb98765432/cancel \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "reason": "Unexpected conflict"
  }'
```

**Response (200):**
```json
{
  "message": "Appointment cancelled successfully",
  "appointment": {
    "id": "64fb98765432",
    "status": "cancelled",
    "cancelledBy": "patient",
    "cancellationReason": "Unexpected conflict"
  }
}
```

**Error Responses:**
- `400` - Cancellation window violation (for patients)
- `403` - Not authorized
- `404` - Appointment not found

---

### 7. Get Appointments
**GET** `/appointments`

Retrieve appointments with optional filters.

**Query Parameters:**
- `doctorId` - Filter by doctor (admin/doctor only)
- `patientId` - Filter by patient (admin/patient only)
- `date` - Filter by specific date (YYYY-MM-DD)
- `status` - Filter by status (pending/confirmed/cancelled/completed)

**Auto-filtering by Role:**
- Patients see only their appointments
- Doctors see only their appointments
- Admins can see all

**cURL Examples:**
```bash
# Get my appointments
curl -X GET http://localhost:4000/api/appointments \
  -H "Authorization: Bearer YOUR_TOKEN"

# Get appointments for specific date
curl -X GET "http://localhost:4000/api/appointments?date=2025-11-01" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Get cancelled appointments
curl -X GET "http://localhost:4000/api/appointments?status=cancelled" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Response (200):**
```json
{
  "count": 2,
  "appointments": [
    {
      "id": "64fb98765432",
      "doctor": {
        "id": "64fa12345678",
        "name": "Dr. John Smith",
        "specialty": "Cardiology",
        "clinic": "City Hospital",
        "email": "john@hospital.com",
        "phone": "+1234567890"
      },
      "patient": {
        "id": "64fc87654321",
        "name": "Jane Doe",
        "email": "jane@email.com",
        "phone": "+0987654321"
      },
      "slotStart": "2025-11-01T09:00:00.000Z",
      "slotEnd": "2025-11-01T09:30:00.000Z",
      "status": "confirmed",
      "cancelledBy": null,
      "cancellationReason": null,
      "notes": "Regular checkup",
      "createdAt": "2025-10-25T10:30:00.000Z"
    }
  ]
}
```

---

## Admin Endpoints

### 8. Force Cancel Appointment (Admin Only)
**POST** `/appointments/admin/:id/force-cancel`

Admin override to cancel any appointment.

**Request Body:**
```json
{
  "reason": "Administrative override"
}
```

**cURL Example:**
```bash
curl -X POST http://localhost:4000/api/appointments/admin/64fb98765432/force-cancel \
  -H "Authorization: Bearer ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "reason": "Doctor emergency leave"
  }'
```

**Response (200):**
```json
{
  "message": "Appointment force cancelled",
  "appointment": {
    "id": "64fb98765432",
    "status": "cancelled",
    "cancelledBy": "admin",
    "cancellationReason": "Doctor emergency leave"
  }
}
```

---

## Real-Time Updates (Socket.io)

### Connection
```javascript
import io from 'socket.io-client';

const socket = io('http://localhost:4000');

// Join doctor's room (for doctors)
socket.emit('join_doctor', doctorId);

// Join patient's room (for patients)
socket.emit('join_patient', patientId);
```

### Events

**1. availability_updated**
```javascript
socket.on('availability_updated', (data) => {
  // { doctorId, availability }
  console.log('Doctor availability changed:', data);
});
```

**2. exception_updated**
```javascript
socket.on('exception_updated', (data) => {
  // { doctorId, date, type }
  console.log('Date exception added/removed:', data);
});
```

**3. new_booking**
```javascript
socket.on('new_booking', (data) => {
  // { appointmentId, patientName, slotStart, slotEnd }
  console.log('New appointment booked:', data);
});
```

**4. appointment_cancelled**
```javascript
socket.on('appointment_cancelled', (data) => {
  // { appointmentId, cancelledBy }
  console.log('Appointment cancelled:', data);
});
```

---

## Complete Booking Flow Example

### 1. Patient finds available slots
```bash
curl -X GET "http://localhost:4000/api/doctors/64fa12345678/availability?date=2025-11-01"
```

### 2. Patient books a slot
```bash
curl -X POST http://localhost:4000/api/appointments \
  -H "Authorization: Bearer PATIENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "doctorId": "64fa12345678",
    "slotStart": "2025-11-01T09:00:00.000Z",
    "slotEnd": "2025-11-01T09:30:00.000Z",
    "notes": "First consultation"
  }'
```

### 3. Doctor/Patient views their appointments
```bash
curl -X GET http://localhost:4000/api/appointments \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 4. Patient cancels appointment (24+ hours before)
```bash
curl -X PUT http://localhost:4000/api/appointments/64fb98765432/cancel \
  -H "Authorization: Bearer PATIENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "reason": "Need to reschedule"
  }'
```

---

## Error Response Format

All errors follow this structure:
```json
{
  "message": "Error description"
}
```

### Common HTTP Status Codes
- `200` - Success
- `201` - Created
- `400` - Bad Request (validation error)
- `401` - Unauthorized (missing/invalid token)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `409` - Conflict (booking collision)
- `429` - Too Many Requests (rate limited)
- `500` - Internal Server Error

---

## Testing Tips

### 1. Generate Test Token
```bash
# Login to get token
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "patient@email.com",
    "password": "password123"
  }'
```

### 2. Test Slot Generation
```bash
# Check if slots are properly generated
curl -X GET "http://localhost:4000/api/doctors/DOCTOR_ID/availability?date=$(date -I)"
```

### 3. Test Real-Time Updates
Use the frontend Socket.io client or tools like Socket.IO Client Tool to test events.

---

## Rate Limits

- **Booking:** 3 requests/minute per user
- **License Upload:** 5 requests/minute per user
- **Other endpoints:** No specific limit (subject to general API limits)

---

## Notes

1. **Time Zones:** All timestamps are in UTC. Convert to local time in the frontend.
2. **Date Format:** Always use ISO 8601 format (YYYY-MM-DDTHH:mm:ss.sssZ)
3. **Slot Generation:** Computed on-the-fly considering weekly availability, exceptions, and existing bookings
4. **Double-Booking Prevention:** Enforced via database indexes and transactional checks
5. **Audit Trail:** All significant actions are logged to the `audits` collection

---

## Support

For issues or questions:
- Check the main README.md
- Review backend/utils/slotGenerator.js for slot logic
- Check backend/routes/appointment.js for business rules
