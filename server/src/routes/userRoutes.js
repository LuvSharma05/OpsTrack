const express = require('express');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');
const { listUsers } = require('../controllers/userController');

const router = express.Router();

router.get('/', protect, authorize('admin'), listUsers);

module.exports = router;
