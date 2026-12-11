import { Router } from 'express';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import { requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  assertValidObjectId,
  parseOptionalDate,
  validateString,
} from '../utils/validators.js';

const router = Router();

router.use(requireAuth);

async function findOwnedProject(projectId, userId) {
  assertValidObjectId(projectId, 'project ID');
  const project = await Project.findById(projectId);
  if (!project) {
    throw new AppError('Project not found', 404);
  }
  if (!project.owner.equals(userId)) {
    throw new AppError('You do not have permission to access this project', 403);
  }
  return project;
}

function serializeProject(project, stats = null) {
  return {
    id: project._id.toString(),
    name: project.name,
    description: project.description,
    startDate: project.startDate,
    dueDate: project.dueDate,
    ownerId: project.owner.toString(),
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
    ...(stats ? { taskStats: stats } : {}),
  };
}

async function getProjectTaskStats(projectId, userId) {
  const [total, todo, inProgress, completed] = await Promise.all([
    Task.countDocuments({ project: projectId, owner: userId }),
    Task.countDocuments({ project: projectId, owner: userId, status: 'todo' }),
    Task.countDocuments({
      project: projectId,
      owner: userId,
      status: 'in_progress',
    }),
    Task.countDocuments({
      project: projectId,
      owner: userId,
      status: 'completed',
    }),
  ]);
  return { total, todo, inProgress, completed };
}

function validateProjectDateRange(startDate, dueDate) {
  if (startDate && dueDate && dueDate < startDate) {
    throw new AppError('Due date cannot be earlier than start date', 400);
  }
}

router.get('/', async (req, res, next) => {
  try {
    const projects = await Project.find({ owner: req.user._id }).sort({ createdAt: -1 });
    const projectIds = projects.map((p) => p._id);

    const counts = await Task.aggregate([
      { $match: { owner: req.user._id, project: { $in: projectIds } } },
      {
        $group: {
          _id: '$project',
          total: { $sum: 1 },
          todo: {
            $sum: { $cond: [{ $eq: ['$status', 'todo'] }, 1, 0] },
          },
          inProgress: {
            $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] },
          },
          completed: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
          },
        },
      },
    ]);

    const statsMap = new Map(
      counts.map((c) => [
        c._id.toString(),
        {
          total: c.total,
          todo: c.todo,
          inProgress: c.inProgress,
          completed: c.completed,
        },
      ])
    );

    res.json({
      projects: projects.map((project) =>
        serializeProject(
          project,
          statsMap.get(project._id.toString()) || {
            total: 0,
            todo: 0,
            inProgress: 0,
            completed: 0,
          }
        )
      ),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const name = validateString(req.body?.name, {
      field: 'Project name',
      required: true,
      min: 2,
      max: 100,
    });
    const description = validateString(req.body?.description, {
      field: 'Description',
      required: false,
      min: 0,
      max: 1000,
      defaultValue: '',
    });
    const startDate = parseOptionalDate(req.body?.startDate, 'Start date');
    const dueDate = parseOptionalDate(req.body?.dueDate, 'Due date');
    validateProjectDateRange(startDate, dueDate);

    const project = await Project.create({
      name,
      description,
      startDate,
      dueDate,
      owner: req.user._id,
    });

    res.status(201).json({
      project: serializeProject(project, {
        total: 0,
        todo: 0,
        inProgress: 0,
        completed: 0,
      }),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id);
    const stats = await getProjectTaskStats(project._id, req.user._id);

    res.json({
      project: serializeProject(project, stats),
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id);
    const body = req.body || {};

    const hasName = Object.prototype.hasOwnProperty.call(body, 'name');
    const hasDescription = Object.prototype.hasOwnProperty.call(body, 'description');
    const hasStartDate = Object.prototype.hasOwnProperty.call(body, 'startDate');
    const hasDueDate = Object.prototype.hasOwnProperty.call(body, 'dueDate');

    if (!hasName && !hasDescription && !hasStartDate && !hasDueDate) {
      throw new AppError(
        'Provide at least one field to update (name, description, startDate, or dueDate)',
        400
      );
    }

    if (hasName) {
      project.name = validateString(body.name, {
        field: 'Project name',
        required: true,
        min: 2,
        max: 100,
      });
    }

    if (hasDescription) {
      project.description = validateString(body.description, {
        field: 'Description',
        required: false,
        min: 0,
        max: 1000,
        defaultValue: '',
      });
    }

    if (hasStartDate) {
      project.startDate = parseOptionalDate(body.startDate, 'Start date');
    }

    if (hasDueDate) {
      project.dueDate = parseOptionalDate(body.dueDate, 'Due date');
    }

    validateProjectDateRange(project.startDate, project.dueDate);
    await project.save();

    const stats = await getProjectTaskStats(project._id, req.user._id);

    res.json({
      project: serializeProject(project, stats),
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const project = await findOwnedProject(req.params.id, req.user._id);

    const deleteTasksResult = await Task.deleteMany({
      project: project._id,
      owner: req.user._id,
    });
    await project.deleteOne();

    res.json({
      message: 'Project and its tasks deleted successfully',
      deletedProjectId: project._id.toString(),
      deletedTasksCount: deleteTasksResult.deletedCount || 0,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
