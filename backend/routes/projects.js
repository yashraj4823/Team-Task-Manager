const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Project = require('../models/Project');
const Task = require('../models/Task');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { loadProject, requireAdmin } = require('../middleware/projectAccess');

// @route  GET /api/projects
// @desc   Get all projects for current user
// @access Private
router.get('/', protect, async (req, res, next) => {
  try {
    const projects = await Project.find({ 'members.user': req.user._id })
      .populate('owner', 'name email')
      .populate('members.user', 'name email')
      .sort({ updatedAt: -1 });

    res.json({ success: true, projects });
  } catch (err) {
    next(err);
  }
});

// @route  POST /api/projects
// @desc   Create a new project
// @access Private
router.post(
  '/',
  protect,
  [
    body('name').trim().notEmpty().withMessage('Project name is required'),
    body('description').optional().trim(),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    try {
      const { name, description } = req.body;
      const project = await Project.create({
        name,
        description,
        owner: req.user._id,
        members: [{ user: req.user._id, role: 'Admin' }],
      });

      await project.populate('owner', 'name email');
      await project.populate('members.user', 'name email');

      res.status(201).json({ success: true, project });
    } catch (err) {
      next(err);
    }
  }
);

// @route  GET /api/projects/:id
// @desc   Get single project
// @access Private (member)
router.get('/:id', protect, loadProject, async (req, res) => {
  await req.project.populate('owner', 'name email');
  res.json({ success: true, project: req.project, role: req.memberRole });
});

// @route  PUT /api/projects/:id
// @desc   Update project
// @access Private (Admin)
router.put(
  '/:id',
  protect,
  loadProject,
  requireAdmin,
  [
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
    body('status').optional().isIn(['Active', 'Completed', 'Archived']),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    try {
      const { name, description, status } = req.body;
      if (name !== undefined) req.project.name = name;
      if (description !== undefined) req.project.description = description;
      if (status !== undefined) req.project.status = status;

      await req.project.save();
      res.json({ success: true, project: req.project });
    } catch (err) {
      next(err);
    }
  }
);

// @route  DELETE /api/projects/:id
// @desc   Delete project (and all tasks)
// @access Private (Admin/Owner)
router.delete('/:id', protect, loadProject, requireAdmin, async (req, res, next) => {
  try {
    await Task.deleteMany({ project: req.project._id });
    await req.project.deleteOne();
    res.json({ success: true, message: 'Project deleted' });
  } catch (err) {
    next(err);
  }
});

// @route  POST /api/projects/:id/members
// @desc   Add member to project
// @access Private (Admin)
router.post(
  '/:id/members',
  protect,
  loadProject,
  requireAdmin,
  [
    body('userId').notEmpty().withMessage('userId is required'),
    body('role').optional().isIn(['Admin', 'Member']),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    try {
      const { userId, role = 'Member' } = req.body;

      const userExists = await User.findById(userId);
      if (!userExists) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }

      const alreadyMember = req.project.members.some(
        (m) => m.user._id.toString() === userId
      );
      if (alreadyMember) {
        return res.status(409).json({ success: false, message: 'User is already a member' });
      }

      req.project.members.push({ user: userId, role });
      await req.project.save();
      await req.project.populate('members.user', 'name email');

      res.json({ success: true, project: req.project });
    } catch (err) {
      next(err);
    }
  }
);

// @route  PUT /api/projects/:id/members/:userId
// @desc   Update member role
// @access Private (Admin)
router.put(
  '/:id/members/:userId',
  protect,
  loadProject,
  requireAdmin,
  async (req, res, next) => {
    try {
      const { role } = req.body;
      if (!['Admin', 'Member'].includes(role)) {
        return res.status(400).json({ success: false, message: 'Invalid role' });
      }

      const member = req.project.members.find(
        (m) => m.user._id.toString() === req.params.userId
      );
      if (!member) {
        return res.status(404).json({ success: false, message: 'Member not found' });
      }

      // Prevent removing the last admin
      if (role === 'Member') {
        const adminCount = req.project.members.filter((m) => m.role === 'Admin').length;
        if (adminCount === 1 && member.role === 'Admin') {
          return res.status(400).json({ success: false, message: 'Project must have at least one Admin' });
        }
      }

      member.role = role;
      await req.project.save();
      res.json({ success: true, project: req.project });
    } catch (err) {
      next(err);
    }
  }
);

// @route  DELETE /api/projects/:id/members/:userId
// @desc   Remove member from project
// @access Private (Admin)
router.delete(
  '/:id/members/:userId',
  protect,
  loadProject,
  requireAdmin,
  async (req, res, next) => {
    try {
      const targetId = req.params.userId;

      // Cannot remove the owner
      if (req.project.owner.toString() === targetId) {
        return res.status(400).json({ success: false, message: 'Cannot remove project owner' });
      }

      req.project.members = req.project.members.filter(
        (m) => m.user._id.toString() !== targetId
      );
      await req.project.save();
      res.json({ success: true, project: req.project });
    } catch (err) {
      next(err);
    }
  }
);

// @route  GET /api/projects/:id/stats
// @desc   Get project task statistics
// @access Private (member)
router.get('/:id/stats', protect, loadProject, async (req, res, next) => {
  try {
    const tasks = await Task.find({ project: req.project._id });
    const now = new Date();

    const stats = {
      total: tasks.length,
      todo: tasks.filter((t) => t.status === 'Todo').length,
      inProgress: tasks.filter((t) => t.status === 'In Progress').length,
      review: tasks.filter((t) => t.status === 'Review').length,
      done: tasks.filter((t) => t.status === 'Done').length,
      overdue: tasks.filter(
        (t) => t.dueDate && t.status !== 'Done' && new Date(t.dueDate) < now
      ).length,
    };

    res.json({ success: true, stats });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
