const mongoose = require('mongoose');

const MatchSchema = new mongoose.Schema({
  date: {
    type: Date,
    required: true
  },
  eventName: {
    type: String,
    required: true,
    trim: true
  },
  venue: {
    type: String,
    default: '',
    trim: true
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
  boxer1: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Boxer',
    required: true
  },
  boxer2: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Boxer',
    required: true
  },
  result: {
    type: String,
    enum: ['pending', 'boxer1_win', 'boxer2_win', 'draw', 'no_contest'],
    default: 'pending'
  },
  method: {
    type: String,
    enum: ['UD', 'SD', 'MD', 'KO', 'TKO', 'RTD', 'DQ', 'TD', 'NC'],
    default: 'UD'
  },
  round: {
    type: Number,
    min: 1,
    max: 12
  },
  time: {
    type: String,
    default: ''
  },
  description: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: ['upcoming', 'completed', 'cancelled'],
    default: 'upcoming'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Match', MatchSchema);
