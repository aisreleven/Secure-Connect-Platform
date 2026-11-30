const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { readCollection, writeCollection } = require("../utils/store");
const appEvents = require("../utils/appEvents");

const router = express.Router();

function findUserByEmail(email) {
  return readCollection("users").find(
    (user) => user.email.toLowerCase() === email.toLowerCase()
  );
}

router.post("/signup", async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ message: "Username, email and password are required" });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }
    if (findUserByEmail(email)) {
      return res.status(409).json({ message: "User already exists" });
    }

    const users = readCollection("users");
    const passwordHash = await bcrypt.hash(password, 10);
    const newUser = {
      id: Date.now().toString(),
      username,
      email: email.toLowerCase(),
      passwordHash,
      role: "user"
    };

    users.push(newUser);
    writeCollection("users", users);
    appEvents.emit("userRegistered", newUser);

    return res.status(201).json({
      message: "User registered",
      user: { id: newUser.id, username: newUser.username, email: newUser.email, role: newUser.role }
    });
  } catch (error) {
    console.error("Signup error:", error);
    return res.status(500).json({ message: "Server error" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = findUserByEmail(email);
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "1h" }
    );

    appEvents.emit("userLoggedIn", user);
    return res.json({
      message: "Login successful",
      token,
      user: { id: user.id, username: user.username, email: user.email, role: user.role }
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
