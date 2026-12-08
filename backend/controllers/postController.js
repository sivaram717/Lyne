const Post = require('../models/Post');

const CAPTION_MAX_LEN = 500;

// GET /api/posts  (home feed, newest first, paginated)
function getFeed(req, res) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit, 10) || 10, 50);
  const offset = (page - 1) * limit;

  let posts = Post.feed({ limit, offset });
  if (req.user) posts = Post.attachIsLiked(posts, req.user.id);

  res.json({ success: true, page, limit, posts });
}

// GET /api/posts/:id
function getPostById(req, res) {
  const post = Post.findById(req.params.id);
  if (!post) return res.status(404).json({ success: false, message: 'Post not found.' });
  const withLiked = req.user ? Post.attachIsLiked([post], req.user.id)[0] : post;
  res.json({ success: true, post: withLiked });
}

// POST /api/posts
function createPost(req, res) {
  const { caption } = req.body;

  if (!caption || !caption.trim()) {
    return res.status(400).json({ success: false, message: 'Caption cannot be empty.' });
  }
  if (caption.length > CAPTION_MAX_LEN) {
    return res.status(400).json({ success: false, message: `Caption cannot exceed ${CAPTION_MAX_LEN} characters.` });
  }

  const image = req.file ? `/uploads/posts/${req.file.filename}` : null;
  const post = Post.create({ user_id: req.user.id, caption: caption.trim(), image });

  res.status(201).json({ success: true, message: 'Post created!', post: Post.findById(post.id) });
}

// PUT /api/posts/:id  (owner only)
function updatePost(req, res) {
  const { caption } = req.body;
  const updates = {};

  if (caption !== undefined) {
    if (!caption.trim()) {
      return res.status(400).json({ success: false, message: 'Caption cannot be empty.' });
    }
    if (caption.length > CAPTION_MAX_LEN) {
      return res.status(400).json({ success: false, message: `Caption cannot exceed ${CAPTION_MAX_LEN} characters.` });
    }
    updates.caption = caption.trim();
  }
  if (req.file) {
    updates.image = `/uploads/posts/${req.file.filename}`;
  }

  const post = Post.update(req.params.id, updates);
  res.json({ success: true, message: 'Post updated.', post });
}

// DELETE /api/posts/:id  (owner only)
function deletePost(req, res) {
  Post.delete(req.params.id);
  res.json({ success: true, message: 'Post deleted.' });
}

// GET /api/users/:id/posts
function getPostsByUser(req, res) {
  let posts = Post.byUser(req.params.id);
  if (req.user) posts = Post.attachIsLiked(posts, req.user.id);
  res.json({ success: true, posts });
}

module.exports = { getFeed, getPostById, createPost, updatePost, deletePost, getPostsByUser };
