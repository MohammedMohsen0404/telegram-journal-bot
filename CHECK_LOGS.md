# How to Check Vercel Logs

## Webhook is set correctly but messages not arriving?

Let's check the logs to see what's happening.

### Step 1: View Vercel Logs

1. Go to: https://vercel.com/dashboard
2. Click on your `telegram-journal-bot` project
3. Click **"Logs"** tab at the top
4. You should see real-time logs

### Step 2: Send Test Message

1. Send "Test message" to your Telegram bot
2. Wait 2-3 seconds
3. Check Vercel logs - you should see:
   ```
   [DEBUG] Webhook received at...
   [DEBUG] Request body: {...}
   [DEBUG] Message ID: ...
   ```

### What to Look For:

**✅ If you see logs:**
- The webhook is working!
- Check if there's an error saving to Google Sheets
- Verify environment variables are set correctly

**❌ If you see NO logs:**
- The webhook might not be receiving requests
- Check webhook URL is exactly: `https://telegram-journal-bot.vercel.app`
- No extra `/` or paths at the end

### Step 3: Verify Environment Variables

1. In Vercel dashboard → Settings → Environment Variables
2. Make sure ALL these are set:
   - `SPREADSHEET_ID`
   - `TELEGRAM_BOT_TOKEN`
   - `GROQ_API_KEY`
   - `NOTION_TOKEN`
   - `NOTION_DB_ID`
   - `GOOGLE_SERVICE_ACCOUNT_EMAIL`
   - `GOOGLE_PRIVATE_KEY`

3. **Important:** After adding/changing variables, you MUST redeploy:
   - Go to "Deployments" tab
   - Click "..." on latest deployment
   - Click "Redeploy"

### Step 4: Common Issues

**Issue 1: GOOGLE_PRIVATE_KEY format**
- Must include `-----BEGIN PRIVATE KEY-----` and `-----END PRIVATE KEY-----`
- Must include all `\n` characters
- Should look like: `-----BEGIN PRIVATE KEY-----\nMIIE...\n-----END PRIVATE KEY-----\n`

**Issue 2: Service Account not shared with Sheet**
- Go to Google Sheet
- Click "Share"
- Make sure service account email has "Editor" access

**Issue 3: Old deployment**
- After changing env variables, always redeploy
- The old deployment won't have the new values

### Step 5: Test Deployment Locally (Optional)

If nothing works, you can test locally first:

1. Install Vercel CLI:
```bash
npm install -g vercel
```

2. Run locally:
```bash
cd "E:\Effort-Is-All-You-Need\Journaling"
vercel dev
```

3. It will ask for environment variables - enter them
4. Test with: `http://localhost:3000`

---

## Quick Debug Checklist

- [ ] Webhook URL is correct in Telegram
- [ ] No 302 errors in getWebhookInfo
- [ ] Environment variables are ALL set in Vercel
- [ ] Redeployed after setting variables
- [ ] Service account has access to Google Sheet
- [ ] Logs show webhook is being called
- [ ] Sheet has "Buffer" tab with correct headers

---

## Still Not Working?

Share the Vercel logs output and I'll help debug!
