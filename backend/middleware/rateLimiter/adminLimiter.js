const rateLimit = require('express-rate-limit');
const config = require('./config');
const { getStore } = require('./store');
const { getLimitKey, standardHandler } = require('./utils');

const adminDashboardLimiter = rateLimit({
    windowMs: config.limits.admin.dashboardWindow,
    max: config.limits.admin.dashboardMax,
    keyGenerator: getLimitKey,
    handler: (req, res, next, options) => {
        options.message = 'Too many dashboard requests. Please wait a moment.';
        standardHandler(req, res, next, options);
    },
    store: getStore('rl:admin:dashboard')
});

const superAdminDashboardLimiter = rateLimit({
    windowMs: config.limits.admin.dashboardSuperWindow,
    max: config.limits.admin.dashboardSuperMax,
    keyGenerator: getLimitKey,
    handler: (req, res, next, options) => {
        options.message = 'Too many dashboard requests (Super Admin). Please wait a moment.';
        standardHandler(req, res, next, options);
    },
    store: getStore('rl:admin:super_dashboard')
});

const reportExportLimiter = rateLimit({
    windowMs: config.limits.admin.reportsWindow,
    max: config.limits.admin.reportsMax,
    keyGenerator: getLimitKey,
    handler: (req, res, next, options) => {
        options.message = 'Too many heavy operations requested. Try again later.';
        standardHandler(req, res, next, options);
    },
    store: getStore('rl:admin:reports')
});

module.exports = {
    adminDashboardLimiter,
    superAdminDashboardLimiter,
    reportExportLimiter
};
