const passport = require('passport');
const User = require('../models/User');

// Handle Discord authentication
const discordAuth = passport.authenticate('discord', {
  scope: ['identify', 'guilds']
});

// Handle Discord authentication callback
const discordCallback = passport.authenticate('discord', {
  failureRedirect: '/'
});

// Handle successful authentication
const authSuccess = async (req, res) => {
  res.redirect('/dashboard');
};

// Handle logout
const logout = (req, res) => {
  req.logout(function(err) {
    if (err) { return next(err); }
    res.redirect('/');
  });
};

// Get current user
const getCurrentUser = (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  
  res.json(req.user);
};

// Update user callsign
const updateCallsign = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    
    const { callsign } = req.body;
    
    if (!callsign) {
      return res.status(400).json({ error: 'Callsign is required' });
    }
    
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { callsign },
      { new: true }
    );
    
    res.json(user);
  } catch (error) {
    console.error('Error updating callsign:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = {
  discordAuth,
  discordCallback,
  authSuccess,
  logout,
  getCurrentUser,
  updateCallsign
};