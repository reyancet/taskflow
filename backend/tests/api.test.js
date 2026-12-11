import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { connectDB } from '../src/config/db.js';

let mongod;
let server;
let baseUrl;

async function api(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

describe('TaskFlow API end-to-end tests', () => {
  before(async () => {
    process.env.JWT_SECRET = 'test_jwt_secret_for_automated_suite';
    process.env.NODE_ENV = 'test';

    mongod = await MongoMemoryServer.create();
    await connectDB(mongod.getUri());

    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.disconnect();
    if (mongod) {
      await mongod.stop();
    }
  });

  beforeEach(async () => {
    const collections = mongoose.connection.collections;
    for (const key of Object.keys(collections)) {
      await collections[key].deleteMany({});
    }
  });

  it('GET /api/health returns database connected status', async () => {
    const res = await api('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.status, 'ok');
    assert.equal(res.data.database, 'connected');
  });

  it('registers, normalizes email, blocks duplicate, logs in, and omits passwordHash', async () => {
    const reg = await api('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Alice Dev',
        email: '  Alice.Dev@Example.COM ',
        password: 'password123',
      },
    });

    assert.equal(reg.status, 201);
    assert.ok(reg.data.token);
    assert.equal(reg.data.user.email, 'alice.dev@example.com');
    assert.equal(reg.data.user.passwordHash, undefined);

    const dup = await api('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Alice Duplicate',
        email: 'alice.dev@example.com',
        password: 'password123',
      },
    });
    assert.equal(dup.status, 409);

    const login = await api('/api/auth/login', {
      method: 'POST',
      body: {
        email: 'ALICE.DEV@example.com',
        password: 'password123',
      },
    });
    assert.equal(login.status, 200);
    assert.ok(login.data.token);
    assert.equal(login.data.user.passwordHash, undefined);

    const me = await api('/api/auth/me', { token: login.data.token });
    assert.equal(me.status, 200);
    assert.equal(me.data.user.email, 'alice.dev@example.com');

    const unauth = await api('/api/auth/me');
    assert.equal(unauth.status, 401);
  });

  it('supports full project/task/dashboard flow and enforces ownership', async () => {
    const alice = await api('/api/auth/register', {
      method: 'POST',
      body: { name: 'Alice', email: 'alice@test.com', password: 'password123' },
    });
    const bob = await api('/api/auth/register', {
      method: 'POST',
      body: { name: 'Bob', email: 'bob@test.com', password: 'password123' },
    });

    const aliceToken = alice.data.token;
    const bobToken = bob.data.token;

    // Create project (ignoring spoofed ownerId)
    const projRes = await api('/api/projects', {
      method: 'POST',
      token: aliceToken,
      body: {
        name: 'Website Redesign',
        description: 'Q4 marketing launch',
        startDate: '2026-12-01',
        dueDate: '2026-12-30',
        ownerId: bob.data.user.id,
      },
    });
    assert.equal(projRes.status, 201);
    assert.equal(projRes.data.project.ownerId, alice.data.user.id);
    assert.ok(projRes.data.project.startDate.startsWith('2026-12-01'));
    assert.ok(projRes.data.project.dueDate.startsWith('2026-12-30'));
    const projectId = projRes.data.project.id;

    // Reject invalid date range (dueDate earlier than startDate)
    const badRange = await api('/api/projects', {
      method: 'POST',
      token: aliceToken,
      body: {
        name: 'Invalid Range Project',
        startDate: '2026-12-20',
        dueDate: '2026-12-10',
      },
    });
    assert.equal(badRange.status, 400);

    // Bob cannot view, edit, delete, or create tasks in Alice's project
    assert.equal((await api(`/api/projects/${projectId}`, { token: bobToken })).status, 403);
    assert.equal(
      (
        await api(`/api/projects/${projectId}`, {
          method: 'PATCH',
          token: bobToken,
          body: { name: 'Hijacked' },
        })
      ).status,
      403
    );
    assert.equal(
      (
        await api('/api/tasks', {
          method: 'POST',
          token: bobToken,
          body: { title: 'Unauthorized task', projectId },
        })
      ).status,
      403
    );

    // Create tasks for Alice (one overdue, one in_progress, one completed)
    const yesterday = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const t1 = await api('/api/tasks', {
      method: 'POST',
      token: aliceToken,
      body: {
        title: 'Build hero banner',
        description: 'Responsive CSS layout',
        projectId,
        assigneeName: 'Maya',
        status: 'todo',
        priority: 'high',
        dueDate: yesterday,
      },
    });
    assert.equal(t1.status, 201);

    const t2 = await api('/api/tasks', {
      method: 'POST',
      token: aliceToken,
      body: {
        title: 'Write API docs',
        description: 'Postman examples for endpoints',
        projectId,
        assigneeName: 'Liam',
        status: 'in_progress',
        priority: 'medium',
      },
    });
    assert.equal(t2.status, 201);

    // Update task status
    const patchTask = await api(`/api/tasks/${t2.data.task.id}`, {
      method: 'PATCH',
      token: aliceToken,
      body: { status: 'completed' },
    });
    assert.equal(patchTask.status, 200);
    assert.equal(patchTask.data.task.status, 'completed');

    // Bob cannot access Alice's task
    assert.equal((await api(`/api/tasks/${t1.data.task.id}`, { token: bobToken })).status, 403);

    // Search and filter tasks
    const filtered = await api(`/api/tasks?projectId=${projectId}&status=todo&priority=high&q=hero`, {
      token: aliceToken,
    });
    assert.equal(filtered.status, 200);
    assert.equal(filtered.data.tasks.length, 1);
    assert.equal(filtered.data.tasks[0].title, 'Build hero banner');

    // Dashboard summary counts
    const summary = await api('/api/dashboard/summary', { token: aliceToken });
    assert.equal(summary.status, 200);
    assert.deepEqual(summary.data.counts, {
      total: 2,
      todo: 1,
      inProgress: 0,
      completed: 1,
      overdue: 1,
      projects: 1,
    });
    assert.equal(summary.data.recentTasks.length, 2);

    // Deleting project cascades to its tasks
    const delProj = await api(`/api/projects/${projectId}`, {
      method: 'DELETE',
      token: aliceToken,
    });
    assert.equal(delProj.status, 200);
    assert.equal(delProj.data.deletedTasksCount, 2);

    const tasksAfterDelete = await api('/api/tasks', { token: aliceToken });
    assert.equal(tasksAfterDelete.data.tasks.length, 0);
  });
});
