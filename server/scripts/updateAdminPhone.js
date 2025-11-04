require('dotenv').config();
const mongoose = require('mongoose');
const Admin = require('../src/models/Admin');

async function updateAdminPhone() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Find and update admin phone number
    const admin = await Admin.findOneAndUpdate(
      { email: 'sampathpunnamaraju@gmail.com' },
      { phone: '+91 6309658345' },
      { new: true }
    );

    if (admin) {
      console.log('✅ Admin phone number updated successfully!');
      console.log('-----------------------------------');
      console.log('Name:', admin.name);
      console.log('Email:', admin.email);
      console.log('Phone:', admin.phone);
      console.log('-----------------------------------');
    } else {
      console.log('⚠️  Admin account not found!');
      console.log('You may need to create the admin account first using createAdmin.js');
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Error updating admin phone:', error.message);
    process.exit(1);
  }
}

updateAdminPhone();
