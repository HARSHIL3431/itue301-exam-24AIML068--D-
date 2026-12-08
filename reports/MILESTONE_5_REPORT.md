# SwiftParcel — Milestone 5 Report

## Implementation

- `backend/services/responseCache.js` uses installed `node-cache` with a 60-second TTL. Successful result payloads are cached; rejected loaders are not. API responses retain existing fields and add top-level `cache` and measured `timingMs`.
- Cache keys: `hubs:active` / `hubs:all`; `parcels:customer:<customerId>:<status-or-all>`; `parcels:agent:<status-or-all>`; `parcels:tracking:<trackingId>`. Customer IDs isolate customer parcel lists.
- Booking, cancellation, and parcel status changes clear parcel entries. Hub updates clear hub and parcel entries because parcel results include populated hub details.
- `backend/events/notificationEmitter.js` registers one built-in EventEmitter `parcelBooked` listener. Booking saves first and registers notification work on the response `finish` event. `setImmediate()` then emits the event; the listener catches processing errors and writes the notification activity to the console.

## Evidence and verification

Cache test output (isolated in-memory loader, not a live database query):

```text
Cache demo: MISS loader 0.134 ms; HIT lookup 0.049 ms; loader calls 1
✔ MISS followed by HIT
✔ short-TTL expiration and targeted invalidation
✔ customer key isolation and failed-load non-caching
```

Timings are actual `performance.now()` measurements from that test run; they illustrate the cache path and are not a database benchmark. TTL expiry was tested with a separate 20 ms `node-cache` instance so the suite does not wait 60 seconds.

Booking event ordering observed in backend API regression logs:

```text
Parcel saved successfully: SP-…
POST /api/v1/parcels 201
HTTP response completed for SP-…
Notification event triggered for SP-…
Notification listener started for SP-…
Booking notification processed for SP-…
```

The API regression uses mocked Mongoose models and a real local HTTP server. Cache tests also use in-memory cache/loaders. No live MongoDB Atlas query was made for this milestone.

## Test results

- Backend: `npm test` — 29 passed, 0 failed. Includes existing API/database regression tests and the new cache/event tests.
- Frontend: `npm test` — 8 passed, 0 failed.
- Frontend: `npm run build` — succeeded with Vite.
- No screenshots directory was present in the repository, so terminal evidence is recorded here instead.

## Practical answers

- **Caching / node-cache:** Keep reusable results in process memory to avoid repeating reads. `node-cache` is the installed in-memory cache package used here.
- **TTL / HIT / MISS / invalidation:** TTL is how long an entry remains valid (60 seconds). HIT reads an existing entry; MISS loads the result and stores it. Invalidation deletes entries after a related write so later reads see fresh data.
- **Event / listener:** An event is a named signal (`parcelBooked`); a listener is the registered function that handles it.
- **Async / response order:** EventEmitter does not await async listeners. This implementation starts the event after the HTTP response `finish` callback and schedules emission with `setImmediate()`, keeping notification work outside the response path. The listener handles its own failures.
- **Synchronous vs asynchronous:** Synchronous work runs before the current operation continues; asynchronous work is scheduled and completes later. Here MongoDB save and response creation finish before notification processing starts.

## Remaining submission steps

The exam paper was not present in the workspace, and GitHub could not be reached from this environment. Therefore exact paper-specific requirements, commit, push, and remote SHA verification remain unverified.
