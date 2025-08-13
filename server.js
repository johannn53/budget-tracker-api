require('dotenv');
const app = require('./app');

const PORT = process.env.PORT || 3000;

const db = require('./config/db');

db.query('SELECT NOW()', (err, res) => {
  if (err) console.error('DB Error:', err.message);
  else console.log('🕒 DB Time:', res.rows[0]);
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
