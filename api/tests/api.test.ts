import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/main.js';

const API_BASE = '/api/v1';
let authToken = '';

describe('API Tests', () => {
  // Test health endpoint
  describe('GET /health', () => {
    it('should return 200 and status', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
    });
  });

  // Test authentication
  describe('POST /auth/login', () => {
    it('should login with valid credentials', async () => {
      const res = await request(app)
        .post(`${API_BASE}/auth/login`)
        .send({
          email: 'admin@kpiplatform.com',
          password: 'password123'
        });
      
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('access_token');
      authToken = res.body.data.access_token;
    });

    it('should reject invalid credentials', async () => {
      const res = await request(app)
        .post(`${API_BASE}/auth/login`)
        .send({
          email: 'admin@kpiplatform.com',
          password: 'wrongpassword'
        });
      
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should reject missing credentials', async () => {
      const res = await request(app)
        .post(`${API_BASE}/auth/login`)
        .send({});
      
      expect(res.status).toBe(401);
    });
  });

  // Test KPIs endpoints (protected)
  describe('GET /kpis', () => {
    it('should return 401 without token', async () => {
      const res = await request(app).get(`${API_BASE}/kpis`);
      expect(res.status).toBe(401);
    });

    it('should return KPIs with valid token', async () => {
      const res = await request(app)
        .get(`${API_BASE}/kpis`)
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('items');
      expect(Array.isArray(res.body.data.items)).toBe(true);
    });
  });

  describe('GET /kpis/:id', () => {
    it('should return a single KPI', async () => {
      const res = await request(app)
        .get(`${API_BASE}/kpis/1`)
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('id');
    });

    it('should return 404 for non-existent KPI', async () => {
      const res = await request(app)
        .get(`${API_BASE}/kpis/99999`)
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(res.status).toBe(404);
    });
  });

  // Test Unidades endpoints
  describe('GET /unidades', () => {
    it('should return unidades with valid token', async () => {
      const res = await request(app)
        .get(`${API_BASE}/unidades`)
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  // Test ETL ejecuciones endpoints
  describe('GET /etl/ejecuciones', () => {
    it('should return ETL ejecuciones', async () => {
      const res = await request(app)
        .get(`${API_BASE}/etl/ejecuciones`)
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(res.status).toBe(200);
    });
  });

  // Test rate limiting
  describe('Rate Limiting', () => {
    it('should limit requests after threshold', async () => {
      // Make many rapid requests
      for (let i = 0; i < 10; i++) {
        await request(app)
          .post(`${API_BASE}/auth/login`)
          .send({ email: 'test@test.com', password: 'wrong' });
      }
      
      // 11th request should be rate limited
      const res = await request(app)
        .post(`${API_BASE}/auth/login`)
        .send({ email: 'test@test.com', password: 'wrong' });
      
      expect([429, 403]).toContain(res.status);
    });
  });
});
