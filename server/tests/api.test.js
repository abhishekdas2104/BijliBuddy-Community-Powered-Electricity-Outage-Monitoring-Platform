const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const request = require('supertest');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const { createApp } = require('../server');
const User = require('../models/User');
const Report = require('../models/Report');
const Incident = require('../models/Incident');
const IncidentUpdate = require('../models/IncidentUpdate');
const Notification = require('../models/Notification');

const TEST_DB_URI =
  process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017/bijlibuddy_test';

let app;
let residentToken;
let resident2Token;
let adminToken;
let staffToken;
let staffId;
let createdIncidentId;

test.before(async () => {
  await mongoose.connect(TEST_DB_URI);
  await Promise.all([
    User.deleteMany({}),
    Report.deleteMany({}),
    Incident.deleteMany({}),
    IncidentUpdate.deleteMany({}),
    Notification.deleteMany({})
  ]);

  const bcrypt = require('bcryptjs');
  const hash = await bcrypt.hash('Password@123', 10);

  await User.create({
    name: 'Test Admin',
    email: 'testadmin@bijlibuddy.in',
    phone: '9999900001',
    passwordHash: hash,
    role: 'admin',
    city: 'Ludhiana',
    locality: 'Civil Lines'
  });

  const staff = await User.create({
    name: 'Test Staff',
    email: 'teststaff@bijlibuddy.in',
    phone: '9999900002',
    passwordHash: hash,
    role: 'field_staff',
    city: 'Ludhiana',
    locality: 'Model Town',
    unitCode: 'LDH-T01'
  });
  staffId = staff._id.toString();

  app = createApp();
});

test.after(async () => {
  await Promise.all([
    User.deleteMany({}),
    Report.deleteMany({}),
    Incident.deleteMany({}),
    IncidentUpdate.deleteMany({}),
    Notification.deleteMany({})
  ]);
  await mongoose.disconnect();
});

test('1. Health endpoint returns ok', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
});

test('2. Resident registration validates fields and creates resident role', async () => {
  const badRes = await request(app).post('/api/auth/register').send({
    name: 'Incomplete'
  });
  assert.equal(badRes.status, 400);

  const res = await request(app).post('/api/auth/register').send({
    name: 'Resident One',
    email: 'res1@bijlibuddy.in',
    phone: '9876543210',
    password: 'Password@123',
    confirmPassword: 'Password@123',
    city: 'Ludhiana',
    locality: 'Model Town'
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.user.role, 'resident');
  assert.ok(res.body.token);
  residentToken = res.body.token;

  const dupRes = await request(app).post('/api/auth/register').send({
    name: 'Resident One Dup',
    email: 'res1@bijlibuddy.in',
    phone: '9876543210',
    password: 'Password@123',
    confirmPassword: 'Password@123',
    city: 'Ludhiana',
    locality: 'Model Town'
  });
  assert.equal(dupRes.status, 409);

  const res2 = await request(app).post('/api/auth/register').send({
    name: 'Resident Two',
    email: 'res2@bijlibuddy.in',
    phone: '9876543211',
    password: 'Password@123',
    confirmPassword: 'Password@123',
    city: 'Ludhiana',
    locality: 'Model Town'
  });
  resident2Token = res2.body.token;
});

test('3. Login works for admin and field staff', async () => {
  const adminRes = await request(app).post('/api/auth/login').send({
    email: 'testadmin@bijlibuddy.in',
    password: 'Password@123'
  });
  assert.equal(adminRes.status, 200);
  adminToken = adminRes.body.token;

  const staffRes = await request(app).post('/api/auth/login').send({
    email: 'teststaff@bijlibuddy.in',
    password: 'Password@123'
  });
  assert.equal(staffRes.status, 200);
  staffToken = staffRes.body.token;
});

test('4. Submitting nearby reports groups them into one incident', async () => {
  const r1 = await request(app)
    .post('/api/reports')
    .set('Authorization', `Bearer ${residentToken}`)
    .send({
      category: 'Complete power outage',
      city: 'Ludhiana',
      locality: 'Model Town',
      address: 'Block C, Model Town',
      description: 'Complete outage in Block C since 2 PM today.',
      lat: 30.8856,
      lng: 75.8442
    });

  assert.equal(r1.status, 201);
  assert.equal(r1.body.groupedIntoExisting, false);
  createdIncidentId = r1.body.incident._id;

  const r2 = await request(app)
    .post('/api/reports')
    .set('Authorization', `Bearer ${resident2Token}`)
    .send({
      category: 'Complete power outage',
      city: 'Ludhiana',
      locality: 'Model Town',
      address: 'Block C Lane 2, Model Town',
      description: 'Power is also out in Lane 2 nearby.',
      lat: 30.8859,
      lng: 75.8445
    });

  assert.equal(r2.status, 201);
  assert.equal(r2.body.groupedIntoExisting, true);
  assert.equal(r2.body.incident._id, createdIncidentId);
  assert.equal(r2.body.incident.status, 'Community Confirmed');
});

test('5. Duplicate confirmation from same user is rejected', async () => {
  const dupConfirm = await request(app)
    .post(`/api/incidents/${createdIncidentId}/confirm`)
    .set('Authorization', `Bearer ${residentToken}`);
  assert.equal(dupConfirm.status, 400);
});

test('6. Role-based access blocks resident from admin endpoints and unassigned staff updates', async () => {
  const forbiddenAdmin = await request(app)
    .get('/api/admin/stats')
    .set('Authorization', `Bearer ${residentToken}`);
  assert.equal(forbiddenAdmin.status, 403);

  const forbiddenStaffUpdate = await request(app)
    .patch(`/api/incidents/${createdIncidentId}/progress`)
    .set('Authorization', `Bearer ${staffToken}`)
    .send({ status: 'Work in Progress', description: 'Unauthorized check' });
  assert.equal(forbiddenStaffUpdate.status, 403);
});

test('7. Admin assigns staff and staff updates incident progress and creates notification', async () => {
  const assignRes = await request(app)
    .patch(`/api/admin/incidents/${createdIncidentId}/assign`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ staffId });
  assert.equal(assignRes.status, 200);
  assert.equal(assignRes.body.incident.status, 'Under Investigation');

  const staffUpdate = await request(app)
    .patch(`/api/incidents/${createdIncidentId}/progress`)
    .set('Authorization', `Bearer ${staffToken}`)
    .send({
      status: 'Resolved',
      title: 'Fuse replaced',
      description: 'Power restored across Model Town Block C.',
      estimatedRestoration: 'Restored'
    });
  assert.equal(staffUpdate.status, 200);
  assert.equal(staffUpdate.body.incident.status, 'Resolved');

  const notifRes = await request(app)
    .get('/api/notifications')
    .set('Authorization', `Bearer ${residentToken}`);
  assert.equal(notifRes.status, 200);
  assert.ok(notifRes.body.notifications.length >= 1);

  const readAllRes = await request(app)
    .patch('/api/notifications/read-all')
    .set('Authorization', `Bearer ${residentToken}`);
  assert.equal(readAllRes.status, 200);
});

