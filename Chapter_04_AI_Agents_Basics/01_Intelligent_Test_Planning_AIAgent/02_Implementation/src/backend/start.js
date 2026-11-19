import app from "./server.js";

const port = Number(process.env.PORT || 3001);
app.listen(port, "127.0.0.1", () => console.log(`Backend listening on http://127.0.0.1:${port}`));
