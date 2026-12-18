const User = require('../models/User');

// GET /api/users (admin)
const listUsers = async (req, res, next) => {
  try {
    const users = await User.find().sort('-createdAt'); // password hidden by schema
    res.json({ count: users.length, users });
  } catch (error) {
    next(error);
  }
};

// GET /api/users/engineers (admin) - fills the "assign to" dropdown
const listEngineers = async (req, res, next) => {
  try {
    const engineers = await User.find({ role: 'engineer' }).select('name email');
    res.json({ engineers });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/users/:id/role (admin)
const updateRole = async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot change your own role' });
    }
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role: req.body.role },
      { new: true, runValidators: true }
    );
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ user });
  } catch (error) {
    next(error);
  }
};

module.exports = { listUsers, listEngineers, updateRole };
