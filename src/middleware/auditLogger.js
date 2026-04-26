const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const auditLogger = async (req, res, next) => {
  // Only log mutating operations
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next();
  const originalSend = res.json.bind(res);
  res.json = async (body) => {
    if (req.user && res.statusCode < 400) {
      try {
        await prisma.auditLog.create({
          data: {
            userId: req.user.id,
            action: `${req.method} ${req.path}`,
            entity: req.path.split('/')[1] || 'unknown',
            entityId: req.params.id || null,
            details: { body: req.body, status: res.statusCode },
            ipAddress: req.ip,
          }
        });
      } catch (e) { /* non-blocking */ }
    }
    return originalSend(body);
  };
  next();
};

module.exports = { auditLogger };
