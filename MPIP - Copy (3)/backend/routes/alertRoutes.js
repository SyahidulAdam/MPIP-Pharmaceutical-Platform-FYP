const router = require('express').Router();
const { getAlerts, acknowledgeAlert, getAlertCount } = require('../controllers/alertController');
const { verifyToken } = require('../middleware/authMiddleware');

router.use(verifyToken);

router.get('/', getAlerts);
router.get('/count', getAlertCount);
router.put('/:id/acknowledge', acknowledgeAlert);

module.exports = router;