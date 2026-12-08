const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');

const connectDB = require('../config/db');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const { DEFAULT_HUBS, seedHubs } = require('../seed/seedHubs');
const app = require('../server');

describe('Milestone 1 — Database Layer & Mongoose Models', () => {
  afterEach(() => {
    // Restore any mocked mongoose.connect
    if (mongoose.connect.mock) {
      mongoose.connect.mock.restore();
    }
  });

  describe('Customer Model', () => {
    it('accepts a valid customer document with defaults and ObjectId', () => {
      const customer = new Customer({
        name: 'Harshil Thakkar',
        email: 'HARSHIL@Example.com',
        password: 'hashedpassword123',
        phone: '+91 9876543210',
      });

      const err = customer.validateSync();
      assert.equal(err, undefined);
      assert.ok(customer._id instanceof mongoose.Types.ObjectId);
      assert.equal(customer.email, 'harshil@example.com');
      assert.equal(customer.role, 'customer');
      assert.equal(Customer.schema.options.timestamps, true);
    });

    it('rejects missing required fields and invalid email/role/password', () => {
      const empty = new Customer({});
      const emptyErr = empty.validateSync();
      assert.ok(emptyErr.errors.name);
      assert.ok(emptyErr.errors.email);
      assert.ok(emptyErr.errors.password);

      const invalid = new Customer({
        name: 'A',
        email: 'not-an-email',
        password: '123',
        role: 'superadmin',
      });
      const invalidErr = invalid.validateSync();
      assert.ok(invalidErr.errors.name);
      assert.ok(invalidErr.errors.email);
      assert.ok(invalidErr.errors.password);
      assert.ok(invalidErr.errors.role);
    });

    it('defines unique index on email and hides password by default', () => {
      assert.equal(Customer.schema.path('email').options.unique, true);
      assert.equal(Customer.schema.path('password').options.select, false);
    });
  });

  describe('Hub Model', () => {
    it('accepts a valid hub document with defaults and uppercase code', () => {
      const hub = new Hub({
        name: 'Ahmedabad Central Hub',
        code: 'amd-01',
        city: 'Ahmedabad',
        state: 'Gujarat',
        address: 'SG Highway, Ahmedabad',
      });

      const err = hub.validateSync();
      assert.equal(err, undefined);
      assert.equal(hub.code, 'AMD-01');
      assert.equal(hub.isActive, true);
      assert.equal(Hub.schema.options.timestamps, true);
    });

    it('rejects missing required fields and invalid hub code', () => {
      const invalid = new Hub({ code: 'invalid code!' });
      const err = invalid.validateSync();
      assert.ok(err.errors.name);
      assert.ok(err.errors.code);
      assert.ok(err.errors.city);
      assert.ok(err.errors.address);
    });

    it('defines unique index on hub code', () => {
      assert.equal(Hub.schema.path('code').options.unique, true);
    });
  });

  describe('Parcel Model', () => {
    it('accepts a valid parcel with ObjectId references, trackingId default, and timestamps', () => {
      const parcel = new Parcel({
        customer: new mongoose.Types.ObjectId(),
        originHub: new mongoose.Types.ObjectId(),
        destinationHub: new mongoose.Types.ObjectId(),
        recipientName: 'Riya Patel',
        recipientPhone: '9876543210',
        deliveryAddress: '12 CG Road, Ahmedabad',
        weightKg: 2.5,
        serviceType: 'Express',
        charge: 150,
      });

      const err = parcel.validateSync();
      assert.equal(err, undefined);
      assert.match(parcel.trackingId, /^SP-[A-Z0-9]+-[A-F0-9]{6}$/);
      assert.equal(parcel.status, 'Booked');
      assert.equal(Parcel.schema.options.timestamps, true);
    });

    it('rejects missing required fields, non-positive weight, negative charge, and invalid enums', () => {
      const empty = new Parcel({});
      const emptyErr = empty.validateSync();
      assert.ok(emptyErr.errors.customer);
      assert.ok(emptyErr.errors.originHub);
      assert.ok(emptyErr.errors.destinationHub);
      assert.ok(emptyErr.errors.recipientName);
      assert.ok(emptyErr.errors.recipientPhone);
      assert.ok(emptyErr.errors.deliveryAddress);
      assert.ok(emptyErr.errors.weightKg);
      assert.ok(emptyErr.errors.charge);

      const invalid = new Parcel({
        customer: new mongoose.Types.ObjectId(),
        originHub: new mongoose.Types.ObjectId(),
        destinationHub: new mongoose.Types.ObjectId(),
        recipientName: 'Riya Patel',
        recipientPhone: '12',
        deliveryAddress: '12 CG Road',
        weightKg: 0,
        serviceType: 'Overnight',
        charge: -10,
        status: 'Lost',
      });
      const invalidErr = invalid.validateSync();
      assert.ok(invalidErr.errors.recipientPhone);
      assert.ok(invalidErr.errors.weightKg);
      assert.ok(invalidErr.errors.serviceType);
      assert.ok(invalidErr.errors.charge);
      assert.ok(invalidErr.errors.status);
    });

    it('defines ObjectId references and compound index on { customer: 1, status: 1, createdAt: -1 }', () => {
      assert.equal(Parcel.schema.path('customer').options.ref, 'Customer');
      assert.equal(Parcel.schema.path('originHub').options.ref, 'Hub');
      assert.equal(Parcel.schema.path('destinationHub').options.ref, 'Hub');
      assert.equal(Parcel.schema.path('trackingId').options.unique, true);

      const indexes = Parcel.schema.indexes();
      const hasCompoundIndex = indexes.some(
        ([fields]) =>
          fields.customer === 1 && fields.status === 1 && fields.createdAt === -1
      );
      assert.equal(hasCompoundIndex, true);
    });
  });

  describe('Database Connection Module (connectDB)', () => {
    it('throws an explicit error when MONGODB_URI is missing', async () => {
      await assert.rejects(() => connectDB(''), /MONGODB_URI is not defined/);
    });

    it('propagates connection errors and does not silently succeed when MongoDB is unreachable', async (t) => {
      t.mock.method(mongoose, 'connect', async () => {
        throw new Error('ECONNREFUSED');
      });

      await assert.rejects(
        () => connectDB('mongodb://127.0.0.1:27999/swiftparcel_test'),
        /ECONNREFUSED/
      );
    });

    it('returns the connection object when mongoose.connect succeeds', async (t) => {
      const fakeConn = {
        connection: { host: 'cluster0.mongodb.net', name: 'swiftparcel' },
      };
      const connectMock = t.mock.method(mongoose, 'connect', async () => fakeConn);

      const result = await connectDB('mongodb+srv://user:pass@cluster0.mongodb.net/swiftparcel');
      assert.equal(result, fakeConn);
      assert.equal(connectMock.mock.callCount(), 1);
    });
  });

  describe('Hub Seed Script', () => {
    it('contains at least 3 valid hubs and performs non-destructive idempotent upserts', async () => {
      assert.ok(DEFAULT_HUBS.length >= 3);
      for (const hub of DEFAULT_HUBS) {
        const doc = new Hub(hub);
        assert.equal(doc.validateSync(), undefined);
      }

      const calls = [];
      const mockHubModel = {
        async updateOne(filter, update, options) {
          calls.push({ filter, update, options });
          // Simulate first hub inserted, remaining already present
          return { upsertedCount: calls.length === 1 ? 1 : 0 };
        },
      };

      const summary = await seedHubs(mockHubModel);
      assert.equal(summary.totalSeededList, DEFAULT_HUBS.length);
      assert.equal(summary.insertedCount, 1);
      assert.equal(summary.existingCount, DEFAULT_HUBS.length - 1);
      assert.equal(calls.length, DEFAULT_HUBS.length);
      assert.ok(calls.every((c) => c.options.upsert === true && '$setOnInsert' in c.update));
    });
  });

  describe('Backend Health Endpoint', () => {
    it('serves GET /api/v1/health with HTTP 200', async () => {
      const server = http.createServer(app);
      await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
      const { port } = server.address();

      try {
        const res = await fetch(`http://127.0.0.1:${port}/api/v1/health`);
        const body = await res.json();
        assert.equal(res.status, 200);
        assert.equal(body.success, true);
        assert.equal(body.message, 'SwiftParcel API is running');
      } finally {
        await new Promise((resolve) => server.close(resolve));
      }
    });
  });
});
