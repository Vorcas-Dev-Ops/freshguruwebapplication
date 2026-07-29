const axios = require('axios');

async function runTest() {
  try {
    console.log("Creating Order 1...");
    const res1 = await axios.post('http://localhost:5058/api/orders/', {
      customer_id: 'CUST-001',
      shop_id: 'SHOP-001',
      customer_name: 'Shilpa',
      delivery_location: 'Central Delhi',
      total_amount: 100,
      payment_method: 'COD',
      items: [
        { name: 'Apple', product_id: 'prod-apple', quantity: 2, price: 50, unit: 'kg' }
      ]
    });
    console.log("Order 1 Response ID:", res1.data.id, "Total:", res1.data.total_amount);

    console.log("Creating Order 2 (should merge)...");
    const res2 = await axios.post('http://localhost:5058/api/orders/', {
      customer_id: 'CUST-001',
      shop_id: 'SHOP-001',
      customer_name: 'Shilpa',
      delivery_location: 'Central Delhi',
      total_amount: 50,
      payment_method: 'COD',
      items: [
        { name: 'Banana', product_id: 'prod-banana', quantity: 1, price: 50, unit: 'kg' }
      ]
    });
    console.log("Order 2 Response ID:", res2.data.id, "Total:", res2.data.total_amount);

    console.log("Order 1 ID === Order 2 ID ?", res1.data.id === res2.data.id);

    console.log("Updating Status to Assigned...");
    await axios.put(`http://localhost:5058/api/orders/${res2.data.order_id}/status`, { status: 'Assigned' });

    console.log("Creating Order 3 (should NOT merge because assigned)...");
    const res3 = await axios.post('http://localhost:5058/api/orders/', {
      customer_id: 'CUST-001',
      shop_id: 'SHOP-001',
      customer_name: 'Shilpa',
      delivery_location: 'Central Delhi',
      total_amount: 200,
      payment_method: 'COD',
      items: [
        { name: 'Orange', product_id: 'prod-orange', quantity: 1, price: 200, unit: 'kg' }
      ]
    });
    console.log("Order 3 Response ID:", res3.data.id, "Total:", res3.data.total_amount);

    console.log("Order 3 ID === Order 2 ID ?", res3.data.id === res2.data.id);
    console.log("Test Finished.");
  } catch(e) {
    console.error(e.response ? e.response.data : e.message);
  }
}

runTest();
