import request from 'supertest';
import { prisma } from '../src/config/database';
import { app } from '../src/app';
import { login } from './test-utils';

describe('KST endpoints', () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('admin bisa create KST', async () => {
    const { token } = await login();
    const id = `kst${Date.now()}`;
    const response = await request(app)
      .post('/ksts')
      .set('Authorization', `Bearer ${token}`)
      .send({
        id,
        name: 'KST Test',
        description: 'Test registry',
        backendUrl: 'http://localhost:8099',
        status: 'ACTIVE',
      });

    expect(response.status).toBe(201);
    expect(response.body.response.id).toBe(id);
  });

  it('get KST list success', async () => {
    const { token } = await login();
    const response = await request(app).get('/ksts').set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.response.items ?? response.body.response).toBeDefined();
  });
});
