# Telegram Journaling Bot - Vercel Deploy (100% FREE)

## Why Vercel?
- ✅ **No credit card needed** - Just GitHub account
- ✅ **No infinite loops** - Returns proper 200 OK (not 302)
- ✅ **100% free forever** - For your use case
- ✅ **2-click deployment** - Push to GitHub, deploy on Vercel

---

## Quick Setup (10 Minutes)

### Step 1: Create GitHub Repository

1. Go to: https://github.com/new
2. Repository name: `telegram-journal-bot`
3. Set to **Public**
4. Click "Create repository"

### Step 2: Push Your Code to GitHub

Open terminal in this folder and run:

```bash
cd "E:\Effort-Is-All-You-Need\Journaling"

# Initialize git
git init
git add .
git commit -m "Initial commit"

# Push to GitHub (replace YOUR_USERNAME)
git remote add origin https://github.com/YOUR_USERNAME/telegram-journal-bot.git
git branch -M main
git push -u origin main
```

### Step 3: Create Service Account for Google Sheets

1. Go to: https://console.cloud.google.com/projectcreate
2. Project name: `journal-bot` → Create
3. Go to: https://console.cloud.google.com/apis/credentials
4. Click "Create Credentials" → "Service Account"
5. Name: `vercel-sheets` → Create
6. Skip roles → Done
7. Click on the service account
8. Go to "Keys" tab → "Add Key" → "Create new key" → JSON
9. Download the JSON file
10. Open the JSON and copy:
    - `client_email`
    - `private_key`

### Step 4: Share Google Sheet with Service Account

1. Open: https://docs.google.com/spreadsheets/d/1434p40R2xQGZho001PdEiQ6wdv91GRkK01aaoHy6CIY/edit
2. Click "Share"
3. Paste the `client_email` from JSON
4. Give "Editor" access
5. Uncheck "Notify people"
6. Click "Share"

### Step 5: Deploy to Vercel

1. Go to: https://vercel.com/signup
2. Click "Continue with GitHub"
3. Authorize Vercel
4. Click "Import Project"
5. Import your `telegram-journal-bot` repository
6. Click "Deploy"

### Step 6: Add Environment Variables in Vercel

1. After deployment, go to your project dashboard
2. Click "Settings" → "Environment Variables"
3. Add these variables (one by one):

```
SPREADSHEET_ID = 1434p40R2xQGZho001PdEiQ6wdv91GRkK01aaoHy6CIY
TELEGRAM_BOT_TOKEN = (your bot token from @BotFather)
GROQ_API_KEY = (your Groq API key)
NOTION_TOKEN = (your Notion integration token)
NOTION_DB_ID = (your Notion database ID)
GOOGLE_SERVICE_ACCOUNT_EMAIL = (client_email from JSON)
GOOGLE_PRIVATE_KEY = (private_key from JSON - keep all the \n characters)
```

4. Click "Save"
5. Go to "Deployments" tab
6. Click "..." on the latest deployment → "Redeploy"

### Step 7: Get Your Webhook URL

After redeployment completes:

1. Go to your deployment
2. Click "Visit"
3. Copy the URL (looks like: `https://telegram-journal-bot.vercel.app`)

### Step 8: Set Telegram Webhook

Replace YOUR_BOT_TOKEN and YOUR_VERCEL_URL:

```
https://api.telegram.org/botYOUR_BOT_TOKEN/setWebhook?url=YOUR_VERCEL_URL
```

**Example:**
```
https://api.telegram.org/bot123456:ABC-DEF/setWebhook?url=https://telegram-journal-bot.vercel.app
```

You should see:
```json
{"ok":true,"result":true}
```

---

## Verify It Works

1. **Check webhook:**
```
https://api.telegram.org/botYOUR_BOT_TOKEN/getWebhookInfo
```

Should show:
- `"url": "https://telegram-journal-bot.vercel.app"`
- `"pending_update_count": 0`
- NO 302 errors!

2. **Send test message:**
- Send "Hello Vercel!" to your bot
- Check Google Sheets - should appear instantly
- Check ONLY ONE copy (no duplicates!)

3. **Test /finishday:**
- Send a few messages
- Send `/finishday`
- Check Notion for new page
- Messages should be deleted from Telegram

---

## Troubleshooting

### Messages not saving to Sheets?
- Check service account email is shared with Sheet
- Verify GOOGLE_PRIVATE_KEY includes all \n characters
- Check Vercel logs: Dashboard → Deployments → View Function Logs

### Still getting duplicates?
- Verify webhook URL is correct
- Check getWebhookInfo shows no errors
- Old webhook might still be set - delete and recreate

### Notion not working?
- Share database with integration
- Copy database ID from URL (long string of letters/numbers)

---

## Cost: $0/month Forever

Vercel free tier includes:
- 100 GB bandwidth
- 100 deployments/day
- Serverless functions

Your usage:
- ~50 messages/day = ~1,500/month
- Well under limits!

---

## Done! 🎉

Your bot is now running on Vercel with:
- ✅ No infinite loops
- ✅ No 302 errors
- ✅ No credit card needed
- ✅ Free forever

**Sources:**
- [Create a serverless chatbot for Telegram using Vercel](https://www.marclittlemore.com/serverless-telegram-chatbot-vercel/)
- [How to Create a Telegram Bot with Node.js and Deploy on Vercel](https://dev.to/sh20raj/how-to-create-a-telegram-bot-step-by-step-with-nodejs-and-deploy-it-for-free-on-vercel-2p1d)
- [Hosting Vercel Serverless Functions | grammY](https://grammy.dev/hosting/vercel)
- [Notion Webhooks Documentation](https://developers.notion.com/reference/webhooks)
- [Webhook Actions – Notion Help Center](https://www.notion.com/help/webhook-actions)
