const config = {
    // 1. Redis Configuration
    // Set USE_REDIS=true in production environment variables
    useRedis: process.env.USE_REDIS === 'true',
    redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',

    // 2. Logging Configuration
    logLevel: process.env.LOG_LEVEL || 'info', // debug, info, warn, error

    // 3. API Gateway Note
    // If the app is moved behind an API Gateway (like Kong/Nginx), set TRUST_PROXY=true
    trustProxy: process.env.TRUST_PROXY === 'true',

    // 4. Rate Limits (Configurable via Environment Variables)
    // You can override these defaults in your .env file
    limits: {
        global: {
            windowMs: parseInt(process.env.RL_GLOBAL_WINDOW) || 1 * 60 * 1000,
            max: parseInt(process.env.RL_GLOBAL_MAX) || 200
        },
        auth: {
            loginSpeedWindow: parseInt(process.env.RL_LOGIN_SPEED_WINDOW) || 5 * 60 * 1000,
            loginDelayAfter: parseInt(process.env.RL_LOGIN_DELAY_AFTER) || 3,
            loginBlockWindow: parseInt(process.env.RL_LOGIN_BLOCK_WINDOW) || 5 * 60 * 1000,
            loginMax: parseInt(process.env.RL_LOGIN_MAX) || 5,
            
            otpWindow: parseInt(process.env.RL_OTP_WINDOW) || 10 * 60 * 1000,
            otpMax: parseInt(process.env.RL_OTP_MAX) || 3,
        },
        customer: {
            searchWindow: parseInt(process.env.RL_SEARCH_WINDOW) || 1 * 60 * 1000,
            searchMax: parseInt(process.env.RL_SEARCH_MAX) || 100,
            
            cartWindow: parseInt(process.env.RL_CART_WINDOW) || 1 * 60 * 1000,
            cartMax: parseInt(process.env.RL_CART_MAX) || 60
        },
        driver: {
            locationWindow: parseInt(process.env.RL_LOCATION_WINDOW) || 1 * 60 * 1000,
            locationMax: parseInt(process.env.RL_LOCATION_MAX) || 30
        },
        payment: {
            window: parseInt(process.env.RL_PAYMENT_WINDOW) || 1 * 60 * 1000,
            max: parseInt(process.env.RL_PAYMENT_MAX) || 10
        },
        admin: {
            dashboardWindow: parseInt(process.env.RL_ADMIN_DASHBOARD_WINDOW) || 1 * 60 * 1000,
            dashboardMax: parseInt(process.env.RL_ADMIN_DASHBOARD_MAX) || 60,
            
            dashboardSuperWindow: parseInt(process.env.RL_ADMIN_SUPER_WINDOW) || 1 * 60 * 1000,
            dashboardSuperMax: parseInt(process.env.RL_ADMIN_SUPER_MAX) || 200,

            reportsWindow: parseInt(process.env.RL_REPORTS_WINDOW) || 60 * 60 * 1000, // 1 hour
            reportsMax: parseInt(process.env.RL_REPORTS_MAX) || 5
        },
        upload: {
            window: parseInt(process.env.RL_UPLOAD_WINDOW) || 15 * 60 * 1000,
            max: parseInt(process.env.RL_UPLOAD_MAX) || 10
        }
    }
};

module.exports = config;
