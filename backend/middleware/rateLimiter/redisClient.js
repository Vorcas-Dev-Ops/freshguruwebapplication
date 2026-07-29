const { createClient } = require('redis');

const redisClient = createClient({
    url: process.env.REDIS_URL || 'redis://localhost:6379'
});

redisClient.on('error', (err) => console.error('Redis Client Error in Rate Limiter', err));

// Only connect if not already connected (prevents duplicate connections in some setups)
if (!redisClient.isOpen) {
    redisClient.connect().catch(console.error);
}

module.exports = redisClient;
