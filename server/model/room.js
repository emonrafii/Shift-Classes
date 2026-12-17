const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({
    roomNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    name: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Room', roomSchema);