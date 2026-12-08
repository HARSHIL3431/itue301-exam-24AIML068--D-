const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const NodeCache = require('node-cache');
const { TTL_SECONDS, cache, getOrLoad, invalidate } = require('../services/responseCache');
const {
  notificationEmitter,
  notifyParcelBookedAfterResponse,
  handleBookingNotification,
} = require('../events/notificationEmitter');

describe('node-cache response caching', () => {
  it('uses a 60 second TTL and reports a MISS followed by a timed HIT', async () => {
    cache.flushAll();
    assert.equal(TTL_SECONDS, 60);
    let loads = 0;
    const miss = await getOrLoad('test:ttl', async () => { loads += 1; return ['parcel']; });
    const hit = await getOrLoad('test:ttl', async () => { loads += 1; return []; });
    assert.equal(miss.cache, 'MISS');
    assert.equal(hit.cache, 'HIT');
    assert.deepEqual(hit.value, ['parcel']);
    assert.equal(loads, 1);
    assert.ok(miss.timingMs >= 0);
    assert.ok(hit.timingMs >= 0);
    console.log(`Cache demo: MISS loader ${miss.timingMs} ms; HIT lookup ${hit.timingMs} ms; loader calls ${loads}`);
  });

  it('expires entries and invalidates only matching keys', async () => {
    const shortCache = new NodeCache({ stdTTL: 0.02, checkperiod: 0 });
    await getOrLoad('parcels:customer:a', async () => ['a'], shortCache);
    await getOrLoad('hubs:active', async () => ['hub'], shortCache);
    invalidate('parcels:', shortCache);
    assert.equal(shortCache.has('parcels:customer:a'), false);
    assert.equal(shortCache.has('hubs:active'), true);
    await new Promise((resolve) => setTimeout(resolve, 30));
    assert.equal(shortCache.has('hubs:active'), false);
  });

  it('isolates customer keys and does not cache failed loads', async () => {
    cache.flushAll();
    await getOrLoad('parcels:customer:a:all', async () => ['A']);
    await getOrLoad('parcels:customer:b:all', async () => ['B']);
    assert.deepEqual(cache.get('parcels:customer:a:all'), ['A']);
    assert.deepEqual(cache.get('parcels:customer:b:all'), ['B']);
    await assert.rejects(getOrLoad('parcels:failed', async () => { throw new Error('database error'); }));
    assert.equal(cache.has('parcels:failed'), false);
    cache.flushAll();
  });
});

describe('parcelBooked notification event', () => {
  it('registers one listener and emits after HTTP response completion', async () => {
    assert.equal(notificationEmitter.listenerCount('parcelBooked'), 1);
    const order = [];
    const res = new EventEmitter();
    res.once('finish', () => order.push('response-finished'));
    const onLog = console.log;
    console.log = (message) => {
      if (message.startsWith('HTTP response completed')) order.push('http-response-completed');
      else if (message.startsWith('Notification event triggered')) order.push('event-triggered');
      else order.push('listener-ran');
    };
    try {
      notifyParcelBookedAfterResponse(res, { trackingId: 'SP-TEST', customer: 'customer-id' });
      res.emit('finish');
      order.push('after-finish');
      await new Promise((resolve) => setTimeout(resolve, 10));
    } finally {
      console.log = onLog;
    }
    assert.ok(order.indexOf('http-response-completed') < order.indexOf('event-triggered'));
    assert.ok(order.indexOf('event-triggered') > order.indexOf('after-finish'));
    assert.equal(notificationEmitter.listenerCount('parcelBooked'), 1);
  });

  it('catches asynchronous notification processing errors', async () => {
    let loggedError = '';
    const onError = console.error;
    console.error = (message) => { loggedError = message; };
    try {
      await handleBookingNotification(
        { trackingId: 'SP-FAIL', customerId: 'customer-id' },
        async () => { throw new Error('notification error'); }
      );
    } finally {
      console.error = onError;
    }
    assert.match(loggedError, /SP-FAIL.*notification error/);
  });
});
