const Project = require('../models/Project');

/**
 * Attach project to req and verify membership.
 * Sets req.project and req.memberRole.
 */
exports.loadProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.projectId || req.params.id)
      .populate('members.user', 'name email');

    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    const member = project.members.find(
      (m) => m.user._id.toString() === req.user._id.toString()
    );

    if (!member) {
      return res.status(403).json({ success: false, message: 'Access denied: not a project member' });
    }

    req.project = project;
    req.memberRole = member.role;
    next();
  } catch (err) {
    next(err);
  }
};

/**
 * Require Admin role within the project.
 * Must be used after loadProject.
 */
exports.requireAdmin = (req, res, next) => {
  if (req.memberRole !== 'Admin') {
    return res.status(403).json({ success: false, message: 'Admin access required' });
  }
  next();
};
