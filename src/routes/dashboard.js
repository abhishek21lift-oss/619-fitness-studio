// dashboard.js
const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate, adminOnly, adminOrTrainer } = require('../middleware/auth');
const prisma = new PrismaClient();

router.get('/', authenticate, async (req, res, next) => {
  try {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1);
    const weekAgo = new Date(today); weekAgo.setDate(weekAgo.getDate() - 7);

    if (req.user.role === 'ADMIN') {
      const [totalMembers, activeMembers, todayCheckins, expiringCount, pendingRequests,
        weeklyData, recentActivity] = await Promise.all([
        prisma.memberProfile.count(),
        prisma.memberProfile.count({ where: { membershipStatus: 'ACTIVE' } }),
        prisma.attendance.count({ where: { date: today, status: { in: ['PRESENT', 'LATE'] } } }),
        prisma.memberProfile.count({
          where: { planEndDate: { lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), gte: today }, membershipStatus: 'ACTIVE' }
        }),
        Promise.all([
          prisma.pauseRequest.count({ where: { status: 'PENDING' } }),
          prisma.leaveRequest.count({ where: { status: 'PENDING' } }),
          prisma.attendanceCorrection.count({ where: { status: 'PENDING' } }),
        ]).then(([p, l, c]) => p + l + c),
        // Last 7 days attendance
        Promise.all(Array.from({ length: 7 }, (_, i) => {
          const d = new Date(today); d.setDate(d.getDate() - (6 - i));
          return prisma.attendance.count({ where: { date: d, status: { in: ['PRESENT', 'LATE'] } } })
            .then(count => ({ date: d.toISOString().split('T')[0], count }));
        })),
        prisma.attendance.findMany({
          where: { date: today },
          include: { member: { include: { user: { select: { name: true } } } }, class: true },
          orderBy: { createdAt: 'desc' }, take: 10
        })
      ]);
      res.json({ totalMembers, activeMembers, todayCheckins, expiringCount, pendingRequests, weeklyData, recentActivity });
    } else if (req.user.role === 'TRAINER') {
      const tp = await prisma.trainerProfile.findUnique({ where: { userId: req.user.id } });
      const [myMembers, todayClasses, todayAttendance] = await Promise.all([
        prisma.memberProfile.count({ where: { trainerId: tp?.id } }),
        prisma.classSchedule.count({ where: { trainerId: tp?.id, isActive: true } }),
        prisma.attendance.count({ where: { markedById: tp?.id, date: today } }),
      ]);
      res.json({ myMembers, todayClasses, todayAttendance });
    } else {
      const mp = await prisma.memberProfile.findUnique({ where: { userId: req.user.id } });
      if (!mp) return res.json({});
      const [summary, recentAttendance] = await Promise.all([
        prisma.attendance.groupBy({ by: ['status'], where: { memberId: mp.id }, _count: { status: true } }),
        prisma.attendance.findMany({ where: { memberId: mp.id }, orderBy: { date: 'desc' }, take: 10 }),
      ]);
      const total = summary.reduce((s, c) => s + c._count.status, 0);
      const present = summary.filter(c => ['PRESENT', 'LATE'].includes(c.status)).reduce((s, c) => s + c._count.status, 0);
      res.json({ summary, total, present, pct: total ? Math.round((present / total) * 100) : 0, recentAttendance, member: mp });
    }
  } catch (err) { next(err); }
});

module.exports = router;
