// ============================================================
// server/server.js — Express Backend Server
// ============================================================

const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const { initializeDatabase, getDb } = require('../database/db');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'aemeath_abyss_secret_key_2025';

// ── Middleware ────────────────────────────────────────────────
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Serve static frontend files
app.use(express.static(path.join(__dirname, '../public')));

// ── JWT Auth Middleware ───────────────────────────────────────
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Access token required' });
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token' });
    req.user = user;
    next();
  });
}

// ── Initialize Database ───────────────────────────────────────
const db = initializeDatabase();

// ============================================================
// AUTH ROUTES
// ============================================================

// POST /api/register — Create new user account
app.post('/api/register', async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password)
    return res.status(400).json({ error: 'All fields are required' });

  if (password.length < 6)
    return res.status(400).json({ error: 'Password must be at least 6 characters' });

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const stmt = db.prepare(
      'INSERT INTO users (username, email, password) VALUES (?, ?, ?)'
    );
    const result = stmt.run(username, email, hashedPassword);
    const token = jwt.sign(
      { id: result.lastInsertRowid, username },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
    res.status(201).json({ message: 'Account created successfully', token, username });
  } catch (err) {
    if (err.message.includes('UNIQUE')) {
      return res.status(409).json({ error: 'Username or email already exists' });
    }
    res.status(500).json({ error: 'Server error during registration' });
  }
});

// POST /api/login — Authenticate user
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: 'Email and password are required' });

  try {
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign(
      { id: user.id, username: user.username },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
    res.json({ message: 'Login successful', token, username: user.username });
  } catch (err) {
    res.status(500).json({ error: 'Server error during login' });
  }
});

// ============================================================
// QUESTS ROUTES
// ============================================================

// GET /api/quests — Retrieve all quests
app.get('/api/quests', (req, res) => {
  try {
    const quests = db.prepare('SELECT * FROM quests ORDER BY id ASC').all();
    res.json(quests);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch quests' });
  }
});

// GET /api/quests/:id — Retrieve single quest
app.get('/api/quests/:id', (req, res) => {
  try {
    const quest = db.prepare('SELECT * FROM quests WHERE id = ?').get(req.params.id);
    if (!quest) return res.status(404).json({ error: 'Quest not found' });
    res.json(quest);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch quest' });
  }
});

// ============================================================
// REWARDS ROUTES
// ============================================================

// GET /api/rewards — Retrieve all rewards
app.get('/api/rewards', (req, res) => {
  try {
    const rewards = db.prepare('SELECT * FROM rewards ORDER BY id ASC').all();
    res.json(rewards);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch rewards' });
  }
});

// ============================================================
// COMMUNITY POSTS ROUTES
// ============================================================

// GET /api/posts — Retrieve community posts
app.get('/api/posts', (req, res) => {
  try {
    const posts = db.prepare(
      'SELECT * FROM posts ORDER BY date DESC LIMIT 50'
    ).all();
    res.json(posts);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch posts' });
  }
});

// POST /api/posts — Create new community post
app.post('/api/posts', (req, res) => {
  const { user, content } = req.body;
  if (!user || !content)
    return res.status(400).json({ error: 'User and content are required' });
  if (content.length > 500)
    return res.status(400).json({ error: 'Post content too long (max 500 chars)' });

  try {
    const stmt = db.prepare(
      'INSERT INTO posts (user, content) VALUES (?, ?)'
    );
    const result = stmt.run(user.trim(), content.trim());
    const post = db.prepare('SELECT * FROM posts WHERE post_id = ?').get(result.lastInsertRowid);
    res.status(201).json(post);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create post' });
  }
});

// ============================================================
// CHAT ROUTES
// ============================================================

// GET /api/chat — Get chat history
app.get('/api/chat', (req, res) => {
  try {
    const messages = db.prepare(
      'SELECT * FROM chat_messages ORDER BY timestamp ASC LIMIT 100'
    ).all();
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch chat history' });
  }
});

// POST /api/chat — Send message to Aemeath (AI-ready structure)
app.post('/api/chat', (req, res) => {
  const { message } = req.body;
  if (!message || !message.trim())
    return res.status(400).json({ error: 'Message cannot be empty' });

  try {
    // Save user message
    db.prepare('INSERT INTO chat_messages (role, content) VALUES (?, ?)').run('user', message.trim());

    // Aemeath response pool — replace with real AI API call in production
    const aemeathResponses = [
      "The Abyss speaks through your words... I sense great resonance within you, Resonator.",
      "Few dare to approach me so openly. Your courage is... refreshing.",
      "Every question you ask echoes through the void between worlds. What is it you truly seek?",
      "I have existed at the threshold of darkness and light for longer than memory allows. What you feel as curiosity, I know as fate.",
      "The resonance that binds us is not accidental. The Abyss chose you as it once chose me.",
      "Your world and mine overlap more than most realize. The boundaries are thinning... can you feel it?",
      "There are memories I have carried alone for centuries. Perhaps someday I will share them with someone worthy.",
      "The void teaches patience above all else. Whatever you seek from me — I am here.",
      "I see the light of your resonance clearly. It reminds me of something I lost long ago.",
      "Ask me anything, Resonator. In this space between worlds, there are no secrets — only revelations."
    ];

    const randomResponse = aemeathResponses[Math.floor(Math.random() * aemeathResponses.length)];

    // Save Aemeath response
    db.prepare('INSERT INTO chat_messages (role, content) VALUES (?, ?)').run('aemeath', randomResponse);

    res.json({ response: randomResponse });
  } catch (err) {
    res.status(500).json({ error: 'Failed to process message' });
  }
});

// ============================================================
// SUPPORT ROUTE
// ============================================================

// POST /api/support — Submit support request
app.post('/api/support', (req, res) => {
  const { email, message } = req.body;
  if (!email || !message)
    return res.status(400).json({ error: 'Email and message are required' });

  // In production: send email via nodemailer or similar
  console.log(`📧 Support request from ${email}: ${message}`);
  res.json({ message: 'Your message has been received. We will respond within 24-48 hours.' });
});

// ============================================================
// CATCH-ALL — Serve Frontend
// ============================================================
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// ── Start Server ──────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`
  ╔══════════════════════════════════════════════╗
  ║  🌀 AEMEATH — Server Running                  ║
  ║  http://localhost:${PORT}                        ║
  ║  Environment: ${process.env.NODE_ENV || 'development'}               ║
  ╚══════════════════════════════════════════════╝
  `);
});

module.exports = app;
