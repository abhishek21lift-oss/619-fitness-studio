const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const { authenticate, adminOnly, adminOrTrainer } = require('../middleware/auth');

const prisma = new PrismaClient();

// GET /api/trainers - List all trainers
router.get('/', authenticate, async (req, res, next) => {
  try {
    const trainers = await prisma.trainerProfile.findMany({
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, isActive: true, createdAt: true } },
        assignedMembers: { include: { user: { select: { name: true } } } },
        classes: true,
        _count: { select: { assignedMembers: true, classes: true } }
      },
      orderBy: { user: { name: 'asc' } }
    });
    res.json(trainers);
  } catch (err) { next(err); }
});

// GET /api/trainers/:id
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const trainer = await prisma.trainerProfile.findUnique({
      where: { id: req.params.id },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, isActive: true, createdAt: true } },
        assignedMembers: { include: { user: { select: { name: true, email: true, phone: true } } } },
        classes: true,
        leaveRequests: { orderBy: { createdAt: 'desc' }, take: 5 },
        attendanceMarked: { take: 10, orderBy: { createdAt: 'desc' } }
      }
    });
    if (!trainer) return res.status(404).json({ error: 'Trainer not found' });
    res.json(trainer);
  } catch (err) { next(err); }
});

// POST /api/trainers - Add trainer (Admin only)
router.post('/', authenticate, adminOnly, async (req, res, next) => {
  try {
    const { name, email, password, phone, specialization, experience, bio, certifications } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'Name, email, and password are required' });

    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (existing) return res.status(409).json({ error: 'Email already registered' });

    const hashed = await bcrypt.hash(password, 10);
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name, email: email.toLowerCase(), password: hashed, phone, role: 'TRAINER'
        }
      });
      const trainerProfile = await tx.trainerProfile.create({
        data: {
          userId: user.id,
          specialization: specialization || null,
          experience: experience ? parseInt(experience) : 0,
          bio: bio || null,
          certifications: certifications || [],
        },
        include: { user: { select: { id: true, name: true, email: true, phone: true, role: true } } }
      });
      return trainerProfile;
    });
    res.status(201).json(result);
  } catch (err) { next(err); }
});

// PUT /api/trainers/:id - Update trainer (Admin only)
router.put('/:id', authenticate, adminOnly, async (req, res, next) => {
  try {
    const { name, phone, specialization, experience, bio, certifications, isAvailable, isActive } = req.body;
    const trainer = await prisma.trainerProfile.findUnique({ where: { id: req.params.id } });
    if (!trainer) return res.status(404).json({ error: 'Trainer not found' });

    const updated = await prisma.$transaction(async (tx) => {
      if (name || phone || isActive !== undefined) {
        await tx.user.update({
          where: { id: trainer.userId },
          data: { ...(name && { name }), ...(phone && { phone }), ...(isActive !== undefined && { isActive }) }
        });
      }
      return tx.trainerProfile.update({
        where: { id: req.params.id },
        data: {
          ...(specialization !== undefined && { specialization }),
          ...(experience !== undefined && { experience: parseInt(experience) }),
          ...(bio !== undefined && { bio }),
          ...(certifications && { certifications }),
          ...(isAvailable !== undefined && { isAvailable }),
        },
        include: { user: { select: { id: true, name: true, email: true, phone: true, isActive: true } } }
      });
    });
    res.json(updated);
  } catch (err) { next(err); }
});

// DELETE /api/trainers/:id - Soft delete (Admin only)
router.delete('/:id', authenticate, adminOnly, async (req, res, next) => {
  try {
    const trainer = await prisma.trainerProfile.findUnique({ where: { id: req.params.id } });
    if (!trainer) return res.status(404).json({ error: 'Trainer not found' });
    await prisma.user.update({ where: { id: trainer.userId }, data: { isActive: false } });
    res.json({ message: 'Trainer deactivated successfully' });
  } catch (err) { next(err); }
});

// GET /api/trainers/:id/stats
router.get('/:id/stats', authenticate, async (req, res, next) => {
  try {
    const trainer = await prisma.trainerProfile.findUnique({ where: { id: req.params.id } });
    if (!trainer) return res.status(404).json({ error: 'Trainer not found' });

    const [memberCount, classCount, attendanceMarked] = await Promise.all([
      prisma.memberProfile.count({ where: { trainerId: req.params.id } }),
      prisma.classSchedule.count({ where: { trainerId: req.params.id, isActive: true } }),
      prisma.attendance.count({ where: { markedById: req.params.id } }),
    ]);
    res.json({ memberCount, classCount, attendanceMarked });
  } catch (err) { next(err); }
});

module.exports = router;
