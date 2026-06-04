import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './src/models/User.js';

dotenv.config();

const createAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/evanger');
    console.log('MongoDB Connected');

    const adminExists = await User.findOne({ email: 'admin@gmail.com' });
    if (adminExists) {
      console.log('Admin already exists. Updating password and role...');
      adminExists.password = '123456';
      adminExists.role = 'admin';
      await adminExists.save();
      console.log('Admin user updated successfully');
    } else {
      const admin = new User({
        name: 'System Admin',
        email: 'admin@gmail.com',
        password: '123456',
        role: 'admin',
        collegeId: 'ADMIN-001',
        department: 'Administration',
        year: 'N/A'
      });
      await admin.save();
      console.log('Admin user created successfully');
    }
    process.exit(0);
  } catch (error) {
    console.error('Error creating admin:', error);
    process.exit(1);
  }
};

createAdmin();
