const express = require('express');
const router = express.Router();
const verifyToken = require('../middlewares/auth.middleware');
const {
  createTransaction,
  getTransactions,
  getTransactionSummary,
  updateTransaction,
  deleteTransaction,
  getTransactionById,
  getTransactionSummaryByCategory,
  exportTransactionToCSV,
  exportTransactionSummaryToCSV,
} = require('../controllers/transaction.controller');

router.post('/', verifyToken, createTransaction);
router.get('/', verifyToken, getTransactions);
router.get('/export', verifyToken, exportTransactionToCSV);
router.get('/export/summary', verifyToken, exportTransactionSummaryToCSV);
router.get('/summary-by-category', verifyToken, getTransactionSummaryByCategory);
router.get('/summary', verifyToken, getTransactionSummary);
router.get('/:id', verifyToken, getTransactionById);
router.put('/:id', verifyToken, updateTransaction);
router.delete('/:id', verifyToken, deleteTransaction);

module.exports = router;
