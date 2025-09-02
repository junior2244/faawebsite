const { SlashCommandBuilder } = require('discord.js');

const commands = [
  new SlashCommandBuilder()
    .setName('dutylogs')
    .setDescription('View duty logs for users')
    .addUserOption(option =>
      option.setName('user')
        .setDescription('Filter logs by user')
        .setRequired(false))
    .addIntegerOption(option =>
      option.setName('days')
        .setDescription('Number of days to look back')
        .setRequired(false)),

  new SlashCommandBuilder()
    .setName('training_request')
    .setDescription('Submit a training request')
    .addStringOption(option =>
      option.setName('training_type')
        .setDescription('Type of training')
        .setRequired(true))
    .addUserOption(option =>
      option.setName('user')
        .setDescription('User requesting training')
        .setRequired(true)),

  new SlashCommandBuilder()
    .setName('faa_promotion')
    .setDescription('Promote a user to a rank')
    .addUserOption(option =>
      option.setName('user')
        .setDescription('User to promote')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('rank')
        .setDescription('Rank to promote to')
        .setRequired(true)
        .addChoices(
          { name: 'Cadet', value: 'cadet' },
          { name: 'Lieutenant', value: 'lieutenant' },
          { name: 'Captain', value: 'captain' },
          { name: 'Major', value: 'major' },
          { name: 'Colonel', value: 'colonel' }
        )),

  new SlashCommandBuilder()
    .setName('faa_demotion')
    .setDescription('Demote a user from a rank')
    .addUserOption(option =>
      option.setName('user')
        .setDescription('User to demote')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('rank')
        .setDescription('Rank to demote from')
        .setRequired(true)
        .addChoices(
          { name: 'Cadet', value: 'cadet' },
          { name: 'Lieutenant', value: 'lieutenant' },
          { name: 'Captain', value: 'captain' },
          { name: 'Major', value: 'major' },
          { name: 'Colonel', value: 'colonel' }
        )),

  new SlashCommandBuilder()
    .setName('roster_request')
    .setDescription('Request a roster update')
    .addUserOption(option =>
      option.setName('user')
        .setDescription('User requesting the roster')
        .setRequired(true)),

  new SlashCommandBuilder()
    .setName('role_request')
    .setDescription('Request a specific role')
    .addUserOption(option =>
      option.setName('user')
        .setDescription('User requesting the role')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('role')
        .setDescription('Role to request')
        .setRequired(true)),

  new SlashCommandBuilder()
    .setName('meeting')
    .setDescription('Schedule a meeting with interactive RSVP buttons')
    .addStringOption(option =>
      option.setName('title')
        .setDescription('Meeting title')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('description')
        .setDescription('Meeting description')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('datetime')
        .setDescription('When the meeting will happen (YYYY-MM-DD HH:MM)')
        .setRequired(true))
    .addUserOption(option =>
      option.setName('organizer')
        .setDescription('Person organizing the meeting')
        .setRequired(true))
];

module.exports = { commands };
