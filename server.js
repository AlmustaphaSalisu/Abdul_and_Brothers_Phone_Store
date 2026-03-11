const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Serve static files from public directory
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// API routes for data operations (optional, can use LocalStorage directly)
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Abdul And Brothers POS API' });
});

// Serve index.html for all non-API routes (SPA-like behavior)
app.get('*', (req, res, next) => {
  // Skip API routes
  if (req.path.startsWith('/api/')) {
    return next();
  }
  // Serve index.html for all other routes
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`🚀 Abdul And Brothers POS Server running on http://localhost:${PORT}`);
});

