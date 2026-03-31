/**
 * Clinics API Routes
 */

const express = require('express');
const router = express.Router();

const clinics = require('../../data/clinics.json');
const { NotFoundError } = require('../middleware/errorHandler');
const {
  validateClinicQuery,
  validateClinicId,
  validateClinicData,
  getValidTypes,
  getValidDistricts
} = require('../middleware/validator');
const { findNearbyClinics } = require('../utils/geo');

// GET /api/clinics - List all clinics with optional filters
router.get('/', validateClinicQuery, (req, res) => {
  let result = [...clinics];

  // Filter by district
  if (req.query.district) {
    result = result.filter(c => c.district === req.query.district);
  }

  // Filter by type
  if (req.query.type) {
    result = result.filter(c => c.type === req.query.type);
  }

  // Search by name or address
  if (req.query.q) {
    const keyword = req.query.q.toLowerCase();
    result = result.filter(c =>
      c.name.toLowerCase().includes(keyword) ||
      c.address.toLowerCase().includes(keyword)
    );
  }

  res.json({
    success: true,
    total: result.length,
    data: result
  });
});

// GET /api/clinics/nearby - Find nearby clinics
router.get('/nearby', validateClinicQuery, (req, res) => {
  const { lat, lng, radius = 5, district, type } = req.query;

  let result = [...clinics];

  // Apply non-geographic filters first
  if (district) {
    result = result.filter(c => c.district === district);
  }
  if (type) {
    result = result.filter(c => c.type === type);
  }

  // Find nearby clinics
  if (lat && lng) {
    const radiusKm = parseFloat(radius);
    const nearby = findNearbyClinics(
      result,
      parseFloat(lat),
      parseFloat(lng),
      radiusKm
    );

    res.json({
      success: true,
      total: nearby.length,
      center: {
        lat: parseFloat(lat),
        lng: parseFloat(lng)
      },
      radius_km: radiusKm,
      data: nearby
    });
  } else {
    // If no coordinates, just return filtered results
    res.json({
      success: true,
      total: result.length,
      data: result
    });
  }
});

// GET /api/clinics/types - Get all valid clinic types
router.get('/types', (req, res) => {
  const types = getValidTypes();
  
  // Also return count of each type from current data
  const typeCounts = {};
  clinics.forEach(clinic => {
    typeCounts[clinic.type] = (typeCounts[clinic.type] || 0) + 1;
  });

  res.json({
    success: true,
    total: types.length,
    data: types.map(type => ({
      id: type,
      count: typeCounts[type] || 0
    }))
  });
});

// GET /api/clinics/:id - Get a single clinic by ID
router.get('/:id', validateClinicId, (req, res) => {
  const clinic = clinics.find(c => c.id === req.clinicId);

  if (!clinic) {
    throw new NotFoundError('Clinic');
  }

  res.json({
    success: true,
    data: clinic
  });
});

// POST /api/clinics/validate - Validate clinic data for contribution
router.post('/validate', validateClinicData, (req, res) => {
  // If validation passes, return success
  res.json({
    success: true,
    message: 'Clinic data is valid',
    data: {
      valid: true,
      warnings: generateWarnings(req.body)
    }
  });
});

/**
 * Generate warnings for potentially problematic data
 */
function generateWarnings(data) {
  const warnings = [];

  if (!data.phone) {
    warnings.push('Phone number is not provided');
  }

  if (!data.coordinates) {
    warnings.push('Coordinates are not provided - clinic will not appear in nearby search');
  }

  if (!data.district || data.district === 'unknown') {
    warnings.push('District could not be determined');
  }

  return warnings;
}

module.exports = router;
