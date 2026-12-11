import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import Project from './models/Project.js';
import Task from './models/Task.js';

function offsetDate(daysOffset) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysOffset);
  return new Date(date.toISOString().slice(0, 10));
}

async function seed() {
  await connectDB(process.env.MONGODB_URI);

  const targetEmail = (process.argv[2] || process.env.SEED_EMAIL || 'aarav.sharma@taskflow.in')
    .trim()
    .toLowerCase();
  let user = await User.findOne({ email: targetEmail });

  if (!user) {
    if (targetEmail !== 'aarav.sharma@taskflow.in') {
      throw new Error(
        `No user found with email "${targetEmail}". Register first, then re-run seed.`
      );
    }
    const passwordHash = await bcrypt.hash('Demo@1234', 10);
    user = await User.create({
      name: 'Aarav Sharma',
      email: targetEmail,
      passwordHash,
    });
    console.log(`Created demo user: ${targetEmail} (password: Demo@1234)`);
  } else {
    console.log(`Using existing user: ${targetEmail}`);
  }

  const existingProjects = await Project.countDocuments({ owner: user._id });
  if (existingProjects > 0) {
    console.log(
      `Demo user already has ${existingProjects} project(s). Skipping duplicate seed.`
    );
    await mongoose.disconnect();
    return;
  }

  const sampleProjects = [
    {
      name: 'College Fest Portal – Utsav 2026',
      description:
        'Event registration, cultural schedule, and volunteer coordination portal for annual college fest.',
      startDate: offsetDate(-10),
      dueDate: offsetDate(14),
      tasks: [
        {
          title: 'Design Utsav 2026 event registration form',
          description:
            'Create responsive student registration form with college ID and team event selection.',
          assigneeName: 'Aarav Sharma',
          status: 'completed',
          priority: 'high',
          dueDate: offsetDate(-2),
        },
        {
          title: 'Build UPI QR payment verification API',
          description:
            'Verify fest pass transaction IDs and mark registrations as confirmed.',
          assigneeName: 'Priya Nair',
          status: 'in_progress',
          priority: 'high',
          dueDate: offsetDate(4),
        },
        {
          title: 'Publish cultural & hackathon schedule page',
          description:
            'Add auditorium timings, coordinator contacts, and rules for each event.',
          assigneeName: 'Rohan Kulkarni',
          status: 'todo',
          priority: 'medium',
          dueDate: offsetDate(8),
        },
      ],
    },
    {
      name: 'Kirana Store Inventory & Billing App',
      description:
        'Stock tracking, GST invoice generation, and daily sales summary for neighborhood retail stores.',
      startDate: offsetDate(-14),
      dueDate: offsetDate(20),
      tasks: [
        {
          title: 'Create GST invoice PDF layout',
          description:
            'Include CGST/SGST tax breakdown, shop GSTIN, and printable receipt format.',
          assigneeName: 'Ananya Verma',
          status: 'in_progress',
          priority: 'high',
          dueDate: offsetDate(3),
        },
        {
          title: 'Add low-stock alert threshold for groceries',
          description:
            'Highlight rice, atta, and cooking oil items when stock drops below minimum units.',
          assigneeName: 'Karthik Iyer',
          status: 'todo',
          priority: 'medium',
          dueDate: offsetDate(10),
        },
        {
          title: 'Import sample FMCG product catalog',
          description:
            'Load initial MRP, unit size, and category tags for 50 common grocery items.',
          assigneeName: 'Sneha Patel',
          status: 'completed',
          priority: 'low',
          dueDate: offsetDate(-5),
        },
      ],
    },
    {
      name: 'Campus Placement Prep Tracker',
      description:
        'Track DSA practice sheets, mock interviews, and company application deadlines for final-year students.',
      startDate: offsetDate(-20),
      dueDate: offsetDate(10),
      tasks: [
        {
          title: 'Update TCS & Infosys aptitude mock test links',
          description:
            'Verify quantitative and logical reasoning practice sets before campus drive.',
          assigneeName: 'Vikram Joshi',
          status: 'todo',
          priority: 'high',
          dueDate: offsetDate(-2),
        },
        {
          title: 'Review system design interview notes',
          description:
            'Summarize REST API scaling, caching, and database indexing examples.',
          assigneeName: 'Meera Krishnan',
          status: 'completed',
          priority: 'medium',
          dueDate: offsetDate(-1),
        },
        {
          title: 'Schedule peer mock interviews for Batch B',
          description:
            'Assign 30-minute slots for backend and React portfolio project walkthroughs.',
          assigneeName: 'Siddharth Rao',
          status: 'in_progress',
          priority: 'medium',
          dueDate: offsetDate(5),
        },
      ],
    },
  ];

  for (const item of sampleProjects) {
    const { tasks, ...projectFields } = item;
    const project = await Project.create({
      ...projectFields,
      owner: user._id,
    });

    await Task.insertMany(
      tasks.map((task) => ({
        ...task,
        project: project._id,
        owner: user._id,
      }))
    );
  }

  console.log('Seeded 3 Indian sample projects and 9 tasks successfully.');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
