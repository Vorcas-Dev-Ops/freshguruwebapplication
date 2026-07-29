async function testOrder() {
  try {
    const payload = {
      customer_id: 1,
      shop_id: 1,
      customer_name: 'Test Customer',
      delivery_location: 'Central Delhi',
      total_amount: 500,
      payment_method: 'COD',
      items: [{ product_id: 1, name: 'Apple', quantity: 2, price: 250, unit: 'kg' }]
    };
    
    const res = await fetch('http://localhost:5055/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) {
      console.error('Status:', res.status);
      console.error('Data:', data);
    } else {
      console.log('Success:', data);
    }
  } catch (err) {
    console.error('Error:', err.message);
  }
}

testOrder();
