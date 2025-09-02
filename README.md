# Duty Tracker with Discord Integration

A web application that tracks duty sessions and integrates with Discord for authentication and notifications.

## Features

- Discord OAuth2 authentication
- Real-time duty tracking
- Automatic duty end when browser tab is closed
- Discord bot with slash commands for duty logs
- Discord webhook notifications for duty events
- Responsive design for desktop and mobile

## Prerequisites

- Node.js (v14 or higher)
- MongoDB
- Discord Developer Account

## Setup Instructions

### 1. Clone the repository

```bash
git clone <repository-url>
cd duty-tracker
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up Discord Application

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Create a new application
3. Set up OAuth2 with the following redirect URL: `http://your-domain.com/auth/discord/callback`
4. Under the "Bot" tab, create a bot and enable the necessary intents:
   - Presence Intent
   - Server Members Intent
   - Message Content Intent
5. Copy the Client ID, Client Secret, and Bot Token

### 4. Create a Discord Webhook

1. In your Discord server, go to a channel's settings
2. Click on "Integrations" > "Webhooks"
3. Create a new webhook and copy the URL

### 5. Configure Environment Variables

Create a `.env` file in the root directory with the following variables:

```
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/duty-tracker
DISCORD_CLIENT_ID=your_discord_client_id
DISCORD_CLIENT_SECRET=your_discord_client_secret
DISCORD_BOT_TOKEN=your_discord_bot_token
DISCORD_GUILD_ID=your_discord_server_id
DISCORD_WEBHOOK_URL=your_discord_webhook_url
SESSION_SECRET=your_session_secret
CALLBACK_URL=http://localhost:3000/auth/discord/callback
```

### 6. Start the Application

For development:
```bash
npm run dev
```

For production:
```bash
npm start
```

To run the Discord bot separately:
```bash
npm run bot
```

## Usage

1. Visit the application URL in your browser
2. Log in with Discord
3. Enter your callsign
4. Click "Start Duty" to begin tracking
5. The timer will show your current duty duration
6. Click "End Duty" to finish tracking
7. View duty logs in the application or use the `/dutylogs` command in Discord

## Discord Bot Commands

- `/dutylogs` - View duty logs
  - Options:
    - `user` - Filter logs by user (optional)
    - `days` - Number of days to look back (optional, default: 7)

## Automatic Duty End

The application will automatically end your duty in the following cases:
- When you close the browser tab
- When you close the browser
- When you're inactive for more than 5 minutes (tab in background)

## License

MIT