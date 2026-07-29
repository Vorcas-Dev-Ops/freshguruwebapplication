const RedisStore = require('rate-limit-redis');
const { createClient } = require('redis');
const config = require('./config');
const { logInfo, logError } = require('./logger');

let redisClient = null;

// Initialize Redis if configured for production
if (config.useRedis) {
    redisClient = createClient({
        url: config.redisUrl
    });

    redisClient.on('error', (err) => logError('Redis Client Error in Rate Limiter', err));
    redisClient.on('connect', () => logInfo('Redis Client Connected for Rate Limiter'));

    if (!redisClient.isOpen) {
        redisClient.connect().catch(err => logError('Failed to connect to Redis', err));
    }
} else {
    logInfo('Rate Limiter: Using default in-memory store for development (Redis disabled)');
}

/**
 * Creates a rate limit store abstraction.
 * If Redis is enabled, returns a RedisStore instance.
 * If Redis is disabled (development), returns undefined to let express-rate-limit 
 * fallback to its default MemoryStore.
 * 
 * @param {string} prefix - The prefix for the Redis keys
 * @returns {RedisStore | undefined}
 */
const getStore = (prefix) => {
    if (config.useRedis && redisClient && redisClient.isOpen) {
        return new RedisStore({
            sendCommand: (...args) => redisClient.sendCommand(args),
            prefix: `rl:${prefix}:`
        });
    }
    // Return undefined to fallback to default in-memory MemoryStore
    return undefined;
};

/**
 * Returns the raw redis client for custom operations (like Idempotency)
 */
const getRedisClient = () => {
    return redisClient;
};

module.exports = {
    getStore,
    getRedisClient
};
