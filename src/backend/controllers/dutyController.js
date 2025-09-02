const DutyLog = require('../models/DutyLog');
const User = require('../models/User');
const axios = require('axios');
const config = require('../config/config');

// Start duty
const startDuty = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    
    const { callsign } = req.body;
    
    if (!callsign) {
      return res.status(400).json({ error: 'Callsign is required' });
    }
    
    // Check if user already has an active duty
    const activeDuty = await DutyLog.findOne({
      user: req.user._id,
      active: true
    });
    
    if (activeDuty) {
      return res.status(400).json({ error: 'You are already on duty' });
    }
    
    // Update user's callsign if it has changed
    if (req.user.callsign !== callsign) {
      await User.findByIdAndUpdate(req.user._id, { callsign });
    }
    
    // Create new duty log
    const dutyLog = new DutyLog({
      user: req.user._id,
      callsign,
      startTime: new Date(),
      active: true
    });
    
    await dutyLog.save();
    
    // Send webhook notification to Discord
    try {
      await axios.post(config.discord.webhookUrl, {
        embeds: [{
          title: '🟢 Duty Started',
          description: `**${req.user.username}** (${callsign}) has started duty.`,
          color: 3066993, // Green color
          timestamp: new Date().toISOString()
        }]
      });
    } catch (webhookError) {
      console.error('Error sending webhook:', webhookError);
    }
    
    res.json(dutyLog);
  } catch (error) {
    console.error('Error starting duty:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// End duty
const endDuty = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    
    // Find active duty
    const dutyLog = await DutyLog.findOne({
      user: req.user._id,
      active: true
    });
    
    if (!dutyLog) {
      return res.status(400).json({ error: 'No active duty found' });
    }
    
    // Update duty log
    dutyLog.endTime = new Date();
    dutyLog.active = false;
    
    // Calculate duration in minutes
    const durationMs = dutyLog.endTime - dutyLog.startTime;
    dutyLog.duration = Math.round(durationMs / 60000); // Convert ms to minutes
    
    await dutyLog.save();
    
    // Format duration for display
    const hours = Math.floor(dutyLog.duration / 60);
    const minutes = dutyLog.duration % 60;
    const formattedDuration = `${hours}h ${minutes}m`;
    
    // Send webhook notification to Discord
    try {
      await axios.post(config.discord.webhookUrl, {
        embeds: [{
          title: '🔴 Duty Ended',
          description: `**${req.user.username}** (${dutyLog.callsign}) has ended duty.`,
          fields: [
            {
              name: 'Duration',
              value: formattedDuration,
              inline: true
            },
            {
              name: 'Start Time',
              value: `<t:${Math.floor(dutyLog.startTime.getTime() / 1000)}:f>`,
              inline: true
            },
            {
              name: 'End Time',
              value: `<t:${Math.floor(dutyLog.endTime.getTime() / 1000)}:f>`,
              inline: true
            }
          ],
          color: 15158332, // Red color
          timestamp: new Date().toISOString()
        }]
      });
    } catch (webhookError) {
      console.error('Error sending webhook:', webhookError);
    }
    
    res.json({
      ...dutyLog.toObject(),
      formattedDuration
    });
  } catch (error) {
    console.error('Error ending duty:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get current duty status
const getDutyStatus = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    
    const dutyLog = await DutyLog.findOne({
      user: req.user._id,
      active: true
    });
    
    if (!dutyLog) {
      return res.json({ onDuty: false });
    }
    
    // Calculate current duration
    const now = new Date();
    const durationMs = now - dutyLog.startTime;
    const durationMinutes = Math.round(durationMs / 60000);
    
    const hours = Math.floor(durationMinutes / 60);
    const minutes = durationMinutes % 60;
    
    res.json({
      onDuty: true,
      dutyLog: {
        ...dutyLog.toObject(),
        currentDuration: durationMinutes,
        formattedDuration: `${hours}h ${minutes}m`
      }
    });
  } catch (error) {
    console.error('Error getting duty status:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get duty logs
const getDutyLogs = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    
    const { userId, days = 30 } = req.query;
    
    const query = {};
    
    // Filter by user if specified
    if (userId) {
      query.user = userId;
    }
    
    // Filter by date range
    if (days) {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - parseInt(days));
      query.startTime = { $gte: startDate };
    }
    
    const dutyLogs = await DutyLog.find(query)
      .populate('user', 'username callsign')
      .sort({ startTime: -1 });
    
    // Calculate total duration
    const totalMinutes = dutyLogs.reduce((total, log) => total + (log.duration || 0), 0);
    const totalHours = Math.floor(totalMinutes / 60);
    const remainingMinutes = totalMinutes % 60;
    
    res.json({
      logs: dutyLogs,
      totalDuration: totalMinutes,
      formattedTotalDuration: `${totalHours}h ${remainingMinutes}m`
    });
  } catch (error) {
    console.error('Error getting duty logs:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = {
  startDuty,
  endDuty,
  getDutyStatus,
  getDutyLogs
};