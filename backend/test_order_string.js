async function testOrder() {
  try {
    const payload = {
      customer_id: 'R7dM3x',
      shop_id: 'R7dM3x',
      customer_name: 'Test Customer',
      delivery_location: 'Central Delhi',
      total_amount: 500,
      payment_method: 'COD',
      items: [{ product_id: 1, name: 'Apple', quantity: 2, price: 250, unit: 'kg' }]
    };
    
    // First, place an order to ensure there is one in ORDER_CREATED. Wait, merge logic needs 'Ready for Dispatch' or 'Approved'.
    // The frontend payload will trigger merge ONLY if existing order is in 'Ready for Dispatch' or 'Approved'.
    // So if the frontend placed an order, it would be ORDER_CREATED and not merged.
    // Let's just create it directly via fetch.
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
