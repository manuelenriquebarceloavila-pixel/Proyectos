import { app } from "./app";

const port = Number(process.env.API_PORT ?? 4000);

app.listen(port, "0.0.0.0", () => {
  console.log(`Football Intelligence API listening on port ${port}`);
});
