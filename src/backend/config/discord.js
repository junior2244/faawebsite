const { REST, Routes } = require('discord.js');
const { commands } = require('../commands');
const config = require('./config');

const rest = new REST({ version: '10' }).setToken(config.discord.botToken);

const registerCommands = async () => {
  try {
    console.log('🔹 Registering slash commands...');

    await rest.put(
      Routes.applicationGuildCommands(config.discord.clientId, config.discord.guildId),
      { body: commands }
    );

    console.log('✅ Successfully registered slash commands.');
  } catch (error) {
    console.error('❌ Error registering slash commands:', error);
  }
};

module.exports = { registerCommands };
