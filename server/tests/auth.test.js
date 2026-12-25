const request = require('supertest');
const { app, connectTestDb, closeTestDb, createUserAndLogin } = require('./helpers');

const ENGINEER = { name: 'Engineer User', email: 'eng@example.com', password: 'engineerpass123' };

beforeAll(connectTestDb);
afterAll(closeTestDb);

describe('POST /api/auth/register', () => {
  test('creates an engineer, even when role "admin" is sent', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...ENGINEER, role: 'admin' })
      .expect(201);

    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ email: ENGINEER.email, role: 'engineer' });
    expect(res.body.user).not.toHaveProperty('password');
  });

  test('rejects a duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send(ENGINEER).expect(409);
  });

  test('returns 400 with details for missing and invalid fields', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'No Email', password: 'short' })
      .expect(400);

    const fields = res.body.error.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['email', 'password']));
  });
});

describe('POST /api/auth/login', () => {
  test('logs in an engineer (email is case-insensitive)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: ENGINEER.email.toUpperCase(), password: ENGINEER.password })
      .expect(200);

    expect(res.body.token).toEqual(expect.any(String));
  });

  test('logs in an admin created directly, like the seed script', async () => {
    await createUserAndLogin({ name: 'Admin User', email: 'admin@example.com', role: 'admin' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'password123' })
      .expect(200);

    expect(res.body.user.role).toBe('admin');
  });

  test('gives the same 401 for a wrong password and an unknown email', async () => {
    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: ENGINEER.email, password: 'wrong-password' })
      .expect(401);
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'whatever123' })
      .expect(401);

    expect(wrongPassword.body.error.message).toBe('Invalid email or password');
    expect(unknownEmail.body.error.message).toBe(wrongPassword.body.error.message);
  });
});

describe('GET /api/auth/me', () => {
  test('returns 401 without a token', async () => {
    await request(app).get('/api/auth/me').expect(401);
  });

  test('returns 401 with an invalid token', async () => {
    await request(app).get('/api/auth/me').set('Authorization', 'Bearer not-a-real-token').expect(401);
  });

  test('returns the logged-in user without the password', async () => {
    const login = await request(app).post('/api/auth/login').send(ENGINEER);
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${login.body.token}`)
      .expect(200);

    expect(res.body.user.email).toBe(ENGINEER.email);
    expect(res.body.user).not.toHaveProperty('password');
  });
});
