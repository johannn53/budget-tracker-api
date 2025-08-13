const { Parser } = require('json2csv');
const fs = require('fs');
const path = require('path');
const db = require('../config/db');

// CREATE NEW TRANSACTION
const createTransaction = async (req, res) => {
  try {
    const { amount, type, description, category, date } = req.body;
    const userId = req && req.user && req.user.userId;

    if (!amount || !type) {
      return res.status(401).json({
        message: 'Amount and Type are required',
      });
    }

    if (!['income', 'expense'].includes(type)) {
      return res.status(400).json({
        message: 'Type must be income or expense',
      });
    }

    const result = await db.query(
      'INSERT INTO transactions (user_id, amount, type, description, category, date) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [userId, amount, type, description || null, category || null, date || null]
    );

    return res.status(200).json({
      message: 'Transaction Created',
      transaction: result.rows[0],
    });
  } catch (error) {
    console.error('Create transaction error:', error.message);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// GET TRANSACTION BY USER LOGIN
const getTransactions = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { month, category, type, limit = 10, page = 1 } = req.query;

    if (!userId) {
      return res.status(404).json({
        message: 'User not found',
      });
    }

    // FILTER CONFIG
    const conditions = ['user_id = $1']; // will be included later in where clause
    const values = [userId]; // value from parameter $1
    let paramIndex = 2; // to define next param ($2, $3, ...)

    // FILTER BY MONTH
    if (month) {
      conditions.push(`TO_CHAR(date, 'YYYY-MM') = $${paramIndex++}`); // change column date to string like '2025-07'
      values.push(month);
    }

    // FILTER BY CATEGORY
    if (category) {
      conditions.push(`category = $${paramIndex}`);
      values.push(category);
      paramIndex++;
    }

    // fILTER BY TYPE
    if (type) {
      conditions.push(`type = $${paramIndex}`);
      values.push(type);
      paramIndex++;
    }

    // PAGINATION, DEFAULT LIMIT IS 10
    const parsedLimit = parseInt(limit, 10);
    const parsedPage = parseInt(page, 10);
    const offset = (parsedPage - 1) * parsedLimit;

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    // QUERY TO COUNT TOTAL DATA
    const countQuery = `SELECT COUNT(*) FROM transactions ${whereClause}`;
    const countValues = [...values];
    const countResult = await db.query(countQuery, countValues);
    const total = parseInt(countResult.rows[0].count, 10);

    const query = `
    SELECT * FROM transactions
    ${whereClause}
    ORDER BY date DESC
    LIMIT $${paramIndex++}
    OFFSET $${paramIndex}`;

    values.push(parsedLimit, offset);

    const result = await db.query(query, values);

    if (!result.rows.length) {
      return res.status(401).json({
        message: 'No transaction created yet',
      });
    }

    return res.status(200).json({
      message: 'Transactions fetched',
      data: result.rows,
      pagination: {
        total,
        limit: parsedLimit,
        page: parsedPage,
        nextPage: parsedPage * parsedLimit < total ? parsedPage + 1 : null,
        prevPage: parsedPage > 1 ? parsedPage - 1 : null,
      },
    });
  } catch (error) {
    console.error('Fetch transaction error:', error.message);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// GET TRANSACTION BY ID
const getTransactionById = async (req, res) => {
  try {
    const userId = req.user.userId;
    const transactionId = req.params.id;

    if (!userId) {
      return res.status(400).json({
        message: 'User not found',
      });
    }

    const result = await db.query(`SELECT * FROM transactions WHERE id = $1 AND user_id = $2`, [transactionId, userId]);

    if (!result.rows.length) {
      return res.status(400).json({
        message: 'Transaction not found',
      });
    }

    return res.status(200).json({
      message: 'Transaction fetched',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Fetch transaction by ID error:', error.message);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// GET TRANSACTION SUMMARY
const getTransactionSummary = async (req, res) => {
  try {
    const userId = req.user.userId;
    if (!userId) {
      return res.status(404).json({
        message: 'User not found',
      });
    }

    const result = await db.query(
      `
      SELECT
      SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) AS total_income,
        SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS total_expense
        FROM transactions
        WHERE user_id = $1`,
      [userId]
    );
    const summary = result.rows[0];
    const totalIncome = parseFloat(summary.total_income || 0);
    const totalExpense = parseFloat(summary.total_expense || 0);
    const balance = totalIncome - totalExpense;

    return res.status(200).json({
      message: 'Transaction Summary Fetched',
      summary: {
        total_income: totalIncome,
        total_expense: totalExpense,
        balance,
      },
    });
  } catch (error) {
    console.error('Summary error:', error.message);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const getTransactionSummaryByCategory = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { type } = req.query;

    if (!userId) {
      return res.status(200).json({
        message: 'Nuser not found',
      });
    }

    const values = [userId];
    let query = `SELECT category, SUM(amount) AS total
        FROM transactions
        WHERE user_id = $1`;

    if (type) {
      query += `AND type = $2`;
      values.push(type);
    }

    query += ` GROUP BY category ORDER BY total DESC`;

    const result = await db.query(query, values);

    if (!result.rows.length) {
      return res.status(200).json({
        message: 'No transaction',
      });
    }

    return res.status(200).json({
      message: 'Transaction Summary Fetched',
      transaction: result.rows,
    });
  } catch (error) {}
};

// UPDATE TRANSACTION BY ID
const updateTransaction = async (req, res) => {
  try {
    const userId = req.user.userId;
    const transactionId = req.params.id;
    const { amount, type, description, category, date } = req.body;

    const check = await db.query('SELECT * FROM transactions WHERE id = $1 AND user_id = $2', [transactionId, userId]);
    if (!check.rows.length) {
      return res.status(404).json({
        message: 'No transaction found',
      });
    }

    const result = await db.query(
      `UPDATE transactions
        SET amount = $1,
        type = $2,
        description = $3,
        category = $4,
        date = $5
        WHERE id = $6
        RETURNING *`,
      [amount, type, description || null, category || null, date || null, transactionId]
    );

    return res.status(200).json({
      message: 'Transaction Updated',
      transaction: result.rows[0],
    });
  } catch (error) {
    console.error('Update transaction error:', error.message);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// DELETE TRANSACTION
const deleteTransaction = async (req, res) => {
  const userId = req.user.userId;
  const transactionId = req.params.id;

  const check = await db.query('SELECT * FROM transactions WHERE id = $1 AND user_id = $2', [transactionId, userId]);

  if (!check.rows.length) {
    return res.status(404).json({
      message: 'Transaction not found',
    });
  }

  await db.query('DELETE FROM transactions WHERE id=$1', [transactionId]);

  return res.status(200).json({
    message: 'Transaction Deleted',
  });
};

// EXPORT TRANSACTION CSV
const exportTransactionToCSV = async (req, res) => {
  try {
    const userId = req.user.userId;

    const query = `
      SELECT id, amount, type, description, category, date 
      FROM transactions 
      WHERE user_id = $1 
      ORDER BY date DESC`;

    const result = await db.query(query, [userId]);

    const parser = new Parser();
    const csv = parser.parse(result.rows);

    const filename = `transactions-${userId}.csv`;
    const filepath = path.join(__dirname, '../exports', filename);
    // Optional: Simpan file sementara
    fs.writeFileSync(filepath, csv);

    // Send as attachment
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', 'text/csv');
    return res.status(200).send(csv);
  } catch (error) {
    console.error('CSV Export Error:', error.message);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// EXPORT TRANSACTION SUMMARY CSV
const exportTransactionSummaryToCSV = async (req, res) => {
  try {
    const userId = req.user.userId;

    const result = await db.query(
      `
        SELECT
        SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) AS total_income,
        SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS total_expense
        FROM transactions
        WHERE user_id = $1`,
      [userId]
    );

    const summary = result.rows[0];
    const totalIncome = parseFloat(summary.total_income || 0);
    const totalExpense = parseFloat(summary.total_expense || 0);
    const balance = totalIncome - totalExpense;

    const fields = ['total_income', 'total_expense', 'balance'];

    const json2csvParser = new Parser({ fields });
    const csv = json2csvParser.parse([{ total_income: totalIncome, total_expense: totalExpense, balance }]);

    const filename = `transactions-summary-${userId}.csv`;
    const filepath = path.join(__dirname, '../exports', filename);
    fs.writeFileSync(filepath, csv);

    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', 'text/csv');
    res.status(200).send(csv);
  } catch (error) {}
};

module.exports = {
  createTransaction,
  getTransactions,
  getTransactionSummary,
  updateTransaction,
  deleteTransaction,
  getTransactionById,
  getTransactionSummaryByCategory,
  exportTransactionToCSV,
  exportTransactionSummaryToCSV,
};
