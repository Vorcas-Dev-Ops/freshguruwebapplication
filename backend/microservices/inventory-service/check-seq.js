const db = require('./db');

async function checkSeq() {
  try {
    const maxRes = await db.query('SELECT max(id) FROM products');
    console.log('Max ID:', maxRes.rows[0].max);

    // Get current sequence
    const seqRes = await db.query("SELECT nextval('products_id_seq')");
    console.log('Next Val:', seqRes.rows[0].nextval);
    
    const currMax = parseInt(maxRes.rows[0].max) || 0;
    const currSeq = parseInt(seqRes.rows[0].nextval) || 0;
    
    if (currSeq <= currMax) {
        console.log('Fixing sequence...');
        await db.query(`SELECT setval('products_id_seq', ${currMax + 1}, false)`);
        console.log('Sequence fixed!');
    } else {
        console.log('Sequence is fine!');
    }
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
}

checkSeq();
