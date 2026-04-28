const mongoose = require('mongoose');

const BoxerSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  avatar: {
    type: String,
    default: ''
  },
  weightClass: {
    type: String,
    required: true,
    enum: [
      '蝇量级', '雏量级', '羽量级', '轻量级', '超轻量级',
      '次中量级', '超次中量级', '中量级', '超中量级',
      '轻重量级', '重量级'
    ]
  },
  nationality: {
    type: String,
    required: true,
    trim: true
  },
  birthDate: {
    type: Date,
    required: true
  },
  height: {
    type: Number,
    min: 100,
    max: 250
  },
  reach: {
    type: Number,
    min: 100,
    max: 280
  },
  stance: {
    type: String,
    enum: [' orthodox', 'southpaw', 'switch'],
    default: 'orthodox'
  },
  record: {
    wins: {
      type: Number,
      default: 0,
      min: 0
    },
    losses: {
      type: Number,
      default: 0,
      min: 0
    },
    draws: {
      type: Number,
      default: 0,
      min: 0
    },
    kos: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  points: {
    type: Number,
    default: 1000,
    min: 0
  },
  active: {
    type: Boolean,
    default: true
  },
  description: {
    type: String,
    default: ''
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Boxer', BoxerSchema);
