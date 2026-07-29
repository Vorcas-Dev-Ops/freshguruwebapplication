const db = require('./microservices/auth-service/db');
async function test() {
  const result = await db.query('SELECT username, contact, email, password FROM drivers');
  console.log(result.rows);
  process.exit(0);
}
test();
