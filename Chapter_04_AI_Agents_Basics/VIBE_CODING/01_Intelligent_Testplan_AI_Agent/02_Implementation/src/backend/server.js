const path = require('path');
const express = require('express');
const app = require('../../api/index');

const PORT = process.env.PORT || 3000;
const frontendDir = path.resolve(__dirname, '../frontend');

// Serve static frontend files
app.use(express.static(frontendDir));

// Fallback to index.html for SPA routing
app.get('*', (req, res) => {
  res.sendFile(path.join(frontendDir, 'index.html'));
});

// Start local server if directly invoked
if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`====================================================`);
    console.log(` Intelligent Test Plan AI Agent`);
    console.log(` Server running on http://localhost:${PORT}`);
    console.log(`====================================================`);
  });
}

module.exports = app;
