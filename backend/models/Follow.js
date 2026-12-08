const db = require('../config/db');

const Follow = {
  follow(followerId, followingId) {
    if (followerId === followingId) {
      throw new Error('Users cannot follow themselves');
    }
    const stmt = db.prepare('INSERT OR IGNORE INTO followers (follower_id, following_id) VALUES (?, ?)');
    return stmt.run(followerId, followingId);
  },

  unfollow(followerId, followingId) {
    return db.prepare('DELETE FROM followers WHERE follower_id = ? AND following_id = ?').run(followerId, followingId);
  },

  isFollowing(followerId, followingId) {
    return !!db.prepare('SELECT 1 FROM followers WHERE follower_id = ? AND following_id = ?').get(followerId, followingId);
  },

  followersOf(userId) {
    return db.prepare(`
      SELECT u.id, u.username, u.fullname, u.profile_image
      FROM followers f JOIN users u ON f.follower_id = u.id
      WHERE f.following_id = ?
      ORDER BY f.created_at DESC
    `).all(userId);
  },

  followingOf(userId) {
    return db.prepare(`
      SELECT u.id, u.username, u.fullname, u.profile_image
      FROM followers f JOIN users u ON f.following_id = u.id
      WHERE f.follower_id = ?
      ORDER BY f.created_at DESC
    `).all(userId);
  },
};

module.exports = Follow;
