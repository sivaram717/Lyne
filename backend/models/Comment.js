const db = require('../config/db');

const COMMENT_SELECT = `
  SELECT c.id, c.post_id, c.user_id, c.comment, c.created_at,
         u.username, u.profile_image
  FROM comments c
  JOIN users u ON c.user_id = u.id
`;

const Comment = {
  create({ post_id, user_id, comment }) {
    const stmt = db.prepare(`INSERT INTO comments (post_id, user_id, comment) VALUES (?, ?, ?)`);
    const info = stmt.run(post_id, user_id, comment);
    return Comment.findById(info.lastInsertRowid);
  },

  findById(id) {
    return db.prepare(`${COMMENT_SELECT} WHERE c.id = ?`).get(id);
  },

  byPost(postId) {
    return db.prepare(`${COMMENT_SELECT} WHERE c.post_id = ? ORDER BY c.created_at ASC`).all(postId);
  },

  delete(id) {
    return db.prepare('DELETE FROM comments WHERE id = ?').run(id);
  },
};

module.exports = Comment;
