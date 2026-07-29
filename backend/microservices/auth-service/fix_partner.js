const db = require('./db');
db.query("UPDATE partners SET status = 'pending' WHERE partner_id = 'FG-26041'")
  .then(res => { console.log('Updated rows:', res.rowCount); process.exit(0); })
  .catch(err => { console.error(err); process.exit(1); });
