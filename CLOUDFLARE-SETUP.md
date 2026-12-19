# Cloudflare Pages Deployment

## Prerequisites

- Google Cloud project with Route Optimization API enabled
- Cloudflare account
- Service account credentials (from `./setup-local-dev.sh`)

## Step 1: Get Service Account Credentials

If you haven't already, run the setup script locally:

```bash
./setup-local-dev.sh
```

This creates a `.dev.vars` file with your credentials. You'll need these values for Cloudflare.

## Step 2: Deploy to Cloudflare

### Option A: Using Wrangler CLI (Recommended)

```bash
# Install Wrangler
npm install -g wrangler

# Login
wrangler login

# Build and deploy (first time)
# Run from the repository root so Wrangler can upload functions/.
# This Pages project's production branch is "production", not the Git branch "main".
npm run build
wrangler pages deploy dist --project-name=route-optimization-poc-479816 --branch=production

# Set environment variables (paste values from .dev.vars)
wrangler pages secret put GOOGLE_CLOUD_PROJECT_ID
wrangler pages secret put GOOGLE_SERVICE_ACCOUNT_EMAIL
wrangler pages secret put GOOGLE_PRIVATE_KEY

# Redeploy to activate the secrets
npm run build
wrangler pages deploy dist --project-name=route-optimization-poc-479816 --branch=production
```

**Important:** Environment variables/secrets only apply to new deployments. After setting them, you must redeploy.

A production deploy prints `Compiled Worker successfully` and `Uploading Functions bundle`. If Wrangler also prints a `Deployment alias URL`, the upload went to Preview.

### Option B: Using Cloudflare Dashboard

Dashboard Direct Upload does not compile the `functions/` directory, so `/api/optimize` will not work. Use Wrangler instead.

This project is already a Direct Upload project and cannot be switched to Git integration.

## Step 3: Test

Visit your site at `https://route-optimization-poc-479816.pages.dev`

1. Enter a Google Maps API key
2. Add vehicles and stops
3. Click "Optimize Routes"
4. Should work! ✅

## Troubleshooting

**"Server configuration error"**
- Check environment variables are set in Cloudflare dashboard
- Verify values match your `.dev.vars` file

**"Authentication failed"** or **"Permission denied"**
- Ensure service account has `roles/routeoptimization.editor` role:
  ```bash
  gcloud projects add-iam-policy-binding YOUR_PROJECT_ID \
    --member="serviceAccount:YOUR_SA_EMAIL" \
    --role="roles/routeoptimization.editor"
  ```
- Verify `GOOGLE_PRIVATE_KEY` is base64 encoded

**Function timeout**
- Reduce number of delivery stops
- Upgrade to Cloudflare Pages Pro for longer timeout

**Optimize Routes returns 405**
- Confirm the production deployment Functions tab is not empty
- Redeploy from the repository root with `wrangler pages deploy dist --project-name=route-optimization-poc-479816 --branch=production`

**Deploy is labeled Preview**
- This project's Cloudflare production branch is `production`
- Redeploy with `--branch=production`

## Environment Variables Reference

Get these from your `.dev.vars` file:

```bash
# View your .dev.vars (don't commit this file!)
cat .dev.vars
```

Copy the three values to Cloudflare dashboard.

## Cost Estimates

- **Cloudflare Pages:** Free (500 builds/month, unlimited requests)
- **Route Optimization API:** ~$0.005 per optimization
- **User's Maps API:** ~$0.005 per geocode (cached)

For 1,000 optimizations/month: ~$5-10

## Security

- Never commit `.dev.vars` or `service-account-key.json`
- Rotate service account keys regularly
- Set up billing alerts in Google Cloud
- Monitor usage in Cloudflare Analytics
