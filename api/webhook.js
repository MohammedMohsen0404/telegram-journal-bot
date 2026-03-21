// Vercel Serverless Function for Telegram Bot
// This file goes in: api/webhook.js

const { GoogleSpreadsheet } = require('google-spreadsheet');
const { JWT } = require('google-auth-library');

// Get environment variables from Vercel
const SPREADSHEET_ID = process.env.SPREADSHEET_ID;
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const GROQ_API_KEY = process.env.GROQ_API_KEY;
const NOTION_TOKEN = process.env.NOTION_TOKEN;
const NOTION_DB_ID = process.env.NOTION_DB_ID;

// Google Sheets authentication
let serviceAccountAuth;
try {
  // Decode private key if it's base64 encoded, otherwise use as-is
  let privateKey;
  if (process.env.GOOGLE_PRIVATE_KEY_BASE64) {
    privateKey = Buffer.from(process.env.GOOGLE_PRIVATE_KEY_BASE64, 'base64').toString('utf8');
  } else {
    privateKey = process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n');
  }

  serviceAccountAuth = new JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: privateKey,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
} catch (error) {
  console.error('Auth setup error:', error);
  console.error('Error details:', error.message);
}

// Main webhook handler
module.exports = async (req, res) => {
  const startTime = Date.now();

  try {
    console.log('[DEBUG] Webhook received at', new Date().toISOString());
    console.log('[DEBUG] Request body:', JSON.stringify(req.body));

    const update = req.body;
    const message = update?.message;

    if (!message) {
      console.log('[DEBUG] No message in update');
      res.status(200).json({ ok: true });
      return;
    }

    console.log('[DEBUG] Message ID:', message.message_id, 'Chat ID:', message.chat.id);

    // Handle /finishday command
    if (message.text === '/finishday') {
      console.log('[DEBUG] /finishday command received');
      // Send response before processing to avoid timeout
      res.status(200).json({ ok: true });
      await processDay(message.chat.id);
      console.log('[DEBUG] /finishday processed in', Date.now() - startTime, 'ms');
      return;
    }

    // Save message to buffer
    console.log('[DEBUG] About to call saveToBuffer...');
    await saveToBuffer(message);
    console.log('[DEBUG] saveToBuffer completed');
    console.log('[DEBUG] Total time:', Date.now() - startTime, 'ms');

    // CRITICAL: Return 200 OK after processing to ensure logs are captured
    res.status(200).json({ ok: true });

  } catch (error) {
    console.error('[ERROR] Webhook failed:', error.message);
    console.error('[ERROR] Stack trace:', error.stack);
    res.status(200).json({ ok: true }); // Still return 200 to prevent Telegram retries
  }
};

async function saveToBuffer(message) {
  try {
    console.log('[DEBUG] saveToBuffer starting...');
    console.log('[DEBUG] SPREADSHEET_ID:', SPREADSHEET_ID ? 'SET' : 'MISSING');
    console.log('[DEBUG] Auth object exists:', !!serviceAccountAuth);
    console.log('[DEBUG] Message text:', message.text);

    if (!serviceAccountAuth) {
      console.error('[ERROR] serviceAccountAuth is not initialized!');
      return;
    }

    if (!SPREADSHEET_ID) {
      console.error('[ERROR] SPREADSHEET_ID environment variable is missing!');
      return;
    }

    console.log('[DEBUG] Creating GoogleSpreadsheet instance...');
    const doc = new GoogleSpreadsheet(SPREADSHEET_ID, serviceAccountAuth);
    console.log('[DEBUG] GoogleSpreadsheet created successfully');

    console.log('[DEBUG] Loading document info...');
    await doc.loadInfo();
    console.log('[DEBUG] Document loaded. Title:', doc.title);
    console.log('[DEBUG] Available sheets:', Object.keys(doc.sheetsByTitle).join(', '));

    const sheet = doc.sheetsByTitle['Buffer'];
    console.log('[DEBUG] Sheet found:', !!sheet);

    if (!sheet) {
      console.error('[ERROR] Buffer sheet not found! Available sheets:', Object.keys(doc.sheetsByTitle));
      return;
    }

    const timestamp = new Date().toISOString();
    const messageId = message.message_id;
    const chatId = message.chat.id;

    const row = {
      timestamp,
      type: '',
      content: '',
      file_url: '',
      message_id: messageId,
      chat_id: chatId
    };

    if (message.text && message.text !== '/finishday') {
      row.type = 'text';
      row.content = message.text;
      console.log('[DEBUG] Prepared text row:', JSON.stringify(row));
      console.log('[DEBUG] Calling sheet.addRow...');
      await sheet.addRow(row);
      console.log('[SUCCESS] Text message saved to sheet');

    } else if (message.voice) {
      console.log('[DEBUG] Processing voice message...');
      const fileUrl = await getFileUrl(message.voice.file_id);
      row.type = 'voice';
      row.file_url = fileUrl;
      await sheet.addRow(row);
      console.log('[SUCCESS] Voice message saved');

    } else if (message.photo?.length > 0) {
      console.log('[DEBUG] Processing image message...');
      const photo = message.photo[message.photo.length - 1];
      const fileUrl = await getFileUrl(photo.file_id);
      row.type = 'image';
      row.file_url = fileUrl;
      await sheet.addRow(row);
      console.log('[SUCCESS] Image message saved');
    } else {
      console.log('[DEBUG] Message type not recognized, skipping');
    }
  } catch (error) {
    console.error('[ERROR] saveToBuffer failed at:', error.message);
    console.error('[ERROR] Error name:', error.name);
    console.error('[ERROR] Full error object:', JSON.stringify(error, Object.getOwnPropertyNames(error)));
    console.error('[ERROR] Stack:', error.stack);
    throw error; // Re-throw to ensure it's logged in main handler
  }
}

