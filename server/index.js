const express = require('express');
const cors = require('cors');
const http = require('http');
const path = require('path');
const fs = require('fs');
require('dotenv').config();
const { Server } = require('socket.io');
const connectDB = require('./config/db');
const { protect, authorize } = require('./config/authMiddleware');
const User = require('./models/User');
const Store = require('./models/Store');
const Staff = require('./models/Staff');
const {
  merchantAcceptBooking,
  merchantStartBooking,
  merchantUpdateBooking,
  merchantMarkReadyForDelivery,
  merchantCompleteBooking,
  staffCompleteBooking,
  getMerchantOrders
} = require('./controllers/bookingController');

// Connect to Database
connectDB();

const app = express();
const server = http.createServer(app);

const allowedOrigins = [
  process.env.FRONTEND_URL,
  "http://localhost:5173",
  "http://localhost:8080",
  "http://localhost:8081"
].filter(Boolean);

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"]
  }
});

app.set('io', io);

app.use(cors({
  origin: allowedOrigins
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

// Socket.IO Logic
io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  // Join a room for a specific booking tracking
  socket.on('join-tracking', (bookingId) => {
    const legacyRoom = `tracking-${bookingId}`;
    const bookingRoom = `booking_${bookingId}`;
    socket.join(legacyRoom);
    socket.join(bookingRoom);
    console.log(`User ${socket.id} joined tracking rooms: ${legacyRoom} and ${bookingRoom}`);
  });

  // Handle location updates from staff/driver
  socket.on('update-location', (data) => {
    const { bookingId, lat, lng, rotation, speed } = data;
    const legacyRoom = `tracking-${bookingId}`;
    const bookingRoom = `booking_${bookingId}`;
    // Broadcast to all users in both booking rooms
    io.to(legacyRoom).to(bookingRoom).emit('location-updated', {
      lat,
      lng,
      rotation,
      speed,
      timestamp: new Date()
    });
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Routes
app.use('/api', require('./routes/authRoutes'));
app.use('/api/services', require('./routes/serviceRoutes'));
app.use('/api/bookings', require('./routes/bookingRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/users', require('./routes/userRoutes'));

app.get('/api/merchant/orders', protect, authorize('merchant'), getMerchantOrders);

const merchantRouter = express.Router();
merchantRouter.use(protect, authorize('merchant'));
merchantRouter.patch('/:id/accept', merchantAcceptBooking);
merchantRouter.patch('/:id/start', merchantStartBooking);
merchantRouter.patch('/:id/update', merchantUpdateBooking);
merchantRouter.patch('/:id/ready', merchantMarkReadyForDelivery);
merchantRouter.patch('/:id/complete', merchantCompleteBooking);
app.use('/api/merchant/bookings', merchantRouter);

const staffRouter = express.Router();
staffRouter.use(protect, authorize('staff'));
staffRouter.patch('/:id/complete', staffCompleteBooking);
app.use('/api/staff/bookings', staffRouter);

app.post('/api/uploads', protect, async (req, res) => {
  try {
    const { imageData, fileName } = req.body;

    if (!imageData || !fileName) {
      return res.status(400).json({ success: false, message: 'imageData and fileName are required' });
    }

    const matches = imageData.match(/^data:(.+);base64,(.+)$/);
    if (!matches || matches.length !== 3) {
      return res.status(400).json({ success: false, message: 'Invalid image data format' });
    }

    const buffer = Buffer.from(matches[2], 'base64');
    const safeName = fileName.replace(/[^a-zA-Z0-9.\-_]/g, '_');
    const finalName = `${Date.now()}_${safeName}`;
    const filePath = path.join(uploadsDir, finalName);

    fs.writeFileSync(filePath, buffer);

    const url = `${req.protocol}://${req.get('host')}/uploads/${finalName}`;

    res.status(201).json({ success: true, url });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/merchants', protect, authorize('admin'), async (req, res) => {
  try {
    const merchants = await User.find({ role: 'merchant', approved: true }).select('name email merchantType');
    res.status(200).json({ success: true, data: merchants });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.post('/api/stores/add', protect, authorize('admin'), async (req, res) => {
  try {
    const { name, address, location } = req.body;

    if (!name || !address || !location || typeof location.lat !== 'number' || typeof location.lng !== 'number') {
      return res.status(400).json({
        success: false,
        message: 'name, address, location.lat and location.lng are required'
      });
    }

    const store = await Store.create({
      name,
      address,
      location: {
        lat: location.lat,
        lng: location.lng
      }
    });

    res.status(201).json({ success: true, data: store });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.post('/api/staff/add', protect, authorize('admin'), async (req, res) => {
  try {
    const { name, storeId, role } = req.body;

    if (!name || !storeId) {
      return res.status(400).json({
        success: false,
        message: 'name and storeId are required'
      });
    }

    const store = await Store.findById(storeId);
    if (!store) {
      return res.status(404).json({
        success: false,
        message: 'Store not found'
      });
    }

    const staff = await Staff.create({
      name,
      storeId,
      role
    });

    res.status(201).json({ success: true, data: staff });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
