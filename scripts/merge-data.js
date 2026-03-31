/**
 * Merge script for clinic data from multiple sources
 * Combines data from "data moi/" folder with existing "data/" folder
 */

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_MOI_DIR = path.join(__dirname, '..', 'data moi');
const OUTPUT_FILE = path.join(DATA_DIR, 'clinics.json');

// District mapping from Vietnamese to slug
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
  'Ứng Hòa': 'ung_hoa',
  'Nam Từ Liêm': 'nam_tu_liem',
  'Bắc Từ Liêm': 'bac_tu_liem'
};

// Type mapping from Vietnamese to slug
const TYPE_MAPPING = {
  'Đa khoa': 'da_khoa',
  'Da khoa': 'da_khoa',
  'Nha khoa': 'nha_khoa',
  'Nha khoa': 'nha_khoa',
  'Bệnh viện': 'benh_vien',
  'Benh vien': 'benh_vien',
  'Nhà thuốc': 'nha_thuoc',
  'Nha thuoc': 'nha_thuoc',
  'Xét nghiệm': 'xet_nghiem',
  'Xet nghiem': 'xet_nghiem',
  'Phòng khám': 'da_khoa',
  'Trạm y tế': 'tram_y_te',
  'Tram y te': 'tram_y_te',
  'Chuyên khoa': 'chuyen_khoa',
  'Phụ khoa': 'phu_khoa',
  'Nhi': 'nhi',
  'Mắt': 'mat',
  'Da liễu': 'da_lieu',
  'Da lieu': 'da_lieu',
  'Tai mũi họng': 'tai_mui_hong',
  'Răng hàm mặt': 'nha_khoa',
  'Cơ xương khớp': 'co_xuong_khop',
  'Tim mạch': 'tim_mach',
  'Ung bướu': 'ung_buou',
  'Thần kinh': 'than_kinh',
  'Tâm thần': 'tam_than',
  'Sản phụ khoa': 'san_khoa',
  'Y học cổ truyền': 'yhct',
  'Phục hồi chức năng': 'phuc_hoi_chuc_nang',
  'Tiêm chủng': 'tiem_chung'
};

/**
 * Normalize district name to slug
 */
function normalizeDistrict(district) {
  if (!district) return 'unknown';
  
  // Remove "Phường" prefix
  let normalized = district.replace(/^Phường\s*/i, '');
  
  // Check mapping
  if (DISTRICT_MAPPING[normalized]) {
    return DISTRICT_MAPPING[normalized];
  }
  
  // Try with full district name
  for (const [key, value] of Object.entries(DISTRICT_MAPPING)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return value;
    }
  }
  
  // Default: convert to slug
  return normalized.toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '_');
}

/**
 * Normalize clinic type to slug
 */
function normalizeType(type) {
  if (!type) return 'da_khoa';
  
  const normalized = type.trim();
  return TYPE_MAPPING[normalized] || TYPE_MAPPING[normalized.toLowerCase()] || 'da_khoa';
}

/**
 * Convert external clinic format to internal format
 */
function convertClinic(external, source) {
  // Extract district from address or district field
  let district = external.district || '';
  if (!district || district === '') {
    // Try to extract from address
    const addr = external.address || '';
    for (const [key, value] of Object.entries(DISTRICT_MAPPING)) {
      if (addr.includes(key)) {
        district = key;
        break;
      }
    }
  }
  
  return {
    name: external.name || 'Unknown',
    address: external.address || 'Hà Nội',
    district: normalizeDistrict(district),
    phone: external.phone || null,
    type: normalizeType(external.type),
    coordinates: {
      lat: external.lat || external.latitude || null,
      lng: external.lon || external.long || null
    },
    data_source: source,
    osm_id: external.osm_id ? `osm_${external.osm_id}` : null,
    community_id: external.id || null,
    website: external.website || null,
    opening_hours: external.opening_hours || null,
    last_updated: external.last_updated || new Date().toISOString()
  };
}

/**
 * Calculate distance between two points (Haversine formula)
 */
function getDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

/**
 * Check if two clinics are duplicates based on name and location
 */
function isDuplicate(clinic1, clinic2, threshold = 0.1) {
  // Check name similarity
  const name1 = clinic1.name.toLowerCase().replace(/[^\w]/g, '');
  const name2 = clinic2.name.toLowerCase().replace(/[^\w]/g, '');
  
  if (name1 !== name2 && !name1.includes(name2) && !name2.includes(name1)) {
    return false;
  }
  
  // Check location proximity
  if (clinic1.coordinates.lat && clinic1.coordinates.lng &&
      clinic2.coordinates.lat && clinic2.coordinates.lng) {
    const distance = getDistance(
      clinic1.coordinates.lat, clinic1.coordinates.lng,
      clinic2.coordinates.lat, clinic2.coordinates.lng
    );
    return distance < threshold; // Within 100m
  }
  
  return true;
}

/**
 * Load existing clinics from main data folder
 */
function loadExistingClinics() {
  const filePath = path.join(DATA_DIR, 'clinics.json');
  if (fs.existsSync(filePath)) {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  }
  return [];
}

/**
 * Load clinics from data moi/clinics.json
 */
