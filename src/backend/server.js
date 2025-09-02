const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const passport = require('passport');
const DiscordStrategy = require('passport-discord').Strategy;
const path = require('path');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
const config = require('./config/config');
const User = require('./models/User');
const DutyLog = require('./models/DutyLog');
const authRoutes = require('./routes/authRoutes');
const dutyRoutes = require('./routes/dutyRoutes');

// Initialize Express app
const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Connect to MongoDB
mongoose.connect(config.mongodbUri)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({
  origin: true,
  credentials: true
}));

// Session configuration
app.use(session({
  secret: config.sessionSecret,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({ mongoUrl: config.mongodbUri }),
  cookie: {
    maxAge: 1000 * 60 * 60 * 24 // 1 day
  }
}));

// Initialize Passport
app.use(passport.initialize());
app.use(passport.session());

// Configure Discord strategy
passport.use(new DiscordStrategy({
  clientID: config.discord.clientId,
  clientSecret: config.discord.clientSecret,
  callbackURL: config.callbackUrl,
  scope: ['identify', 'guilds']
}, async (accessToken, refreshToken, profile, done) => {
  try {
    // Find or create user
    let user = await User.findOne({ discordId: profile.id });
    
    if (!user) {
      user = new User({
        discordId: profile.id,
        username: profile.username,
        discriminator: profile.discriminator,
        avatar: profile.avatar
      });
    } else {
      // Update user information
      user.username = profile.username;
      user.discriminator = profile.discriminator;
      user.avatar = profile.avatar;
      user.updatedAt = new Date();
    }
    
    // Extract roles from guilds
    if (profile.guilds) {
      const guild = profile.guilds.find(g => g.id === config.discord.guildId);
      if (guild) {
        // Store roles if available
        // Note: This would require additional permissions and API calls to get detailed role info
      }
    }
    
    await user.save();
    return done(null, user);
  } catch (error) {
    return done(error, null);
  }
}));

// Serialize and deserialize user
passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

// Socket.io connection
io.on('connection', (socket) => {
  console.log('New client connected');
  
  // Handle duty status updates
  socket.on('dutyUpdate', (data) => {
    io.emit('dutyUpdate', data);
  });
  
  // Handle disconnection
  socket.on('disconnect', async () => {
    console.log('Client disconnected');
    
    // If socket has user data, end their duty
    if (socket.userId) {
      try {
        const dutyLog = await DutyLog.findOne({
          user: socket.userId,
          active: true
        });
        
        if (dutyLog) {
          dutyLog.endTime = new Date();
          dutyLog.active = false;
          
          // Calculate duration
          const durationMs = dutyLog.endTime - dutyLog.startTime;
          dutyLog.duration = Math.round(durationMs / 60000);
          
          await dutyLog.save();
          
          // Notify other clients
          io.emit('dutyUpdate', { userId: socket.userId, onDuty: false });
        }
      } catch (error) {
        console.error('Error ending duty on disconnect:', error);
      }
    }
  });
  
  // Associate socket with user ID
  socket.on('identify', (userId) => {
    socket.userId = userId;
  });
});

// API routes
app.use('/auth', authRoutes);
app.use('/api/duty', dutyRoutes);

// Serve static files
app.use(express.static(path.join(__dirname, '../frontend')));

// Serve index.html for all other routes
app.get(/.*/, (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Start server
server.listen(config.port, () => {
  console.log(`Server running on port ${config.port}`);
});