import request from 'supertest';
import { prisma } from '../src/config/database';
import { app } from '../src/app';
import { login } from './test-utils';

describe('Users endpoints', () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('admin bisa create user', async () => {
    const { token } = await login();
    const username = `user_${Date.now()}`;
    const response = await request(app)
      .post('/users')
      .set('Authorization', `Bearer ${token}`)
      .send({
        username,
        email: `${username}@example.com`,
        password: 'secret123',
        name: 'Test User',
        globalRole: 'NONE',
        roles: {
          kst1: ['VIEWER'],
        },
      });

    expect(response.status).toBe(201);
    expect(response.body.response.username).toBe(username);
    expect(response.body.response.passwordHash).toBeUndefined();
  });

  it('non-admin tidak bisa create user', async () => {
    const { token } = await login('budi', 'budi123');
    const response = await request(app)
      .post('/users')
      .set('Authorization', `Bearer ${token}`)
      .send({
        username: `blocked_${Date.now()}`,
        password: 'secret123',
        name: 'Blocked User',
      });

    expect(response.status).toBe(403);
  });

  it('list users success', async () => {
    const { token } = await login();
    const response = await request(app).get('/users').set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.response.items)).toBe(true);
  });
});
