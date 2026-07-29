const db = require('./db');

async function fix() {
  try {
    await db.query("ALTER TABLE partners ADD COLUMN aadhaar_url TEXT");
    console.log("Column aadhaar_url added successfully.");
  } catch(e) {
    console.error(e);
  } finally {
    process.exit(0);
  }
}

fix();
