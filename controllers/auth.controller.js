const bcrypt = require('bcrypt');
const db = require('../config/db');
const jwt = require('jsonwebtoken');

const registerUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        message: 'Email and Password are required',
      });
    }

    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    const result = await db.query('INSERT INTO users (email, password) VALUES ($1, $2) RETURNING id, email, created_at', [
      email,
      hashedPassword,
    ]);

    return res.status(201).json({
      message: 'User Registered Successfully',
      user: result.rows[0],
    });
  } catch (error) {
    console.error('Register error:', err.message);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: 'Email and Passwrod are required',
      });
    }

    const userResult = await db.query('SELECT * FROM users WHERE email = $1', [email]);

    if (!userResult.rows.length) {
      return res.status(404).json({
        message: 'User not found',
      });
    }
    const user = userResult.rows[0];

    const isPasswordMatch = await bcrypt.compare(password, user.password);

    if (!isPasswordMatch) {
      return res.status(401).json({
        message: 'Invalid Credentials',
      });
    }

    const token = jwt.sign(
      {
        userId: user.id,
        email: user.email,
      },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    return res.status(200).json({
      message: 'Login Success',
      token,
    });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// UPDATE PASSWORD
const updatePassword = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { newPassword, oldPassword } = req.body;

    if (!newPassword || !oldPassword) {
      return res.status(400).json({
        message: 'New Password and Old Password are required',
      });
    }

    const result = await db.query(
      `
        SELECT * FROM users WHERE id = $1`,
      [userId]
    );

    const user = result.rows[0];

    const isPasswordMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isPasswordMatch) {
      return res.status(400).json({
        message: 'Old password does not match',
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await db.query(
      `
        UPDATE users SET password = $1 WHERE id = $2`,
      [hashedPassword, userId]
    );

    return res.status(200).json({
      message: 'Password Updated',
    });
  } catch (error) {
    console.error('Update password error:', error.message);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = { registerUser, loginUser, updatePassword };