function loadDataMoiClinics() {
  const filePath = path.join(DATA_MOI_DIR, 'clinics.json');
  if (fs.existsSync(filePath)) {
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    // Handle both formats: array or { clinics: [] }
    if (Array.isArray(data)) return data;
    if (data.clinics) return data.clinics;
  }
  return [];
}

/**
 * Load additional clinics from data moi/additional_clinics.json
 */
function loadAdditionalClinics() {
  const filePath = path.join(DATA_MOI_DIR, 'additional_clinics.json');
  if (fs.existsSync(filePath)) {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  }
  return [];
}

/**
 * Merge all clinic data
 */
function mergeClinics(existing, newClinics, source) {
  const merged = [...existing];
  const existingKeys = new Set(
    existing.map(c => `${c.name}|${c.address}|${c.district}`)
  );
  
  let added = 0;
  let skipped = 0;
  
  for (const extClinic of newClinics) {
    const clinic = convertClinic(extClinic, source);
    
    // Skip if no coordinates
    if (!clinic.coordinates.lat || !clinic.coordinates.lng) {
      skipped++;
      continue;
    }
    
    // Check for duplicates
    const key = `${clinic.name}|${clinic.address}|${clinic.district}`;
    if (existingKeys.has(key)) {
      skipped++;
      continue;
    }
    
    // Check for nearby duplicates
    const isDup = merged.some(existing => isDuplicate(existing, clinic));
    if (isDup) {
      skipped++;
      continue;
    }
    
    // Add new clinic
    clinic.id = merged.length + 1;
    merged.push(clinic);
    existingKeys.add(key);
    added++;
  }
  
  return { merged, added, skipped };
}

/**
 * Main merge function
 */
async function runMerge() {
  console.log('='.repeat(50));
  console.log('Hanoi Clinics API - Data Merge Script');
  console.log('='.repeat(50));
  console.log();
  
  // Load existing data
  console.log('Loading existing data from data/clinics.json...');
  const existingClinics = loadExistingClinics();
  console.log(`  Found ${existingClinics.length} existing clinics`);
  
  // Load new data from data moi
  console.log();
  console.log('Loading data from "data moi/" folder...');
  const dataMoiClinics = loadDataMoiClinics();
  const additionalClinics = loadAdditionalClinics();
  console.log(`  clinics.json: ${dataMoiClinics.length} records`);
  console.log(`  additional_clinics.json: ${additionalClinics.length} records`);
  
  // Merge data moi/clinics.json
  console.log();
  console.log('Merging clinics from clinics.json...');
  const result1 = mergeClinics(existingClinics, dataMoiClinics, 'osm');
  console.log(`  Added: ${result1.added}, Skipped (duplicates): ${result1.skipped}`);
  
  // Merge additional_clinics.json
  console.log();
  console.log('Merging clinics from additional_clinics.json...');
  const result2 = mergeClinics(result1.merged, additionalClinics, 'community');
  console.log(`  Added: ${result2.added}, Skipped (duplicates): ${result2.skipped}`);
  
  const finalClinics = result2.merged;
  
  // Statistics
  console.log();
  console.log('='.repeat(50));
  console.log('STATISTICS');
  console.log('='.repeat(50));
  
  // By type
  console.log();
  console.log('By Type:');
  const typeCount = {};
  finalClinics.forEach(c => {
    typeCount[c.type] = (typeCount[c.type] || 0) + 1;
  });
  Object.entries(typeCount)
    .sort((a, b) => b[1] - a[1])
    .forEach(([type, count]) => {
      console.log(`  ${type}: ${count}`);
    });
  
  // By district
  console.log();
  console.log('By District (top 15):');
  const districtCount = {};
  finalClinics.forEach(c => {
    districtCount[c.district] = (districtCount[c.district] || 0) + 1;
  });
  Object.entries(districtCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .forEach(([district, count]) => {
      console.log(`  ${district}: ${count}`);
    });
  
  // By source
  console.log();
  console.log('By Data Source:');
  const sourceCount = {};
  finalClinics.forEach(c => {
    sourceCount[c.data_source] = (sourceCount[c.data_source] || 0) + 1;
  });
  Object.entries(sourceCount).forEach(([source, count]) => {
    console.log(`  ${source}: ${count}`);
  });
  
  // Save merged data
  console.log();
  console.log(`Saving ${finalClinics.length} clinics to ${OUTPUT_FILE}...`);
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(finalClinics, null, 2), 'utf8');
  
  console.log();
  console.log('='.repeat(50));
  console.log('MERGE COMPLETE');
  console.log('='.repeat(50));
  console.log(`Total clinics: ${finalClinics.length}`);
  console.log(`New added: ${result1.added + result2.added}`);
  console.log(`Duplicates skipped: ${result1.skipped + result2.skipped}`);
  console.log(`Output: ${OUTPUT_FILE}`);
  
  return finalClinics;
}

// Run if called directly
if (require.main === module) {
  runMerge()
    .then(() => process.exit(0))
    .catch(err => {
      console.error('Error:', err);
      process.exit(1);
    });
}

module.exports = { runMerge, mergeClinics, convertClinic };
