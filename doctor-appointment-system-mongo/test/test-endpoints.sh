#!/bin/bash

# Test script for Doctor Appointment System

echo "Testing Doctor Appointment System endpoints..."

# Base URL
BASE_URL="http://localhost:4000/api"

# 1. Register a doctor
echo "1. Registering a doctor..."
curl -X POST $BASE_URL/auth/register \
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

echo -e "\n"

# 2. Register a patient
echo "2. Registering a patient..."
curl -X POST $BASE_URL/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Patient",
    "email": "test.patient@email.com",
    "password": "password123",
    "role": "patient",
    "phone": "555-5678"
  }'

echo -e "\n"

# 3. Login as doctor
echo "3. Logging in as doctor..."
curl -X POST $BASE_URL/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test.doctor@clinic.com",
    "password": "password123"
  }'

echo -e "\n"

# 4. Get verified doctors
echo "4. Getting verified doctors..."
curl -X GET $BASE_URL/doctors?verified=true

echo -e "\n"

# 5. Login as admin (after making admin)
echo "5. Logging in as admin..."
curl -X POST $BASE_URL/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@college.edu",
    "password": "admin123"
  }'

echo -e "\n"

echo "Test script completed. Remember to make the admin user and upload license files for full testing."