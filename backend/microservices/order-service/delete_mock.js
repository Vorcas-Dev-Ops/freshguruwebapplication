const db = require('./db');
db.query("DELETE FROM orders WHERE order_id IN ('FG-ORD-3333', 'FG-ORD-2222', 'FG-ORD-1111')")
  .then(() => { console.log('Deleted successfully'); process.exit(0); })
  .catch(err => { console.error(err); process.exit(1); });
