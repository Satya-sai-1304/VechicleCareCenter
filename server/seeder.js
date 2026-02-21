const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const connectDB = require('./config/db');

// Load env vars
dotenv.config();

// Connect to database
connectDB();

const seedAdmin = async () => {
  try {
    // Check if admin exists
    const adminExists = await User.findOne({ email: process.env.ADMIN_EMAIL });

    if (adminExists) {
      console.log('Admin already exists. Updating credentials...');
      adminExists.name = process.env.ADMIN_NAME;
      adminExists.password = process.env.ADMIN_PASSWORD;
      await adminExists.save();
      console.log('Admin credentials updated!');
    } else {
      console.log('Creating Admin user...');
      await User.create({
        name: process.env.ADMIN_NAME,
        email: process.env.ADMIN_EMAIL,
        password: process.env.ADMIN_PASSWORD,
        role: 'admin',
        approved: true
      });
      console.log('Admin user created!');
    }

    process.exit();
  } catch (error) {
    console.error(`Error with seeding: ${error.message}`);
    process.exit(1);
  }
};

// Import data
if (process.argv[2] === '-i') {
  seedAdmin();
} else if (process.argv[2] === '-d') {
  // Option to delete data if needed
  const destroyData = async () => {
    try {
      await User.deleteMany({ role: 'admin' });
      console.log('Admin data destroyed!');
      process.exit();
    } catch (error) {
      console.error(error);
      process.exit(1);
    }
  };
  destroyData();
} else {
  console.log('Please provide an argument: -i (import) or -d (destroy)');
  process.exit();
}
