const mongoose = require('mongoose');

const VoteSchema = new mongoose.Schema({
  match: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Match',
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  prediction: {
    type: String,
    enum: ['boxer1_win', 'boxer2_win', 'draw'],
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

VoteSchema.index({ match: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('Vote', VoteSchema);
