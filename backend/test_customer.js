const db = require('./microservices/order-service/db');
async function test() {
  const res = await db.query("SELECT * FROM partners WHERE name = 'Sohan' OR email = 'sonishilpa5235@gmail.com'");
  console.log(res.rows);
  process.exit(0);
}
test();
