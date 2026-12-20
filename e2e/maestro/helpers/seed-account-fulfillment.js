const response = http.post("http://127.0.0.1:8787/__test/seed-account", {
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ fulfillment: true }),
});
if (response.status !== 200)
  throw new Error(
    `Fixture fulfillment account seed failed: ${response.status}`,
  );
