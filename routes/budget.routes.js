const express = require('express');
const router = express.Router();
const verifyToken = require('../middlewares/auth.middleware');
const { setBudget, getBudget } = require('../controllers/budget.controller');

router.post('/', verifyToken, setBudget);
router.get('/', verifyToken, getBudget);

module.exports = router;
