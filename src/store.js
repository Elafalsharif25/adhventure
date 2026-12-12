import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

// Sprint 1 keeps data in a local JSON file. In Sprint 2 this class is
// replaced by Cloud Firestore, and the routes in app.js stay the same.
export class JsonStore {
  constructor(filePath) {
    this.filePath = filePath;
    this.data = { children: [], sessions: [] };
    if (fs.existsSync(filePath)) {
      try {
        this.data = JSON.parse(fs.readFileSync(filePath, "utf8"));
      } catch {
        // A damaged file must not crash the server: start empty and keep a backup.
        fs.copyFileSync(filePath, `${filePath}.broken-${Date.now()}`);
      }
    }
  }

  save() {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2));
  }

  newId() {
    return crypto.randomUUID();
  }

  listChildren() {
    return this.data.children;
  }

  getChild(id) {
    return this.data.children.find((c) => c.childId === id);
  }

  addChild({ name, age }) {
    const child = { childId: this.newId(), name, age, createdAt: new Date().toISOString() };
    this.data.children.push(child);
    this.save();
    return child;
  }

  deleteChild(id) {
    const before = this.data.children.length;
    this.data.children = this.data.children.filter((c) => c.childId !== id);
    // FR2.4: deleting a child also deletes all of the child's sessions.
    this.data.sessions = this.data.sessions.filter((s) => s.childId !== id);
    this.save();
    return this.data.children.length < before;
  }

  createSession(childId) {
    const session = {
      sessionId: this.newId(),
      childId,
      startedAt: new Date().toISOString(),
      status: "IN_PROGRESS",
      results: [],
    };
    this.data.sessions.push(session);
    this.save();
    return session;
  }

  getSession(id) {
    return this.data.sessions.find((s) => s.sessionId === id);
  }

  addResult(sessionId, result, trials) {
    const session = this.getSession(sessionId);
    session.results.push({ ...result, trials, savedAt: new Date().toISOString() });
    session.status = "COMPLETED"; // Sprint 1 sessions contain one mini-game
    session.completedAt = new Date().toISOString();
    this.save();
    return session;
  }

  sessionsOf(childId) {
    return this.data.sessions.filter((s) => s.childId === childId);
  }
}
