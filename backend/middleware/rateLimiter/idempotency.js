const { getRedisClient } = require('./store');
const { logError, logInfo } = require('./logger');
const config = require('./config');

// In-memory fallback for development when Redis is not available
const memoryIdempotencyStore = new Map();

/**
 * Idempotency Check Middleware
 * Prevents duplicate processing of payments or sensitive transactions.
 * Requires the client to send an 'Idempotency-Key' header.
 */
const idempotencyCheck = async (req, res, next) => {
    const idempotencyKey = req.headers['idempotency-key'];
    
    if (!idempotencyKey) {
        return res.status(400).json({ 
            success: false, 
            message: 'Idempotency-Key header is required for this operation.' 
        });
    }

    const cacheKey = `idempotency:${idempotencyKey}`;
    const redisClient = getRedisClient();

    try {
        if (config.useRedis && redisClient && redisClient.isOpen) {
            // Redis flow for Production
            const existingTransaction = await redisClient.get(cacheKey);
            if (existingTransaction) {
                logInfo(`Idempotency hit (Redis) for key: ${idempotencyKey}`);
                return res.status(200).json(JSON.parse(existingTransaction));
            }
        } else {
            // Fallback flow for Development (In-Memory)
            // Note: For production without Redis, replace this Map with a DB query (e.g., MySQL/MongoDB check)
            if (memoryIdempotencyStore.has(cacheKey)) {
                logInfo(`Idempotency hit (Memory) for key: ${idempotencyKey}`);
                return res.status(200).json(JSON.parse(memoryIdempotencyStore.get(cacheKey)));
            }
        }
    } catch (error) {
        logError('Idempotency Check Error', error);
        // Fail open or closed depending on strictness. Here we fail open to not block valid requests on cache failure,
        // but it's highly recommended to handle this strictly in high-finance systems.
    }

    // Attach the cache key to the request so the controller can save the response later
    req.idempotencyCacheKey = cacheKey;
    
    // In a real implementation, you would monkey-patch res.json or have the controller call a save method
    // For middleware simplicity, we inject a save method for the controller to use
    res.saveIdempotencyResponse = async (data) => {
        try {
            const dataString = JSON.stringify(data);
            if (config.useRedis && redisClient && redisClient.isOpen) {
                // Store for 24 hours
                await redisClient.set(cacheKey, dataString, { EX: 24 * 60 * 60 });
            } else {
                memoryIdempotencyStore.set(cacheKey, dataString);
                // Simple memory cleanup for dev
                setTimeout(() => memoryIdempotencyStore.delete(cacheKey), 24 * 60 * 60 * 1000);
            }
        } catch (error) {
            logError('Idempotency Save Error', error);
        }
    };

    next();
};

module.exports = { idempotencyCheck };
