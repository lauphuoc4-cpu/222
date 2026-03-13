// ============================================================
// database/db.js — SQLite Database Initialization & Seed Data
// ============================================================

const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_PATH = path.join(__dirname, 'aemeath.db');

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

function initializeDatabase() {
  const db = getDb();

  // ── Users Table ──────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id        INTEGER PRIMARY KEY AUTOINCREMENT,
      username  TEXT    NOT NULL UNIQUE,
      email     TEXT    NOT NULL UNIQUE,
      password  TEXT    NOT NULL,
      created_at TEXT   DEFAULT (datetime('now'))
    );
  `);

  // ── Quests Table ─────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS quests (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      title       TEXT    NOT NULL,
      difficulty  TEXT    NOT NULL CHECK(difficulty IN ('Easy','Medium','Hard','Legendary')),
      description TEXT    NOT NULL,
      reward      TEXT    NOT NULL,
      completed   INTEGER DEFAULT 0
    );
  `);

  // ── Rewards Table ─────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS rewards (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      name        TEXT    NOT NULL,
      icon        TEXT    NOT NULL,
      description TEXT    NOT NULL,
      rarity      TEXT    NOT NULL DEFAULT 'Common'
    );
  `);

  // ── Posts Table ───────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS posts (
      post_id   INTEGER PRIMARY KEY AUTOINCREMENT,
      user      TEXT    NOT NULL,
      content   TEXT    NOT NULL,
      date      TEXT    DEFAULT (datetime('now'))
    );
  `);

  // ── Chat Messages Table ───────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS chat_messages (
      id        INTEGER PRIMARY KEY AUTOINCREMENT,
      role      TEXT    NOT NULL CHECK(role IN ('user','aemeath')),
      content   TEXT    NOT NULL,
      timestamp TEXT    DEFAULT (datetime('now'))
    );
  `);

  // ── Seed Quests ───────────────────────────────────────────
  const questCount = db.prepare('SELECT COUNT(*) as count FROM quests').get();
  if (questCount.count === 0) {
    const insertQuest = db.prepare(`
      INSERT INTO quests (title, difficulty, description, reward)
      VALUES (@title, @difficulty, @description, @reward)
    `);
    const quests = [
      {
        title: 'Echoes of the Abyss',
        difficulty: 'Easy',
        description: 'Venture into the shallow depths of the Abyss Rift and collect 5 Echo Crystals scattered near the entrance.',
        reward: '500 Resonance Shards + Echo Crystal x5'
      },
      {
        title: 'The Resonant Call',
        difficulty: 'Medium',
        description: 'Answer Aemeath\'s resonant call and defeat the Void Wraiths that have breached the barrier between realms.',
        reward: '1200 Resonance Shards + Abyss Sigil x1'
      },
      {
        title: 'Fragments of Memory',
        difficulty: 'Hard',
        description: 'Recover the lost memory fragments scattered across the Twilight Expanse before they fade into the void forever.',
        reward: '3000 Resonance Shards + Memory Core x1 + Rare Weapon'
      },
      {
        title: 'The Abyss Sovereign',
        difficulty: 'Legendary',
        description: 'Face the ancient entity that awakens within the deepest chamber of the Abyss Rift. Only the strongest Resonators may attempt this trial.',
        reward: '10000 Resonance Shards + Sovereign\'s Crest + 5-Star Echo'
      },
      {
        title: 'Starlight Offering',
        difficulty: 'Easy',
        description: 'Gather moonblossoms that bloom only at the edge of the Abyss and bring them to the Resonance Altar as an offering.',
        reward: '400 Resonance Shards + Moonblossom x3'
      },
      {
        title: 'The Shattered Melody',
        difficulty: 'Medium',
        description: 'Restore the broken resonance melody by collecting scattered notes hidden within the spirit-touched ruins.',
        reward: '1500 Resonance Shards + Melody Shard x2'
      }
    ];
    for (const q of quests) insertQuest.run(q);
  }

  // ── Seed Rewards ──────────────────────────────────────────
  const rewardCount = db.prepare('SELECT COUNT(*) as count FROM rewards').get();
  if (rewardCount.count === 0) {
    const insertReward = db.prepare(`
      INSERT INTO rewards (name, icon, description, rarity)
      VALUES (@name, @icon, @description, @rarity)
    `);
    const rewards = [
      { name: 'Echo Crystal', icon: '💎', description: 'A crystallized resonance echo. Used for enhancing character abilities and unlocking hidden potential.', rarity: 'Common' },
      { name: 'Abyss Sigil', icon: '🌀', description: 'A sigil that carries the mark of the Abyss. Grants access to restricted resonance chambers.', rarity: 'Rare' },
      { name: 'Moonblossom', icon: '🌸', description: 'A flower that blooms at the edge of reality. Ingredients for advanced resonance potions.', rarity: 'Uncommon' },
      { name: 'Sovereign\'s Crest', icon: '👑', description: 'The crest of an ancient Abyss Sovereign. Extremely rare artifact of immense power.', rarity: 'Legendary' },
      { name: 'Memory Core', icon: '🔮', description: 'A crystallized fragment of a lost memory. Contains echoes of events from another era.', rarity: 'Rare' },
      { name: 'Resonance Shard', icon: '✨', description: 'A basic unit of resonance energy. Used as currency for most resonator upgrades.', rarity: 'Common' },
      { name: 'Melody Shard', icon: '🎵', description: 'A fragment of a lost resonance melody. Combining multiple shards restores ancient songs.', rarity: 'Uncommon' },
      { name: '5-Star Echo', icon: '⭐', description: 'A perfect echo of an Abyss entity. The highest tier of Echo available to Resonators.', rarity: 'Legendary' }
    ];
    for (const r of rewards) insertReward.run(r);
  }

  // ── Seed Posts ────────────────────────────────────────────
  const postCount = db.prepare('SELECT COUNT(*) as count FROM posts').get();
  if (postCount.count === 0) {
    const insertPost = db.prepare(`
      INSERT INTO posts (user, content, date) VALUES (@user, @content, @date)
    `);
    const posts = [
      { user: 'ResonatorVex', content: 'Just completed The Abyss Sovereign quest. The visuals during that fight are absolutely stunning. Aemeath\'s design is incredible! 🌀', date: '2025-01-12 14:30:00' },
      { user: 'StarSeekerLuna', content: 'Has anyone else noticed the hidden lore in the Moonblossom description? The flowers only bloom "at the edge of reality" — what does that mean for Aemeath\'s backstory? 🌸', date: '2025-01-11 09:15:00' },
      { user: 'AbyssWatcher', content: 'Tips for The Resonant Call quest: bring Resonance potions and focus on crowd control. The Void Wraiths are more dangerous in groups than individually.', date: '2025-01-10 22:45:00' },
      { user: 'EchoHunter', content: 'The chat system with Aemeath is something else. Each conversation reveals a piece of her hidden past. I\'ve been logging every response 📝', date: '2025-01-09 16:00:00' }
    ];
    for (const p of posts) insertPost.run(p);
  }

  // ── Seed Chat History ─────────────────────────────────────
  const chatCount = db.prepare('SELECT COUNT(*) as count FROM chat_messages').get();
  if (chatCount.count === 0) {
    const insertChat = db.prepare(`
      INSERT INTO chat_messages (role, content) VALUES (@role, @content)
    `);
    insertChat.run({ role: 'aemeath', content: 'You have found your way to the threshold of the Abyss. I have been waiting for a Resonator like you. What brings you to this place between worlds?' });
  }

  console.log('✅ Database initialized successfully');
  return db;
}

module.exports = { getDb, initializeDatabase };
