import request from 'supertest';
import { prisma } from '../src/config/database';
import { app } from '../src/app';
import { login } from './test-utils';

describe('Auth endpoints', () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('login success admin', async () => {
    const response = await request(app).post('/auth/login').send({
      username: 'admin',
      password: 'admin123',
    });

    expect(response.status).toBe(200);
    expect(response.body.response.accessToken).toBeDefined();
    expect(response.body.response.user.username).toBe('admin');
    expect(response.body.response.user.passwordHash).toBeUndefined();
  });

  it('login failed password salah', async () => {
    const response = await request(app).post('/auth/login').send({
      username: 'admin',
      password: 'wrong-password',
    });

    expect(response.status).toBe(401);
    expect(response.body.response).toBeNull();
    expect(response.body.error.code).toBe(401);
  });

  it('get me dengan token valid', async () => {
    const { token } = await login();
    const response = await request(app).get('/auth/me').set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.response.username).toBe('admin');
  });

  it('get me tanpa token harus 401', async () => {
    const response = await request(app).get('/auth/me');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe(401);
  });
});
