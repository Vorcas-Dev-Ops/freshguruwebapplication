const jwt = require('jsonwebtoken');

const http = require('http');

const token = jwt.sign({ id: 1, role: 'super_admin' }, 'your_super_secret_jwt_key_123');

const options = {
  hostname: '127.0.0.1',
  port: 5060,
  path: '/api/insights/payments',
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${token}`
  }
};

const req = http.request(options, res => {
  let d = '';
  res.on('data', c => d += c);
  res.on('end', () => console.log(res.statusCode, d));
});
req.on('error', console.error);
req.end();
