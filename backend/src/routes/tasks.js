import { Router } from 'express';
import Project from '../models/Project.js';
import Task, { TASK_PRIORITIES, TASK_STATUSES } from '../models/Task.js';
import { requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  assertValidObjectId,
  escapeRegex,
  parseOptionalDate,
  validateEnum,
  validateString,
} from '../utils/validators.js';

const router = Router();

router.use(requireAuth);

async function verifyOwnedProject(projectId, userId) {
  assertValidObjectId(projectId, 'projectId');
  const project = await Project.findById(projectId);
  if (!project) {
    throw new AppError('Referenced project not found', 404);
  }
  if (!project.owner.equals(userId)) {
    throw new AppError('You do not have permission to use this project', 403);
  }
  return project;
}

async function findOwnedTask(taskId, userId) {
  assertValidObjectId(taskId, 'task ID');
  const task = await Task.findById(taskId).populate('project', 'name');
  if (!task) {
    throw new AppError('Task not found', 404);
  }
  if (!task.owner.equals(userId)) {
    throw new AppError('You do not have permission to access this task', 403);
  }
  return task;
}

export function serializeTask(task) {
  const populatedProject =
    task.project && typeof task.project === 'object' && task.project._id
      ? {
          id: task.project._id.toString(),
          name: task.project.name,
        }
      : null;

  return {
    id: task._id.toString(),
    title: task.title,
    description: task.description,
    projectId: populatedProject
      ? populatedProject.id
      : task.project?.toString() || null,
    projectName: populatedProject ? populatedProject.name : null,
    ownerId: task.owner.toString(),
    assigneeName: task.assigneeName,
    status: task.status,
    priority: task.priority,
    dueDate: task.dueDate,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  };
}

router.get('/', async (req, res, next) => {
  try {
    const query = { owner: req.user._id };

    if (req.query.projectId) {
      assertValidObjectId(req.query.projectId, 'projectId');
      query.project = req.query.projectId;
    }

    if (req.query.status) {
      query.status = validateEnum(req.query.status, TASK_STATUSES, 'status');
    }

    if (req.query.priority) {
      query.priority = validateEnum(
        req.query.priority,
        TASK_PRIORITIES,
        'priority'
      );
    }

    if (typeof req.query.q === 'string' && req.query.q.trim()) {
      const search = req.query.q.trim().slice(0, 100);
      const regex = new RegExp(escapeRegex(search), 'i');
      query.$or = [{ title: regex }, { description: regex }];
    }

    const tasks = await Task.find(query)
      .populate('project', 'name')
      .sort({ createdAt: -1 });

    res.json({
      tasks: tasks.map(serializeTask),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const rawProjectId = req.body?.projectId ?? req.body?.project;
    if (!rawProjectId) {
      throw new AppError('projectId is required', 400);
    }

    await verifyOwnedProject(rawProjectId, req.user._id);

    const title = validateString(req.body?.title, {
      field: 'Task title',
      required: true,
      min: 2,
      max: 140,
    });
    const description = validateString(req.body?.description, {
      field: 'Description',
      required: false,
      min: 0,
      max: 2000,
      defaultValue: '',
    });
    const assigneeName = validateString(req.body?.assigneeName, {
      field: 'Assignee name',
      required: false,
      min: 0,
      max: 80,
      defaultValue: '',
    });

    const status =
      req.body?.status !== undefined
        ? validateEnum(req.body.status, TASK_STATUSES, 'status')
        : 'todo';
    const priority =
      req.body?.priority !== undefined
        ? validateEnum(req.body.priority, TASK_PRIORITIES, 'priority')
        : 'medium';
    const dueDate = parseOptionalDate(req.body?.dueDate, 'Due date');

    const task = await Task.create({
      title,
      description,
      project: rawProjectId,
      owner: req.user._id,
      assigneeName,
      status,
      priority,
      dueDate,
    });

    await task.populate('project', 'name');

    res.status(201).json({
      task: serializeTask(task),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const task = await findOwnedTask(req.params.id, req.user._id);
    res.json({
      task: serializeTask(task),
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const task = await findOwnedTask(req.params.id, req.user._id);
    const body = req.body || {};

    const allowedKeys = [
      'title',
      'description',
      'projectId',
      'project',
      'assigneeName',
      'status',
      'priority',
      'dueDate',
    ];
    const hasUpdate = allowedKeys.some((k) =>
      Object.prototype.hasOwnProperty.call(body, k)
    );
    if (!hasUpdate) {
      throw new AppError('Provide at least one valid field to update', 400);
    }

    if (Object.prototype.hasOwnProperty.call(body, 'title')) {
      task.title = validateString(body.title, {
        field: 'Task title',
        required: true,
        min: 2,
        max: 140,
      });
    }

    if (Object.prototype.hasOwnProperty.call(body, 'description')) {
      task.description = validateString(body.description, {
        field: 'Description',
        required: false,
        min: 0,
        max: 2000,
        defaultValue: '',
      });
    }

    if (
      Object.prototype.hasOwnProperty.call(body, 'projectId') ||
      Object.prototype.hasOwnProperty.call(body, 'project')
    ) {
      const targetProjectId = body.projectId ?? body.project;
      await verifyOwnedProject(targetProjectId, req.user._id);
      task.project = targetProjectId;
    }

    if (Object.prototype.hasOwnProperty.call(body, 'assigneeName')) {
      task.assigneeName = validateString(body.assigneeName, {
        field: 'Assignee name',
        required: false,
        min: 0,
        max: 80,
        defaultValue: '',
      });
    }

    if (Object.prototype.hasOwnProperty.call(body, 'status')) {
      task.status = validateEnum(body.status, TASK_STATUSES, 'status');
    }

    if (Object.prototype.hasOwnProperty.call(body, 'priority')) {
      task.priority = validateEnum(body.priority, TASK_PRIORITIES, 'priority');
    }

    if (Object.prototype.hasOwnProperty.call(body, 'dueDate')) {
      task.dueDate = parseOptionalDate(body.dueDate, 'Due date');
    }

    await task.save();
    await task.populate('project', 'name');

    res.json({
      task: serializeTask(task),
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const task = await findOwnedTask(req.params.id, req.user._id);
    await task.deleteOne();

    res.json({
      message: 'Task deleted successfully',
      deletedTaskId: task._id.toString(),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
