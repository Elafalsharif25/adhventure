import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateChild, validateResult } from "../public/js/shared/validation.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

// Builds the Express application. The store is passed in, so the tests
// can use a temporary file instead of the real data file.
export function createApp(store) {
  const app = express();
  app.use(express.json({ limit: "200kb" }));

  // Static files: the web pages and the Chart.js library.
  app.use(express.static(path.join(root, "public")));
  app.use("/vendor", express.static(path.join(root, "node_modules/chart.js/dist")));

  // ----- Child profiles (FR2) -----
  app.get("/api/children", (req, res) => {
    res.json(store.listChildren());
  });

  app.post("/api/children", (req, res) => {
    const errors = validateChild(req.body);
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ errors }); // invalid input is never saved
    }
    const child = store.addChild({ name: req.body.name.trim(), age: Number(req.body.age) });
    res.status(201).json(child);
  });

  app.delete("/api/children/:id", (req, res) => {
    if (!store.deleteChild(req.params.id)) {
      return res.status(404).json({ error: "Child not found." });
    }
    res.status(204).end();
  });

  // ----- Game sessions and results (FR3, FR5) -----
  app.post("/api/sessions", (req, res) => {
    if (!store.getChild(req.body?.childId)) {
      return res.status(400).json({ error: "Please select a child profile first." }); // FR3.1
    }
    res.status(201).json(store.createSession(req.body.childId));
  });

  app.post("/api/sessions/:id/results", (req, res) => {
    const session = store.getSession(req.params.id);
    if (!session) return res.status(404).json({ error: "Session not found." });
    const errors = validateResult(req.body);
    if (errors.length > 0) return res.status(400).json({ errors });
    res.status(201).json(store.addResult(session.sessionId, req.body.result, req.body.trials));
  });

  app.get("/api/children/:id/sessions", (req, res) => {
    const child = store.getChild(req.params.id);
    if (!child) return res.status(404).json({ error: "Child not found." });
    res.json({ child, sessions: store.sessionsOf(child.childId) });
  });

  // Unknown API routes.
  app.use("/api", (req, res) => res.status(404).json({ error: "Not found." }));

  // Error handler: broken JSON or unexpected errors return a clear message
  // instead of crashing the server.
  app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") {
      return res.status(400).json({ error: "The request body is not valid JSON." });
    }
    console.error(err);
    res.status(500).json({ error: "Something went wrong on the server." });
  });

  return app;
}
