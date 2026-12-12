import { createApp } from "./src/app.js";
import { JsonStore } from "./src/store.js";

const PORT = process.env.PORT || 3000;
const store = new JsonStore(process.env.DATA_FILE || "data/db.json");

createApp(store).listen(PORT, () => {
  console.log(`ADHVENTURE is running at http://localhost:${PORT}`);
});
