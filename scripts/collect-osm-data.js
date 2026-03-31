/**
 * OSM Data Collector for Hanoi Clinics
 * Fetches healthcare facilities from OpenStreetMap Overpass API
 */

const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');

// Hanoi bounding box
const HANOI_BOUNDS = {
  south: 20.75,
  north: 21.15,
  west: 105.30,
  east: 105.95
};

// OSM amenity types for healthcare
const HEALTHCARE_TYPES = [
  'clinic',
  'doctors',
  'hospital',
  'pharmacy',
  'dentist',
  'laboratory'
];

// Map OSM types to our API types
const TYPE_MAPPING = {
  'clinic': 'da_khoa',
  'doctors': 'da_khoa',
  'hospital': 'benh_vien',
  'pharmacy': 'nha_thuoc',
  'dentist': 'nha_khoa',
  'laboratory': 'xet_nghiem'
};

// Map OSM tags to district names
const DISTRICT_MAPPING = {
  'Đống Đa': 'dong_da',
  'Ba Đình': 'ba_dinh',
  'Hoàn Kiếm': 'hoan_kiem',
  'Hai Bà Trưng': 'hai_ba_trung',
  'Thanh Xuân': 'thanh_xuan',
  'Cầu Giấy': 'cau_giay',
  'Tây Hồ': 'tay_ho',
  'Long Biên': 'long_bien',
  'Nam Từ Liêm': 'nam_tu_liem',
  'Bắc Từ Liêm': 'bac_tu_liem',
  'Hà Đông': 'ha_dong',
  'Hoàng Mai': 'hoang_mai',
  'Đông Anh': 'dong_anh',
  'Gia Lâm': 'gia_lam',
  'Sóc Sơn': 'soc_son',
  'Sơn Tây': 'son_tay',
  'Thanh Trì': 'thanh_tri',
  'Mê Linh': 'me_linh',
  'Chương Mỹ': 'chuong_my',
  'Đan Phượng': 'dan_phuong',
  'Hoài Đức': 'hoai_duc',
  'Mỹ Đức': 'my_duc',
  'Phú Xuyên': 'phu_xuyen',
  'Phúc Thọ': 'phuc_tho',
  'Quốc Oai': 'quoc_oai',
  'Thạch Thất': 'thach_that',
  'Thanh Oai': 'thanh_oai',
  'Thường Tín': 'thuong_tin',
  'Ứng Hòa': 'ung_hoa'
};

// Overpass API endpoints (mirrors)
const OVERPASS_ENDPOINTS = [
  { host: 'overpass-api.de', port: 443, protocol: 'https' },
  { host: 'overpass.kumi.systems', port: 443, protocol: 'https' },
  { host: 'maps.mail.ru', port: 443, protocol: 'https' }
];

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 5000;

/**
 * Sleep utility
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Make HTTP/HTTPS request with retry logic
 */
async function fetchWithRetry(query, endpointIndex = 0) {
  if (endpointIndex >= OVERPASS_ENDPOINTS.length) {
    throw new Error('All Overpass API endpoints failed');
  }

  const endpoint = OVERPASS_ENDPOINTS[endpointIndex];
  const data = JSON.stringify({ data: query });

  return new Promise((resolve, reject) => {
    const options = {
      hostname: endpoint.host,
      port: endpoint.port,
      path: '/api/interpreter',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data),
        'User-Agent': 'Hanoi-Clinics-API/1.0 (contact@hanoi-clinics-api.dev)'
      },
      timeout: 120000
    };

    const protocol = endpoint.protocol === 'https' ? https : http;
    const req = protocol.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        // Check for rate limiting or errors
        if (res.statusCode === 429) {
          reject(new Error('Rate limited by Overpass API'));
          return;
        }
        if (res.statusCode >= 500) {
          reject(new Error(`Overpass API server error: ${res.statusCode}`));
          return;
        }

        // Try to parse JSON
        try {
          const result = JSON.parse(body);
          // Check if Overpass returned an error
          if (result.remark || result.error) {
            reject(new Error(result.remark || result.error));
            return;
          }
          resolve(result);
        } catch (e) {
          // Log the raw response for debugging
          console.log(`Raw response (${body.length} chars): ${body.substring(0, 200)}...`);
          reject(new Error(`Invalid JSON response from ${endpoint.host}`));
        }
      });
    });

    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });

    req.write(data);
    req.end();
  });
}

/**
 * Fetch with automatic retry and endpoint fallback
 */
async function fetchOverpass(query) {
  let lastError;

  for (let retry = 0; retry <= MAX_RETRIES; retry++) {
    for (let i = 0; i < OVERPASS_ENDPOINTS.length; i++) {
      try {
        console.log(`  Trying ${OVERPASS_ENDPOINTS[i].host}...`);
        return await fetchWithRetry(query, i);
      } catch (error) {
        lastError = error;
        console.log(`  Failed: ${error.message}`);
        if (retry < MAX_RETRIES) {
          console.log(`  Retrying in ${RETRY_DELAY_MS / 1000}s...`);
          await sleep(RETRY_DELAY_MS);
        }
      }
    }
  }

  throw lastError;
}

/**
 * Build Overpass QL query for healthcare facilities
 */
function buildOverpassQuery() {
  const amenityConditions = HEALTHCARE_TYPES.map(t => `"amenity"="${t}"`).join(' OR ');

  return `
[out:json][timeout:300][maxsize:1073741824];
(
  node[${amenityConditions}](${HANOI_BOUNDS.south},${HANOI_BOUNDS.west},${HANOI_BOUNDS.north},${HANOI_BOUNDS.east});
  way[${amenityConditions}](${HANOI_BOUNDS.south},${HANOI_BOUNDS.west},${HANOI_BOUNDS.north},${HANOI_BOUNDS.east});
);
out center;
  `.trim();
}

