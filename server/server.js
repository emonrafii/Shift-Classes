require('dotenv').config();
const express = require('express')
const app = express()
const mongoose = require('mongoose')
const cors = require('cors')
const jwt = require('jsonwebtoken')
const cookieParser = require('cookie-parser')
const bcrypt = require('bcrypt')

const {createToken, setTokenCookie, requireAdmin, clearTokenCookie} = require('./utils/auth');

if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is missing from environment variables.');
}

const adminModel = require('./model/admin')
const roomModel = require('./model/room')
const routineModel = require('./model/routine')
const bookingRequestModel = require('./model/bookingRequest')

app.use(express.json())
app.use(express.urlencoded({extended: true,}))
app.use(cookieParser())
app.use(cors({
    origin: process.env.FRONTEND_URL,
    credentials: true
}));

//functions
const classSlots = [
  { startTime: '08:00', endTime: '08:50' },
  { startTime: '09:00', endTime: '09:50' },
  { startTime: '10:00', endTime: '10:50' },
  { startTime: '11:30', endTime: '12:20' },
  { startTime: '12:30', endTime: '13:20' },
  { startTime: '13:30', endTime: '14:20' },
  { startTime: '14:30', endTime: '15:20' },
  { startTime: '15:30', endTime: '16:20' },
  { startTime: '16:30', endTime: '17:20' },
];
const weekdayCodes = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

//routes
app.get('/', (req, res)=>{
    res.send('hello')
})
app.post('/admin/login', async (req, res) => {
    try {
        const email = req.body.email?.trim().toLowerCase();
        const password = req.body.password;
        if (!email || !password) {
            return res.status(400).json({
                message: 'email and password are required'
            });
        }
        const admin = await adminModel.findOne({ email }).select('+password');
        if (!admin) {
            return res.status(401).json({
                message: 'invalid email or password'
            });
        }
        const isPasswordCorrect = await bcrypt.compare(password, admin.password);
        if (!isPasswordCorrect) {
            return res.status(401).json({
                message: 'invalid email or password'
            });
        }
        const token = createToken(admin);
        setTokenCookie(res, token);
        return res.json({
            message: 'login successful',
            admin: { id: admin._id, name: admin.name, email: admin.email, phone: admin.phone}
        });
    } catch (error) {
        console.error('Admin login failed:', error.message);
        return res.status(500).json({
            message: 'unable to login'
        });
    }
});
app.get('/adminDashboard', requireAdmin, async (req, res) => {
    try {
        const admin = await adminModel.findById(req.adminId).select('name email phone');
        if (!admin) {
            clearTokenCookie(res);
            return res.status(404).json({
                message: 'admin not found'
            });
        }
        return res.json({ admin });
    } catch (error) {
        console.error('Dashboard request failed:', error.message);
        return res.status(500).json({
            message: 'unable to load dashboard'
        });
    }
});
app.post('/admin/logout', (req, res) => {
    clearTokenCookie(res);
    return res.json({
        message: 'logout successful'
    });
});

