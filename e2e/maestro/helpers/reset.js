if (typeof E2E_TARGET === "undefined" || E2E_TARGET !== "qa") {
  const response = http.post("http://127.0.0.1:8787/__test/reset", {
    body: "{}",
    headers: { "Content-Type": "application/json" },
  });
  if (response.status !== 200) throw new Error("Isolated fixture reset failed");
}
