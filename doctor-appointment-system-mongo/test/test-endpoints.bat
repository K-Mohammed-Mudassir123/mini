@echo off
echo Testing Doctor Appointment System endpoints...

set BASE_URL=http://localhost:4000/api

echo 1. Registering a doctor...
curl -X POST %BASE_URL%/auth/register ^
  -H "Content-Type: application/json" ^
  -d "{\n  \"name\": \"Dr. Test Doctor\",\n  \"email\": \"test.doctor@clinic.com\",\n  \"password\": \"password123\",\n  \"role\": \"doctor\",\n  \"phone\": \"555-1234\",\n  \"specialty\": \"Test Medicine\",\n  \"clinic_name\": \"Test Clinic\",\n  \"license_number\": \"TEST123456\",\n  \"license_country\": \"USA\"\n}"

echo.
echo 2. Registering a patient...
curl -X POST %BASE_URL%/auth/register ^
  -H "Content-Type: application/json" ^
  -d "{\n  \"name\": \"Test Patient\",\n  \"email\": \"test.patient@email.com\",\n  \"password\": \"password123\",\n  \"role\": \"patient\",\n  \"phone\": \"555-5678\"\n}"

echo.
echo 3. Logging in as doctor...
curl -X POST %BASE_URL%/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\n  \"email\": \"test.doctor@clinic.com\",\n  \"password\": \"password123\"\n}"

echo.
echo 4. Getting verified doctors...
curl -X GET %BASE_URL%/doctors?verified=true

echo.
echo 5. Logging in as admin...
curl -X POST %BASE_URL%/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\n  \"email\": \"admin@college.edu\",\n  \"password\": \"admin123\"\n}"

echo.
echo Test script completed. Remember to make the admin user and upload license files for full testing.