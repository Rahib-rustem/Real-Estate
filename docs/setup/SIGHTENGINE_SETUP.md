# Sightengine Image & Video Moderation Setup

## Quick Setup (2 minutes)

Your content moderation system is **ready to go**! You just need to add Sightengine API credentials to enable cloud-powered image and video moderation.

---

## Step 1: Sign Up for FREE Account

1. Go to: **https://dashboard.sightengine.com/signup**
2. Create a FREE account (no credit card required)
3. You'll get **500 FREE image checks per month**

---

## Step 2: Get Your API Credentials

After signing up:

1. Log in to: **https://dashboard.sightengine.com/**
2. You'll see your credentials on the dashboard:
   - **API User ID** (looks like: `123456789`)
   - **API Secret** (looks like: `abcdefghijklmnop`)

---

## Step 3: Add Credentials to `.env`

Open your `.env` file at:
```
/Users/rahib/Desktop/generals/realestate/apps/api/.env
```

Find lines 104-105 and replace the placeholder values:

**BEFORE:**
```bash
SIGHTENGINE_USER=your-sightengine-user-id
SIGHTENGINE_SECRET=your-sightengine-secret-key
```

**AFTER** (use your actual credentials):
```bash
SIGHTENGINE_USER=123456789
SIGHTENGINE_SECRET=abcdefghijklmnop
```

---

## Step 4: Restart Your Server

Stop the server (Ctrl+C) and restart it:

```bash
cd /Users/rahib/Desktop/generals/realestate/apps/api
npm run start:dev
```

---

## Step 5: Verify It's Working

You should see this in your server logs:

**BEFORE (not configured):**
```
⚠️ Sightengine not configured - image/video moderation disabled
```

**AFTER (working!):**
```
✅ Sightengine image/video moderation configured
```

---

## What's Enabled Now?

Once configured, your system will automatically:

✅ **Text Moderation** (OpenAI - FREE, unlimited)
- Hate speech detection
- Violence/self-harm detection
- Sexual content detection
- Harassment detection

✅ **Image Moderation** (Sightengine - 500 FREE/month)
- Nudity & explicit content
- Weapons & violence
- Drugs & alcohol
- Offensive gestures
- Gore/blood

✅ **Video Moderation** (Sightengine - 500 FREE/month)
- Frame-by-frame analysis
- Same checks as images
- Automatic rejection if inappropriate

---

## Pricing After Free Tier

**FREE Tier:** 500 images/videos per month

**After Free Tier:**
- **$0.0009 per image** ($0.90 per 1,000 images)
- Very affordable for production!

**Example costs:**
- 10,000 images/month = $9.00
- 100,000 images/month = $90.00
- 1,000,000 images/month = $900.00

---

## How It Works

When a user creates a listing:

1. **Profanity check** (instant, local)
   - If profanity detected → REJECTED immediately

2. **Image check** (cloud AI)
   - Each image sent to Sightengine API
   - If inappropriate content → REJECTED with reason

3. **Video check** (cloud AI)
   - Video frames analyzed by Sightengine
   - If inappropriate content → REJECTED with reason

4. **Text check** (OpenAI)
   - Title + description analyzed
   - If inappropriate → REJECTED with reason

All rejected listings send notifications to admin users!

---

## Testing the System

Once configured, test by creating a listing with:

1. **Safe content** - should be approved
2. **Inappropriate images** - should be rejected
3. **Inappropriate text** - should be rejected

Check the admin panel to see rejection notifications!

---

## Troubleshooting

### Still seeing "not configured" warning?

1. Double-check credentials in `.env` are correct
2. Make sure there are no spaces or quotes around values
3. Restart server completely (stop and start again)

### Getting API errors?

1. Verify your Sightengine account is active
2. Check you haven't exceeded free tier (500/month)
3. Check server logs for detailed error messages

---

## Summary

Your content moderation system is **production-ready**! Just add your Sightengine credentials and you're good to go.

**Total cost:** $0/month for up to 500 images/videos
**Setup time:** 2 minutes
**Maintenance:** None - fully automatic

🎉 **You're all set!**