/**
 * Convert OSM element to clinic format
 */
function convertOsmToClinic(element, existingIds) {
  const tags = element.tags || {};

  // Generate a stable ID from OSM ID
  const osmId = `${element.type}_${element.id}`;
  if (existingIds.has(osmId)) {
    return null;
  }

  // Extract name
  const name = tags.name || tags['name:vi'] || tags['name:en'] || 'Unknown Clinic';

  // Extract address components
  const addressParts = [];
  if (tags['addr:housenumber']) addressParts.push(tags['addr:housenumber']);
  if (tags['addr:street']) addressParts.push(tags['addr:street']);
  if (tags['addr:city'] || tags['addr:town'] || tags['addr:village']) {
    addressParts.push(', Hà Nội');
  }
  const address = addressParts.length > 0 ? addressParts.join(' ') : 'Hà Nội';

  // Determine district from tags
  let district = 'unknown';
  const districtTag = tags['addr:district'] || tags['addr:ward'];
  if (districtTag) {
    const normalized = districtTag.trim();
    district = DISTRICT_MAPPING[normalized] || district.toLowerCase().replace(/\s+/g, '_');
  }

  // Map amenity type
  const amenityType = tags.amenity || 'clinic';
  const type = TYPE_MAPPING[amenityType] || 'da_khoa';

  // Get coordinates
  let lat, lng;
  if (element.lat !== undefined) {
    lat = element.lat;
    lng = element.lon;
  } else if (element.center) {
    lat = element.center.lat;
    lng = element.center.lon;
  }

  if (!lat || !lng) {
    return null;
  }

  return {
    id: null,
    name,
    address,
    district,
    phone: tags.phone || tags['contact:phone'] || null,
    type,
    coordinates: { lat, lng },
    data_source: 'osm',
    osm_id: osmId,
    last_updated: new Date().toISOString()
  };
}

/**
 * Load existing clinics to avoid duplicates
 */
function loadExistingClinics() {
  const dataPath = path.join(__dirname, '..', 'data', 'clinics.json');
  if (fs.existsSync(dataPath)) {
    return JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  }
  return [];
}

/**
 * Merge OSM data with existing data
 */
function mergeData(existingClinics, osmClinics) {
  const merged = [...existingClinics];
  const existingOsmIds = new Set(
    existingClinics.filter(c => c.osm_id).map(c => c.osm_id)
  );

  // Find the highest existing ID
  const maxId = existingClinics.reduce((max, c) => Math.max(max, c.id || 0), 0);
  let nextId = maxId + 1;

  for (const clinic of osmClinics) {
    if (clinic && !existingOsmIds.has(clinic.osm_id)) {
      clinic.id = nextId++;
      merged.push(clinic);
    }
  }

  return merged;
}

/**
 * Main collection function
 */
async function collectOsmData() {
  console.log('Starting OSM data collection for Hanoi clinics...\n');
  console.log(`Bounding box: ${HANOI_BOUNDS.south},${HANOI_BOUNDS.west} to ${HANOI_BOUNDS.north},${HANOI_BOUNDS.east}\n`);

  try {
    // Load existing data
    const existingClinics = loadExistingClinics();
    console.log(`Loaded ${existingClinics.length} existing clinics\n`);

    // Build and execute query
    const query = buildOverpassQuery();
    console.log('Querying Overpass API (this may take a while)...\n');
    const response = await fetchOverpass(query);

    if (response.elements) {
      console.log(`\nReceived ${response.elements.length} elements from OSM`);

      // Convert all elements
      const osmClinics = response.elements
        .map(el => convertOsmToClinic(el, new Set()))
        .filter(c => c !== null);

      console.log(`Converted ${osmClinics.length} valid clinics`);

      // Merge with existing data
      const mergedData = mergeData(existingClinics, osmClinics);
      console.log(`Merged data: ${mergedData.length} total clinics\n`);

      // Save to file
      const outputPath = path.join(__dirname, '..', 'data', 'clinics.json');
      fs.writeFileSync(outputPath, JSON.stringify(mergedData, null, 2), 'utf8');
      console.log(`Data saved to ${outputPath}`);

      // Summary by type
      console.log('\n--- Summary by Type ---');
      const typeCounts = {};
      osmClinics.forEach(c => {
        typeCounts[c.type] = (typeCounts[c.type] || 0) + 1;
      });
      Object.entries(typeCounts).forEach(([type, count]) => {
        console.log(`  ${type}: ${count}`);
      });

      console.log('\n--- Summary by District ---');
      const districtCounts = {};
      osmClinics.forEach(c => {
        districtCounts[c.district] = (districtCounts[c.district] || 0) + 1;
      });
      Object.entries(districtCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .forEach(([district, count]) => {
          console.log(`  ${district}: ${count}`);
        });

      console.log(`\nNew clinics added: ${mergedData.length - existingClinics.length}`);
      console.log(`Total clinics in database: ${mergedData.length}`);
      console.log('Data sources: OSM (OpenStreetMap)');

      return mergedData;
    } else {
      console.log('No elements returned from Overpass API');
      return existingClinics;
    }
  } catch (error) {
    console.error('\nError collecting OSM data:', error.message);
    console.error('\nThe Overpass API may be rate-limited or unavailable.');
    console.error('Try again later or check your internet connection.');
    throw error;
  }
}

// Run if called directly
if (require.main === module) {
  collectOsmData()
    .then(data => {
      console.log(`\nCollection complete. Total clinics: ${data.length}`);
      process.exit(0);
    })
    .catch(err => {
      console.error('\nFatal error:', err.message);
      process.exit(1);
    });
}

module.exports = { collectOsmData, buildOverpassQuery, convertOsmToClinic };
