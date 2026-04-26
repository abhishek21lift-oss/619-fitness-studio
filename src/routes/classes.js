// classes.js
const { Router } = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate, adminOnly, adminOrTrainer } = require('../middleware/auth');
const prisma = new PrismaClient();
const classRouter = Router();

classRouter.get('/', authenticate, async (req, res, next) => {
  try {
    const where = req.user.role === 'TRAINER'
      ? { trainer: { userId: req.user.id } } : {};
    const classes = await prisma.classSchedule.findMany({
      where, include: { trainer: { include: { user: { select: { name: true } } } }, _count: { select: { attendance: true } } },
      orderBy: { startTime: 'asc' }
    });
    res.json(classes);
  } catch (err) { next(err); }
});

classRouter.post('/', authenticate, adminOrTrainer, async (req, res, next) => {
  try {
    const { name, trainerId, batch, startTime, endTime, daysOfWeek, capacity, color } = req.body;
    if (!name || !trainerId || !startTime) return res.status(400).json({ error: 'name, trainerId, startTime required' });
    const cls = await prisma.classSchedule.create({
      data: { name, trainerId, batch: batch || 'Morning', startTime, endTime: endTime || '', daysOfWeek: daysOfWeek || [1,2,3,4,5], capacity: parseInt(capacity) || 15, color: color || 'orange' },
      include: { trainer: { include: { user: { select: { name: true } } } } }
    });
    res.status(201).json(cls);
  } catch (err) { next(err); }
});

classRouter.put('/:id', authenticate, adminOrTrainer, async (req, res, next) => {
  try {
    const { name, trainerId, batch, startTime, endTime, daysOfWeek, capacity, color, isActive } = req.body;
    const cls = await prisma.classSchedule.update({
      where: { id: req.params.id },
      data: { ...(name && { name }), ...(trainerId && { trainerId }), ...(batch && { batch }), ...(startTime && { startTime }), ...(endTime && { endTime }), ...(daysOfWeek && { daysOfWeek }), ...(capacity && { capacity: parseInt(capacity) }), ...(color && { color }), ...(isActive !== undefined && { isActive }) },
      include: { trainer: { include: { user: { select: { name: true } } } } }
    });
    res.json(cls);
  } catch (err) { next(err); }
});

classRouter.delete('/:id', authenticate, adminOnly, async (req, res, next) => {
  try {
    await prisma.classSchedule.update({ where: { id: req.params.id }, data: { isActive: false } });
    res.json({ message: 'Class deactivated' });
  } catch (err) { next(err); }
});

module.exports = classRouter;
