const express = require("express");
const { authenticate, authorize } = require("../middleware/auth");
const { readCollection, writeCollection } = require("../utils/store");
const appEvents = require("../utils/appEvents");

const router = express.Router();

router.use(authenticate);

router.get("/", (req, res) => {
  const notes = readCollection("notes").filter((note) => note.ownerId === req.user.id);
  return res.json(notes);
});

router.post("/", (req, res) => {
  const { title, content } = req.body;
  if (!title || !content) {
    return res.status(400).json({ message: "Title and content are required" });
  }

  const notes = readCollection("notes");
  const now = new Date().toISOString();
  const note = {
    id: Date.now().toString(),
    title,
    content,
    ownerId: req.user.id,
    createdAt: now,
    updatedAt: now
  };

  notes.push(note);
  writeCollection("notes", notes);
  appEvents.emit("noteCreated", note);
  return res.status(201).json(note);
});

router.put("/:id", (req, res) => {
  const notes = readCollection("notes");
  const note = notes.find((item) => item.id === req.params.id);

  if (!note) return res.status(404).json({ message: "Note not found" });
  if (note.ownerId !== req.user.id && req.user.role !== "admin") {
    return res.status(403).json({ message: "Forbidden: not your note" });
  }

  if (req.body.title !== undefined) note.title = req.body.title;
  if (req.body.content !== undefined) note.content = req.body.content;
  note.updatedAt = new Date().toISOString();

  writeCollection("notes", notes);
  appEvents.emit("noteUpdated", note);
  return res.json(note);
});

router.delete("/:id", (req, res) => {
  let notes = readCollection("notes");
  const note = notes.find((item) => item.id === req.params.id);

  if (!note) return res.status(404).json({ message: "Note not found" });
  if (note.ownerId !== req.user.id && req.user.role !== "admin") {
    return res.status(403).json({ message: "Forbidden: not your note" });
  }

  notes = notes.filter((item) => item.id !== req.params.id);
  writeCollection("notes", notes);
  appEvents.emit("noteDeleted", note);
  return res.json({ message: "Note deleted", id: req.params.id });
});

router.get("/admin/all", authorize("admin"), (req, res) => {
  return res.json(readCollection("notes"));
});

module.exports = router;
