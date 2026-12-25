const request = require('supertest');
const { app, connectTestDb, closeTestDb, createUserAndLogin } = require('./helpers');

let admin;
let engineer;
let otherEngineer;

const auth = (user) => ({ Authorization: `Bearer ${user.token}` });

const sample = (overrides = {}) => ({
  title: 'API latency high',
  description: 'p99 above 2s',
  severity: 2,
  affectedService: 'payments',
  ...overrides,
});

async function createIncident(user, overrides) {
  const res = await request(app).post('/api/incidents').set(auth(user)).send(sample(overrides)).expect(201);
  return res.body.data;
}

const changeStatus = (user, id, status) =>
  request(app).patch(`/api/incidents/${id}/status`).set(auth(user)).send({ status });

const assign = (user, id, assignee) =>
  request(app).patch(`/api/incidents/${id}/assign`).set(auth(user)).send({ assignee });

beforeAll(async () => {
  await connectTestDb();
  admin = await createUserAndLogin({ name: 'Admin User', email: 'admin@example.com', role: 'admin' });
  engineer = await createUserAndLogin({ name: 'Engineer User', email: 'eng@example.com' });
  otherEngineer = await createUserAndLogin({ name: 'Other Engineer', email: 'other@example.com' });
});

afterAll(closeTestDb);

describe('authentication and ids', () => {
  test('no token returns 401', async () => {
    await request(app).get('/api/incidents').expect(401);
  });

  test('a malformed id returns 400 and an unknown id returns 404', async () => {
    await request(app).get('/api/incidents/not-an-id').set(auth(admin)).expect(400);
    await request(app).get('/api/incidents/ffffffffffffffffffffffff').set(auth(admin)).expect(404);
  });
});

describe('POST /api/incidents', () => {
  test('missing fields return 400', async () => {
    await request(app)
      .post('/api/incidents')
      .set(auth(engineer))
      .send({ description: 'no title', severity: 2, affectedService: 'service-a' })
      .expect(400);
  });

  test('severity outside 1-4 returns 400', async () => {
    await request(app).post('/api/incidents').set(auth(engineer)).send(sample({ severity: 5 })).expect(400);
  });

  test('sending a status returns 400 (new incidents always start open)', async () => {
    await request(app).post('/api/incidents').set(auth(engineer)).send(sample({ status: 'resolved' })).expect(400);
  });

  test('engineer creates an open, unassigned incident with a "created" timeline entry', async () => {
    const incident = await createIncident(engineer);

    expect(incident.status).toBe('open');
    expect(incident.assignee).toBeNull();
    expect(incident.createdBy.email).toBe('eng@example.com');
    expect(incident.timeline).toHaveLength(1);
    expect(incident.timeline[0]).toMatchObject({ type: 'created', toStatus: 'open' });
  });

  test('an engineer cannot assign while creating (403)', async () => {
    await request(app)
      .post('/api/incidents')
      .set(auth(engineer))
      .send(sample({ assignee: engineer.id }))
      .expect(403);
  });

  test('an admin can assign while creating; the timeline records it', async () => {
    const incident = await createIncident(admin, { assignee: engineer.id });

    expect(incident.assignee.email).toBe('eng@example.com');
    expect(incident.timeline.map((t) => t.type)).toEqual(['created', 'assignee']);
  });
});

describe('PATCH /api/incidents/:id/status', () => {
  let incident;

  beforeAll(async () => {
    incident = await createIncident(admin, { assignee: engineer.id });
  });

  test('another engineer cannot change the status (403)', async () => {
    await changeStatus(otherEngineer, incident._id, 'investigating').expect(403);
  });

  test('open -> resolved is rejected with 409', async () => {
    await changeStatus(admin, incident._id, 'resolved').expect(409);
  });

  test('same status is rejected with 409', async () => {
    await changeStatus(admin, incident._id, 'open').expect(409);
  });

  test('an unknown status value returns 400', async () => {
    await changeStatus(admin, incident._id, 'closed').expect(400);
  });

  test('the assigned engineer moves open -> investigating', async () => {
    const res = await changeStatus(engineer, incident._id, 'investigating').expect(200);
    expect(res.body.data.status).toBe('investigating');
  });

  test('investigating -> open is rejected with 409', async () => {
    await changeStatus(engineer, incident._id, 'open').expect(409);
  });

  test('investigating -> resolved sets resolvedAt', async () => {
    const res = await changeStatus(admin, incident._id, 'resolved').expect(200);
    expect(res.body.data.status).toBe('resolved');
    expect(res.body.data.resolvedAt).not.toBeNull();
  });

  test('resolved -> investigating is rejected with 409', async () => {
    await changeStatus(admin, incident._id, 'investigating').expect(409);
  });

  test('reopening clears resolvedAt', async () => {
    await changeStatus(engineer, incident._id, 'open').expect(200);
    const res = await request(app).get(`/api/incidents/${incident._id}`).set(auth(admin)).expect(200);
    expect(res.body.data.resolvedAt).toBeNull();
  });

  test('the timeline has one entry per accepted change, with who did it', async () => {
    const res = await request(app).get(`/api/incidents/${incident._id}`).set(auth(admin)).expect(200);
    const statusEntries = res.body.data.timeline.filter((t) => t.type === 'status');

    // Rejected attempts add nothing: only the 3 accepted changes are recorded
    expect(statusEntries.map((t) => `${t.fromStatus}->${t.toStatus}`)).toEqual([
      'open->investigating',
      'investigating->resolved',
      'resolved->open',
    ]);
    expect(statusEntries[0].by.email).toBe('eng@example.com');
    expect(statusEntries[1].by.email).toBe('admin@example.com');
  });
});

