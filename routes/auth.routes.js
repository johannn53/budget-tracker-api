const express = require('express');
const router = express.Router();

const { registerUser, loginUser, updatePassword } = require('../controllers/auth.controller');
const verifyToken = require('../middlewares/auth.middleware');

router.post('/register', registerUser);
router.post('/login', loginUser);
router.put('/password', verifyToken, updatePassword);
router.get('/me', verifyToken, (req, res) => {
  res.json({
    message: 'Authenticated user',
    user: req.user,
  });
});

module.exports = router;
