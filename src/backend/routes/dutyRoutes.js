const express = require('express');
const router = express.Router();
const dutyController = require('../controllers/dutyController');

// Middleware to check if user is authenticated
const isAuthenticated = (req, res, next) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ error: 'Not authenticated' });
};

// Duty routes
router.post('/start', isAuthenticated, dutyController.startDuty);
router.post('/end', isAuthenticated, dutyController.endDuty);
router.get('/status', isAuthenticated, dutyController.getDutyStatus);
router.get('/logs', isAuthenticated, dutyController.getDutyLogs);

module.exports = router;