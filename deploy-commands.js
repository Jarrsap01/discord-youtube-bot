const { REST, Routes, SlashCommandBuilder } = require('discord.js');
const config = require('./config.json');

const commands = [
  new SlashCommandBuilder()
    .setName('cek')
    .setDescription('Tampilkan video YouTube terbaru dari channel')
    .toJSON()
];

const rest = new REST({ version: '10' }).setToken(config.DISCORD_BOT_TOKEN);

(async () => {
  try {
    console.log('🔄 Mendaftarkan slash commands...');
    await rest.put(
      Routes.applicationCommands(config.CLIENT_ID),
      { body: commands }
    );
    console.log('✅ Slash command /cek berhasil didaftarkan!');
  } catch (err) {
    console.error('❌ Gagal daftarkan command:', err);
  }
})();