async function getFileUrl(fileId) {
  const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getFile?file_id=${fileId}`;
  const response = await fetch(url);
  const result = await response.json();

  if (result.ok) {
    return `https://api.telegram.org/file/bot${TELEGRAM_BOT_TOKEN}/${result.result.file_path}`;
  }
  return '';
}

async function transcribeVoice(audioUrl) {
  try {
    const audioResponse = await fetch(audioUrl);
    const audioBuffer = await audioResponse.arrayBuffer();

    const formData = new FormData();
    formData.append('file', new Blob([audioBuffer]), 'audio.ogg');
    formData.append('model', 'whisper-large-v3');

    const response = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${GROQ_API_KEY}` },
      body: formData
    });

    const result = await response.json();
    return result.text || '[Transcription failed]';
  } catch (error) {
    console.error('Transcription error:', error.message);
    return '[Voice unavailable]';
  }
}

async function summarizeDay(allText) {
  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: 'You are a personal journal assistant. Summarize the day\'s entries in 2-3 sentences.' },
          { role: 'user', content: allText }
        ],
        temperature: 0.7,
        max_tokens: 150
      })
    });

    const result = await response.json();
    return result.choices[0].message.content;
  } catch (error) {
    console.error('Summarization error:', error.message);
    return 'Today\'s journal entries captured.';
  }
}

async function processDay(chatId) {
  try {
    const doc = new GoogleSpreadsheet(SPREADSHEET_ID, serviceAccountAuth);
    await doc.loadInfo();
    const sheet = doc.sheetsByTitle['Buffer'];
    const rows = await sheet.getRows();

    if (rows.length === 0) {
      await sendTelegramMessage(chatId, '📝 No entries today!');
      return;
    }

    let fullText = '';
    let imageUrls = [];
    let messageIds = [];

    for (const row of rows) {
      const type = row.get('type');
      const content = row.get('content');
      const fileUrl = row.get('file_url');
      const messageId = row.get('message_id');

      if (type === 'text') {
        fullText += content + '\n\n';
      } else if (type === 'voice') {
        const transcribed = await transcribeVoice(fileUrl);
        fullText += '[Voice] ' + transcribed + '\n\n';
      } else if (type === 'image') {
        imageUrls.push(fileUrl);
      }

      if (messageId) messageIds.push(messageId);
    }

    await sendTelegramMessage(chatId, '⏳ Processing your day...');
    const summary = await summarizeDay(fullText);

    await sendToNotion({
      date: new Date().toISOString().split('T')[0],
      summary,
      content: fullText,
      images: imageUrls
    });

    await deleteTelegramMessages(chatId, messageIds);

    for (const row of rows) {
      await row.delete();
    }

    await sendTelegramMessage(chatId, '✅ Day processed and saved to Notion!\n\n📊 Summary: ' + summary);
  } catch (error) {
    console.error('processDay error:', error.message);
  }
}

async function sendToNotion(data) {
  try {
    const chunks = chunkText(data.content + '\n\nImages:\n' + data.images.join('\n'), 1900);
    const children = chunks.map(chunk => ({
      object: 'block',
      type: 'paragraph',
      paragraph: { rich_text: [{ type: 'text', text: { content: chunk } }] }
    }));

    await fetch('https://api.notion.com/v1/pages', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${NOTION_TOKEN}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        parent: { database_id: NOTION_DB_ID },
        properties: {
          'Date': { date: { start: data.date } },
          'Summary': { rich_text: [{ type: 'text', text: { content: data.summary.substring(0, 1900) } }] }
        },
        children
      })
    });
  } catch (error) {
    console.error('Notion error:', error.message);
  }
}

async function sendTelegramMessage(chatId, text) {
  try {
    await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text })
    });
  } catch (error) {
    console.error('Telegram message error:', error.message);
  }
}

async function deleteTelegramMessages(chatId, messageIds) {
  for (const messageId of messageIds) {
    try {
      await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/deleteMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, message_id: messageId })
      });
      await new Promise(resolve => setTimeout(resolve, 50));
    } catch (error) {
      console.error('Delete message error:', error.message);
    }
  }
}

function chunkText(text, maxLength) {
  const chunks = [];
  let currentChunk = '';
  const lines = text.split('\n');

  for (const line of lines) {
    if ((currentChunk + line + '\n').length > maxLength) {
      if (currentChunk) chunks.push(currentChunk);
      currentChunk = line.length > maxLength ? '' : line + '\n';
      if (line.length > maxLength) {
        for (let i = 0; i < line.length; i += maxLength) {
          chunks.push(line.substring(i, i + maxLength));
        }
      }
    } else {
      currentChunk += line + '\n';
    }
  }

  if (currentChunk) chunks.push(currentChunk);
  return chunks.length > 0 ? chunks : [''];
}
