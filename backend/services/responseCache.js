const NodeCache = require('node-cache');
const { performance } = require('node:perf_hooks');

const TTL_SECONDS = 60;
const cache = new NodeCache({ stdTTL: TTL_SECONDS, checkperiod: 10, useClones: true });

async function getOrLoad(key, loader, targetCache = cache) {
  const startedAt = performance.now();
  const hit = targetCache.get(key);
  if (hit !== undefined) {
    return { value: hit, cache: 'HIT', timingMs: Number((performance.now() - startedAt).toFixed(3)) };
  }

  const value = await loader();
  const timingMs = Number((performance.now() - startedAt).toFixed(3));
  targetCache.set(key, value);
  return { value, cache: 'MISS', timingMs };
}

function invalidate(prefix, targetCache = cache) {
  for (const key of targetCache.keys()) {
    if (key.startsWith(prefix)) targetCache.del(key);
  }
}

function sendCached(res, result, response) {
  return res.status(response.status || 200).json({
    ...response.body,
    cache: result.cache,
    timingMs: result.timingMs,
  });
}

module.exports = { TTL_SECONDS, cache, getOrLoad, invalidate, sendCached };
