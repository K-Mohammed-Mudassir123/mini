# Doctor Appointment and Verification System

A complete system for managing doctor appointments with license verification functionality.

## Project Structure
- `backend/` - Express.js server with MongoDB
- `frontend/` - React Vite application
- `seed/` - Data seeding scripts and CSV files
- `scripts/` - Utility scripts
- `test/` - Test scripts
- `README.md` - This file

## Setup Instructions

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (running on mongodb://localhost:27017)
- npm or yarn

### Environment Setup
1. Create a MongoDB database named `appointment`
2. Update the `.env` files with your configuration

### Backend Setup
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

### Database Seeding
```bash
node seed/import-seed.js --uri "mongodb://localhost:27017/appointment"
```

### Make Admin User
```bash
node scripts/make-admin.js admin@college.edu
```

## Features
- Doctor registration with license verification
- Patient appointment booking
- Admin verification queue
- JWT-based authentication
- File upload for license documents
- OCR verification (stub implementation)
- Audit logging

## Configuration
See `.env.example` for all configuration options.

## Admin Access
To make a user admin for testing:
```bash
node scripts/make-admin.js admin@college.edu
```

## Testing
You can test the API endpoints using the provided test scripts:
- `test/test-endpoints.sh` (Linux/Mac)
- `test/test-endpoints.bat` (Windows)

Or use the following curl commands:

1. Register a doctor:
```bash
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Dr. Test Doctor",
    "email": "test.doctor@clinic.com",
    "password": "password123",
    "role": "doctor",
    "phone": "555-1234",
    "specialty": "Test Medicine",
    "clinic_name": "Test Clinic",
    "license_number": "TEST123456",
    "license_country": "USA"
  }'
```

2. Login:
```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test.doctor@clinic.com",
    "password": "password123"
  }'
```

3. Get verified doctors:
```bash
curl -X GET http://localhost:4000/api/doctors?verified=true
```

## Google Vision API Setup (Optional)
To enable Google Vision for OCR:
1. Set `GOOGLE_VISION_ENABLED=true` in backend `.env`
2. Set `GOOGLE_APPLICATION_CREDENTIALS` to path of your service account key
3. Ensure you have the Google Cloud Vision API enabled

## S3 Storage Setup (Optional)
To use S3 for file storage:
1. Set `STORAGE_TYPE=s3` in backend `.env`
2. Fill in AWS credentials and bucket name
3. Uncomment S3 implementation in doctor routes

## Background Jobs
The system includes a simple job queue using Bull for retrying OCR checks. To enable:
1. Uncomment the job processor in doctor routes
2. Configure Redis connection in `.env`

## Running the Project

To run the complete project, execute these commands in separate terminals:

1. Start MongoDB (if not already running):
   ```bash
   mongod
   ```

2. Start the backend server:
   ```bash
   cd backend
   npm install
   npm run dev
   ```

3. Start the frontend development server:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

4. Seed the database:
   ```bash
   node seed/import-seed.js --uri "mongodb://localhost:27017/appointment"
   ```

5. Make admin user:
   ```bash
   node scripts/make-admin.js admin@college.edu
   ```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:4000/api
- MongoDB: mongodb://localhost:27017/appointment