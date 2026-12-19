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

Delivery stops can be added manually or imported from a CSV file. An example file is included at `public/example-delivery-stops.csv`:

```csv
address,weight,duration
"59 Hamilton Terrace, London NW8 9UL",10,20
"76-114 Epsom Rd, London E6 3BU",20,15
```

After optimization, route details can be exported to CSV, including each vehicle's Google Maps link.

**What the setup script does:**
- Creates Google Cloud service account
- Generates credentials
- Creates `.dev.vars` file

## 2️⃣ Deploy to Cloudflare Pages

This Pages project is a Direct Upload project. Its Cloudflare production branch is `production`, which is a Pages setting rather than a Git branch. The Git branch is `main`.

Deploy from the repository root so Wrangler can find `functions/`. Pass `--branch=production` or the upload becomes a Preview and production stays unchanged.

```bash
# Install Wrangler
npm install -g wrangler

# Login to Cloudflare
wrangler login

# Build and deploy to production
npm run build
wrangler pages deploy dist --project-name=route-optimization-poc-479816 --branch=production

# Set environment variables (one-time, paste values from .dev.vars)
wrangler pages secret put GOOGLE_CLOUD_PROJECT_ID
wrangler pages secret put GOOGLE_SERVICE_ACCOUNT_EMAIL
wrangler pages secret put GOOGLE_PRIVATE_KEY

# Redeploy to activate the secrets
npm run build
wrangler pages deploy dist --project-name=route-optimization-poc-479816 --branch=production
```

A successful production deploy prints `Compiled Worker successfully` and `Uploading Functions bundle`, and it does not print a `Deployment alias URL`.

Your site will be live at `https://route-optimization-poc-479816.pages.dev`

**Important:** Secrets only apply to new deployments. After setting secrets, you must redeploy.

Dashboard drag-and-drop uploads of `dist` do not include Pages Functions. Use Wrangler for deploys that need `/api/optimize`.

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

**Optimize routes returns 405**
→ The production deployment is missing Pages Functions. Redeploy from the repository root with `--branch=production` and confirm the Functions tab is not empty.

**Deploy succeeded but the UI labels it Preview**
→ The upload used Git branch `main`. Redeploy with `--branch=production`.

## Files

- `setup-local-dev.sh` - Setup script for local development
- `functions/api/optimize.ts` - Cloudflare Function (OAuth + API calls)
- `src/utils/csv.ts` - Delivery stop CSV import and route details CSV export
- `public/example-delivery-stops.csv` - Example delivery stops CSV for import
- `.dev.vars` - Local environment variables (gitignored)

## License

MIT
