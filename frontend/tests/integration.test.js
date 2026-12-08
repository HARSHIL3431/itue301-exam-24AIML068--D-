import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Provide minimal browser globals for Axios service testing in Node
const memoryStorage = new Map();
globalThis.localStorage = {
  getItem: (k) => (memoryStorage.has(k) ? memoryStorage.get(k) : null),
  setItem: (k, v) => memoryStorage.set(k, String(v)),
  removeItem: (k) => memoryStorage.delete(k),
  clear: () => memoryStorage.clear(),
};

const { getApiErrorMessage } = await import('../src/utils/apiError.js');
const {
  default: api,
  authService,
  hubService,
  parcelService,
  registerUnauthorizedHandler,
  TOKEN_STORAGE_KEY,
} = await import('../src/services/api.js');

describe('Milestone 4 — Frontend-Backend API Integration & Error Handling', () => {
  let server;
  let originalBaseUrl;
  let originalJwtSecret;
  let hub1Id;
  let hub2Id;
  let agentToken;

  // Load backend modules via CommonJS require for real Express HTTP integration test
  const mongoose = require('../../backend/node_modules/mongoose');
  const bcrypt = require('../../backend/node_modules/bcryptjs');
  const jwt = require('../../backend/node_modules/jsonwebtoken');
  const Customer = require('../../backend/models/Customer');
  const Hub = require('../../backend/models/Hub');
  const Parcel = require('../../backend/models/Parcel');
  const app = require('../../backend/server');

  const dbCustomers = [];
  const dbHubs = [];
  const dbParcels = [];

  const origMethods = {
    custFindOne: Customer.findOne,
    custFindById: Customer.findById,
    custCreate: Customer.create,
    hubFind: Hub.find,
    hubFindById: Hub.findById,
    parcelCreate: Parcel.create,
    parcelFind: Parcel.find,
    parcelFindOne: Parcel.findOne,
    parcelFindById: Parcel.findById,
  };

  function makeChain(items) {
    let val = items;
    return {
      _select: null,
      select(arg) {
        this._select = arg;
        return this;
      },
      populate(spec) {
        const pop = (doc) => {
          if (!doc) return doc;
          const copy = { ...doc };
          if (spec === 'originHub') {
            const h = dbHubs.find((x) => String(x._id) === String(doc.originHub));
            if (h) copy.originHub = { _id: h._id, name: h.name, code: h.code, city: h.city };
          }
          if (spec === 'destinationHub') {
            const h = dbHubs.find((x) => String(x._id) === String(doc.destinationHub));
            if (h) copy.destinationHub = { _id: h._id, name: h.name, code: h.code, city: h.city };
          }
          if (spec === 'customer') {
            const c = dbCustomers.find((x) => String(x._id) === String(doc.customer));
            if (c) copy.customer = { _id: c._id, name: c.name, email: c.email };
          }
          return copy;
        };
        val = Array.isArray(val) ? val.map(pop) : pop(val);
        return this;
      },
      sort() {
        return this;
      },
      lean() {
        return this;
      },
      then(resolve) {
        let out = val;
        if (this._select === '-password' && out && !Array.isArray(out)) {
          const { password: _p, ...rest } = out;
          out = rest;
        }
        resolve(out);
      },
    };
  }

  function wrapParcel(raw) {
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
        if (idx !== -1) dbParcels[idx] = { ...dbParcels[idx], status: this.status };
        return this;
      },
    };
  }

  before(async () => {
    originalBaseUrl = api.defaults.baseURL;
    originalJwtSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = 'integration_test_jwt_secret';

    hub1Id = new mongoose.Types.ObjectId();
    hub2Id = new mongoose.Types.ObjectId();
    dbHubs.push(
      { _id: hub1Id, name: 'Ahmedabad Central Hub', code: 'AMD-01', city: 'Ahmedabad', isActive: true },
      { _id: hub2Id, name: 'Mumbai West Hub', code: 'BOM-01', city: 'Mumbai', isActive: true }
    );

    const agentId = new mongoose.Types.ObjectId();
    dbCustomers.push({
      _id: agentId,
      name: 'Agent One',
      email: 'agent@integration.test',
      password: await bcrypt.hash('AgentPass123!', 10),
      role: 'agent',
      createdAt: new Date(),
    });
    agentToken = jwt.sign({ id: agentId, role: 'agent' }, process.env.JWT_SECRET, { expiresIn: '1h' });

    Customer.findOne = (q) => makeChain(dbCustomers.find((c) => c.email === q.email) || null);
    Customer.findById = (id) => makeChain(dbCustomers.find((c) => String(c._id) === String(id)) || null);
    Customer.create = async (doc) => {
      const c = { _id: new mongoose.Types.ObjectId(), createdAt: new Date(), ...doc };
      dbCustomers.push(c);
      return { ...c };
    };
    Hub.find = (f = {}) => makeChain(dbHubs.filter((h) => (f.isActive !== undefined ? h.isActive === f.isActive : true)));
    Hub.findById = async (id) => dbHubs.find((h) => String(h._id) === String(id)) || null;
    Parcel.create = async (doc) => {
      const m = new Parcel(doc);
      const saved = {
        _id: m._id,
        trackingId: m.trackingId,
        customer: m.customer,
        originHub: m.originHub,
        destinationHub: m.destinationHub,
        recipientName: m.recipientName,
        recipientPhone: m.recipientPhone,
        deliveryAddress: m.deliveryAddress,
        weightKg: m.weightKg,
        serviceType: m.serviceType,
        charge: m.charge,
        status: m.status,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      dbParcels.push(saved);
      return wrapParcel(saved);
    };
    Parcel.find = (f = {}) =>
      makeChain(
        dbParcels.filter((p) => {
          if (f.customer && String(p.customer) !== String(f.customer)) return false;
          if (f.status && p.status !== f.status) return false;
          return true;
        })
      );
    Parcel.findOne = (f = {}) => makeChain(dbParcels.find((p) => p.trackingId === f.trackingId) || null);
    Parcel.findById = async (id) => {
      const found = dbParcels.find((p) => String(p._id) === String(id)) || null;
      return found ? wrapParcel(found) : null;
    };

    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    api.defaults.baseURL = `http://127.0.0.1:${port}/api/v1`;
  });

  after(async () => {
    api.defaults.baseURL = originalBaseUrl;
    process.env.JWT_SECRET = originalJwtSecret;
    Customer.findOne = origMethods.custFindOne;
    Customer.findById = origMethods.custFindById;
    Customer.create = origMethods.custCreate;
    Hub.find = origMethods.hubFind;
    Hub.findById = origMethods.hubFindById;
    Parcel.create = origMethods.parcelCreate;
    Parcel.find = origMethods.parcelFind;
    Parcel.findOne = origMethods.parcelFindOne;
    Parcel.findById = origMethods.parcelFindById;
    await new Promise((resolve) => server.close(resolve));
  });

  it('configures Axios defaults and maps HTTP/network/timeout errors cleanly', () => {
    assert.equal(api.defaults.timeout, 10000);
    assert.match(getApiErrorMessage({ code: 'ECONNABORTED' }), /timed out/i);
    assert.match(getApiErrorMessage({}), /network unavailable/i);
    assert.equal(
      getApiErrorMessage({ response: { status: 409, data: { message: 'Duplicate email' } } }),
      'Duplicate email'
    );
    assert.match(
      getApiErrorMessage({ response: { status: 500, data: { message: 'Error\n at stack:1' } } }),
      /Server error occurred/i
    );
  });

  it('executes full customer & agent flow through Axios services + Express API', async () => {
    localStorage.clear();

    // 1. Register customer
    const reg = await authService.register({
      name: 'Integration User',
      email: 'intuser@test.com',
      phone: '9876543210',
      password: 'Password123!',
    });
    assert.equal(reg.success, true);
    localStorage.setItem(TOKEN_STORAGE_KEY, reg.data.token);

    // 2. Verify /auth/me attaches Bearer header via Axios interceptor
    const me = await authService.getMe();
    assert.equal(me.data.user.email, 'intuser@test.com');

    // 3. Load hubs
    const hubs = await hubService.getHubs();
    assert.equal(hubs.data.length, 2);

    // 4. Book Express parcel (backend calculates (50 + 20*2)*1.5 = 135)
    const booked = await parcelService.createParcel({
      originHub: String(hub1Id),
      destinationHub: String(hub2Id),
      recipientName: 'Riya Shah',
      recipientPhone: '9876543210',
      deliveryAddress: '10 CG Road, Ahmedabad',
      weightKg: 2,
      serviceType: 'Express',
    });
    assert.equal(booked.data.charge, 135);

    // 5. Fetch customer parcels & track parcel
    const myParcels = await parcelService.getMyParcels('Booked');
    assert.equal(myParcels.data.length, 1);

    const tracked = await parcelService.trackParcel(booked.data.trackingId);
    assert.equal(tracked.data.status, 'Booked');

    // 6. Agent lists and advances parcel status
    localStorage.setItem(TOKEN_STORAGE_KEY, agentToken);
    const all = await parcelService.getAllParcels('All');
    assert.equal(all.data.length, 1);

    const updated = await parcelService.updateParcelStatus(booked.data._id, 'In Transit');
    assert.equal(updated.data.status, 'In Transit');
  });

  it('triggers unauthorized handler on 401 for protected routes but not login', async () => {
    let unauthorizedTriggered = 0;
    registerUnauthorizedHandler(() => {
      unauthorizedTriggered += 1;
    });

    // Wrong login password returns 401 without calling session logout handler
    await assert.rejects(
      () => authService.login({ email: 'intuser@test.com', password: 'WrongPassword' }),
      (err) => err.response?.status === 401
    );
    assert.equal(unauthorizedTriggered, 0);

    // Invalid token on /auth/me returns 401 and triggers unauthorized handler
    localStorage.setItem(TOKEN_STORAGE_KEY, 'invalid.token.value');
    await assert.rejects(
      () => authService.getMe(),
      (err) => err.response?.status === 401
    );
    assert.equal(unauthorizedTriggered, 1);
    registerUnauthorizedHandler(null);
  });

  it('emits separate lazy-loaded JS chunks in production dist/assets', () => {
    const assetsDir = path.resolve(__dirname, '../dist/assets');
    const files = fs.readdirSync(assetsDir).filter((f) => f.endsWith('.js'));
    assert.ok(files.length > 1, 'Expected multiple split JS chunks');
    assert.ok(files.some((f) => f.startsWith('AgentPanel-')));
    assert.ok(files.some((f) => f.startsWith('BookParcel-')));
    assert.ok(files.some((f) => f.startsWith('Login-')));
    assert.ok(files.some((f) => f.startsWith('MyParcels-')));
  });
});
