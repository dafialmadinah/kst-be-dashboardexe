import request from 'supertest';
import { prisma } from '../src/config/database';
import { app } from '../src/app';
import { login } from './test-utils';

describe('Gateway endpoints', () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('kstId tidak ditemukan return 404', async () => {
    const { token } = await login();
    const response = await request(app)
      .get('/kst999999/data/penelitian/count')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe(404);
  });

  it('tanpa token return 401', async () => {
    const response = await request(app).get('/kst2/data/penelitian/count');

    expect(response.status).toBe(401);
  });

  it('viewer tidak boleh PUT data', async () => {
    const { token } = await login('budi', 'budi123');
    const response = await request(app)
      .put('/kst1/data/penelitian/1')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Tidak boleh' });

    expect(response.status).toBe(403);
  });
});
