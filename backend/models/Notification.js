const db = require('../config/db');

const Notification = {
  create({ recipient_id, actor_id, type, post_id = null }) {
    // Don't notify yourself about your own actions
    if (recipient_id === actor_id) return null;
    const stmt = db.prepare(`
      INSERT INTO notifications (recipient_id, actor_id, type, post_id)
      VALUES (?, ?, ?, ?)
    `);
    const info = stmt.run(recipient_id, actor_id, type, post_id);
    return info.lastInsertRowid;
  },

  forUser(userId, { limit = 30 } = {}) {
    return db.prepare(`
      SELECT n.id, n.type, n.post_id, n.is_read, n.created_at,
             u.username AS actor_username, u.profile_image AS actor_profile_image
      FROM notifications n
      JOIN users u ON n.actor_id = u.id
      WHERE n.recipient_id = ?
      ORDER BY n.created_at DESC
      LIMIT ?
    `).all(userId, limit);
  },

  markAllRead(userId) {
    return db.prepare('UPDATE notifications SET is_read = 1 WHERE recipient_id = ?').run(userId);
  },

  unreadCount(userId) {
    return db.prepare('SELECT COUNT(*) AS c FROM notifications WHERE recipient_id = ? AND is_read = 0').get(userId).c;
  },
};

module.exports = Notification;
