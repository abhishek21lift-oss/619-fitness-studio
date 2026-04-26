const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate, adminOnly, adminOrTrainer } = require('../middleware/auth');
const prisma = new PrismaClient();

// GET all pending requests (admin view)
router.get('/', authenticate, adminOrTrainer, async (req, res, next) => {
  try {
    const { status } = req.query;
    const s = (status || 'PENDING').toUpperCase();
    const [pauseRequests, leaveRequests, corrections] = await Promise.all([
      prisma.pauseRequest.findMany({ where: { status: s }, include: { member: { include: { user: { select: { name: true } } } } }, orderBy: { createdAt: 'desc' } }),
      prisma.leaveRequest.findMany({ where: { status: s }, include: { trainer: { include: { user: { select: { name: true } } } } }, orderBy: { createdAt: 'desc' } }),
      prisma.attendanceCorrection.findMany({ where: { status: s }, include: { member: { include: { user: { select: { name: true } } } }, attendance: true }, orderBy: { createdAt: 'desc' } }),
    ]);
    res.json({ pauseRequests, leaveRequests, corrections });
  } catch (err) { next(err); }
});

// POST /api/requests/pause - Member requests pause
router.post('/pause', authenticate, async (req, res, next) => {
  try {
    const { startDate, endDate, reason } = req.body;
    if (!startDate || !endDate || !reason) return res.status(400).json({ error: 'startDate, endDate, reason required' });
    const mp = await prisma.memberProfile.findUnique({ where: { userId: req.user.id } });
    if (!mp) return res.status(404).json({ error: 'Member profile not found' });
    const req_ = await prisma.pauseRequest.create({
      data: { memberId: mp.id, startDate: new Date(startDate), endDate: new Date(endDate), reason }
    });
    res.status(201).json(req_);
  } catch (err) { next(err); }
});

// POST /api/requests/leave - Trainer requests leave
router.post('/leave', authenticate, async (req, res, next) => {
  try {
    const { type, startDate, endDate, reason } = req.body;
    const tp = await prisma.trainerProfile.findUnique({ where: { userId: req.user.id } });
    if (!tp) return res.status(404).json({ error: 'Trainer profile not found' });
    const req_ = await prisma.leaveRequest.create({
      data: { trainerId: tp.id, type: type || 'Annual', startDate: new Date(startDate), endDate: new Date(endDate), reason }
    });
    res.status(201).json(req_);
  } catch (err) { next(err); }
});

// POST /api/requests/correction - Attendance correction
router.post('/correction', authenticate, async (req, res, next) => {
  try {
    const { attendanceId, requestedStatus, reason } = req.body;
    const att = await prisma.attendance.findUnique({ where: { id: attendanceId } });
    if (!att) return res.status(404).json({ error: 'Attendance record not found' });
    const req_ = await prisma.attendanceCorrection.create({
      data: { attendanceId, memberId: att.memberId, originalStatus: att.status, requestedStatus: requestedStatus.toUpperCase(), reason }
    });
    res.status(201).json(req_);
  } catch (err) { next(err); }
});

// PATCH /api/requests/:type/:id - Approve/Reject
router.patch('/:type/:id', authenticate, adminOnly, async (req, res, next) => {
  try {
    const { type, id } = req.params;
    const { action, reviewNote } = req.body; // action: 'APPROVED' | 'REJECTED'
    const status = action.toUpperCase();

    if (type === 'pause') {
      const r = await prisma.pauseRequest.update({ where: { id }, data: { status, reviewedBy: req.user.id, reviewNote } });
      if (status === 'APPROVED') {
        await prisma.memberProfile.update({ where: { id: r.memberId }, data: { membershipStatus: 'PAUSED' } });
      }
      return res.json(r);
    }
    if (type === 'leave') {
      const r = await prisma.leaveRequest.update({ where: { id }, data: { status, reviewedBy: req.user.id, reviewNote } });
      return res.json(r);
    }
    if (type === 'correction') {
      const r = await prisma.attendanceCorrection.update({ where: { id }, data: { status, reviewedBy: req.user.id, reviewNote } });
      if (status === 'APPROVED') {
        await prisma.attendance.update({ where: { id: r.attendanceId }, data: { status: r.requestedStatus } });
      }
      return res.json(r);
    }
    res.status(400).json({ error: 'Invalid request type' });
  } catch (err) { next(err); }
});

module.exports = router;
