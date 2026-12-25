const express = require('express');
const validate = require('../middleware/validate');
const protect = require('../middleware/auth');
const { registerSchema, loginSchema } = require('../validators/auth');
const { register, login, me } = require('../controllers/authController');

const router = express.Router();

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.get('/me', protect, me);

module.exports = router;
