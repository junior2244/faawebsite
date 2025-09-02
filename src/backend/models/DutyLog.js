const mongoose = require('mongoose');

const DutyLogSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  callsign: {
    type: String,
    required: true
  },
  startTime: {
    type: Date,
    required: true,
    default: Date.now
  },
  endTime: {
    type: Date
  },
  duration: {
    type: Number, // Duration in minutes
    default: 0
  },
  active: {
    type: Boolean,
    default: true
  },
  notes: {
    type: String
  }
});

// Virtual for formatted duration
DutyLogSchema.virtual('formattedDuration').get(function() {
  const hours = Math.floor(this.duration / 60);
  const minutes = this.duration % 60;
  return `${hours}h ${minutes}m`;
});

// Pre-save hook to calculate duration when duty ends
DutyLogSchema.pre('save', function(next) {
  if (this.endTime && this.startTime) {
    const durationMs = this.endTime - this.startTime;
    this.duration = Math.round(durationMs / 60000); // Convert ms to minutes
  }
  next();
});

module.exports = mongoose.model('DutyLog', DutyLogSchema);