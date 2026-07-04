const router = require('express').Router();
const { login, register } = require('../controllers/authController');
const { verifyToken } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/rbacMiddleware');

router.post('/login', login);
router.post('/register', verifyToken, requireRole('admin'), register);

module.exports = router;