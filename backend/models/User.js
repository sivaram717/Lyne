const db = require('../config/db');

const User = {
  create({ username, fullname, email, password, bio = '', profile_image = null }) {
    const stmt = db.prepare(`
      INSERT INTO users (username, fullname, email, password, bio, profile_image)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const info = stmt.run(username, fullname, email, password, bio, profile_image);
    return User.findById(info.lastInsertRowid);
  },

  findById(id) {
    return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  },

  findByUsername(username) {
    return db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  },

  findByEmail(email) {
    return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  },

  findByUsernameOrEmail(identifier) {
    return db.prepare('SELECT * FROM users WHERE username = ? OR email = ?').get(identifier, identifier);
  },

  update(id, fields) {
    const allowed = ['fullname', 'bio', 'profile_image', 'email'];
    const keys = Object.keys(fields).filter((k) => allowed.includes(k));
    if (keys.length === 0) return User.findById(id);

    const setClause = keys.map((k) => `${k} = ?`).join(', ');
    const values = keys.map((k) => fields[k]);
    db.prepare(`UPDATE users SET ${setClause} WHERE id = ?`).run(...values, id);
    return User.findById(id);
  },

  delete(id) {
    return db.prepare('DELETE FROM users WHERE id = ?').run(id);
  },

  search(query) {
    const like = `%${query}%`;
    return db.prepare(`
      SELECT id, username, fullname, bio, profile_image
      FROM users
      WHERE username LIKE ? OR fullname LIKE ?
      ORDER BY username ASC
      LIMIT 30
    `).all(like, like);
  },

  all() {
    return db.prepare('SELECT id, username, fullname, bio, profile_image, created_at FROM users').all();
  },

  // Aggregate profile stats (followers, following, posts count)
  getStats(userId) {
    const followers = db.prepare('SELECT COUNT(*) AS c FROM followers WHERE following_id = ?').get(userId).c;
    const following = db.prepare('SELECT COUNT(*) AS c FROM followers WHERE follower_id = ?').get(userId).c;
    const posts = db.prepare('SELECT COUNT(*) AS c FROM posts WHERE user_id = ?').get(userId).c;
    const totalLikesReceived = db.prepare(`
      SELECT COUNT(*) AS c FROM likes l
      JOIN posts p ON l.post_id = p.id
      WHERE p.user_id = ?
    `).get(userId).c;
    return { followers, following, posts, totalLikesReceived };
  },

  toPublicJSON(user) {
    if (!user) return null;
    const { password, ...publicUser } = user;
    return publicUser;
  },
};

module.exports = User;
