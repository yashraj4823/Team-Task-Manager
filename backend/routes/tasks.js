const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Task = require('../models/Task');
const Project = require('../models/Project');
const { protect } = require('../middleware/auth');
const { loadProject, requireAdmin } = require('../middleware/projectAccess');

// Helper: verify user is member of the task's project
const verifyProjectMember = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

    req.params.projectId = task.project.toString();
    req.task = task;
    next();
  } catch (err) {
    next(err);
  }
};

// @route  GET /api/tasks/project/:projectId
// @desc   Get all tasks for a project
// @access Private (member)
router.get('/project/:projectId', protect, loadProject, async (req, res, next) => {
  try {
    const filter = { project: req.project._id };

    if (req.query.status) filter.status = req.query.status;
    if (req.query.priority) filter.priority = req.query.priority;
    if (req.query.assignedTo) filter.assignedTo = req.query.assignedTo;

    const tasks = await Task.find(filter)
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    res.json({ success: true, tasks });
  } catch (err) {
    next(err);
  }
});

// @route  GET /api/tasks/my
// @desc   Get tasks assigned to current user across all projects
// @access Private
router.get('/my', protect, async (req, res, next) => {
  try {
    const tasks = await Task.find({ assignedTo: req.user._id })
      .populate('project', 'name status')
      .populate('createdBy', 'name email')
      .sort({ dueDate: 1, createdAt: -1 });

    res.json({ success: true, tasks });
  } catch (err) {
    next(err);
  }
});

// @route  GET /api/tasks/dashboard
// @desc   Dashboard summary for current user
// @access Private
router.get('/dashboard', protect, async (req, res, next) => {
  try {
    const now = new Date();

    // Projects the user belongs to
    const projects = await Project.find({ 'members.user': req.user._id }).select('_id');
    const projectIds = projects.map((p) => p._id);

    const [myTasks, allProjectTasks] = await Promise.all([
      Task.find({ assignedTo: req.user._id })
        .populate('project', 'name')
        .populate('assignedTo', 'name email')
        .sort({ dueDate: 1 })
        .limit(10),
      Task.find({ project: { $in: projectIds } }),
    ]);

    const overdueTasks = await Task.find({
      assignedTo: req.user._id,
      dueDate: { $lt: now },
      status: { $ne: 'Done' },
    })
      .populate('project', 'name')
      .sort({ dueDate: 1 });

    const stats = {
      totalProjects: projectIds.length,
      myTasksCount: myTasks.length,
      overdueCount: overdueTasks.length,
      byStatus: {
        todo: allProjectTasks.filter((t) => t.status === 'Todo').length,
        inProgress: allProjectTasks.filter((t) => t.status === 'In Progress').length,
        review: allProjectTasks.filter((t) => t.status === 'Review').length,
        done: allProjectTasks.filter((t) => t.status === 'Done').length,
      },
    };

    res.json({ success: true, stats, myTasks, overdueTasks });
  } catch (err) {
    next(err);
  }
});

// @route  POST /api/tasks/project/:projectId
// @desc   Create a task in a project
// @access Private (member; Admin can assign to anyone)
router.post(
  '/project/:projectId',
  protect,
  loadProject,
  [
    body('title').trim().notEmpty().withMessage('Task title is required'),
    body('status').optional().isIn(['Todo', 'In Progress', 'Review', 'Done']),
    body('priority').optional().isIn(['Low', 'Medium', 'High']),
    body('dueDate').optional({ nullable: true }).isISO8601().withMessage('Invalid date'),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    try {
      const { title, description, assignedTo, status, priority, dueDate, tags } = req.body;

      // Validate assignee is a project member
      if (assignedTo) {
        const isMember = req.project.members.some(
          (m) => m.user._id.toString() === assignedTo
        );
        if (!isMember) {
          return res.status(400).json({ success: false, message: 'Assignee must be a project member' });
        }
      }

      const task = await Task.create({
        title,
        description,
        project: req.project._id,
        assignedTo: assignedTo || null,
        createdBy: req.user._id,
        status,
        priority,
        dueDate: dueDate || null,
        tags: tags || [],
      });

      await task.populate('assignedTo', 'name email');
      await task.populate('createdBy', 'name email');

      res.status(201).json({ success: true, task });
    } catch (err) {
      next(err);
    }
  }
);

// @route  GET /api/tasks/:id
// @desc   Get single task
// @access Private (project member)
router.get('/:id', protect, verifyProjectMember, loadProject, async (req, res, next) => {
  try {
    await req.task.populate('assignedTo', 'name email');
    await req.task.populate('createdBy', 'name email');
    await req.task.populate('project', 'name');
    res.json({ success: true, task: req.task });
  } catch (err) {
    next(err);
  }
});

// @route  PUT /api/tasks/:id
// @desc   Update a task
// @access Private (Admin can update all fields; Member can update status of assigned tasks)
router.put(
  '/:id',
  protect,
  verifyProjectMember,
  loadProject,
  [
    body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
    body('status').optional().isIn(['Todo', 'In Progress', 'Review', 'Done']),
    body('priority').optional().isIn(['Low', 'Medium', 'High']),
    body('dueDate').optional({ nullable: true }).isISO8601().withMessage('Invalid date'),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    try {
      const task = req.task;
      const isAdmin = req.memberRole === 'Admin';
      const isAssignee =
        task.assignedTo && task.assignedTo.toString() === req.user._id.toString();
      const isCreator = task.createdBy.toString() === req.user._id.toString();

      if (!isAdmin && !isAssignee && !isCreator) {
        return res.status(403).json({ success: false, message: 'Not authorized to update this task' });
      }

      const { title, description, assignedTo, status, priority, dueDate, tags } = req.body;

      // Only admins can reassign tasks or change priority/due date
      if (isAdmin) {
        if (title !== undefined) task.title = title;
        if (description !== undefined) task.description = description;
        if (priority !== undefined) task.priority = priority;
        if (dueDate !== undefined) task.dueDate = dueDate || null;
        if (tags !== undefined) task.tags = tags;
        if (assignedTo !== undefined) {
          if (assignedTo) {
            const isMember = req.project.members.some(
              (m) => m.user._id.toString() === assignedTo
            );
            if (!isMember) {
              return res.status(400).json({ success: false, message: 'Assignee must be a project member' });
            }
          }
          task.assignedTo = assignedTo || null;
        }
      }

      // Members can update status of their own tasks
      if (status !== undefined) task.status = status;

      await task.save();
      await task.populate('assignedTo', 'name email');
      await task.populate('createdBy', 'name email');

      res.json({ success: true, task });
    } catch (err) {
      next(err);
    }
  }
);

// @route  DELETE /api/tasks/:id
// @desc   Delete a task
// @access Private (Admin or task creator)
router.delete('/:id', protect, verifyProjectMember, loadProject, async (req, res, next) => {
  try {
    const isAdmin = req.memberRole === 'Admin';
    const isCreator = req.task.createdBy.toString() === req.user._id.toString();

    if (!isAdmin && !isCreator) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this task' });
    }

    await req.task.deleteOne();
    res.json({ success: true, message: 'Task deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
