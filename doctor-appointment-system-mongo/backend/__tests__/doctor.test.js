const request = require('supertest');
const app = require('../server');
const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

describe('Doctor API', () => {
  let testDoctorId;
  let testToken;

  beforeAll(async () => {
    // Connect to test database
    await mongoose.connect('mongodb://localhost:27017/appointment_test', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    // Create a test doctor
    const doctor = new Doctor({
      name: 'Test Doctor',
      email: 'test.doctor@clinic.com',
      phone: '555-1234',
      specialty: 'Test Medicine',
      clinic_name: 'Test Clinic',
      license_number: 'TEST123456',
      license_country: 'USA'
    });
    
    const savedDoctor = await doctor.save();
    testDoctorId = savedDoctor._id;

    // Create a test user
    const user = new User({
      name: 'Test Doctor',
      email: 'test.doctor@clinic.com',
      password: 'password123',
      role: 'doctor',
      associated_id: testDoctorId,
      associated_model: 'Doctor'
    });
    
    await user.save();

    // Login to get token
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test.doctor@clinic.com',
        password: 'password123'
      });
    
    testToken = res.body.token;
  });

  afterAll(async () => {
    // Clean up and close database connection
    await Doctor.deleteMany({});
    await User.deleteMany({});
    await mongoose.connection.close();
  });

  it('should get all verified doctors', async () => {
    const res = await request(app)
      .get('/api/doctors?verified=true');
    
    expect(res.statusCode).toEqual(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('should get a doctor by ID', async () => {
    const res = await request(app)
      .get(`/api/doctors/${testDoctorId}`);
    
    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('_id', testDoctorId.toString());
  });
});