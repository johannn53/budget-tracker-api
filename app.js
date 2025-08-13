const express = require('express');
const app = express();
const authRoutes = require('./routes/auth.routes');
const transactionRoutes = require('./routes/transaction.routes');
const budgetRoutes = require('./routes/budget.routes');

app.use(express.json());

app.get('/', (req, res) => {
  res.send('Budget tracker app is running');
});

app.use('/auth', authRoutes);
app.use('/transaction', transactionRoutes);
app.use('/budget', budgetRoutes);

module.exports = app;
