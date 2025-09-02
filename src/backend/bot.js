require('dotenv').config();
const mongoose = require('mongoose');
const { Client, GatewayIntentBits } = require('discord.js');
const config = require('./config/config');
const { registerCommands } = require('./config/discord');
const { commands } = require('./commands');
const registerInteractionHandler = require('./interactionHandler');

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent]
});

mongoose.connect(config.mongodbUri)
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.error('❌ MongoDB error:', err));

async function main() {
  await registerCommands();
  registerInteractionHandler(client, commands);
  await client.login(config.discord.botToken);
  console.log(`✅ Bot logged in as ${client.user.tag}`);
}

main();

process.on('SIGINT', async () => {
  console.log('⚙️ Shutting down bot...');
  client.destroy();
  await mongoose.connection.close();
  process.exit(0);
});
