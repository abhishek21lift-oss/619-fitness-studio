require('dotenv').config({ path: '../.env' });
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function seed() {
  console.log('🌱 Seeding database...');

  // Clean up
  await prisma.attendance.deleteMany();
  await prisma.membership.deleteMany();
  await prisma.memberProfile.deleteMany();
  await prisma.classSchedule.deleteMany();
  await prisma.trainerProfile.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.user.deleteMany();

  const hash = (pw) => bcrypt.hash(pw, 10);

  // ── Admin ──
  const adminUser = await prisma.user.create({
    data: {
      name: 'Abhishek Katiyar',
      email: 'admin@619fitness.com',
      password: await hash('admin123'),
      phone: '9876543210',
      role: 'ADMIN',
    }
  });

  // ── Trainers ──
  const trainersData = [
    { name: 'Rajat Katiyar', email: 'rajat@619fitness.com', phone: '9812345678', spec: 'Strength & Conditioning', exp: 4 },
    { name: 'Riya Singh', email: 'riya@619fitness.com', phone: '9823456789', spec: 'Cardio & Functional', exp: 3 },
    { name: 'Narayan Chandel', email: 'narayan@619fitness.com', phone: '9834567890', spec: 'Personal Training', exp: 5 },
  ];

  const trainerProfiles = [];
  for (const t of trainersData) {
    const user = await prisma.user.create({
      data: { name: t.name, email: t.email, password: await hash('trainer123'), phone: t.phone, role: 'TRAINER' }
    });
    const profile = await prisma.trainerProfile.create({
      data: { userId: user.id, specialization: t.spec, experience: t.exp, certifications: ['ACE', 'NSCA'] }
    });
    trainerProfiles.push(profile);
  }

  // ── Classes ──
  const classData = [
    { name: 'Morning Powerlifting', batch: 'Morning', startTime: '06:00', endTime: '07:30', trainerIdx: 0, days: [1,2,3,4,5], cap: 8, color: 'orange' },
    { name: 'Morning General Fitness', batch: 'Morning', startTime: '07:30', endTime: '09:00', trainerIdx: 1, days: [1,2,3,4,5,6], cap: 15, color: 'blue' },
    { name: 'Evening Cardio & Strength', batch: 'Evening', startTime: '18:00', endTime: '19:30', trainerIdx: 2, days: [1,2,3,4,5], cap: 15, color: 'green' },
    { name: 'Evening Personal Training', batch: 'Evening', startTime: '19:30', endTime: '21:00', trainerIdx: 1, days: [1,2,3,4,5,6], cap: 5, color: 'purple' },
  ];

  const classes = [];
  for (const c of classData) {
    const cls = await prisma.classSchedule.create({
      data: { name: c.name, trainerId: trainerProfiles[c.trainerIdx].id, batch: c.batch, startTime: c.startTime, endTime: c.endTime, daysOfWeek: c.days, capacity: c.cap, color: c.color }
    });
    classes.push(cls);
  }

  // ── Members ──
  const membersData = [
    { name: 'Rahul Rathore', email: 'rahul@gmail.com', phone: '9876543200', trainerIdx: 0, plan: 'MONTHLY', batch: 'Morning' },
    { name: 'Priya Sharma', email: 'priya@gmail.com', phone: '9812345600', trainerIdx: 2, plan: 'QUARTERLY', batch: 'Evening' },
    { name: 'Arun Kumar', email: 'arun@gmail.com', phone: '9823456700', trainerIdx: 1, plan: 'YEARLY', batch: 'Morning' },
    { name: 'Neha Gupta', email: 'neha@gmail.com', phone: '9834567800', trainerIdx: 2, plan: 'MONTHLY', batch: 'Evening' },
    { name: 'Vikash Singh', email: 'vikash@gmail.com', phone: '9845678900', trainerIdx: 0, plan: 'QUARTERLY', batch: 'Morning' },
    { name: 'Sunita Joshi', email: 'sunita@gmail.com', phone: '9856789000', trainerIdx: 2, plan: 'MONTHLY', batch: 'Evening' },
    { name: 'Manish Verma', email: 'manish@gmail.com', phone: '9867890100', trainerIdx: 1, plan: 'YEARLY', batch: 'Morning' },
    { name: 'Kavita Rao', email: 'kavita@gmail.com', phone: '9878901200', trainerIdx: 2, plan: 'QUARTERLY', batch: 'Evening' },
  ];

  const planDays = { MONTHLY: 30, QUARTERLY: 90, BIANNUAL: 180, YEARLY: 365 };
  const memberProfiles = [];

  for (const m of membersData) {
    const start = new Date(); start.setMonth(start.getMonth() - 1);
    const end = new Date(start.getTime() + planDays[m.plan] * 24 * 60 * 60 * 1000);
    const user = await prisma.user.create({
      data: { name: m.name, email: m.email, password: await hash('member123'), phone: m.phone, role: 'MEMBER' }
    });
    const profile = await prisma.memberProfile.create({
      data: {
        userId: user.id, trainerId: trainerProfiles[m.trainerIdx].id,
        planType: m.plan, planStartDate: start, planEndDate: end,
        batch: m.batch,
        memberships: { create: { planType: m.plan, startDate: start, endDate: end, amount: 2500, isPaid: true } }
      }
    });
    memberProfiles.push(profile);
  }

  // ── Attendance (last 30 days) ──
  const statuses = ['PRESENT', 'PRESENT', 'PRESENT', 'PRESENT', 'LATE', 'ABSENT', 'MISSED'];
  for (const mp of memberProfiles) {
    for (let d = 29; d >= 0; d--) {
      const date = new Date(); date.setDate(date.getDate() - d); date.setHours(0,0,0,0);
      if (date.getDay() === 0) continue; // skip Sundays
      try {
        await prisma.attendance.create({
          data: {
            memberId: mp.id,
            classId: classes[0].id,
            status: statuses[Math.floor(Math.random() * statuses.length)],
            date,
            checkInTime: new Date(),
          }
        });
      } catch {}
    }
  }

  // ── Notifications ──
  await prisma.notification.createMany({
    data: [
      { userId: adminUser.id, title: 'Membership Expiring', body: "Neha Gupta's plan expires in 4 days", type: 'EXPIRY' },
      { userId: adminUser.id, title: 'Low Attendance Alert', body: "Vikash Singh's attendance is below 60%", type: 'LOW_ATTENDANCE' },
    ]
  });

  console.log('✅ Seed complete!');
  console.log('\n📧 Login credentials:');
  console.log('  Admin:   admin@619fitness.com / admin123');
  console.log('  Trainer: rajat@619fitness.com / trainer123');
  console.log('  Member:  rahul@gmail.com / member123\n');
}

seed().catch(console.error).finally(() => prisma.$disconnect());
