const mongoose = require('mongoose');

const routineSchema = new mongoose.Schema({
    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
    },
    dayOfWeek: {
      type: String,
      required: true,
      enum: ['SAT', 'SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI'],
    },
    className: {
      type: String,
      required: true,
      trim: true,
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
  },
  { timestamps: true }
);

routineSchema.index({ room: 1, dayOfWeek: 1 });

module.exports = mongoose.model('Routine', routineSchema);