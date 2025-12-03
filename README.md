# Route Optimization POC

Optimize delivery routes using Google's Route Optimization API.

## 1️⃣ Local Development (Full Functionality)

```bash
# Install dependencies
npm install

# Setup Google Cloud credentials (one-time)
./setup-local-dev.sh

# Run with full route optimization
npm run dev:full
```

Open `http://localhost:8788` and enter your Google Maps API key in the UI.

**What the setup script does:**
- Creates Google Cloud service account
- Generates credentials
- Creates `.dev.vars` file

## 2️⃣ Deploy to Cloudflare Pages

```bash
# Install Wrangler
npm install -g wrangler

# Login to Cloudflare
wrangler login

# Build and deploy
npm run build
wrangler pages deploy dist --project-name=route-optimization-poc-479816

# Set environment variables (one-time, paste values from .dev.vars)
wrangler pages secret put GOOGLE_CLOUD_PROJECT_ID
wrangler pages secret put GOOGLE_SERVICE_ACCOUNT_EMAIL
wrangler pages secret put GOOGLE_PRIVATE_KEY

# Redeploy to activate the secrets
npm run build
wrangler pages deploy dist --project-name=route-optimization-poc-479816
```

Your site will be live at `https://route-optimization-poc-479816.pages.dev`

**Important:** Secrets only apply to new deployments. After setting secrets, you must redeploy.

## Getting a Google Maps API Key

Users need their own Google Maps API key:

1. Go to [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
2. Create API Key
3. Enable: Geocoding API + Maps JavaScript API
4. Enter key in the application UI

## Architecture

- **Frontend:** Users provide their Maps API key (controls their costs)
- **Backend:** Cloudflare Function generates OAuth tokens using your service account (controls your costs)

## Troubleshooting

**"Server configuration error"**
→ Run `./setup-local-dev.sh`

**"404 Not Found" when optimizing locally**
→ Use `npm run dev:full` not `npm run dev`

**Port 8788 in use**
→ `lsof -ti:8788 | xargs kill -9`

**Deployment: "Authentication failed"**
→ Verify environment variables in Cloudflare dashboard match your `.dev.vars` file

## Files

- `setup-local-dev.sh` - Setup script for local development
- `functions/api/optimize.ts` - Cloudflare Function (OAuth + API calls)
- `.dev.vars` - Local environment variables (gitignored)

## License

MIT
