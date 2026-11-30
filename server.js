import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';

// Resolve a request path inside the project root, or null if it escapes it.
function inRoot(...parts) {
  const full = path.resolve(__dirname, ...parts);
  return full === __dirname || full.startsWith(__dirname + path.sep) ? full : null;
}
const isFile = p => p && fs.existsSync(p) && fs.statSync(p).isFile();

// Helper to serve HTML with nav-node.js injected
function sendHtmlWithNav(filePath, res) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    if (!content.includes('nav-node.js')) {
      const scriptTag = '<script src="/nav-node.js" defer></script>';
      if (content.includes('</body>')) {
        content = content.replace('</body>', `${scriptTag}\n</body>`);
      } else {
        content += `\n${scriptTag}`;
      }
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(content);
  } catch (err) {
    console.error('Error serving HTML:', err);
    res.status(500).send('Internal Server Error');
  }
}

// Rewrite rules matching vercel.json
app.get(['/', '/tools', '/tools/'], (req, res) => {
  sendHtmlWithNav(path.join(__dirname, 'tools', 'index.html'), res);
});

app.get(['/components', '/components/'], (req, res) => {
  sendHtmlWithNav(path.join(__dirname, 'components', 'index.html'), res);
});

// Intercept any direct HTML file requests
app.use((req, res, next) => {
  if (req.method === 'GET') {
    let rawPath;
    try { rawPath = decodeURIComponent(req.path); } catch { return next(); }
    const rel = '.' + rawPath;
    if (rawPath.endsWith('.html')) {
      const fullPath = inRoot(rel);
      if (isFile(fullPath)) return sendHtmlWithNav(fullPath, res);
    }
    // Check if directory with index.html
    const dirIndexPath = inRoot(rel, 'index.html');
    if (isFile(dirIndexPath)) return sendHtmlWithNav(dirIndexPath, res);
    // Check if clean URL without .html extension matches an HTML file
    const cleanHtmlPath = inRoot(`${rel}.html`);
    if (isFile(cleanHtmlPath)) return sendHtmlWithNav(cleanHtmlPath, res);
  }
  next();
});

// Serve static assets from project root
app.use(express.static(__dirname));

// Fallback for not-found routes: do not return HTML for static assets
app.use((req, res) => {
  if (path.extname(req.path)) {
    return res.status(404).type('text/plain').send('404 Not Found');
  }
  sendHtmlWithNav(path.join(__dirname, 'tools', 'index.html'), res);
});

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
