import request from 'supertest';
import { app } from '../src/app';

export async function login(username = 'admin', password = 'admin123') {
  const response = await request(app).post('/auth/login').send({ username, password });
  return {
    response,
    token: response.body.response?.accessToken as string,
    cookie: response.headers['set-cookie'],
  };
}
