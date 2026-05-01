const { Client, GatewayIntentBits, EmbedBuilder, ChannelType, REST, Routes, SlashCommandBuilder } = require('discord.js');
const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');

const config = require('./config.json');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

const youtube = google.youtube({
  version: 'v3',
  auth: config.YOUTUBE_API_KEY
});

const STATE_FILE = path.join(__dirname, 'last_video.json');

function loadLastVideoId() {
  if (fs.existsSync(STATE_FILE)) {
    const data = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
    return data.lastVideoId || null;
  }
  return null;
}

function saveLastVideoId(videoId) {
  fs.writeFileSync(STATE_FILE, JSON.stringify({ lastVideoId: videoId }), 'utf8');
}

async function getLatestVideo() {
  try {
    const channelRes = await youtube.channels.list({
      part: 'contentDetails,snippet',
      id: config.YOUTUBE_CHANNEL_ID
    });

    const channel = channelRes.data.items[0];
    if (!channel) throw new Error('Channel tidak ditemukan!');

    const uploadsPlaylistId = channel.contentDetails.relatedPlaylists.uploads;
    const channelName = channel.snippet.title;
    const channelThumbnail = channel.snippet.thumbnails?.default?.url;

    const playlistRes = await youtube.playlistItems.list({
      part: 'snippet,contentDetails',
      playlistId: uploadsPlaylistId,
      maxResults: 1
    });

    const item = playlistRes.data.items[0];
    if (!item) return null;

    const videoId = item.contentDetails.videoId;
    const snippet = item.snippet;

    return {
      videoId,
      title: snippet.title,
      description: snippet.description?.slice(0, 300) || '',
      thumbnail: snippet.thumbnails?.maxres?.url || snippet.thumbnails?.high?.url,
      publishedAt: snippet.publishedAt,
      channelName,
      channelThumbnail,
      url: `https://www.youtube.com/watch?v=${videoId}`
    };
  } catch (err) {
    console.error('❌ Error ambil video YouTube:', err.message);
    return null;
  }
}

async function sendNotification(video) {
  try {
    const channel = await client.channels.fetch(config.DISCORD_CHANNEL_ID);
    if (!channel) {
      console.error('❌ Channel Discord tidak ditemukan!');
      return;
    }

    const embed = new EmbedBuilder()
      .setColor(0xFF0000)
      .setAuthor({
        name: video.channelName,
        iconURL: video.channelThumbnail,
        url: `https://www.youtube.com/channel/${config.YOUTUBE_CHANNEL_ID}`
      })
      .setTitle(`🎬 ${video.title}`)
      .setURL(video.url)
      .setDescription(
        video.description
          ? `${video.description}${video.description.length >= 300 ? '...' : ''}\n\n🔗 **[Tonton Sekarang](${video.url})**`
          : `Video baru telah diunggah!\n\n🔗 **[Tonton Sekarang](${video.url})**`
      )
      .setImage(video.thumbnail)
      .addFields(
        {
          name: '📅 Diterbitkan',
          value: new Date(video.publishedAt).toLocaleString('id-ID', {
            dateStyle: 'long',
            timeStyle: 'short'
          }),
          inline: true
        },
        {
          name: '📺 Channel',
          value: video.channelName,
          inline: true
        }
      )
      .setFooter({ text: 'YouTube Notifikasi Bot • 3 BROTHER GAMING' })
      .setTimestamp();

    const mentionText = config.NOTIFY_ROLE_ID
      ? `<@&${config.NOTIFY_ROLE_ID}> 🔔 Video baru telah tayang!`
      : `🔔 Video baru telah tayang! Jangan lupa **SUBSCRIBE** ya!`;

    if (channel.type === ChannelType.GuildForum) {
      console.log('📋 Terdeteksi Forum Channel — membuat post baru...');

      let appliedTags = [];
      if (channel.availableTags && channel.availableTags.length > 0) {
        const youtubeTag = channel.availableTags.find(tag =>
          tag.name.toLowerCase().includes('youtube') ||
          tag.name.toLowerCase().includes('video') ||
          tag.name.toLowerCase().includes('new')
        );
        if (youtubeTag) appliedTags = [youtubeTag.id];
      }

      const thread = await channel.threads.create({
        name: `🎬 ${video.title}`,
        message: {
          content: mentionText,
          embeds: [embed]
        },
        ...(appliedTags.length > 0 && { appliedTags })
      });

      console.log(`✅ Post forum dibuat: "${thread.name}"`);
    } else {
      await channel.send({ content: mentionText, embeds: [embed] });
      console.log(`✅ Notifikasi terkirim: "${video.title}"`);
    }

  } catch (err) {
    console.error('❌ Error kirim notifikasi Discord:', err.message);
  }
}

