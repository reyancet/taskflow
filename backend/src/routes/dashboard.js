import { Router } from 'express';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import { requireAuth } from '../middleware/auth.js';
import { getStartOfTodayUTC } from '../utils/validators.js';
import { serializeTask } from './tasks.js';

const router = Router();

router.use(requireAuth);

router.get('/summary', async (req, res, next) => {
  try {
    const userId = req.user._id;
    const startOfToday = getStartOfTodayUTC();

    const [
      total,
      todo,
      inProgress,
      completed,
      overdue,
      projectCount,
      recentTasks,
    ] = await Promise.all([
      Task.countDocuments({ owner: userId }),
      Task.countDocuments({ owner: userId, status: 'todo' }),
      Task.countDocuments({ owner: userId, status: 'in_progress' }),
      Task.countDocuments({ owner: userId, status: 'completed' }),
      Task.countDocuments({
        owner: userId,
        status: { $ne: 'completed' },
        dueDate: { $ne: null, $lt: startOfToday },
      }),
      Project.countDocuments({ owner: userId }),
      Task.find({ owner: userId })
        .populate('project', 'name')
        .sort({ updatedAt: -1 })
        .limit(6),
    ]);

    res.json({
      counts: {
        total,
        todo,
        inProgress,
        completed,
        overdue,
        projects: projectCount,
      },
      recentTasks: recentTasks.map(serializeTask),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
