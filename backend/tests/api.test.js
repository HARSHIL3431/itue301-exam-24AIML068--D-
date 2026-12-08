const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const app = require('../server');
const { cache } = require('../services/responseCache');

describe('Milestone 2 — Authentication, Authorization & REST APIs', () => {
  let server;
  let baseUrl;
  let originalJwtSecret;

  // In-memory isolated store (never touches MongoDB Atlas)
  let dbCustomers;
  let dbHubs;
  let dbParcels;
  let parcelCreateError;

  let hubA;
  let hubB;
  let agentUser;
  let agentToken;

  function makeQueryChain(resultValue) {
    let items = resultValue;
    const chain = {
      _selectArg: null,
      select(arg) {
        this._selectArg = arg;
        return this;
      },
      populate(spec, fields) {
        const applyPop = (doc) => {
          if (!doc) return doc;
          const copy = { ...doc };
          if (spec === 'originHub' || (typeof spec === 'object' && spec.path === 'originHub')) {
            const h = dbHubs.find((x) => String(x._id) === String(doc.originHub));
            if (h) copy.originHub = { _id: h._id, name: h.name, code: h.code, city: h.city };
          }
          if (
            spec === 'destinationHub' ||
            (typeof spec === 'object' && spec.path === 'destinationHub')
          ) {
            const h = dbHubs.find((x) => String(x._id) === String(doc.destinationHub));
            if (h) copy.destinationHub = { _id: h._id, name: h.name, code: h.code, city: h.city };
          }
          if (spec === 'customer' || (typeof spec === 'object' && spec.path === 'customer')) {
            const c = dbCustomers.find((x) => String(x._id) === String(doc.customer));
            if (c) copy.customer = { _id: c._id, name: c.name, email: c.email };
          }
          return copy;
        };
        if (Array.isArray(items)) {
          items = items.map(applyPop);
        } else if (items) {
          items = applyPop(items);
        }
        return this;
      },
      sort(sortObj) {
        if (Array.isArray(items) && sortObj && sortObj.createdAt === -1) {
          items = [...items].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        }
        if (Array.isArray(items) && sortObj && sortObj.name === 1) {
          items = [...items].sort((a, b) => a.name.localeCompare(b.name));
        }
        return this;
      },
      lean() {
        return this;
      },
      then(resolve, reject) {
        try {
          let out = items;
          if (this._selectArg === '-password' && out && !Array.isArray(out)) {
            const { password: _pw, ...rest } = out;
            out = rest;
          }
          resolve(out);
        } catch (err) {
          reject(err);
        }
      },
    };
    return chain;
  }

  before(async () => {
    originalJwtSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = 'test_milestone2_jwt_secret_key';

    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}/api/v1`;
  });

  after(async () => {
    process.env.JWT_SECRET = originalJwtSecret;
    await new Promise((resolve) => server.close(resolve));
  });

  beforeEach(async (t) => {
    cache.flushAll();
    parcelCreateError = null;
    const agentPasswordHash = await bcrypt.hash('AgentPass123!', 10);

    hubA = {
      _id: new mongoose.Types.ObjectId(),
      name: 'Ahmedabad Central Hub',
      code: 'AMD-01',
      city: 'Ahmedabad',
      state: 'Gujarat',
      address: 'SG Highway, Ahmedabad',
      isActive: true,
    };
    hubB = {
      _id: new mongoose.Types.ObjectId(),
      name: 'Mumbai West Hub',
      code: 'BOM-01',
      city: 'Mumbai',
      state: 'Maharashtra',
      address: 'Andheri East, Mumbai',
      isActive: true,
    };

    agentUser = {
      _id: new mongoose.Types.ObjectId(),
      name: 'Agent Vikram',
      email: 'agent@swiftparcel.test',
      password: agentPasswordHash,
      role: 'agent',
      createdAt: new Date(),
    };

    dbCustomers = [agentUser];
    dbHubs = [hubA, hubB];
    dbParcels = [];

    agentToken = jwt.sign(
      { id: agentUser._id, role: agentUser.role, email: agentUser.email },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    // Mock Customer methods
    t.mock.method(Customer, 'findOne', (query) => {
      const found = dbCustomers.find((c) => c.email === query.email) || null;
      return makeQueryChain(found ? { ...found } : null);
    });
    t.mock.method(Customer, 'findById', (id) => {
      const found = dbCustomers.find((c) => String(c._id) === String(id)) || null;
      return makeQueryChain(found ? { ...found } : null);
    });
    t.mock.method(Customer, 'create', async (doc) => {
      const created = {
        _id: new mongoose.Types.ObjectId(),
        createdAt: new Date(),
        updatedAt: new Date(),
        ...doc,
      };
      dbCustomers.push(created);
      return { ...created };
    });

    // Mock Hub methods
    t.mock.method(Hub, 'find', (filter = {}) => {
      const matches = dbHubs.filter((h) =>
        filter.isActive !== undefined ? h.isActive === filter.isActive : true
      );
      return makeQueryChain(matches.map((h) => ({ ...h })));
    });
    t.mock.method(Hub, 'findById', async (id) => {
      const found = dbHubs.find((h) => String(h._id) === String(id)) || null;
      return found ? { ...found } : null;
    });
    t.mock.method(Hub, 'findByIdAndUpdate', async (id, updates) => {
      const idx = dbHubs.findIndex((h) => String(h._id) === String(id));
      if (idx === -1) return null;
      dbHubs[idx] = { ...dbHubs[idx], ...updates, updatedAt: new Date() };
      return { ...dbHubs[idx] };
    });

    // Mock Parcel methods
    function attachParcelMethods(raw) {
      return {
        ...raw,
        async populate(specs) {
          for (const spec of specs) {
            if (spec.path === 'originHub') {
              const h = dbHubs.find((x) => String(x._id) === String(this.originHub));
              if (h) this.originHub = { _id: h._id, name: h.name, code: h.code, city: h.city };
            }
            if (spec.path === 'destinationHub') {
              const h = dbHubs.find((x) => String(x._id) === String(this.destinationHub));
              if (h) this.destinationHub = { _id: h._id, name: h.name, code: h.code, city: h.city };
            }
            if (spec.path === 'customer') {
              const c = dbCustomers.find((x) => String(x._id) === String(this.customer));
              if (c) this.customer = { _id: c._id, name: c.name, email: c.email };
            }
          }
          return this;
        },
        async save() {
          const idx = dbParcels.findIndex((p) => String(p._id) === String(this._id));
          this.updatedAt = new Date();
          if (idx !== -1) {
            dbParcels[idx] = {
              ...dbParcels[idx],
              status: this.status,
              updatedAt: this.updatedAt,
            };
          }
          return this;
        },
      };
    }

    t.mock.method(Parcel, 'create', async (doc) => {
      if (parcelCreateError) throw parcelCreateError;
      const modelDoc = new Parcel(doc);
      const valErr = modelDoc.validateSync();
      if (valErr) throw valErr;
      const saved = {
        _id: modelDoc._id,
        trackingId: modelDoc.trackingId,
        customer: modelDoc.customer,
        originHub: modelDoc.originHub,
        destinationHub: modelDoc.destinationHub,
        recipientName: modelDoc.recipientName,
        recipientPhone: modelDoc.recipientPhone,
        deliveryAddress: modelDoc.deliveryAddress,
        weightKg: modelDoc.weightKg,
        serviceType: modelDoc.serviceType,
        charge: modelDoc.charge,
        status: modelDoc.status,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      dbParcels.push(saved);
      return attachParcelMethods(saved);
    });
    t.mock.method(Parcel, 'find', (filter = {}) => {
      const matches = dbParcels.filter((p) => {
        if (filter.customer && String(p.customer) !== String(filter.customer)) return false;
        if (filter.status && p.status !== filter.status) return false;
        return true;
      });
      return makeQueryChain(matches.map((p) => ({ ...p })));
    });
    t.mock.method(Parcel, 'findOne', (filter = {}) => {
      const found = dbParcels.find((p) => p.trackingId === filter.trackingId) || null;
      return makeQueryChain(found ? { ...found } : null);
    });
    t.mock.method(Parcel, 'findById', async (id) => {
      const found = dbParcels.find((p) => String(p._id) === String(id)) || null;
      return found ? attachParcelMethods(found) : null;
    });
  });

  async function api(path, { method = 'GET', token, body } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const json = await res.json();
    return { status: res.status, json };
  }

  async function registerCustomer(email = 'customer1@test.com', name = 'Customer One') {
    const res = await api('/auth/register', {
      method: 'POST',
      body: { name, email, password: 'Password123!', phone: '9876543210' },
    });
    return res;
  }

  describe('Authentication & JWT Middleware', () => {
    it('registers a customer, hashes password with bcrypt, and returns JWT without password', async () => {
      const { status, json } = await registerCustomer();
      assert.equal(status, 201);
      assert.equal(json.success, true);
      assert.ok(json.data.token);
      assert.equal(json.data.user.email, 'customer1@test.com');
      assert.equal(json.data.user.role, 'customer');
      assert.equal(json.data.user.password, undefined);

      const stored = dbCustomers.find((c) => c.email === 'customer1@test.com');
      assert.notEqual(stored.password, 'Password123!');
      assert.equal(await bcrypt.compare('Password123!', stored.password), true);
    });

    it('rejects duplicate email registration with 409 and invalid data with 400', async () => {
      await registerCustomer('dup@test.com');
      const dupRes = await registerCustomer('dup@test.com');
      assert.equal(dupRes.status, 409);
      assert.equal(dupRes.json.success, false);

      const badRes = await api('/auth/register', {
        method: 'POST',
        body: { name: 'Bad', email: 'invalid-email', password: '123' },
      });
      assert.equal(badRes.status, 400);
    });

    it('rejects unauthorized role escalation during registration with 403', async () => {
      const res = await api('/auth/register', {
        method: 'POST',
        body: {
          name: 'Sneaky User',
          email: 'sneaky@test.com',
          password: 'Password123!',
          role: 'agent',
        },
      });
      assert.equal(res.status, 403);
      assert.equal(res.json.success, false);
    });

    it('logs in valid customer and rejects wrong password or nonexistent user with 401', async () => {
      await registerCustomer('login@test.com');

      const okRes = await api('/auth/login', {
        method: 'POST',
        body: { email: 'login@test.com', password: 'Password123!' },
      });
      assert.equal(okRes.status, 200);
      assert.ok(okRes.data ? okRes.data.token : okRes.json.data.token);
      assert.equal(okRes.json.data.user.password, undefined);

      const wrongPw = await api('/auth/login', {
        method: 'POST',
        body: { email: 'login@test.com', password: 'WrongPassword' },
      });
      assert.equal(wrongPw.status, 401);

      const noUser = await api('/auth/login', {
        method: 'POST',
        body: { email: 'nobody@test.com', password: 'Password123!' },
      });
      assert.equal(noUser.status, 401);
    });

    it('validates JWT on /auth/me and rejects missing, invalid, and expired tokens with 401', async () => {
      const reg = await registerCustomer('jwt@test.com');
      const token = reg.json.data.token;

      const meOk = await api('/auth/me', { token });
      assert.equal(meOk.status, 200);
      assert.equal(meOk.json.data.user.email, 'jwt@test.com');

      const noToken = await api('/auth/me');
      assert.equal(noToken.status, 401);

      const badToken = await api('/auth/me', { token: 'invalid.jwt.token' });
      assert.equal(badToken.status, 401);

      const expiredToken = jwt.sign(
        { id: reg.json.data.user._id, role: 'customer' },
        process.env.JWT_SECRET,
        { expiresIn: -10 }
      );
      const expRes = await api('/auth/me', { token: expiredToken });
      assert.equal(expRes.status, 401);
      assert.match(expRes.json.message, /expired/i);
    });
  });

  describe('Hub APIs & Role Authorization', () => {
    it('lists active hubs publicly and restricts hub updates to agents', async () => {
      const listRes = await api('/hubs');
      assert.equal(listRes.status, 200);
      assert.equal(listRes.json.cache, 'MISS');
      assert.equal(listRes.json.data.length, 2);
      const cachedList = await api('/hubs');
      assert.equal(cachedList.json.cache, 'HIT');
      assert.deepEqual(cachedList.json.data, listRes.json.data);

      const reg = await registerCustomer('custhub@test.com');
      const custToken = reg.json.data.token;

      const custPatch = await api(`/hubs/${hubA._id}`, {
        method: 'PATCH',
        token: custToken,
        body: { city: 'Surat' },
      });
      assert.equal(custPatch.status, 403);

      const agentPatch = await api(`/hubs/${hubA._id}`, {
        method: 'PATCH',
        token: agentToken,
        body: { name: 'Ahmedabad Main Hub' },
      });
      assert.equal(agentPatch.status, 200);
      assert.equal(agentPatch.json.data.name, 'Ahmedabad Main Hub');
      const refreshedList = await api('/hubs');
      assert.equal(refreshedList.json.cache, 'MISS');
      assert.equal(refreshedList.json.data.find((hub) => hub._id === String(hubA._id)).name, 'Ahmedabad Main Hub');

      const badIdPatch = await api('/hubs/not-a-valid-id', {
        method: 'PATCH',
        token: agentToken,
        body: { name: 'Test' },
      });
      assert.equal(badIdPatch.status, 400);

      const missingPatch = await api(`/hubs/${new mongoose.Types.ObjectId()}`, {
        method: 'PATCH',
        token: agentToken,
        body: { name: 'Ghost Hub' },
      });
      assert.equal(missingPatch.status, 404);
    });
  });

  describe('Parcel APIs, Pricing, Ownership & Status Workflow', () => {
    it('logs a sanitized diagnostic when the parcel database write fails', async () => {
      const reg = await registerCustomer('write-failure@test.com');
      parcelCreateError = Object.assign(
        new Error('insert rejected: password=hunter2 token=eyJhbGci.eyJzdWI.signature'),
        { name: 'MongoServerError', code: 13 }
      );

      const previousNodeEnv = process.env.NODE_ENV;
      const previousConsoleError = console.error;
      let logged = '';
      process.env.NODE_ENV = 'development';
      console.error = (message) => { logged += String(message); };
      let result;
      try {
        result = await api('/parcels', {
          method: 'POST',
          token: reg.json.data.token,
          body: {
            originHub: String(hubA._id),
            destinationHub: String(hubB._id),
            recipientName: 'Frontend Payload Receiver',
            recipientPhone: '9876543210',
            deliveryAddress: '123 Test Road, Ahmedabad',
            weightKg: 1,
            serviceType: 'Standard',
          },
        });
      } finally {
        console.error = previousConsoleError;
        if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
        else process.env.NODE_ENV = previousNodeEnv;
      }

      assert.equal(result.status, 500);
      assert.equal(result.json.message, 'Internal server error');
      assert.match(logged, /POST \/api\/v1\/parcels\s+MongoServerError/);
      assert.match(logged, /insert rejected/);
      assert.doesNotMatch(logged, /hunter2|eyJhbGci|password=hunter2|token=eyJ/);
    });

    it('books Standard and Express parcels calculating charges strictly on the backend', async () => {
      const reg = await registerCustomer('sender@test.com');
      const token = reg.json.data.token;

      // Standard: 50 + (20 * 2) = 90 (tampered charge=1 must be ignored)
      const stdRes = await api('/parcels', {
        method: 'POST',
        token,
        body: {
          originHub: hubA._id,
          destinationHub: hubB._id,
          recipientName: 'Riya Patel',
          recipientPhone: '9876500001',
          deliveryAddress: '10 Linking Road, Mumbai',
          weightKg: 2,
          serviceType: 'Standard',
          charge: 1,
        },
      });
      assert.equal(stdRes.status, 201);
      assert.equal(stdRes.json.data.charge, 90);
      assert.equal(stdRes.json.data.status, 'Booked');
      assert.match(stdRes.json.data.trackingId, /^SP-/);

      // Express: (50 + (20 * 3)) * 1.5 = 165
      const expRes = await api('/parcels', {
        method: 'POST',
        token,
        body: {
          originHub: hubA._id,
          destinationHub: hubB._id,
          recipientName: 'Aarav Shah',
          recipientPhone: '9876500002',
          deliveryAddress: '20 Bandra West, Mumbai',
          weightKg: 3,
          serviceType: 'Express',
        },
      });
      assert.equal(expRes.status, 201);
      assert.equal(expRes.json.data.charge, 165);
    });

    it('rejects invalid parcel input and prevents agents from using customer booking endpoint', async () => {
      const reg = await registerCustomer('val@test.com');
      const token = reg.json.data.token;

      const sameHub = await api('/parcels', {
        method: 'POST',
        token,
        body: {
          originHub: hubA._id,
          destinationHub: hubA._id,
          recipientName: 'Riya',
          recipientPhone: '9876543210',
          deliveryAddress: 'Valid address 123',
          weightKg: 0,
          serviceType: 'Overnight',
        },
      });
      assert.equal(sameHub.status, 400);

      const agentBook = await api('/parcels', {
        method: 'POST',
        token: agentToken,
        body: {
          originHub: hubA._id,
          destinationHub: hubB._id,
          recipientName: 'Riya',
          recipientPhone: '9876543210',
          deliveryAddress: 'Valid address 123',
          weightKg: 1,
          serviceType: 'Standard',
        },
      });
      assert.equal(agentBook.status, 403);
    });

    it('isolates GET /parcels/my per customer, supports status filtering, and protects cancellation', async () => {
      const reg1 = await registerCustomer('c1@test.com', 'C1');
      const reg2 = await registerCustomer('c2@test.com', 'C2');
      const t1 = reg1.json.data.token;
      const t2 = reg2.json.data.token;

      const p1 = await api('/parcels', {
        method: 'POST',
        token: t1,
        body: {
          originHub: hubA._id,
          destinationHub: hubB._id,
          recipientName: 'Rec 1',
          recipientPhone: '9876543211',
          deliveryAddress: 'Address One Mumbai',
          weightKg: 1,
          serviceType: 'Standard',
        },
      });
      const p2 = await api('/parcels', {
        method: 'POST',
        token: t2,
        body: {
          originHub: hubB._id,
          destinationHub: hubA._id,
          recipientName: 'Rec 2',
          recipientPhone: '9876543212',
          deliveryAddress: 'Address Two Ahmedabad',
          weightKg: 2,
          serviceType: 'Express',
        },
      });

      const my1 = await api('/parcels/my', { token: t1 });
      const my1Cached = await api('/parcels/my', { token: t1 });
      assert.equal(my1.status, 200);
      assert.equal(my1.json.cache, 'MISS');
      assert.equal(my1Cached.json.cache, 'HIT');
      assert.deepEqual(my1Cached.json.data, my1.json.data);
      assert.equal(my1.json.data.length, 1);
      assert.equal(my1.json.data[0]._id, p1.json.data._id);
      assert.equal(my1.json.data[0].originHub._id, String(hubA._id));
      assert.equal(my1.json.data[0].destinationHub._id, String(hubB._id));

      const my2 = await api('/parcels/my', { token: t2 });
      assert.equal(my2.json.cache, 'MISS');
      assert.equal(my2.json.data.length, 1);
      assert.equal(my2.json.data[0]._id, p2.json.data._id);

      // Customer 2 cannot cancel Customer 1's parcel
      const crossCancel = await api(`/parcels/${p1.json.data._id}/cancel`, {
        method: 'PATCH',
        token: t2,
      });
      assert.equal(crossCancel.status, 403);

      // Customer 1 can cancel their own Booked parcel
      const okCancel = await api(`/parcels/${p1.json.data._id}/cancel`, {
        method: 'PATCH',
        token: t1,
      });
      assert.equal(okCancel.status, 200);
      assert.equal(okCancel.json.data.status, 'Cancelled');
      const my1AfterCancel = await api('/parcels/my', { token: t1 });
      assert.equal(my1AfterCancel.json.cache, 'MISS');
      assert.equal(my1AfterCancel.json.data[0].status, 'Cancelled');

      // Cancelling again fails with 400
      const reCancel = await api(`/parcels/${p1.json.data._id}/cancel`, {
        method: 'PATCH',
        token: t1,
      });
      assert.equal(reCancel.status, 400);

      // Status filter
      const filtered = await api('/parcels/my?status=Cancelled', { token: t1 });
      assert.equal(filtered.status, 200);
      assert.equal(filtered.json.data.length, 1);

      const emptyFiltered = await api('/parcels/my?status=Delivered', { token: t1 });
      assert.equal(emptyFiltered.status, 200);
      assert.equal(emptyFiltered.json.data.length, 0);

      // Tracking lookup
      const trackRes = await api(`/parcels/track/${p2.json.data.trackingId}`);
      assert.equal(trackRes.status, 200);
      assert.equal(trackRes.json.data.trackingId, p2.json.data.trackingId);
      assert.equal(trackRes.json.data.customer, undefined);
      assert.equal(trackRes.json.data.originHub._id, String(hubB._id));
      assert.equal(trackRes.json.data.destinationHub._id, String(hubA._id));

      const missingTrack = await api('/parcels/track/SP-DOES-NOT-EXIST');
      assert.equal(missingTrack.status, 404);
    });

    it('enforces agent-only one-step forward parcel status transitions', async () => {
      const reg = await registerCustomer('flow@test.com');
      const custToken = reg.json.data.token;

      const booked = await api('/parcels', {
        method: 'POST',
        token: custToken,
        body: {
          originHub: hubA._id,
          destinationHub: hubB._id,
          recipientName: 'Flow Receiver',
          recipientPhone: '9876543299',
          deliveryAddress: 'Flow Street 99, Mumbai',
          weightKg: 1.5,
          serviceType: 'Standard',
        },
      });
      const parcelId = booked.json.data._id;

      // Customer cannot list all parcels or update status
      const custList = await api('/parcels', { token: custToken });
      assert.equal(custList.status, 403);

      const custUpdate = await api(`/parcels/${parcelId}/status`, {
        method: 'PATCH',
        token: custToken,
        body: { status: 'In Transit' },
      });
      assert.equal(custUpdate.status, 403);

      // Skipping step (Booked -> Delivered) rejected with 400
      const skipRes = await api(`/parcels/${parcelId}/status`, {
        method: 'PATCH',
        token: agentToken,
        body: { status: 'Delivered' },
      });
      assert.equal(skipRes.status, 400);

      // Valid one-step workflow: Booked -> In Transit -> Out for Delivery -> Delivered
      const s1 = await api(`/parcels/${parcelId}/status`, {
        method: 'PATCH',
        token: agentToken,
        body: { status: 'In Transit' },
      });
      assert.equal(s1.status, 200);
      assert.equal(s1.json.data.status, 'In Transit');

      // Customer cannot cancel parcel once In Transit
      const lateCancel = await api(`/parcels/${parcelId}/cancel`, {
        method: 'PATCH',
        token: custToken,
      });
      assert.equal(lateCancel.status, 400);

      const s2 = await api(`/parcels/${parcelId}/status`, {
        method: 'PATCH',
        token: agentToken,
        body: { status: 'Out for Delivery' },
      });
      assert.equal(s2.status, 200);
      assert.equal(s2.json.data.status, 'Out for Delivery');

      const s3 = await api(`/parcels/${parcelId}/status`, {
        method: 'PATCH',
        token: agentToken,
        body: { status: 'Delivered' },
      });
      assert.equal(s3.status, 200);
      assert.equal(s3.json.data.status, 'Delivered');

      // Backward transition after Delivered rejected
      const backward = await api(`/parcels/${parcelId}/status`, {
        method: 'PATCH',
        token: agentToken,
        body: { status: 'In Transit' },
      });
      assert.equal(backward.status, 400);

      // Agent can list all parcels
      const agentList = await api('/parcels', { token: agentToken });
      assert.equal(agentList.status, 200);
      assert.equal(agentList.json.data.length, 1);
    });

    it('returns 404 for unknown routes via centralized notFound middleware', async () => {
      const res = await api('/does-not-exist');
      assert.equal(res.status, 404);
      assert.equal(res.json.success, false);
    });
  });
});
