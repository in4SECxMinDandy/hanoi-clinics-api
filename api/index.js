/**
 * Hanoi Clinics API - Main Entry Point
 */

const express = require('express');
const cors = require('cors');

const clinicsRouter = require('./routes/clinics');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Trust proxy for rate limiting behind Vercel
app.set('trust proxy', 1);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0'
  });
});

// API Routes
app.use('/api/clinics', clinicsRouter);

// District list endpoint (convenience)
const clinics = require('../data/clinics.json');
app.get('/api/districts', (req, res) => {
  const districts = [...new Set(clinics.map(c => c.district))].sort();
  
  // Also return count per district
  const districtCounts = {};
  clinics.forEach(clinic => {
    districtCounts[clinic.district] = (districtCounts[clinic.district] || 0) + 1;
  });

  res.json({
    success: true,
    total: districts.length,
    data: districts.map(d => ({
      id: d,
      count: districtCounts[d]
    }))
  });
});

// 404 handler for unknown routes
app.use(notFoundHandler);

// Error handler (must be last)
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

// Only start server if not in serverless environment
if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, () => {
    console.log(`🏥 Hanoi Clinics API running on port ${PORT}`);
    console.log(`📍 Health check: http://localhost:${PORT}/api/health`);
    console.log(`📋 Total clinics: ${clinics.length}`);
  });
}

module.exports = app;
