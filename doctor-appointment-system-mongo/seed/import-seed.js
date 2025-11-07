const path = require('path');
const mongoose = require(path.join(__dirname, '../backend/node_modules/mongoose'));
const fs = require('fs');
const csv = require(path.join(__dirname, '../backend/node_modules/csv-parser'));
const bcrypt = require(path.join(__dirname, '../backend/node_modules/bcryptjs'));

// Import models
const Doctor = require('../backend/models/Doctor');
const Patient = require('../backend/models/Patient');
const Appointment = require('../backend/models/Appointment');
const User = require('../backend/models/User');

// Parse command line arguments
const args = process.argv.slice(2);
const uriIndex = args.indexOf('--uri');
const MONGODB_URI = uriIndex !== -1 ? args[uriIndex + 1] : 'mongodb://localhost:27017/appointment';

// Connect to MongoDB
mongoose.connect(MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => {
  console.log('Connected to MongoDB for seeding');
  seedDatabase();
})
.catch((error) => {
  console.error('MongoDB connection error:', error);
  process.exit(1);
});

async function seedDatabase() {
  try {
    // Clear existing data
    await Promise.all([
      Doctor.deleteMany({}),
      Patient.deleteMany({}),
      Appointment.deleteMany({}),
      User.deleteMany({})
    ]);
    
    console.log('Cleared existing data');
    
    // Seed doctors
    const doctors = await readCSV(path.join(__dirname, 'doctors.csv'));
    
    // Add verification status and parse arrays from CSV
    const doctorsWithVerification = doctors.map(doctor => {
      // Parse available days
      const availableDays = doctor.available_days ? doctor.available_days.split(',').map(d => d.trim()) : ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
      
      // Create availability array from available days
      const availability = availableDays.map(dayName => {
        const dayMap = {
          'Sunday': 0, 'Monday': 1, 'Tuesday': 2, 'Wednesday': 3,
          'Thursday': 4, 'Friday': 5, 'Saturday': 6
        };
        return {
          dayOfWeek: dayMap[dayName],
          startTime: doctor.available_time_start || '09:00',
          endTime: doctor.available_time_end || '17:00',
          slotDurationMins: 30
        };
      });
      
      return {
        name: doctor.name,
        email: doctor.email,
        phone: doctor.phone,
        specialty: doctor.specialty,
        clinic_name: doctor.clinic_name,
        license_number: doctor.license_number,
        license_country: doctor.license_country,
        experience_years: parseInt(doctor.experience_years) || 0,
        availability: availability,
        available_days: availableDays,
        available_time_start: doctor.available_time_start || '09:00',
        available_time_end: doctor.available_time_end || '17:00',
        bio: doctor.bio || '',
        languages: doctor.languages ? doctor.languages.split(',').map(l => l.trim()) : ['English'],
        verification_status: 'verified',
        verification_score: 95,
        verified_at: new Date(),
        usesOnlineBooking: true,
        maxDailyAppointments: 20,
        cancellationWindowHours: 24
      };
    });
    
    const doctorDocs = await Doctor.insertMany(doctorsWithVerification);
    console.log(`Inserted ${doctorDocs.length} doctors`);
    
    // Create doctor users
    const doctorUsers = doctorDocs.map(doctor => ({
      name: doctor.name,
      email: doctor.email,
      password: bcrypt.hashSync('password123', 10),
      role: 'doctor',
      associated_id: doctor._id,
      associated_model: 'Doctor'
    }));
    
    await User.insertMany(doctorUsers);
    console.log(`Created ${doctorUsers.length} doctor users`);
    
    // Seed patients
    const patients = await readCSV(path.join(__dirname, 'patients.csv'));
    const patientDocs = await Patient.insertMany(patients);
    console.log(`Inserted ${patientDocs.length} patients`);
    
    // Create patient users
    const patientUsers = patientDocs.map(patient => ({
      name: patient.name,
      email: patient.email,
      password: bcrypt.hashSync('password123', 10),
      role: 'patient',
      associated_id: patient._id,
      associated_model: 'Patient'
    }));
    
    await User.insertMany(patientUsers);
    console.log(`Created ${patientUsers.length} patient users`);
    
    // Seed appointments
    const appointmentsData = await readCSV(path.join(__dirname, 'appointments.csv'));
    
    // Map emails to IDs
    const doctorEmailToId = {};
    doctorDocs.forEach(doctor => {
      doctorEmailToId[doctor.email] = doctor._id;
    });
    
    const patientEmailToId = {};
    patientDocs.forEach(patient => {
      patientEmailToId[patient.email] = patient._id;
    });
    
    // Transform appointment data with new schema
    const appointments = appointmentsData.map(app => {
      const slotStart = new Date(app.date);
      const slotEnd = new Date(slotStart.getTime() + (30 * 60 * 1000)); // 30 minutes later
      
      return {
        doctor_id: doctorEmailToId[app.doctor_email],
        patient_id: patientEmailToId[app.patient_email],
        slotStart: slotStart,
        slotEnd: slotEnd,
        status: app.status === 'scheduled' ? 'confirmed' : app.status, // Map old status to new
        date: slotStart // Keep for backward compatibility
      };
    }).filter(app => app.doctor_id && app.patient_id); // Filter out invalid mappings
    
    const appointmentDocs = await Appointment.insertMany(appointments);
    console.log(`Inserted ${appointmentDocs.length} appointments`);
    
    // Create admin user
    const adminUser = new User({
      name: 'Admin User',
      email: 'admin@college.edu',
      password: bcrypt.hashSync('admin123', 10),
      role: 'admin'
    });
    
    await adminUser.save();
    console.log('Created admin user');
    
    console.log('Seeding completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
}

function readCSV(filename) {
  return new Promise((resolve, reject) => {
    const results = [];
    
    fs.createReadStream(filename)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', () => {
        resolve(results);
      })
      .on('error', (error) => {
        reject(error);
      });
  });
}