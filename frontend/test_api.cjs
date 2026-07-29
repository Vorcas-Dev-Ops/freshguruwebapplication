fetch('http://localhost:5055/api/products/active').then(r=>r.json()).then(d=>console.log(JSON.stringify(d.slice(0,2), null, 2))).catch(console.error);
