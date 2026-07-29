async function test() {
  const res1 = await fetch('http://localhost:5055/api/drivers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Test' })
  });
  console.log('POST /api/drivers status:', res1.status);
  try { console.log(await res1.json()); } catch(e) {}
}
test();
