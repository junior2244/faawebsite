require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/duty-tracker',
  sessionSecret: process.env.SESSION_SECRET || 'default_session_secret',
  callbackUrl: process.env.CALLBACK_URL || 'http://localhost:3000/auth/discord/callback',
  discord: {
    clientId: process.env.DISCORD_CLIENT_ID,
    clientSecret: process.env.DISCORD_CLIENT_SECRET,
    botToken: process.env.DISCORD_TOKEN,
    guildId: process.env.DISCORD_GUILD_ID,
    webhookUrl: process.env.DISCORD_WEBHOOK_URL
  }
};