const User = require('../models/User');

// GET /api/users: admin; used to pick an assignee. Optional ?role=engineer|admin
async function listUsers(req, res) {
  const filter = {};
  if (req.query.role === 'engineer' || req.query.role === 'admin') {
    filter.role = req.query.role;
  }
  const users = await User.find(filter).select('name email role').sort({ name: 1 });
  res.json({ data: users });
}

module.exports = { listUsers };
