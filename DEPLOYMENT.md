# Vercel Deployment Guide

## Pre-Deployment Setup Complete ✓

Your project is now configured for Vercel deployment. Here's what was done:

### Files Created/Modified:
1. ✓ `vercel.json` - Vercel configuration with routing and security headers
2. ✓ `.env.example` - Template for environment variables
3. ✓ `.gitignore` - Updated to exclude sensitive files
4. ✓ `build.js` - Script to inject environment variables
5. ✓ `package.json` - Updated with build scripts
6. ✓ `firebase-config.js` - Now uses environment variables

---

## Deployment Steps:

### Option 1: Deploy via Vercel Dashboard (Recommended)

1. **Push your code to GitHub/GitLab/Bitbucket**
   ```bash
   git init
   git add .
   git commit -m "Prepare for Vercel deployment"
   git remote add origin <your-repo-url>
   git push -u origin main
   ```

2. **Go to Vercel Dashboard**
   - Visit https://vercel.com
   - Click "Add New Project"
   - Import your repository

3. **Configure Project Settings**
   - Framework Preset: **Other**
   - Root Directory: **.**
   - Build Command: `npm run build`
   - Output Directory: `public`
   - Install Command: `npm install`

4. **Add Environment Variables**
   Go to Project Settings → Environment Variables and add:
   ```
   VITE_FIREBASE_API_KEY = AIzaSyDdvvcyUfcTrKBf5cO5zd_g8PObmuuqEDI
   VITE_FIREBASE_AUTH_DOMAIN = id-appointment-system-56357.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID = id-appointment-system-56357
   VITE_FIREBASE_STORAGE_BUCKET = id-appointment-system-56357.firebasestorage.app
   VITE_FIREBASE_MESSAGING_SENDER_ID = 816003722176
   VITE_FIREBASE_APP_ID = 1:816003722176:web:f63377264eab664cb3b625
   VITE_FIREBASE_MEASUREMENT_ID = G-Z6S3R3717K
   ```

5. **Deploy**
   - Click "Deploy"
   - Wait for deployment to complete

---

### Option 2: Deploy via Vercel CLI

1. **Install Vercel CLI**
   ```bash
   npm install -g vercel
   ```

2. **Login to Vercel**
   ```bash
   vercel login
   ```

3. **Deploy**
   ```bash
   vercel
   ```

4. **Add environment variables** (one-time setup)
   ```bash
   vercel env add VITE_FIREBASE_API_KEY
   vercel env add VITE_FIREBASE_AUTH_DOMAIN
   vercel env add VITE_FIREBASE_PROJECT_ID
   vercel env add VITE_FIREBASE_STORAGE_BUCKET
   vercel env add VITE_FIREBASE_MESSAGING_SENDER_ID
   vercel env add VITE_FIREBASE_APP_ID
   vercel env add VITE_FIREBASE_MEASUREMENT_ID
   ```

5. **Redeploy with environment variables**
   ```bash
   vercel --prod
   ```

---

## Post-Deployment: Firebase Console Setup

### 1. Add Vercel Domain to Firebase
   - Go to [Firebase Console](https://console.firebase.google.com)
   - Select your project: `id-appointment-system-56357`
   - Navigate to **Authentication → Settings → Authorized Domains**
   - Click "Add domain"
   - Add your Vercel domain(s):
     - `your-project.vercel.app`
     - `www.your-project.vercel.app` (if using custom domain)
     - Any custom domains you've configured

### 2. Update CORS Settings (if needed)
   - Go to **Storage → Rules**
   - Ensure your storage rules allow requests from your Vercel domain

### 3. Test Your Deployment
   - Visit your Vercel URL
   - Test user registration/login
   - Test file uploads
   - Check browser console for any errors

---

## Important HTML File Update Needed

**ACTION REQUIRED:** You need to add the env.js script to your HTML files BEFORE firebase-config.js:

Add this line to all HTML files (index.html, login.html, register.html, etc.):
```html
<!-- Load environment variables FIRST -->
<script src="/JS/env.js"></script>
<!-- Then load Firebase config -->
<script src="/JS/firebase-config.js"></script>
```

---

## Local Development

To run locally with environment variables:

1. Create a `.env` file (copy from .env.example):
   ```bash
   cp .env.example .env
   ```

2. Fill in your Firebase credentials in `.env`

3. Run the build and dev server:
   ```bash
   npm install
   npm run dev
   ```

---

## Troubleshooting

### Issue: Firebase not connecting
- Check that all environment variables are set in Vercel
- Verify domain is authorized in Firebase Console

### Issue: 404 errors on page refresh
- Vercel.json routing should handle this
- Check that vercel.json is in the root directory

### Issue: CORS errors
- Add Vercel domain to Firebase authorized domains
- Check Firebase Storage CORS settings

---

## Need Help?
- Vercel Docs: https://vercel.com/docs
- Firebase Docs: https://firebase.google.com/docs
