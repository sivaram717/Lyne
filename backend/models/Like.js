const db = require('../config/db');

const Like = {
  add(userId, postId) {
    // UNIQUE constraint on (user_id, post_id) prevents duplicate likes
    const stmt = db.prepare('INSERT OR IGNORE INTO likes (user_id, post_id) VALUES (?, ?)');
    return stmt.run(userId, postId);
  },

  remove(userId, postId) {
    return db.prepare('DELETE FROM likes WHERE user_id = ? AND post_id = ?').run(userId, postId);
  },

  count(postId) {
    return db.prepare('SELECT COUNT(*) AS c FROM likes WHERE post_id = ?').get(postId).c;
  },

  exists(userId, postId) {
    return !!db.prepare('SELECT 1 FROM likes WHERE user_id = ? AND post_id = ?').get(userId, postId);
  },
};

module.exports = Like;