async function checkForNewVideo() {
  console.log(`🔍 Mengecek video baru... (${new Date().toLocaleString('id-ID')})`);

  const video = await getLatestVideo();
  if (!video) return;

  const lastVideoId = loadLastVideoId();

  if (lastVideoId === null) {
    console.log(`📌 Video terakhir disimpan: "${video.title}" (tidak ada notifikasi untuk run pertama)`);
    saveLastVideoId(video.videoId);
    return;
  }

  if (video.videoId !== lastVideoId) {
    console.log(`🆕 Video baru ditemukan: "${video.title}"`);
    await sendNotification(video);
    saveLastVideoId(video.videoId);
  } else {
    console.log(`✔️  Tidak ada video baru.`);
  }
}

// ============================================================
// REGISTER SLASH COMMANDS
// ============================================================
async function registerCommands() {
  const commands = [
    new SlashCommandBuilder()
      .setName('cek')
      .setDescription('Tampilkan video YouTube terbaru dari channel')
      .toJSON()
  ];

  const rest = new REST({ version: '10' }).setToken(config.DISCORD_BOT_TOKEN);

  try {
    await rest.put(
      Routes.applicationCommands(client.user.id),
      { body: commands }
    );
    console.log('✅ Slash command /cek berhasil didaftarkan!');
  } catch (err) {
    console.error('❌ Gagal daftarkan command:', err.message);
  }
}

// ============================================================
// DISCORD BOT EVENTS
// ============================================================
client.once('clientReady', async () => {
  console.log(`\n🤖 Bot aktif sebagai: ${client.user.tag}`);
  console.log(`📺 Memantau channel YouTube: ${config.YOUTUBE_CHANNEL_ID}`);
  console.log(`💬 Mengirim ke Discord forum: ${config.DISCORD_CHANNEL_ID}`);
  console.log(`⏱️  Interval pengecekan: ${config.CHECK_INTERVAL_MINUTES} menit\n`);

  // Daftarkan slash command
  await registerCommands();

  await checkForNewVideo();

  const intervalMs = (config.CHECK_INTERVAL_MINUTES || 10) * 60 * 1000;
  setInterval(checkForNewVideo, intervalMs);
});

// Handle slash command /cek
client.on('interactionCreate', async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === 'cek') {
    await interaction.deferReply();

    const video = await getLatestVideo();
    if (!video) {
      await interaction.editReply('❌ Gagal mengambil video dari YouTube.');
      return;
    }

    const embed = new EmbedBuilder()
      .setColor(0xFF0000)
      .setAuthor({
        name: video.channelName,
        iconURL: video.channelThumbnail,
        url: `https://www.youtube.com/channel/${config.YOUTUBE_CHANNEL_ID}`
      })
      .setTitle(`🎬 ${video.title}`)
      .setURL(video.url)
      .setDescription(`🔗 **[Tonton Sekarang](${video.url})**`)
      .setImage(video.thumbnail)
      .addFields(
        {
          name: '📅 Diterbitkan',
          value: new Date(video.publishedAt).toLocaleString('id-ID', {
            dateStyle: 'long',
            timeStyle: 'short'
          }),
          inline: true
        },
        {
          name: '🔗 Link',
          value: video.url,
          inline: false
        }
      )
      .setFooter({ text: 'YouTube Notifikasi Bot • 3 BROTHER GAMING' })
      .setTimestamp();

    await interaction.editReply({
      content: `📺 Video terbaru dari **${video.channelName}**:`,
      embeds: [embed]
    });
  }
});

client.login(config.DISCORD_BOT_TOKEN);