// Slot booking requests
app.post('/booking-requests', async (req, res) => {
  try {
    const { roomId, date, startTime, endTime, requesterName, requesterRole, purpose } = req.body;
    if (!roomId || !date || !startTime || !endTime || !requesterName?.trim() || !purpose?.trim() || !['student', 'teacher'].includes(requesterRole)) {
      return res.status(400).json({ message: 'Please provide your name, role, purpose and slot details' });
    }
    const dateObj = new Date(`${date}T00:00:00.000Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(dateObj.getTime()) || dateObj.toISOString().slice(0, 10) !== date || dateObj.getUTCDay() === 5) {
      return res.status(400).json({ message: 'Please select a valid class day' });
    }
    if (startTime >= endTime || !await roomModel.exists({ _id: roomId })) {
      return res.status(400).json({ message: 'Invalid room or time slot' });
    }
    if (!classSlots.some((slot) => slot.startTime === startTime && slot.endTime === endTime)) {
      return res.status(400).json({ message: 'Please request one of the available class periods' });
    }
    const dayOfWeek = weekdayCodes[dateObj.getUTCDay()];
    const [routineConflict, bookingConflict] = await Promise.all([
      routineModel.exists({ room: roomId, dayOfWeek, startTime: { $lt: endTime }, endTime: { $gt: startTime } }),
      bookingRequestModel.exists({ room: roomId, date, status: 'approved', startTime: { $lt: endTime }, endTime: { $gt: startTime } }),
    ]);
    if (routineConflict || bookingConflict) return res.status(409).json({ message: 'This slot is no longer available' });
    const request = await bookingRequestModel.create({ room: roomId, date, startTime, endTime, requesterName: requesterName.trim(), requesterRole, purpose: purpose.trim() });
    return res.status(201).json({ message: 'Request sent to admin for approval', request });
  } catch (error) {
    console.error('Booking request failed:', error.message);
    return res.status(400).json({ message: 'Unable to send booking request' });
  }
});

app.get('/adminDashboard/booking-requests', requireAdmin, async (req, res) => {
  try {
    const requests = await bookingRequestModel.find({ status: 'pending' }).populate('room', 'roomNumber name').sort({ createdAt: -1 });
    return res.json(requests);
  } catch (error) {
    console.error('Booking request list failed:', error.message);
    return res.status(500).json({ message: 'Unable to load booking requests' });
  }
});

app.patch('/adminDashboard/booking-requests/:id/approve', requireAdmin, async (req, res) => {
  try {
    const request = await bookingRequestModel.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Booking request not found' });
    if (request.status !== 'pending') return res.status(409).json({ message: 'This request has already been reviewed' });
    const dateObj = new Date(`${request.date}T00:00:00.000Z`);
    const dayOfWeek = weekdayCodes[dateObj.getUTCDay()];
    const [routineConflict, bookingConflict] = await Promise.all([
      routineModel.exists({ room: request.room, dayOfWeek, startTime: { $lt: request.endTime }, endTime: { $gt: request.startTime } }),
      bookingRequestModel.exists({ _id: { $ne: request._id }, room: request.room, date: request.date, status: 'approved', startTime: { $lt: request.endTime }, endTime: { $gt: request.startTime } }),
    ]);
    if (routineConflict || bookingConflict) return res.status(409).json({ message: 'This slot is already occupied and cannot be approved' });
    request.status = 'approved';
    await request.save();
    return res.json({ message: 'Booking approved', request });
  } catch (error) {
    console.error('Booking approval failed:', error.message);
    return res.status(400).json({ message: 'Unable to approve booking request' });
  }
});

app.patch('/adminDashboard/booking-requests/:id/reject', requireAdmin, async (req, res) => {
  try {
    const request = await bookingRequestModel.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Booking request not found' });
    if (request.status !== 'pending') return res.status(409).json({ message: 'This request has already been reviewed' });
    request.status = 'rejected';
    await request.save();
    return res.json({ message: 'Booking request rejected' });
  } catch (error) {
    console.error('Booking rejection failed:', error.message);
    return res.status(400).json({ message: 'Unable to reject booking request' });
  }
});

// Room management
app.get('/adminDashboard/rooms', requireAdmin, async (req, res) => {
    try {
        const rooms = await roomModel.find().sort({ roomNumber: 1 });
        return res.json(rooms);
    } catch (error) {
        console.error('Room list request failed:', error.message);
        return res.status(500).json({ message: 'Unable to load rooms' });
    }
});

app.post('/adminDashboard/rooms', requireAdmin, async (req, res) => {
    try {
        const roomNumber = req.body.roomNumber?.trim();
        const name = req.body.name?.trim() || '';
        if (!roomNumber) {
            return res.status(400).json({ message: 'Room number is required' });
        }
        const room = await roomModel.create({ roomNumber, name });
        return res.status(201).json(room);
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: 'That room number already exists' });
        }
        console.error('Room create request failed:', error.message);
        return res.status(400).json({ message: 'Unable to create room' });
    }
});

app.put('/adminDashboard/rooms/:id', requireAdmin, async (req, res) => {
    try {
        const roomNumber = req.body.roomNumber?.trim();
        const name = req.body.name?.trim() || '';
        if (!roomNumber) {
            return res.status(400).json({ message: 'Room number is required' });
        }
        const room = await roomModel.findByIdAndUpdate(
            req.params.id,
            { roomNumber, name },
            { new: true, runValidators: true }
        );
        if (!room) {
            return res.status(404).json({ message: 'Room not found' });
        }
        return res.json(room);
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: 'That room number already exists' });
        }
        console.error('Room update request failed:', error.message);
        return res.status(400).json({ message: 'Unable to update room' });
    }
});

app.delete('/adminDashboard/rooms/:id', requireAdmin, async (req, res) => {
    try {
        const roomHasRoutines = await routineModel.exists({ room: req.params.id });
        if (roomHasRoutines) {
            return res.status(409).json({
                message: 'Delete this room’s routines before deleting the room',
            });
        }
        const room = await roomModel.findByIdAndDelete(req.params.id);
        if (!room) {
            return res.status(404).json({ message: 'Room not found' });
        }
        return res.json({ message: 'Room deleted' });
    } catch (error) {
        console.error('Room delete request failed:', error.message);
        return res.status(400).json({ message: 'Unable to delete room' });
    }
});

// Weekly routine management
app.get('/adminDashboard/routines', requireAdmin, async (req, res) => {
    try {
        const routines = await routineModel.find()
            .populate('room', 'roomNumber name')
            .sort({ dayOfWeek: 1, startTime: 1 });
        return res.json(routines);
    } catch (error) {
        console.error('Routine list request failed:', error.message);
        return res.status(500).json({ message: 'Unable to load routines' });
    }
});
app.post('/adminDashboard/routines', requireAdmin, async (req, res) => {
    try {
        const { room, dayOfWeek, className, startTime, endTime } = req.body;
        if (!room || !dayOfWeek || !className?.trim() || !startTime || !endTime) {
            return res.status(400).json({ message: 'Room, day, class name, start time and end time are required' });
        }
        if (startTime >= endTime) {
            return res.status(400).json({ message: 'End time must be later than start time' });
        }
        if (!await roomModel.exists({ _id: room })) {
            return res.status(400).json({ message: 'Selected room does not exist' });
        }
        const conflict = await routineModel.exists({
            room,
            dayOfWeek,
            startTime: { $lt: endTime },
            endTime: { $gt: startTime },
        });
        if (conflict) {
            return res.status(409).json({ message: 'This room already has a class during that time' });
        }
        const routine = await routineModel.create({ room, dayOfWeek, className, startTime, endTime });
        return res.status(201).json(await routine.populate('room', 'roomNumber name'));
    } catch (error) {
        console.error('Routine create request failed:', error.message);
        return res.status(400).json({ message: error.message || 'Unable to create routine' });
    }
});
app.put('/adminDashboard/routines/:id', requireAdmin, async (req, res) => {
    try {
        const { room, dayOfWeek, className, startTime, endTime } = req.body;
        if (!room || !dayOfWeek || !className?.trim() || !startTime || !endTime) {
            return res.status(400).json({ message: 'Room, day, class name, start time and end time are required' });
        }
        if (startTime >= endTime) {
            return res.status(400).json({ message: 'End time must be later than start time' });
        }
        if (!await roomModel.exists({ _id: room })) {
            return res.status(400).json({ message: 'Selected room does not exist' });
        }
        const conflict = await routineModel.exists({
            _id: { $ne: req.params.id },
            room,
            dayOfWeek,
            startTime: { $lt: endTime },
            endTime: { $gt: startTime },
        });
        if (conflict) {
            return res.status(409).json({ message: 'This room already has a class during that time' });
        }
        const routine = await routineModel.findByIdAndUpdate(
            req.params.id,
            { room, dayOfWeek, className, startTime, endTime },
            { new: true, runValidators: true }
        ).populate('room', 'roomNumber name');
        if (!routine) {
            return res.status(404).json({ message: 'Routine not found' });
        }
        return res.json(routine);
    } catch (error) {
        console.error('Routine update request failed:', error.message);
        return res.status(400).json({ message: error.message || 'Unable to update routine' });
    }
});
app.delete('/adminDashboard/routines/:id', requireAdmin, async (req, res) => {
    try {
        const routine = await routineModel.findByIdAndDelete(req.params.id);
        if (!routine) {
            return res.status(404).json({ message: 'Routine not found' });
        }
        return res.json({ message: 'Routine deleted' });
    } catch (error) {
        console.error('Routine delete request failed:', error.message);
        return res.status(400).json({ message: 'Unable to delete routine' });
    }
});
//slot availablility
app.get('/availability', async (req, res) => {
  try {
    const { weekStart } = req.query;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(weekStart || '')) {
      return res.status(400).json({
        message: 'weekStart must be a date in YYYY-MM-DD format',
      });
    }
    const startDate = new Date(`${weekStart}T00:00:00.000Z`);
    if (Number.isNaN(startDate.getTime()) || startDate.toISOString().slice(0, 10) !== weekStart || startDate.getUTCDay() !== 6) {
      return res.status(400).json({
        message: 'weekStart must be a valid Saturday date',
      });
    }
    const dates = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(startDate);
      date.setUTCDate(startDate.getUTCDate() + index);
      return date.toISOString().slice(0, 10);
    });
    const [rooms, routines, bookings] = await Promise.all([
      roomModel.find().sort({ roomNumber: 1 }).lean(),
      routineModel.find({dayOfWeek: { $in: ['SAT', 'SUN', 'MON', 'TUE', 'WED', 'THU'] },}).lean(),
      bookingRequestModel.find({ date: { $in: dates }, status: 'approved' }).lean(),
    ]);
    const days = dates.map((date) => {
      const dateObj = new Date(`${date}T00:00:00.000Z`);
      const dayOfWeek = weekdayCodes[dateObj.getUTCDay()];
      const slots = [];
      for (const room of rooms) {
        for (const period of classSlots) {
          const occupied = routines.some((routine) =>
            String(routine.room) === String(room._id) &&
            routine.dayOfWeek === dayOfWeek &&
            routine.startTime < period.endTime &&
            routine.endTime > period.startTime
          ) || bookings.some((booking) =>
            String(booking.room) === String(room._id) &&
            booking.date === date &&
            booking.startTime < period.endTime &&
            booking.endTime > period.startTime
          );
          if (!occupied) {
            slots.push({
              roomId: room._id,
              roomNumber: room.roomNumber,
              roomName: room.name,
              startTime: period.startTime,
              endTime: period.endTime,
            });
          }
        }
      }
      return { date, dayOfWeek, slots };
    });
    return res.json({ weekStart, weekEnd: dates[5], days,});
  } catch (error) {
    console.error('Availability request failed:', error.message);
    return res.status(500).json({
      message: 'Unable to load availability',
    });
  }
});

//server
const startServer = async () => {
    try {
        await mongoose.connect('mongodb://127.0.0.1:27017/s');
        app.listen(3001, () => {
            console.log('Server running on port 3001.');
        });
    } catch (error) {
        console.error('Server startup failed:', error.message);
        process.exit(1);
    }
};
startServer();
