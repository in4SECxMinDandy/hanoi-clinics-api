/**
 * Geolocation utilities for distance calculations
 */

/**
 * Calculate distance between two points using Haversine formula
 * @param {number} lat1 - Latitude of point 1
 * @param {number} lng1 - Longitude of point 1
 * @param {number} lat2 - Latitude of point 2
 * @param {number} lng2 - Longitude of point 2
 * @returns {number} Distance in kilometers
 */
function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371; // Earth's radius in kilometers

  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

/**
 * Convert degrees to radians
 */
function toRadians(degrees) {
  return degrees * (Math.PI / 180);
}

/**
 * Find clinics within a radius of a given point
 * @param {Array} clinics - Array of clinic objects with coordinates
 * @param {number} lat - Latitude of center point
 * @param {number} lng - Longitude of center point
 * @param {number} radiusKm - Search radius in kilometers
 * @returns {Array} Clinics sorted by distance
 */
function findNearbyClinics(clinics, lat, lng, radiusKm = 5) {
  const results = [];

  for (const clinic of clinics) {
    if (!clinic.coordinates) continue;

    const distance = haversineDistance(
      lat,
      lng,
      clinic.coordinates.lat,
      clinic.coordinates.lng
    );

    if (distance <= radiusKm) {
      results.push({
        ...clinic,
        distance: Math.round(distance * 100) / 100 // Round to 2 decimal places
      });
    }
  }

  // Sort by distance (closest first)
  results.sort((a, b) => a.distance - b.distance);

  return results;
}

/**
 * Get bounding box for a center point and radius
 * @param {number} lat - Center latitude
 * @param {number} lng - Center longitude
 * @param {number} radiusKm - Radius in kilometers
 * @returns {Object} Bounding box { south, north, west, east }
 */
function getBoundingBox(lat, lng, radiusKm) {
  const kmPerDegreeLat = 111.32;
  const kmPerDegreeLng = 111.32 * Math.cos(toRadians(lat));

  const latDelta = radiusKm / kmPerDegreeLat;
  const lngDelta = radiusKm / kmPerDegreeLng;

  return {
    south: lat - latDelta,
    north: lat + latDelta,
    west: lng - lngDelta,
    east: lng + lngDelta
  };
}

/**
 * Check if a point is within a bounding box
 */
function isInBoundingBox(lat, lng, bbox) {
  return (
    lat >= bbox.south &&
    lat <= bbox.north &&
    lng >= bbox.west &&
    lng <= bbox.east
  );
}

module.exports = {
  haversineDistance,
  toRadians,
  findNearbyClinics,
  getBoundingBox,
  isInBoundingBox
};
