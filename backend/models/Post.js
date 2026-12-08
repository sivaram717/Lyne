const db = require('../config/db');

const POST_SELECT = `
  SELECT
    p.id, p.user_id, p.caption, p.image, p.created_at,
    u.username, u.fullname, u.profile_image,
    (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS likes_count,
    (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comments_count
  FROM posts p
  JOIN users u ON p.user_id = u.id
`;

const Post = {
  create({ user_id, caption, image = null }) {
    const stmt = db.prepare(`INSERT INTO posts (user_id, caption, image) VALUES (?, ?, ?)`);
    const info = stmt.run(user_id, caption, image);
    return Post.findById(info.lastInsertRowid);
  },

  findById(id) {
    return db.prepare(`${POST_SELECT} WHERE p.id = ?`).get(id);
  },

  // Home feed - newest first, with pagination
  feed({ limit = 10, offset = 0 } = {}) {
    return db.prepare(`${POST_SELECT} ORDER BY p.created_at DESC LIMIT ? OFFSET ?`).all(limit, offset);
  },

  byUser(userId, { limit = 20, offset = 0 } = {}) {
    return db.prepare(`${POST_SELECT} WHERE p.user_id = ? ORDER BY p.created_at DESC LIMIT ? OFFSET ?`)
      .all(userId, limit, offset);
  },

  update(id, fields) {
    const allowed = ['caption', 'image'];
    const keys = Object.keys(fields).filter((k) => allowed.includes(k));
    if (keys.length === 0) return Post.findById(id);
    const setClause = keys.map((k) => `${k} = ?`).join(', ');
    const values = keys.map((k) => fields[k]);
    db.prepare(`UPDATE posts SET ${setClause} WHERE id = ?`).run(...values, id);
    return Post.findById(id);
  },

  delete(id) {
    return db.prepare('DELETE FROM posts WHERE id = ?').run(id);
  },

  // Whether `userId` has liked this post (for isLiked flag)
  isLikedBy(postId, userId) {
    if (!userId) return false;
    const row = db.prepare('SELECT 1 FROM likes WHERE post_id = ? AND user_id = ?').get(postId, userId);
    return !!row;
  },

  attachIsLiked(posts, userId) {
    return posts.map((p) => ({ ...p, is_liked: Post.isLikedBy(p.id, userId) }));
  },
};

module.exports = Post;
