const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate, adminOnly, adminOrTrainer } = require('../middleware/auth');

const prisma = new PrismaClient();

// GET /api/attendance
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { memberId, classId, status, startDate, endDate, date } = req.query;
    const where = {};

    if (memberId) where.memberId = memberId;
    if (classId) where.classId = classId;
    if (status) where.status = status.toUpperCase();
    if (date) where.date = new Date(date);
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate);
      if (endDate) where.date.lte = new Date(endDate);
    }

    // Members can only see their own records
    if (req.user.role === 'MEMBER') {
      const mp = await prisma.memberProfile.findUnique({ where: { userId: req.user.id } });
      if (mp) where.memberId = mp.id;
    }
    // Trainers see their assigned members
    if (req.user.role === 'TRAINER') {
      const tp = await prisma.trainerProfile.findUnique({ where: { userId: req.user.id } });
      if (tp) {
        const memberIds = (await prisma.memberProfile.findMany({ where: { trainerId: tp.id }, select: { id: true } })).map(m => m.id);
        where.memberId = { in: memberIds };
      }
    }

    const records = await prisma.attendance.findMany({
      where,
      include: {
        member: { include: { user: { select: { name: true, email: true } } } },
        class: true,
        markedBy: { include: { user: { select: { name: true } } } },
      },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      take: parseInt(req.query.limit) || 100,
      skip: parseInt(req.query.skip) || 0,
    });
    res.json(records);
  } catch (err) { next(err); }
});

// POST /api/attendance - Mark attendance
router.post('/', authenticate, adminOrTrainer, async (req, res, next) => {
  try {
    const { memberId, classId, status, date, notes, isQRCheckin, latitude, longitude } = req.body;
    if (!memberId || !status) return res.status(400).json({ error: 'memberId and status required' });

    const tp = req.user.role === 'TRAINER'
      ? await prisma.trainerProfile.findUnique({ where: { userId: req.user.id } })
      : null;

    const attendanceDate = date ? new Date(date) : new Date();
    attendanceDate.setHours(0, 0, 0, 0);

    // Upsert - one record per member per class per day
    const record = await prisma.attendance.upsert({
      where: {
        memberId_date_classId: { memberId, date: attendanceDate, classId: classId || null }
      },
      update: {
        status: status.toUpperCase(),
        checkInTime: status === 'PRESENT' || status === 'LATE' ? new Date() : null,
        notes,
        markedById: tp?.id || null,
      },
      create: {
        memberId,
        classId: classId || null,
        status: status.toUpperCase(),
        date: attendanceDate,
        checkInTime: status === 'PRESENT' || status === 'LATE' ? new Date() : null,
        notes,
        markedById: tp?.id || null,
        isQRCheckin: isQRCheckin || false,
        latitude: latitude || null,
        longitude: longitude || null,
      },
      include: {
        member: { include: { user: { select: { name: true } } } },
        class: true,
      }
    });
    res.status(201).json(record);
  } catch (err) { next(err); }
});

// POST /api/attendance/bulk - Bulk mark for a class
router.post('/bulk', authenticate, adminOrTrainer, async (req, res, next) => {
  try {
    const { classId, date, records } = req.body;
    // records = [{ memberId, status }]
    if (!records || !Array.isArray(records)) return res.status(400).json({ error: 'records array required' });

    const attendanceDate = date ? new Date(date) : new Date();
    attendanceDate.setHours(0, 0, 0, 0);

    const tp = req.user.role === 'TRAINER'
      ? await prisma.trainerProfile.findUnique({ where: { userId: req.user.id } })
      : null;

    const results = await prisma.$transaction(records.map(r =>
      prisma.attendance.upsert({
        where: { memberId_date_classId: { memberId: r.memberId, date: attendanceDate, classId: classId || null } },
        update: { status: r.status.toUpperCase(), markedById: tp?.id || null },
        create: {
          memberId: r.memberId, classId: classId || null,
          status: r.status.toUpperCase(), date: attendanceDate,
          markedById: tp?.id || null,
        }
      })
    ));
    res.json({ message: `${results.length} records updated`, results });
  } catch (err) { next(err); }
});

// GET /api/attendance/summary/:memberId
router.get('/summary/:memberId', authenticate, async (req, res, next) => {
  try {
    const counts = await prisma.attendance.groupBy({
      by: ['status'],
      where: { memberId: req.params.memberId },
      _count: { status: true }
    });
    const total = counts.reduce((s, c) => s + c._count.status, 0);
    const present = counts.filter(c => ['PRESENT', 'LATE'].includes(c.status)).reduce((s, c) => s + c._count.status, 0);
    const summary = {};
    counts.forEach(c => { summary[c.status] = c._count.status; });
    res.json({ ...summary, total, present, percentage: total ? Math.round((present / total) * 100) : 0 });
  } catch (err) { next(err); }
});

// DELETE /api/attendance/:id
router.delete('/:id', authenticate, adminOnly, async (req, res, next) => {
  try {
    await prisma.attendance.delete({ where: { id: req.params.id } });
    res.json({ message: 'Record deleted' });
  } catch (err) { next(err); }
});

module.exports = router;