describe('PATCH /api/incidents/:id/assign', () => {
  let incident;

  beforeAll(async () => {
    incident = await createIncident(engineer);
  });

  test('an engineer cannot assign (403)', async () => {
    await assign(engineer, incident._id, engineer.id).expect(403);
  });

  test('an admin assigns; the timeline records from and to', async () => {
    const res = await assign(admin, incident._id, engineer.id).expect(200);
    const entry = res.body.data.timeline.at(-1);

    expect(res.body.data.assignee.email).toBe('eng@example.com');
    expect(entry).toMatchObject({ type: 'assignee', fromAssignee: null });
    expect(entry.toAssignee.email).toBe('eng@example.com');
  });

  test('assigning the same user again returns 409', async () => {
    await assign(admin, incident._id, engineer.id).expect(409);
  });

  test('an unknown user returns 400', async () => {
    await assign(admin, incident._id, 'ffffffffffffffffffffffff').expect(400);
  });

  test('after reassignment, the previous assignee can no longer change the status', async () => {
    await assign(admin, incident._id, otherEngineer.id).expect(200);
    await changeStatus(engineer, incident._id, 'investigating').expect(403);
    await changeStatus(otherEngineer, incident._id, 'investigating').expect(200);
  });

  test('null unassigns', async () => {
    const res = await assign(admin, incident._id, null).expect(200);
    expect(res.body.data.assignee).toBeNull();
  });
});

describe('PATCH /api/incidents/:id (edit)', () => {
  let incident;

  beforeAll(async () => {
    incident = await createIncident(engineer);
  });

  test('an engineer cannot edit (403)', async () => {
    await request(app).patch(`/api/incidents/${incident._id}`).set(auth(engineer)).send({ title: 'New' }).expect(403);
  });

  test('an admin edits fields', async () => {
    const res = await request(app)
      .patch(`/api/incidents/${incident._id}`)
      .set(auth(admin))
      .send({ title: 'API latency very high', severity: 4 })
      .expect(200);

    expect(res.body.data).toMatchObject({ title: 'API latency very high', severity: 4 });
  });

  test('the edit route cannot change status or assignee (400)', async () => {
    await request(app).patch(`/api/incidents/${incident._id}`).set(auth(admin)).send({ status: 'resolved' }).expect(400);
    await request(app)
      .patch(`/api/incidents/${incident._id}`)
      .set(auth(admin))
      .send({ assignee: engineer.id })
      .expect(400);
  });
});

describe('GET /api/incidents (list)', () => {
  // Uses its own service name so incidents from earlier tests do not affect the counts
  beforeAll(async () => {
    await createIncident(engineer, { title: 'DB (primary) down', affectedService: 'list-db', severity: 4 });
    await createIncident(engineer, { title: 'Disk usage alert 1', affectedService: 'list-db', severity: 1 });
    await createIncident(admin, { title: 'Disk usage alert 2', affectedService: 'list-db', severity: 1, assignee: engineer.id });
  });

  const list = (user, query) => request(app).get('/api/incidents').query(query).set(auth(user)).expect(200);

  test('paginates with totals, newest first, without the timeline', async () => {
    const res = await list(engineer, { service: 'list-db', page: 1, limit: 2 });

    expect(res.body.pagination).toEqual({ page: 1, limit: 2, total: 3, totalPages: 2 });
    expect(res.body.data.map((i) => i.title)).toEqual(['Disk usage alert 2', 'Disk usage alert 1']);
    expect(res.body.data[0]).not.toHaveProperty('timeline');
  });

  test('filters by severity and assignee', async () => {
    expect((await list(engineer, { service: 'list-db', severity: 1 })).body.pagination.total).toBe(2);
    expect((await list(engineer, { service: 'list-db', assignee: 'me' })).body.pagination.total).toBe(1);
    expect((await list(engineer, { service: 'list-db', assignee: 'unassigned' })).body.pagination.total).toBe(2);
  });

  test('search treats regex characters as plain text', async () => {
    expect((await list(admin, { service: 'list-db', search: '(primary)' })).body.pagination.total).toBe(1);
    expect((await list(admin, { service: 'list-db', search: '.*' })).body.pagination.total).toBe(0);
  });

  test('invalid query values return 400', async () => {
    await request(app).get('/api/incidents').query({ severity: 9 }).set(auth(admin)).expect(400);
  });
});

describe('DELETE /api/incidents/:id', () => {
  test('an engineer cannot delete (403); an admin can (204), then it is gone (404)', async () => {
    const incident = await createIncident(engineer);

    await request(app).delete(`/api/incidents/${incident._id}`).set(auth(engineer)).expect(403);
    await request(app).delete(`/api/incidents/${incident._id}`).set(auth(admin)).expect(204);
    await request(app).get(`/api/incidents/${incident._id}`).set(auth(admin)).expect(404);
  });
});

describe('GET /api/users', () => {
  test('admins get the user list without passwords; engineers get 403', async () => {
    const res = await request(app).get('/api/users').set(auth(admin)).expect(200);

    expect(res.body.data).toHaveLength(3);
    res.body.data.forEach((user) => expect(user).not.toHaveProperty('password'));
    await request(app).get('/api/users').set(auth(engineer)).expect(403);
  });
});
