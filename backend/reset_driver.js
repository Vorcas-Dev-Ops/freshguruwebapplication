const bcrypt = require('./microservices/auth-service/node_modules/bcryptjs');
const db = require('./microservices/auth-service/db');

async function resetPassword() {
  try {
    const hashedPassword = await bcrypt.hash('123456', 10);
    const res = await db.query(
      "UPDATE drivers SET password = $1 WHERE username = 'shilpa_driver' RETURNING *",
      [hashedPassword]
    );
    console.log('Password reset for:', res.rows[0].username);
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
}
resetPassword();
