const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// Discord OAuth routes
router.get('/discord', authController.discordAuth);
router.get('/discord/callback', authController.discordCallback, authController.authSuccess);

// Logout route
router.get('/logout', authController.logout);

// Get current user
router.get('/user', authController.getCurrentUser);

// Update callsign
router.put('/user/callsign', authController.updateCallsign);

module.exports = router;