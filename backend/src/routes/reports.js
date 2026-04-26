// reports.js
const { Router } = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate, adminOnly, adminOrTrainer } = require('../middleware/auth');
const prisma = new PrismaClient();
const reportsRouter = Router();

reportsRouter.get('/attendance', authenticate, adminOrTrainer, async (req, res, next) => {
  try {
    const { startDate, endDate, trainerId } = req.query;
    const where = {};
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate);
      if (endDate) where.date.lte = new Date(endDate);
    }
    const members = await prisma.memberProfile.findMany({
      where: trainerId ? { trainerId } : {},
      include: {
        user: { select: { name: true, email: true } },
        attendance: { where }
      }
    });
    const report = members.map(m => {
      const total = m.attendance.length;
      const present = m.attendance.filter(a => ['PRESENT', 'LATE'].includes(a.status)).length;
      const absent = m.attendance.filter(a => a.status === 'ABSENT').length;
      const late = m.attendance.filter(a => a.status === 'LATE').length;
      const missed = m.attendance.filter(a => a.status === 'MISSED').length;
      return { id: m.id, name: m.user.name, email: m.user.email, total, present, absent, late, missed, pct: total ? Math.round((present / total) * 100) : 0 };
    });
    res.json(report.sort((a, b) => b.pct - a.pct));
  } catch (err) { next(err); }
});

reportsRouter.get('/monthly', authenticate, adminOrTrainer, async (req, res, next) => {
  try {
    const { year = 2026, month } = req.query;
    const startDate = month ? new Date(year, month - 1, 1) : new Date(year, 0, 1);
    const endDate = month ? new Date(year, month, 0) : new Date(year, 11, 31);
    const data = await prisma.attendance.groupBy({
      by: ['date', 'status'],
      where: { date: { gte: startDate, lte: endDate } },
      _count: { status: true }
    });
    res.json(data);
  } catch (err) { next(err); }
});

module.exports = reportsRouter;
