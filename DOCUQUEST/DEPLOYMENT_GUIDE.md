# Vercel Deployment Guide for DOCUQUEST

## Overview
This guide will help you deploy your vanilla HTML/CSS/JS project to Vercel using GitHub.

---

## Step 1: Prepare Your Repository

### 1.1 Initialize Git (if not already done)
```bash
cd DOCUQUEST
git init
git add .
git commit -m "Initial commit"
```

### 1.2 Create GitHub Repository
1. Go to [GitHub](https://github.com) and create a new repository
2. Name it (e.g., `docuquest`)
3. **DO NOT** initialize with README, .gitignore, or license (you already have files)

### 1.3 Connect and Push to GitHub
```bash
git remote add origin https://github.com/YOUR_USERNAME/docuquest.git
git branch -M main
git push -u origin main
```

---

## Step 2: Deploy to Vercel

### 2.1 Sign Up / Login to Vercel
1. Go to [vercel.com](https://vercel.com)
2. Sign up or log in with your GitHub account

### 2.2 Import Your Project
1. Click **"Add New..."** → **"Project"**
2. Select your GitHub repository (`docuquest`)
3. Vercel will auto-detect your project settings

### 2.3 Configure Project Settings
- **Framework Preset**: Other (or leave blank for static)
- **Root Directory**: `DOCUQUEST` (if your files are in a subfolder)
- **Build Command**: Leave empty (no build needed for vanilla HTML)
- **Output Directory**: Leave empty (or set to `DOCUQUEST` if needed)
- **Install Command**: Leave empty

### 2.4 Deploy
1. Click **"Deploy"**
2. Wait for deployment to complete (usually 1-2 minutes)
3. Your site will be live at: `https://your-project-name.vercel.app`

---

## Step 3: Important Notes

### File Names with Spaces
Your project has files with spaces in names (e.g., `about us.html`, `4P_s Validation.html`). These work on Vercel, but:

**Best Practice**: Consider renaming to use hyphens or underscores:
- `about us.html` → `about-us.html`
- `4P_s Validation.html` → `4ps-validation.html`

If you rename files, update all links in your HTML files.

### Root Directory Issue
If your HTML files are in the `DOCUQUEST` subfolder:
- In Vercel project settings, set **Root Directory** to `DOCUQUEST`
- OR move all files to the repository root

---

## Step 4: Automatic Deployments

Once connected:
- **Every push to `main` branch** = Automatic production deployment
- **Every push to other branches** = Automatic preview deployment
- You'll get a unique URL for each deployment

---

## Step 5: Custom Domain (Optional)

1. Go to your project settings in Vercel
2. Click **"Domains"**
3. Add your custom domain
4. Follow DNS configuration instructions

---

## Troubleshooting

### Issue: 404 Errors on Routes
**Solution**: The `vercel.json` file I created handles routing. If you still get 404s:
- Check that `vercel.json` is in the correct location
- Ensure file paths in your HTML use relative paths (e.g., `./about us.html`)

### Issue: Assets Not Loading
**Solution**: 
- Ensure asset paths are relative (e.g., `assets/LOGO.PNG` not `/assets/LOGO.PNG`)
- Check that the `assets` folder is included in your repository

### Issue: Build Fails
**Solution**:
- Make sure **Build Command** is empty in Vercel settings
- Set **Output Directory** to empty or your root folder
- Check Vercel build logs for specific errors

---

## What Changed in Your Project

1. **`vercel.json`**: Configuration file for Vercel routing and headers
2. **`.gitignore`**: Excludes unnecessary files from Git
3. **This guide**: Step-by-step deployment instructions

---

## Next Steps

1. Push your code to GitHub
2. Connect to Vercel
3. Deploy!
4. Share your live URL

Your site will be live and automatically update on every Git push! 🚀
