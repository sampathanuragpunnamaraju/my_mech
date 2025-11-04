require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Admin = require('../src/models/Admin');

async function createAdmin() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Check if admin already exists
    const existingAdmin = await Admin.findOne({ email: 'sampathpunnamaraju@gmail.com' });
    if (existingAdmin) {
      console.log('⚠️  Admin account already exists!');
      console.log('Email:', existingAdmin.email);
      process.exit(0);
    }

    // Hash password
    const hashedPassword = await bcrypt.hash('admin123', 10);

    // Create admin
    const admin = await Admin.create({
      name: 'Sampath Punnamaraju',
      email: 'sampathpunnamaraju@gmail.com',
      phone: '+91 6309658345',
      passwordHash: hashedPassword,
      role: 'admin',
    });

    console.log('✅ Admin account created successfully!');
    console.log('-----------------------------------');
    console.log('Email:', admin.email);
    console.log('Password: admin123');
    console.log('-----------------------------------');
    console.log('⚠️  Please change the password after first login!');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating admin:', error.message);
    process.exit(1);
  }
}

createAdmin();
