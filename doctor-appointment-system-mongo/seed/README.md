# Database Seeding Guide - Indian Medical Dataset

## Overview
This directory contains realistic Indian doctor and patient datasets for seeding the appointment system database.

## Dataset Information

### 📊 Included Files
- **doctors.csv** - 15 Indian doctors with realistic profiles
- **patients.csv** - 20 Indian patients with complete information
- **appointments.csv** - 15 sample appointments mapping doctors to patients

### 🏥 Doctor Dataset Features
- **Realistic Indian Names** - Common Indian names across regions
- **Indian Phone Numbers** - Format: +91-XXXXXXXXXX
- **MCI License Numbers** - Medical Council of India format: MCI/YEAR/XXXXX
- **Popular Hospitals** - Apollo, Fortis, Max, Manipal, etc.
- **Specialties** - 15 major medical specialties
- **Regional Coverage** - Doctors from Delhi, Mumbai, Bangalore, Hyderabad, Chennai, etc.
- **Languages** - Hindi, English, Tamil, Telugu, Marathi, Bengali, Gujarati, Kannada, Malayalam, Punjabi
- **Consultation Fees** - Range: ₹800 - ₹2500

### 👥 Patient Dataset Features
- **Demographics** - Complete with DOB, gender, blood group
- **Indian Addresses** - Major cities with proper pincode format
- **Emergency Contacts** - Backup contact numbers
- **Email Format** - Professional email addresses

## Using External Datasets

### Kaggle Datasets
You can enhance this with Kaggle medical datasets:

1. **Indian Healthcare Dataset**
   ```bash
   kaggle datasets download -d [dataset-id]
   ```

2. **Doctor Database India**
   - Search Kaggle for "indian doctors database"
   - Download CSV files
   - Place in `seed/` directory

3. **Convert Kaggle Data**
   - Ensure CSV headers match our schema
   - Required fields for doctors: name, email, phone, specialty, license_number
   - Required fields for patients: name, email, phone, date_of_birth, gender

### Data Format Requirements

**doctors.csv columns:**
```
name, email, phone, specialty, clinic_name, license_number, license_country, 
experience_years, consultation_fee, available_days, available_time_start, 
available_time_end, bio, languages
```

**patients.csv columns:**
```
name, email, phone, date_of_birth, gender, address, blood_group, emergency_contact
```

**appointments.csv columns:**
```
doctor_email, patient_email, date, status
```

## Running the Seed Script

### 1. Basic Seeding (Local MongoDB)
```bash
cd seed
node import-seed.js
```

### 2. Custom MongoDB URI
```bash
node import-seed.js --uri mongodb://localhost:27017/your_database
```

### 3. Production Seeding
```bash
node import-seed.js --uri mongodb+srv://user:pass@cluster.mongodb.net/appointment
```

## Real-Time Doctor Registration

### Automatic Database Addition
When a new doctor registers through the application:

1. ✅ **Instant Profile Creation** - Doctor profile automatically created in database
2. 📋 **Pending Status** - Initial verification status set to "pending"
3. 🔍 **Admin Review** - Admin can verify license through admin panel
4. ✨ **Auto-Activation** - Once verified, doctor appears in patient search

### Registration Fields
Doctors must provide:
- Basic info: Name, email, password, phone
- Professional: MCI license number, specialty, clinic name
- Experience: Years of practice, consultation fee
- Availability: Days, time slots
- Languages: Communication languages
- Bio: Qualifications and expertise

### Default Values
If not provided, system uses these defaults:
- **Specialty**: General Medicine
- **Clinic**: Private Practice
- **Fee**: ₹500
- **Days**: Monday-Friday
- **Time**: 9 AM - 5 PM
- **Languages**: English, Hindi

## Sample Data Details

### Doctor Specialties Included
1. Cardiology
2. Pediatrics
3. Orthopedics
4. Dermatology
5. General Medicine
6. Gynecology
7. Neurology
8. ENT (Otolaryngology)
9. Psychiatry
10. Ophthalmology
11. Urology
12. Endocrinology
13. Gastroenterology
14. Oncology
15. Pulmonology

### Cities Covered
- Delhi, Noida
- Mumbai, Pune
- Bangalore
- Hyderabad
- Chennai
- Ahmedabad
- Kolkata
- Kochi
- Jaipur
- Chandigarh
- Lucknow

### Test Credentials
All seeded users have default password: **`password123`**

**Sample Doctor Login:**
- Email: `rajesh.kumar@hospital.in`
- Password: `password123`

**Sample Patient Login:**
- Email: `rahul.malhotra@email.com`
- Password: `password123`

**Admin Login:**
- Email: `admin@college.edu`
- Password: `admin123`

## Adding Your Own Data

### Method 1: CSV Files
1. Edit `doctors.csv` or `patients.csv`
2. Add new rows following the format
3. Run `node import-seed.js`

### Method 2: Through Application
1. Navigate to `/register`
2. Select "Doctor" role
3. Fill complete form
4. Submit - automatically added to database!

### Method 3: API Integration
```javascript
POST /auth/register
{
  "name": "Dr. New Doctor",
  "email": "new.doctor@hospital.in",
  "password": "securepass",
  "role": "doctor",
  "phone": "+91-9999999999",
  "specialty": "Cardiology",
  "clinic_name": "City Hospital",
  "license_number": "MCI/2023/99999",
  "license_country": "India",
  "experience_years": 5,
  "consultation_fee": 1000,
  "available_days": ["Monday", "Tuesday", "Wednesday"],
  "bio": "Experienced cardiologist",
  "languages": ["English", "Hindi"]
}
```

## Data Validation

The system validates:
- ✅ Email uniqueness
- ✅ Phone number format
- ✅ License number format
- ✅ Date formats
- ✅ Required fields per role

## Troubleshooting

### Issue: Import fails
**Solution:** Check MongoDB connection string

### Issue: Duplicate emails
**Solution:** Clear database first or use unique emails

### Issue: Invalid dates
**Solution:** Use ISO format: YYYY-MM-DDTHH:mm:ss

### Issue: Missing fields
**Solution:** Ensure all required columns present in CSV

## Future Enhancements

- [ ] Import from Excel files
- [ ] Bulk doctor verification
- [ ] Integration with MCI database API
- [ ] Automated Aadhaar verification
- [ ] Hospital network partnerships
- [ ] Patient medical history import

## Contact
For issues or questions about seeding data, refer to the main project documentation.
