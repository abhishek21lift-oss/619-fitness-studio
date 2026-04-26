const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const { authenticate, adminOnly, adminOrTrainer } = require('../middleware/auth');

const prisma = new PrismaClient();

// GET /api/members
router.get('/', authenticate, adminOrTrainer, async (req, res, next) => {
  try {
    const { status, trainerId, batch, search } = req.query;
    const where = {};
    if (status) where.membershipStatus = status.toUpperCase();
    if (trainerId) where.trainerId = trainerId;
    if (batch) where.batch = batch;

    // Trainers can only see their own members
    if (req.user.role === 'TRAINER') {
      const tp = await prisma.trainerProfile.findUnique({ where: { userId: req.user.id } });
      if (tp) where.trainerId = tp.id;
    }

    const members = await prisma.memberProfile.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, isActive: true, createdAt: true } },
        trainer: { include: { user: { select: { name: true } } } },
        _count: { select: { attendance: true } }
      },
      orderBy: { user: { name: 'asc' } }
    });

    // Apply search filter
    const filtered = search
      ? members.filter(m => m.user.name.toLowerCase().includes(search.toLowerCase()) || m.user.email.includes(search))
      : members;

    // Calculate attendance percentage for each member
    const enriched = await Promise.all(filtered.map(async m => {
      const total = await prisma.attendance.count({ where: { memberId: m.id } });
      const present = await prisma.attendance.count({ where: { memberId: m.id, status: { in: ['PRESENT', 'LATE'] } } });
      return { ...m, attendancePct: total ? Math.round((present / total) * 100) : 0, totalSessions: total };
    }));

    res.json(enriched);
  } catch (err) { next(err); }
});

// GET /api/members/:id
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const member = await prisma.memberProfile.findUnique({
      where: { id: req.params.id },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, isActive: true, createdAt: true } },
        trainer: { include: { user: { select: { name: true, email: true } } } },
        memberships: { orderBy: { createdAt: 'desc' } },
        attendance: { orderBy: { date: 'desc' }, take: 30 },
        pauseRequests: { orderBy: { createdAt: 'desc' } },
      }
    });
    if (!member) return res.status(404).json({ error: 'Member not found' });
    res.json(member);
  } catch (err) { next(err); }
});

// POST /api/members - Create member
router.post('/', authenticate, adminOrTrainer, async (req, res, next) => {
  try {
    const { name, email, password, phone, trainerId, planType, batch, weight, height, healthNotes, emergencyContact } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'Name, email, and password are required' });

    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (existing) return res.status(409).json({ error: 'Email already registered' });

    const hashed = await bcrypt.hash(password, 10);
    const planDays = { MONTHLY: 30, QUARTERLY: 90, BIANNUAL: 180, YEARLY: 365 };
    const plan = (planType || 'MONTHLY').toUpperCase();
    const startDate = new Date();
    const endDate = new Date(startDate.getTime() + (planDays[plan] || 30) * 24 * 60 * 60 * 1000);

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { name, email: email.toLowerCase(), password: hashed, phone, role: 'MEMBER' }
      });
      const member = await tx.memberProfile.create({
        data: {
          userId: user.id,
          trainerId: trainerId || null,
          planType: plan,
          planStartDate: startDate,
          planEndDate: endDate,
          batch: batch || 'Morning',
          weight: weight ? parseFloat(weight) : null,
          height: height ? parseFloat(height) : null,
          healthNotes: healthNotes || null,
          emergencyContact: emergencyContact || null,
          memberships: {
            create: { planType: plan, startDate, endDate, amount: 0 }
          }
        },
        include: {
          user: { select: { id: true, name: true, email: true, phone: true, role: true } },
          trainer: { include: { user: { select: { name: true } } } }
        }
      });
      return member;
    });
    res.status(201).json(result);
  } catch (err) { next(err); }
});

// PUT /api/members/:id
router.put('/:id', authenticate, adminOrTrainer, async (req, res, next) => {
  try {
    const { name, phone, trainerId, planType, batch, membershipStatus, weight, height, healthNotes, emergencyContact, isActive } = req.body;
    const member = await prisma.memberProfile.findUnique({ where: { id: req.params.id } });
    if (!member) return res.status(404).json({ error: 'Member not found' });

    const updated = await prisma.$transaction(async (tx) => {
      if (name || phone || isActive !== undefined) {
        await tx.user.update({
          where: { id: member.userId },
          data: { ...(name && { name }), ...(phone && { phone }), ...(isActive !== undefined && { isActive }) }
        });
      }
      return tx.memberProfile.update({
        where: { id: req.params.id },
        data: {
          ...(trainerId !== undefined && { trainerId }),
          ...(planType && { planType: planType.toUpperCase() }),
          ...(batch && { batch }),
          ...(membershipStatus && { membershipStatus: membershipStatus.toUpperCase() }),
          ...(weight !== undefined && { weight: parseFloat(weight) }),
          ...(height !== undefined && { height: parseFloat(height) }),
          ...(healthNotes !== undefined && { healthNotes }),
          ...(emergencyContact !== undefined && { emergencyContact }),
        },
        include: {
          user: { select: { id: true, name: true, email: true, phone: true } },
          trainer: { include: { user: { select: { name: true } } } }
        }
      });
    });
    res.json(updated);
  } catch (err) { next(err); }
});

// DELETE /api/members/:id - Soft delete
router.delete('/:id', authenticate, adminOnly, async (req, res, next) => {
  try {
    const member = await prisma.memberProfile.findUnique({ where: { id: req.params.id } });
    if (!member) return res.status(404).json({ error: 'Member not found' });
    await prisma.user.update({ where: { id: member.userId }, data: { isActive: false } });
    await prisma.memberProfile.update({ where: { id: req.params.id }, data: { membershipStatus: 'INACTIVE' } });
    res.json({ message: 'Member deactivated successfully' });
  } catch (err) { next(err); }
});

module.exports = router;
