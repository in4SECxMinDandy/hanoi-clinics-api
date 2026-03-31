/**
 * Basic API Tests for Hanoi Clinics API
 */

const request = require('supertest');
const app = require('../api/index');

// Mock clinics data for testing
const mockClinics = [
  {
    id: 1,
    name: 'Phòng khám Đa khoa Hưng Thịnh',
    address: '380 Xã Đàn, Đống Đa, Hà Nội',
    district: 'dong_da',
    phone: '024-3852-3852',
    type: 'da_khoa',
    coordinates: { lat: 21.0245, lng: 105.8412 }
  },
  {
    id: 2,
    name: 'Phòng khám Nha khoa Việt Mỹ',
    address: '12 Tràng Thi, Hoàn Kiếm, Hà Nội',
    district: 'hoan_kiem',
    phone: '024-3938-3938',
    type: 'nha_khoa',
    coordinates: { lat: 21.0289, lng: 105.8483 }
  }
];

describe('Hanoi Clinics API', () => {
  describe('Health Check', () => {
    it('GET /api/health should return healthy status', async () => {
      const res = await request(app).get('/api/health');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.status).toBe('healthy');
      expect(res.body.timestamp).toBeDefined();
    });
  });

  describe('Clinics Endpoints', () => {
    it('GET /api/clinics should return list of clinics', async () => {
      const res = await request(app).get('/api/clinics');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.total).toBeGreaterThan(0);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('GET /api/clinics/:id should return single clinic', async () => {
      const res = await request(app).get('/api/clinics/1');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('id', 1);
      expect(res.body.data).toHaveProperty('name');
    });

    it('GET /api/clinics/:id should return 404 for non-existent clinic', async () => {
      const res = await request(app).get('/api/clinics/99999');

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('NOT_FOUND');
    });

    it('GET /api/clinics/:id should return 400 for invalid ID', async () => {
      const res = await request(app).get('/api/clinics/invalid');

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('Query Parameters', () => {
    it('GET /api/clinics?district=dong_da should filter by district', async () => {
      const res = await request(app)
        .get('/api/clinics')
        .query({ district: 'dong_da' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      res.body.data.forEach(clinic => {
        expect(clinic.district).toBe('dong_da');
      });
    });

    it('GET /api/clinics?type=nha_khoa should filter by type', async () => {
      const res = await request(app)
        .get('/api/clinics')
        .query({ type: 'nha_khoa' });

      expect(res.status).toBe(200);
      res.body.data.forEach(clinic => {
        expect(clinic.type).toBe('nha_khoa');
      });
    });

    it('GET /api/clinics?q=Hưng should search by keyword', async () => {
      const res = await request(app)
        .get('/api/clinics')
        .query({ q: 'Hưng' });

      expect(res.status).toBe(200);
      expect(res.body.total).toBeGreaterThan(0);
      expect(res.body.data[0].name).toContain('Hưng');
    });
  });

  describe('Validation', () => {
    it('should reject invalid district', async () => {
      const res = await request(app)
        .get('/api/clinics')
        .query({ district: 'invalid_district' });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should reject invalid type', async () => {
      const res = await request(app)
        .get('/api/clinics')
        .query({ type: 'invalid_type' });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should reject invalid coordinates', async () => {
      const res = await request(app)
        .get('/api/clinics')
        .query({ lat: 999 });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('Nearby Search', () => {
    it('GET /api/clinics/nearby should find clinics near location', async () => {
      const res = await request(app)
        .get('/api/clinics/nearby')
        .query({ lat: 21.0245, lng: 105.8412, radius: 5 });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.center).toBeDefined();
      expect(res.body.data).toBeDefined();
    });

    it('should include distance in nearby results', async () => {
      const res = await request(app)
        .get('/api/clinics/nearby')
        .query({ lat: 21.0245, lng: 105.8412, radius: 10 });

      expect(res.status).toBe(200);
      if (res.body.data.length > 0) {
        expect(res.body.data[0]).toHaveProperty('distance');
      }
    });
  });

  describe('Utility Endpoints', () => {
    it('GET /api/districts should return list of districts', async () => {
      const res = await request(app).get('/api/districts');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.total).toBeGreaterThan(0);
    });

    it('GET /api/clinics/types should return clinic types', async () => {
      const res = await request(app).get('/api/clinics/types');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('should return 404 for unknown routes', async () => {
      const res = await request(app).get('/api/unknown');

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('ROUTE_NOT_FOUND');
    });
  });
});
