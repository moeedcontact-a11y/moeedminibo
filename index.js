const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion, delay } = require("@whiskeysockets/baileys");
const pino = require("pino");

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('session_auth');
    const { version } = await fetchLatestBaileysVersion();

    const sock = makeWASocket({
        version,
        logger: pino({ level: 'silent' }),
        auth: state,
        printQRInTerminal: false,
        browser: ["Ubuntu", "Chrome", "20.0.04"]
    });

    if (!sock.authState.creds.registered) {
        const phoneNumber = "923123456789"; 
        await delay(3000); 
        try {
            const code = await sock.requestPairingCode(phoneNumber);
            console.log(`\n🔥 YOUR PAIRING CODE: ${code}\n`);
        } catch (error) {
            console.error("Pairing code generation failed:", error);
        }
    }

    sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect } = update;
        if (connection === 'close') {
            const shouldReconnect = (lastDisconnect?.error)?.output?.statusCode !== DisconnectReason.loggedOut;
            console.log('🔴 Connection closed, reconnecting: ', shouldReconnect);
            if (shouldReconnect) {
                startBot();
            }
        } else if (connection === 'open') {
            console.log('✅ MOEEDxTECH BOT Connected Successfully!');
        }
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('messages.upsert', async (chatUpdate) => {
        try {
            const mek = chatUpdate.messages[0];
            if (!mek.message) return;
            if (mek.key.fromMe) return;

            const from = mek.key.remoteJid;
            const messageType = Object.keys(mek.message)[0];
            
            let body = "";
            if (messageType === 'conversation') body = mek.message.conversation;
            else if (messageType === 'extendedTextMessage') body = mek.message.extendedTextMessage.text;
            else if (messageType === 'imageMessage') body = mek.message.imageMessage.caption;

            const isCmd = body.startsWith('.');
            const command = isCmd ? body.slice(1).trim().split(/ +/).shift().toLowerCase() : null;

            if (isCmd) {
                switch(command) {
                    case 'menu':
                    case 'help':
                        const menuText = `
╭━━━〔 🌟 MOEEDxTECH 〕━━━📂
┃
┃ 💻 Developer: Moeed
┃ 🤖 Bot Status: Online & Heavy
┃ 📅 Date: ${new Date().toLocaleDateString()}
┃
┣━━━〔 🛠️ COMMANDS LIST 〕━━━
┃
┃ 📜 .menu - Displays the main menu
┃ 👤 .owner - Shows developer info
┃ ⚡ .ping - Checks bot speed
┃ 🔒 .link - Links a new device
┃
╰━━━━━━━━━━━━━━━━━━━━━━━━━📂
                        `;
                        await sock.sendMessage(from, {
                            image: { url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe" },
                            caption: menuText
                        }, { quoted: mek });
                        break;
                    case 'ping':
                        const start = Date.now();
                        await sock.sendMessage(from, { text: "Testing speed..." }, { quoted: mek });
                        const end = Date.now();
                        await sock.sendMessage(from, { text: `⚡ Pong: ${end - start}ms` }, { quoted: mek });
                        break;
                }
            }
        } catch (err) {
            console.error("Error: ", err);
        }
    });
}

startBot();