test('8. Image upload validates file type and accepts PNG image', async () => {
  const invalidRes = await request(app)
    .post('/api/reports')
    .set('Authorization', `Bearer ${residentToken}`)
    .field('category', 'Transformer problem')
    .field('city', 'Ludhiana')
    .field('locality', 'Dugri')
    .field('address', 'Dugri Market')
    .field('description', 'Testing invalid file upload rejection.')
    .field('lat', '30.8698')
    .field('lng', '75.8463')
    .attach('photo', Buffer.from('not an image'), {
      filename: 'bad.txt',
      contentType: 'text/plain'
    });
  assert.equal(invalidRes.status, 400);

  // Minimal valid 1x1 PNG buffer
  const pngBuffer = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    'base64'
  );
  const validRes = await request(app)
    .post('/api/reports')
    .set('Authorization', `Bearer ${residentToken}`)
    .field('category', 'Transformer problem')
    .field('city', 'Ludhiana')
    .field('locality', 'Dugri')
    .field('address', 'Dugri Phase 1')
    .field('description', 'Transformer humming with photo evidence.')
    .field('lat', '30.8698')
    .field('lng', '75.8463')
    .attach('photo', pngBuffer, {
      filename: 'test-photo.png',
      contentType: 'image/png'
    });
  assert.equal(validRes.status, 201);
  assert.ok(validRes.body.report.photoUrl.startsWith('/uploads/'));

  // Clean up uploaded test file
  const fs = require('fs');
  const uploadedPath = path.join(__dirname, '..', validRes.body.report.photoUrl);
  if (fs.existsSync(uploadedPath)) {
    fs.unlinkSync(uploadedPath);
  }
});

test('9. Admin stats, analytics, and incident merge work properly', async () => {
  const secondReport = await request(app)
    .post('/api/reports')
    .set('Authorization', `Bearer ${residentToken}`)
    .send({
      category: 'Voltage fluctuation',
      city: 'Ludhiana',
      locality: 'Civil Lines',
      address: 'Fountain Chowk, Civil Lines',
      description: 'Voltage drop reported in Civil Lines.',
      lat: 30.9126,
      lng: 75.8339
    });
  assert.equal(secondReport.status, 201);
  const sourceId = secondReport.body.incident._id;

  const mergeRes = await request(app)
    .post('/api/incidents/merge')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ targetIncidentId: createdIncidentId, sourceIncidentId: sourceId });
  assert.equal(mergeRes.status, 200);

  const statsRes = await request(app)
    .get('/api/admin/stats')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(statsRes.status, 200);
  assert.ok(typeof statsRes.body.stats.totalReports === 'number');

  const analyticsRes = await request(app)
    .get('/api/admin/analytics')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(analyticsRes.status, 200);
  assert.ok(Array.isArray(analyticsRes.body.byLocality));
});

test('10. Profile update persists user locality', async () => {
  const res = await request(app)
    .put('/api/auth/profile')
    .set('Authorization', `Bearer ${residentToken}`)
    .send({
      name: 'Resident One Updated',
      phone: '9876543219',
      city: 'Ludhiana',
      locality: 'Sarabha Nagar'
    });
  assert.equal(res.status, 200);
  assert.equal(res.body.user.locality, 'Sarabha Nagar');
});
