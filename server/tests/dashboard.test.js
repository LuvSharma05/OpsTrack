const request = require('supertest');
const mongoose = require('mongoose');
const Incident = require('../src/models/Incident');
const { app, connectTestDb, closeTestDb, createUserAndLogin } = require('./helpers');

const HOUR = 60 * 60 * 1000;
let admin;
let engineer;

const auth = (user) => ({ Authorization: `Bearer ${user.token}` });
const getDashboard = (user) => request(app).get('/api/dashboard').set(auth(user)).expect(200);

beforeAll(async () => {
  await connectTestDb();
  admin = await createUserAndLogin({ name: 'Admin User', email: 'admin@example.com', role: 'admin' });
  engineer = await createUserAndLogin({ name: 'Engineer User', email: 'eng@example.com' });
});

afterAll(closeTestDb);

// Inserts an incident directly, so the test controls createdAt and resolvedAt exactly
function insertIncident({ severity, status, createdAt = new Date(), resolvedAt = null }) {
  return Incident.collection.insertOne({
    title: 'Dashboard test',
    description: 'Inserted by the dashboard test',
    severity,
    affectedService: 'dashboard',
    status,
    assignee: null,
    createdBy: new mongoose.Types.ObjectId(admin.id),
    resolvedAt,
    timeline: [],
    createdAt,
    updatedAt: createdAt,
  });
}

describe('GET /api/dashboard', () => {
  test('requires a token', async () => {
    await request(app).get('/api/dashboard').expect(401);
  });

  test('returns zeros and a null average when there are no incidents', async () => {
    const res = await getDashboard(engineer);

    expect(res.body.data).toEqual({
      totalOpen: 0,
      openBySeverity: { 1: 0, 2: 0, 3: 0, 4: 0 },
      byStatus: { open: 0, investigating: 0, resolved: 0 },
      averageResolutionMs: null,
      resolvedCount: 0,
    });
  });

  test('counts open and investigating as open, by severity, and averages resolution time', async () => {
    const start = new Date('2026-12-01T00:00:00Z');
    await insertIncident({ severity: 4, status: 'open' });
    await insertIncident({ severity: 4, status: 'investigating' });
    await insertIncident({ severity: 2, status: 'open' });
    // Resolved in 1 hour and in 3 hours: the average is 2 hours
    await insertIncident({ severity: 3, status: 'resolved', createdAt: start, resolvedAt: new Date(start.getTime() + HOUR) });
    await insertIncident({ severity: 1, status: 'resolved', createdAt: start, resolvedAt: new Date(start.getTime() + 3 * HOUR) });

    const { data } = (await getDashboard(engineer)).body;

    expect(data.totalOpen).toBe(3);
    expect(data.openBySeverity).toEqual({ 1: 0, 2: 1, 3: 0, 4: 2 });
    expect(data.byStatus).toEqual({ open: 2, investigating: 1, resolved: 2 });
    expect(data.resolvedCount).toBe(2);
    expect(data.averageResolutionMs).toBe(2 * HOUR);
  });

  test('a reopened incident leaves the average until it is resolved again', async () => {
    // Created and resolved through the API, then reopened
    const created = await request(app)
      .post('/api/incidents')
      .set(auth(admin))
      .send({ title: 'Reopen test', description: 'x', severity: 1, affectedService: 'dashboard' })
      .expect(201);
    const id = created.body.data._id;
    for (const status of ['investigating', 'resolved', 'open']) {
      await request(app).patch(`/api/incidents/${id}/status`).set(auth(admin)).send({ status }).expect(200);
    }

    const { data } = (await getDashboard(admin)).body;

    expect(data.resolvedCount).toBe(2); // still only the two inserted above
    expect(data.averageResolutionMs).toBe(2 * HOUR);
    expect(data.openBySeverity[1]).toBe(1); // the reopened one counts as open again
  });
});
