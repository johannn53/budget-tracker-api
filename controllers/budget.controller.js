const db = require('../config/db');

const setBudget = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { category, amount, month } = req.body;

    if (!category || !amount || !month) {
      return res.status(401).json({
        message: 'Category, amount, month are required',
      });
    }

    const check = await db.query(`SELECT * FROM budgets WHERE user_id = $1 AND category = $2 and month = $3`, [userId, category, month]);

    let result;

    if (check.rows.length) {
      result = await db.query(`UPDATE budgets SET amount = $1 WHERE user_id = $2 AND category = $3 AND month = $4 RETURNING *`, [
        amount,
        userId,
        category,
        month,
      ]);
    } else {
      result = await db.query(`INSERT INTO budgets (user_id, category, amount, month) VALUES ($1, $2, $3, $4) RETURNING *`, [
        userId,
        category,
        amount,
        month,
      ]);
    }

    return res.status(200).json({
      message: 'Budget Saved',
      budget: result.rows[0],
    });
  } catch (error) {
    console.error('Set budget error:', error.message);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

const getBudget = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { month } = req.query;

    if (!month) {
      return res.status(400).json({
        message: 'Month is required',
      });
    }

    const result = await db.query(
      `
      SELECT
        b.category,
        b.amount,
        COALESCE(SUM(t.amount), 0) AS total_spent,
        (b.amount - COALESCE(SUM(t.amount), 0)) AS remaining,
        CASE
          WHEN COALESCE(SUM(t.amount), 0) > b.amount THEN 'exceed'
          ELSE 'under'
        END AS status
      FROM budgets b
      LEFT JOIN transactions t
        ON b.user_id = t.user_id AND b.category = t.category AND TO_CHAR(t.date, 'YYYY-MM') = b.month
      WHERE b.user_id = $1 AND b.month = $2
      GROUP BY b.id
      ORDER BY b.category;
      `,
      [userId, month]
    );

    return res.status(200).json({
      message: 'Budgets fetched',
      data: result.rows,
    });
  } catch (error) {
    console.error('Get budget error:', err.message);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = { setBudget, getBudget };
