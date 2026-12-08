/**
 * Seed script - populates the database with sample users, posts,
 * comments, likes and follows so the app is demo-ready immediately.
 *
 * Run with: npm run seed
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('../config/db');

const SALT_ROUNDS = 10;

function reset() {
  db.exec(`
    DELETE FROM notifications;
    DELETE FROM likes;
    DELETE FROM comments;
    DELETE FROM posts;
    DELETE FROM followers;
    DELETE FROM users;
  `);
}

async function seed() {
  console.log('🌱 Seeding database...');
  reset();

  const password = await bcrypt.hash('Password123', SALT_ROUNDS);

  const insertUser = db.prepare(`
    INSERT INTO users (username, fullname, email, password, bio)
    VALUES (?, ?, ?, ?, ?)
  `);

  const users = [
    ['aria_dev', 'Aria Fontaine', 'aria@example.com', 'Full-stack developer. Coffee enthusiast. ☕'],
    ['jmiller', 'James Miller', 'james@example.com', 'Photographer capturing everyday moments.'],
    ['priya.codes', 'Priya Sharma', 'priya@example.com', 'Building things for the web. She/her.'],
    ['leo_travels', 'Leo Kim', 'leo@example.com', 'Traveling the world, one city at a time. ✈️'],
    ['sam_writes', 'Samantha Cole', 'samantha@example.com', 'Writer, reader, dreamer.'],
  ];

  const userIds = users.map(([username, fullname, email, bio]) => {
    const info = insertUser.run(username, fullname, email, password, bio);
    return info.lastInsertRowid;
  });

  const insertPost = db.prepare(`INSERT INTO posts (user_id, caption, image) VALUES (?, ?, ?)`);
  const posts = [
    [userIds[0], 'Just shipped a new feature! Feeling great about this release. 🚀', null],
    [userIds[1], 'Golden hour never disappoints.', 'https://picsum.photos/seed/post2/800/600'],
    [userIds[2], 'Refactored our entire API today. Clean code = happy developer.', null],
    [userIds[3], 'Exploring the streets of Lisbon this week.', 'https://picsum.photos/seed/post4/800/600'],
    [userIds[4], 'First draft of my new short story is finally done!', null],
    [userIds[0], 'Debugging at 2am hits different.', null],
    [userIds[1], 'Mountains > beaches. Fight me.', 'https://picsum.photos/seed/post7/800/600'],
  ];

  const postIds = posts.map(([user_id, caption, image]) => insertPost.run(user_id, caption, image).lastInsertRowid);

  const insertComment = db.prepare(`INSERT INTO comments (post_id, user_id, comment) VALUES (?, ?, ?)`);
  insertComment.run(postIds[0], userIds[1], 'Congrats! 🎉');
  insertComment.run(postIds[0], userIds[2], 'Nice work!');
  insertComment.run(postIds[1], userIds[3], 'Stunning shot 📸');
  insertComment.run(postIds[3], userIds[4], 'Lisbon is beautiful, enjoy!');

  const insertLike = db.prepare(`INSERT OR IGNORE INTO likes (user_id, post_id) VALUES (?, ?)`);
  [userIds[1], userIds[2], userIds[3]].forEach((uid) => insertLike.run(uid, postIds[0]));
  [userIds[0], userIds[2]].forEach((uid) => insertLike.run(uid, postIds[1]));
  [userIds[0], userIds[4]].forEach((uid) => insertLike.run(uid, postIds[3]));

  const insertFollow = db.prepare(`INSERT OR IGNORE INTO followers (follower_id, following_id) VALUES (?, ?)`);
  insertFollow.run(userIds[1], userIds[0]);
  insertFollow.run(userIds[2], userIds[0]);
  insertFollow.run(userIds[3], userIds[0]);
  insertFollow.run(userIds[0], userIds[1]);
  insertFollow.run(userIds[0], userIds[2]);
  insertFollow.run(userIds[4], userIds[2]);

  console.log('✅ Seed complete!');
  console.log('   Sample login -> username: aria_dev | password: Password123');
}

seed().then(() => process.exit(0)).catch((err) => {
  console.error(err);
  process.exit(1);
});
