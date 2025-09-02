const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const DutyLog = require('./models/DutyLog');
const User = require('./models/User');
const Meeting = require('./models/Meeting'); // MongoDB persistent meetings

module.exports = (client, commands) => {

  // Helper function to format time
  const formatDateTime = date => date.toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' });

  client.on('interactionCreate', async interaction => {
    try {
      if (!interaction.isCommand() && !interaction.isButton()) return;

      // --- Slash Commands ---
      if (interaction.isCommand()) {
        const { commandName, options } = interaction;

        // Duty Logs
        if (commandName === 'dutylogs') {
          await interaction.deferReply();
          const user = options.getUser('user');
          const days = options.getInteger('days') || 7;
          const query = {};
          if (user) {
            const dbUser = await User.findOne({ discordId: user.id });
            if (!dbUser) return interaction.editReply('❌ User not found in database.');
            query.user = dbUser._id;
          }
          const startDate = new Date();
          startDate.setDate(startDate.getDate() - days);
          query.startTime = { $gte: startDate };
          const dutyLogs = await DutyLog.find(query).populate('user', 'username callsign').sort({ startTime: -1 });
          if (!dutyLogs.length) return interaction.editReply(`No logs found${user ? ` for ${user.username}` : ''}.`);

          const embed = new EmbedBuilder()
            .setTitle('📋 Duty Logs')
            .setColor(0x1abc9c)
            .setTimestamp()
            .setFooter({ text: `Last ${days} days` });

          const userLogs = {};
          dutyLogs.forEach(log => {
            const id = log.user._id.toString();
            if (!userLogs[id]) userLogs[id] = { username: log.user.username, callsign: log.user.callsign, totalDuration: 0, sessions: 0 };
            userLogs[id].totalDuration += log.duration || 0;
            userLogs[id].sessions += 1;
          });

          Object.values(userLogs).forEach(u => {
            embed.addFields({ 
              name: `${u.username} (${u.callsign || 'No Callsign'})`, 
              value: `Total Time: **${Math.floor(u.totalDuration/60)}h ${u.totalDuration%60}m**\nSessions: **${u.sessions}**`, 
              inline: true 
            });
          });

          await interaction.editReply({ embeds: [embed] });
        }

        // Training Request
        if (commandName === 'training_request') {
          const user = options.getUser('user');
          const type = options.getString('training_type');
          await interaction.reply({ content: `✅ Training request submitted for ${user.tag} (${type})`, ephemeral: true });
        }

        // Promotions / Demotions
        if (commandName === 'faa_promotion' || commandName === 'faa_demotion') {
          const user = options.getUser('user');
          const rank = options.getString('rank');
          const member = await interaction.guild.members.fetch(user.id);
          const role = interaction.guild.roles.cache.find(r => r.name.toLowerCase() === rank.toLowerCase());
          if (!role) return interaction.reply({ content: `❌ Role **${rank}** not found.`, ephemeral: true });

          if (commandName === 'faa_promotion') {
            if (member.roles.cache.has(role.id)) return interaction.reply({ content: `⚠️ User already has the **${rank}** role.`, ephemeral: true });
            await member.roles.add(role);
            await interaction.reply({ content: `✅ Promoted ${user.tag} to **${rank}**`, ephemeral: true });
          } else {
            if (!member.roles.cache.has(role.id)) return interaction.reply({ content: `⚠️ User does not have the **${rank}** role.`, ephemeral: true });
            await member.roles.remove(role);
            await interaction.reply({ content: `✅ Demoted ${user.tag} from **${rank}**`, ephemeral: true });
          }
        }

        // Role / Roster Request
        if (commandName === 'role_request' || commandName === 'roster_request') {
          const user = options.getUser('user');
          const roleName = options.getString('role');
          await interaction.reply({ content: `✅ ${user.tag} requested ${commandName === 'role_request' ? `role **${roleName}**` : 'roster update'}`, ephemeral: true });
        }

        // Meeting Scheduler
        if (commandName === 'meeting') {
          const title = options.getString('title');
          const description = options.getString('description');
          const datetimeStr = options.getString('datetime');
          const organizer = options.getUser('organizer');

          const datetime = new Date(datetimeStr);
          if (isNaN(datetime.getTime())) return interaction.reply({ content: '❌ Invalid date format.', ephemeral: true });

          const embed = new EmbedBuilder()
            .setTitle(`📅 Meeting: ${title}`)
            .setDescription(description)
            .addFields({ name: 'Organizer', value: organizer.tag })
            .setColor(0x3498db)
            .setFooter({ text: `Scheduled for ${formatDateTime(datetime)}` })
            .setTimestamp();

          const row = new ActionRowBuilder()
            .addComponents(
              new ButtonBuilder().setCustomId('coming').setLabel('✅ Coming').setStyle(ButtonStyle.Success),
              new ButtonBuilder().setCustomId('not_coming').setLabel('❌ Not Coming').setStyle(ButtonStyle.Danger),
              new ButtonBuilder().setCustomId('thoughts').setLabel('💭 Thoughts').setStyle(ButtonStyle.Secondary)
            );

          const msg = await interaction.reply({ embeds: [embed], components: [row], fetchReply: true });
          await Meeting.create({ messageId: msg.id, title, datetime, organizerId: organizer.id, participants: [] });

          // Schedule reminder 3 minutes before
          const reminderTime = datetime.getTime() - Date.now() - 3 * 60 * 1000;
          if (reminderTime > 0) setTimeout(async () => {
            const meeting = await Meeting.findOne({ messageId: msg.id });
            if (!meeting) return;
            for (const participant of meeting.participants) {
              if (participant.status === 'coming') {
                const member = await interaction.guild.members.fetch(participant.userId);
                member.send(`Reminder: Meeting "${meeting.title}" starts in 3 minutes!`);
              }
            }
          }, reminderTime);
        }
      }

      // --- Button Interactions ---
      if (interaction.isButton()) {
        const meeting = await Meeting.findOne({ messageId: interaction.message.id });
        if (!meeting) return;

        let participant = meeting.participants.find(p => p.userId === interaction.user.id);
        if (!participant) {
          participant = { userId: interaction.user.id, status: '' };
          meeting.participants.push(participant);
        }

        if (interaction.customId === 'coming') participant.status = 'coming';
        else if (interaction.customId === 'not_coming') participant.status = 'not_coming';
        else if (interaction.customId === 'thoughts') return interaction.reply({ content: '💭 Share your thoughts!', ephemeral: true });

        await meeting.save();
        await interaction.reply({ content: `✅ Your RSVP has been recorded.`, ephemeral: true });
      }

    } catch (err) {
      console.error(err);
      if (interaction.replied || interaction.deferred) {
        interaction.editReply({ content: '❌ An error occurred.', ephemeral: true });
      } else {
        interaction.reply({ content: '❌ An error occurred.', ephemeral: true });
      }
    }
  });
};
