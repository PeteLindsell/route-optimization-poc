#!/bin/bash

# Deployment script for Cloudflare Pages
# Usage: ./deploy.sh [project-name]
#
# Run from the repository root so Wrangler uploads functions/.
# This Pages project's production branch is "production", not the Git branch "main".

set -e

PROJECT_NAME=${1:-route-optimization-poc-479816}
PRODUCTION_BRANCH=production

echo "🚀 Deploying Route Optimizer to Cloudflare Pages"
echo "================================================"
echo ""

# Check if wrangler is installed
if ! command -v wrangler &> /dev/null; then
    echo "❌ Wrangler CLI not found. Installing..."
    npm install -g wrangler
fi

# Check if logged in
echo "📝 Checking Cloudflare authentication..."
if ! wrangler whoami &> /dev/null; then
    echo "🔐 Please login to Cloudflare..."
    wrangler login
fi

# Build the project
echo ""
echo "🔨 Building project..."
npm run build

# Check if build was successful
if [ ! -d "dist" ]; then
    echo "❌ Build failed - dist directory not found"
    exit 1
fi

echo "✅ Build successful"
echo ""

# Deploy
echo "🚀 Deploying to Cloudflare Pages..."
wrangler pages deploy dist --project-name="$PROJECT_NAME" --branch="$PRODUCTION_BRANCH"

echo ""
echo "✅ Deployment complete!"
echo ""
echo "📋 Next steps:"
echo "1. Go to Cloudflare Pages dashboard"
echo "2. Navigate to Settings → Environment Variables"
echo "3. Add the following variables:"
echo "   - VITE_GOOGLE_CLOUD_PROJECT_ID"
echo "   - VITE_GOOGLE_MAPS_API_KEY"
echo "4. Redeploy if this is your first deployment"
echo ""
echo "A production deploy should print:"
echo "   Compiled Worker successfully"
echo "   Uploading Functions bundle"
echo "If you also see a Deployment alias URL, the upload went to Preview."
echo ""
echo "🌐 Your site will be available at:"
echo "   https://$PROJECT_NAME.pages.dev"
