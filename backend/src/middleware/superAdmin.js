const prisma = require('../utils/prisma');
const ALLOWED_ADMIN_ROLES = new Set(['Super Admin', 'Main Admin', 'super_admin', 'main_admin']);

const requireSuperAdmin = async (req, res, next) => {
  try {
    const admin = await prisma.admin.findUnique({
      where: { id: req.admin.id }
    });
    
    if (!admin || !ALLOWED_ADMIN_ROLES.has(admin.role)) {
      return res.status(403).json({ message: 'Super Admin access required' });
    }
    
    req.currentAdmin = admin;
    next();
  } catch (error) {
    console.error('Super Admin authorization check failed:', error);
    return res.status(550).json({ message: 'Unable to verify admin role' });
  }
};

module.exports = requireSuperAdmin;
