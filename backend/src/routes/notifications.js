// notifications.js
const { Router } = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate, adminOnly } = require('../middleware/auth');
const prisma = new PrismaClient();
const notifRouter = Router();

notifRouter.get('/', authenticate, async (req, res, next) => {
  try {
    const notifs = await prisma.notification.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' }, take: 30
    });
    res.json(notifs);
  } catch (err) { next(err); }
});

notifRouter.patch('/:id/read', authenticate, async (req, res, next) => {
  try {
    await prisma.notification.update({ where: { id: req.params.id }, data: { isRead: true } });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

notifRouter.patch('/read-all', authenticate, async (req, res, next) => {
  try {
    await prisma.notification.updateMany({ where: { userId: req.user.id }, data: { isRead: true } });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

notifRouter.post('/broadcast', authenticate, adminOnly, async (req, res, next) => {
  try {
    const { title, body, type, targetRole } = req.body;
    const users = await prisma.user.findMany({ where: targetRole ? { role: targetRole } : {}, select: { id: true } });
    await prisma.notification.createMany({
      data: users.map(u => ({ userId: u.id, senderId: req.user.id, title, body, type: type || 'GENERAL' }))
    });
    res.json({ message: `Broadcast sent to ${users.length} users` });
  } catch (err) { next(err); }
});

module.exports = notifRouter;
