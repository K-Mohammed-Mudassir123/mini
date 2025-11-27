require('dotenv').config({ path: '../backend/.env' });
const { initializeFirebase } = require('../backend/config/firebase');
const User = require('../backend/models/firestore/User');

// Get email from command line arguments
const email = process.argv[2];

if (!email) {
  console.error('Please provide an email address');
  process.exit(1);
}

// Initialize Firebase and make admin
(async () => {
  try {
    // Initialize Firebase
    initializeFirebase();
    console.log('Connected to Firebase');
    
    // Find user by email
    const user = await User.findByEmail(email);
    
    if (!user) {
      console.error(`User with email ${email} not found`);
      process.exit(1);
    }
    
    // Update user role to admin
    await User.updateById(user.id, { role: 'admin' });
    
    console.log(`User ${email} has been granted admin privileges`);
    process.exit(0);
  } catch (error) {
    console.error('Error updating user role:', error);
    process.exit(1);
  }
})();