const router = require('express').Router();
const { getUsers, deactivateUser, reactivateUser } = require('../controllers/userController');
const { verifyToken } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/rbacMiddleware');

router.use(verifyToken);
router.use(requireRole('admin'));

router.get('/', getUsers);
router.put('/:id/deactivate', deactivateUser);
router.put('/:id/reactivate', reactivateUser);

module.exports = router;