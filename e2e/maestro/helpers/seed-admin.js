const response = http.post("http://127.0.0.1:8787/__test/seed-admin", {
  headers: { "content-type": "application/json" },
  body: "{}",
});
if (response.status !== 200)
  throw new Error(`Fixture admin seed failed: ${response.status}`);
