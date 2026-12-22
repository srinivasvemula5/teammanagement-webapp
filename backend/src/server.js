import { createApp } from "./app.js";
import { config } from "./config/environment.js";
import { waitForDatabase } from "./config/database.js";

await waitForDatabase();
const app = createApp();
app.listen(config.port, () => {
  console.log(`TeamFlow API listening on port ${config.port}`);
});
