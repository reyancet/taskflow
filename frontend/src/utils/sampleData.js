import { projectsApi, tasksApi } from '../api/client.js';

function offsetDateISO(daysOffset) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysOffset);
  return date.toISOString().slice(0, 10);
}

export function getIndianSampleProjects() {
  return [
    {
      name: 'College Fest Portal – Utsav 2026',
      description:
        'Event registration, cultural schedule, and volunteer coordination portal for annual college fest.',
      startDate: offsetDateISO(-10),
      dueDate: offsetDateISO(14),
      tasks: [
        {
          title: 'Design Utsav 2026 event registration form',
          description:
            'Create responsive student registration form with college ID and team event selection.',
          assigneeName: 'Aarav Sharma',
          status: 'completed',
          priority: 'high',
          dueDate: offsetDateISO(-2),
        },
        {
          title: 'Build UPI QR payment verification API',
          description:
            'Verify fest pass transaction IDs and mark registrations as confirmed.',
          assigneeName: 'Priya Nair',
          status: 'in_progress',
          priority: 'high',
          dueDate: offsetDateISO(4),
        },
        {
          title: 'Publish cultural & hackathon schedule page',
          description:
            'Add auditorium timings, coordinator contacts, and rules for each event.',
          assigneeName: 'Rohan Kulkarni',
          status: 'todo',
          priority: 'medium',
          dueDate: offsetDateISO(8),
        },
      ],
    },
    {
      name: 'Kirana Store Inventory & Billing App',
      description:
        'Stock tracking, GST invoice generation, and daily sales summary for neighborhood retail stores.',
      startDate: offsetDateISO(-14),
      dueDate: offsetDateISO(20),
      tasks: [
        {
          title: 'Create GST invoice PDF layout',
          description:
            'Include CGST/SGST tax breakdown, shop GSTIN, and printable receipt format.',
          assigneeName: 'Ananya Verma',
          status: 'in_progress',
          priority: 'high',
          dueDate: offsetDateISO(3),
        },
        {
          title: 'Add low-stock alert threshold for groceries',
          description:
            'Highlight rice, atta, and cooking oil items when stock drops below minimum units.',
          assigneeName: 'Karthik Iyer',
          status: 'todo',
          priority: 'medium',
          dueDate: offsetDateISO(10),
        },
        {
          title: 'Import sample FMCG product catalog',
          description:
            'Load initial MRP, unit size, and category tags for 50 common grocery items.',
          assigneeName: 'Sneha Patel',
          status: 'completed',
          priority: 'low',
          dueDate: offsetDateISO(-5),
        },
      ],
    },
    {
      name: 'Campus Placement Prep Tracker',
      description:
        'Track DSA practice sheets, mock interviews, and company application deadlines for final-year students.',
      startDate: offsetDateISO(-20),
      dueDate: offsetDateISO(10),
      tasks: [
        {
          title: 'Update TCS & Infosys aptitude mock test links',
          description:
            'Verify quantitative and logical reasoning practice sets before campus drive.',
          assigneeName: 'Vikram Joshi',
          status: 'todo',
          priority: 'high',
          dueDate: offsetDateISO(-2),
        },
        {
          title: 'Review system design interview notes',
          description:
            'Summarize REST API scaling, caching, and database indexing examples.',
          assigneeName: 'Meera Krishnan',
          status: 'completed',
          priority: 'medium',
          dueDate: offsetDateISO(-1),
        },
        {
          title: 'Schedule peer mock interviews for Batch B',
          description:
            'Assign 30-minute slots for backend and React portfolio project walkthroughs.',
          assigneeName: 'Siddharth Rao',
          status: 'in_progress',
          priority: 'medium',
          dueDate: offsetDateISO(5),
        },
      ],
    },
  ];
}

export async function seedIndianSampleData() {
  const sampleProjects = getIndianSampleProjects();

  for (const item of sampleProjects) {
    const { tasks, ...projectPayload } = item;
    const projectRes = await projectsApi.create(projectPayload);
    const projectId = projectRes?.project?.id;
    if (!projectId) continue;

    for (const task of tasks) {
      await tasksApi.create({
        ...task,
        projectId,
      });
    }
  }
}
