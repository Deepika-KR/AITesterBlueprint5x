const path = require('path');
const express = require('express');
const app = require('./api/index');

const PORT = process.env.PORT || 3003;
const publicDir = path.resolve(__dirname, 'public');

// Serve static frontend files
app.use(express.static(publicDir));

// Fallback to index.html for SPA routing
app.get('*', (req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

// Start local server if directly invoked
if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`====================================================`);
    console.log(` RICE-POT Framework Test Case Generator AI Agent`);
    console.log(` Running on: http://localhost:${PORT}`);
    console.log(`====================================================`);
  });
}

module.exports = app;
