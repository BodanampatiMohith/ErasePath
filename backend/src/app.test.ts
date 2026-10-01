import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from './app';

describe('health endpoint', () => {
  it('returns liveness without depending on databases', async () => {
    const response = await request(createApp()).get('/api/v1/health');

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
    expect(response.body.time).toEqual(expect.any(String));
  });

  it('rejects protected source access without authentication', async () => {
    const response = await request(createApp()).get('/api/v1/sources');

    expect(response.status).toBe(401);
    expect(response.body.error).toBe('UNAUTHENTICATED');
  });

  it('validates registration before accessing the database', async () => {
    const response = await request(createApp()).post('/api/v1/auth/register').send({ email: 'not-an-email' });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('VALIDATION_ERROR');
  });
});