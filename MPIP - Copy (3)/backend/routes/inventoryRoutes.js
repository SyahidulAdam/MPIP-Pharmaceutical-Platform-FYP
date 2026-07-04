const router = require('express').Router();
const { getInventory, addBatch, updateQuantity, getMedicines, getLocations, deleteInventory, subtractQuantity  } = require('../controllers/inventoryController');
const { verifyToken } = require('../middleware/authMiddleware');

router.use(verifyToken);

router.get('/', getInventory);
router.post('/add', addBatch);
router.put('/:id', updateQuantity);
router.get('/medicines', getMedicines);
router.get('/locations', getLocations);
router.delete('/:id', deleteInventory);
router.put('/:id/subtract', subtractQuantity);

module.exports = router;