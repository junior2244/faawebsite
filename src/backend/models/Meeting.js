const mongoose = require('mongoose');

const participantSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  status: { type: String, enum: ['coming', 'not_coming'], default: 'not_coming' }
});

const meetingSchema = new mongoose.Schema({
  messageId: { type: String, required: true }, // Discord message ID
  title: { type: String, required: true },
  datetime: { type: Date, required: true },
  organizerId: { type: String, required: true },
  participants: [participantSchema]
}, { timestamps: true });

module.exports = mongoose.model('Meeting', meetingSchema);
