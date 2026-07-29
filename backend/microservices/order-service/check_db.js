const { Client } = require('pg');
const client = new Client({ connectionString: 'postgres://postgres:1234@localhost:5432/freshguru' });

client.connect().then(() => {
  return client.query("SELECT column_name FROM information_schema.columns WHERE table_name='orders'");
}).then(res => {
  console.log(res.rows.map(r => r.column_name));
  process.exit(0);
}).catch(err => {
  console.error(err);
  process.exit(1);
});
