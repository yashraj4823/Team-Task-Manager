const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { protect } = require('../middleware/auth');

// @route  GET /api/users/search?q=email
// @desc   Search users by email or name (for adding to projects)
// @access Private
router.get('/search', protect, async (req, res, next) => {
  try {
    const q = req.query.q || '';
    if (q.length < 2) {
      return res.json({ success: true, users: [] });
    }

    const users = await User.find({
      $or: [
        { email: { $regex: q, $options: 'i' } },
        { name: { $regex: q, $options: 'i' } },
      ],
      _id: { $ne: req.user._id },
    })
      .select('name email')
      .limit(10);

    res.json({ success: true, users });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
