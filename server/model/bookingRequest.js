const mongoose = require('mongoose');

const bookingRequestSchema = new mongoose.Schema({
    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
    },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    startTime: {
      type: String,
      required: true,
      match: /^([01]\d|2[0-3]):[0-5]\d$/,
    },
    endTime: {
      type: String,
      required: true,
      match: /^([01]\d|2[0-3]):[0-5]\d$/,
    },
    requesterName: { type: String, required: true, trim: true },
    requesterRole: { type: String, required: true, enum: ['student', 'teacher'] },
    purpose: { type: String, required: true, trim: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  }, { timestamps: true }
);

bookingRequestSchema.index({ room: 1, date: 1, startTime: 1, status: 1 });

module.exports = mongoose.model('BookingRequest', bookingRequestSchema);
