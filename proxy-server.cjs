/**
 * Simple CORS proxy for local development with Google APIs
 * This allows using bearer tokens from the browser by proxying requests
 * 
 * Usage:
 * 1. Run: node proxy-server.js
 * 2. Update your app to use http://localhost:3001 instead of Google APIs directly
 */

const http = require('http');
const https = require('https');
const url = require('url');

const PORT = 3001;

const server = http.createServer((req, res) => {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // Only handle POST requests
  if (req.method !== 'POST') {
    res.writeHead(405, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  // Parse the target URL from query parameter
  const parsedUrl = url.parse(req.url, true);
  const targetUrl = parsedUrl.query.target;

  if (!targetUrl) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Missing target URL parameter' }));
    return;
  }

  console.log(`Proxying request to: ${targetUrl}`);

  // Collect request body
  let body = '';
  req.on('data', chunk => {
    body += chunk.toString();
  });

  req.on('end', () => {
    // Parse target URL
    const target = url.parse(targetUrl);
    
    // Prepare headers
    const headers = {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(body),
    };

    // Forward Authorization header if present
    if (req.headers.authorization) {
      headers['Authorization'] = req.headers.authorization;
    }

    // Make request to Google API
    const options = {
      hostname: target.hostname,
      port: 443,
      path: target.path,
      method: 'POST',
      headers: headers,
    };

    const proxyReq = https.request(options, (proxyRes) => {
      console.log(`Response status: ${proxyRes.statusCode}`);

      // Forward response headers
      res.writeHead(proxyRes.statusCode, {
        'Content-Type': proxyRes.headers['content-type'] || 'application/json',
        'Access-Control-Allow-Origin': '*',
      });

      // Forward response body
      proxyRes.pipe(res);
    });

    proxyReq.on('error', (error) => {
      console.error('Proxy request error:', error);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Proxy request failed', details: error.message }));
    });

    // Send the body
    proxyReq.write(body);
    proxyReq.end();
  });
});

server.listen(PORT, () => {
  console.log(`\n🚀 CORS Proxy server running on http://localhost:${PORT}`);
  console.log(`\nUsage: Send POST requests to:`);
  console.log(`  http://localhost:${PORT}?target=<encoded-google-api-url>`);
  console.log(`\nExample:`);
  console.log(`  http://localhost:${PORT}?target=https%3A%2F%2Fcloudoptimization.googleapis.com%2Fv1%3AoptimizeTours`);
  console.log(`\nPress Ctrl+C to stop\n`);
});
