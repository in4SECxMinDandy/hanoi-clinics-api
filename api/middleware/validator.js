/**
 * Input validation middleware for clinics API
 */

const { ValidationError } = require('./errorHandler');

// Valid clinic types
const VALID_TYPES = [
  'da_khoa',
  'nha_khoa',
  'xet_nghiem',
  'benh_vien',
  'nha_thuoc',
  'phuc_hoi_chuc_nang',
  'mat',
  'tai_mui_hong',
  'da_lieu',
  'than kinh',
  'tam_than',
  'san_khoa',
  'ung_thu',
  'co_xuong_khop'
];

// Valid districts in Hanoi
const VALID_DISTRICTS = [
  'dong_da',
  'ba_dinh',
  'hoan_kiem',
  'hai_ba_trung',
  'thanh_xuan',
  'cau_giay',
  'tay_ho',
  'long_bien',
  'nam_tu_liem',
  'bac_tu_liem',
  'ha_dong',
  'hoang_mai',
  'dong_anh',
  'gia_lam',
  'soc_son',
  'son_tay',
  'thanh_tri',
  'me_linh',
  'chuong_my',
  'dan_phuong',
  'hoai_duc',
  'my_duc',
  'phu_xuyen',
  'phuc_tho',
  'quoc_oai',
  'thach_that',
  'thanh_oai',
  'thuong_tin',
  'ung_hoa',
  'unknown'
];

/**
 * Validate query parameters for clinic listing
 */
function validateClinicQuery(req, res, next) {
  const errors = [];
  const { district, type, q, lat, lng, radius } = req.query;

  // Validate district if provided
  if (district && !VALID_DISTRICTS.includes(district)) {
    errors.push({
      field: 'district',
      message: `Invalid district. Must be one of: ${VALID_DISTRICTS.join(', ')}`
    });
  }

  // Validate type if provided
  if (type && !VALID_TYPES.includes(type)) {
    errors.push({
      field: 'type',
      message: `Invalid type. Must be one of: ${VALID_TYPES.join(', ')}`
    });
  }

  // Validate search query length
  if (q && q.length > 200) {
    errors.push({
      field: 'q',
      message: 'Search query too long (max 200 characters)'
    });
  }

  // Validate geolocation params if provided
  if (lat !== undefined) {
    const latNum = parseFloat(lat);
    if (isNaN(latNum) || latNum < -90 || latNum > 90) {
      errors.push({
        field: 'lat',
        message: 'Latitude must be between -90 and 90'
      });
    }
  }

  if (lng !== undefined) {
    const lngNum = parseFloat(lng);
    if (isNaN(lngNum) || lngNum < -180 || lngNum > 180) {
      errors.push({
        field: 'lng',
        message: 'Longitude must be between -180 and 180'
      });
    }
  }

  if ((lat !== undefined) !== (lng !== undefined)) {
    errors.push({
      field: 'coordinates',
      message: 'Both lat and lng must be provided together'
    });
  }

  if (radius !== undefined) {
    const radiusNum = parseFloat(radius);
    if (isNaN(radiusNum) || radiusNum <= 0 || radiusNum > 50) {
      errors.push({
        field: 'radius',
        message: 'Radius must be between 0 and 50 km'
      });
    }
  }

  if (errors.length > 0) {
    throw new ValidationError('Invalid query parameters', errors);
  }

  next();
}

/**
 * Validate clinic ID parameter
 */
function validateClinicId(req, res, next) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id < 1) {
    throw new ValidationError('Invalid clinic ID. Must be a positive integer');
  }
  req.clinicId = id;
  next();
}

/**
 * Validate clinic data for contribution
 */
function validateClinicData(req, res, next) {
  const errors = [];
  const { name, address, district, type, coordinates } = req.body;

  // Required fields
  if (!name || typeof name !== 'string' || name.trim().length < 3) {
    errors.push({
      field: 'name',
      message: 'Name is required and must be at least 3 characters'
    });
  }

  if (!address || typeof address !== 'string' || address.trim().length < 5) {
    errors.push({
      field: 'address',
      message: 'Address is required and must be at least 5 characters'
    });
  }

  // Optional but validated fields
  if (district && !VALID_DISTRICTS.includes(district)) {
    errors.push({
      field: 'district',
      message: `Invalid district. Must be one of: ${VALID_DISTRICTS.join(', ')}`
    });
  }

  if (type && !VALID_TYPES.includes(type)) {
    errors.push({
      field: 'type',
      message: `Invalid type. Must be one of: ${VALID_TYPES.join(', ')}`
    });
  }

  // Validate phone if provided
  if (req.body.phone) {
    const phoneRegex = /^[\d\s\-\+\(\)]{7,20}$/;
    if (!phoneRegex.test(req.body.phone)) {
      errors.push({
        field: 'phone',
        message: 'Invalid phone number format'
      });
    }
  }

  // Validate coordinates if provided
  if (coordinates) {
    if (typeof coordinates.lat !== 'number' || 
        coordinates.lat < -90 || 
        coordinates.lat > 90) {
      errors.push({
        field: 'coordinates.lat',
        message: 'Latitude must be between -90 and 90'
      });
    }
    if (typeof coordinates.lng !== 'number' || 
        coordinates.lng < -180 || 
        coordinates.lng > 180) {
      errors.push({
        field: 'coordinates.lng',
        message: 'Longitude must be between -180 and 180'
      });
    }
  }

  if (errors.length > 0) {
    throw new ValidationError('Invalid clinic data', errors);
  }

  next();
}

/**
 * Get valid types list
 */
function getValidTypes() {
  return [...VALID_TYPES];
}

/**
 * Get valid districts list
 */
function getValidDistricts() {
  return [...VALID_DISTRICTS];
}

module.exports = {
  validateClinicQuery,
  validateClinicId,
  validateClinicData,
  getValidTypes,
  getValidDistricts,
  VALID_TYPES,
  VALID_DISTRICTS
};
