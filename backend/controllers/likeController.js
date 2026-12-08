const Like = require('../models/Like');
const Post = require('../models/Post');
const Notification = require('../models/Notification');

// POST /api/posts/:id/like
function likePost(req, res) {
  const postId = req.params.id;
  const post = Post.findById(postId);
  if (!post) return res.status(404).json({ success: false, message: 'Post not found.' });

  if (Like.exists(req.user.id, postId)) {
    return res.status(409).json({ success: false, message: 'You already liked this post.' });
  }

  Like.add(req.user.id, postId);
  Notification.create({ recipient_id: post.user_id, actor_id: req.user.id, type: 'like', post_id: postId });

  res.json({ success: true, message: 'Post liked.', likes_count: Like.count(postId) });
}

// DELETE /api/posts/:id/unlike
function unlikePost(req, res) {
  const postId = req.params.id;
  Like.remove(req.user.id, postId);
  res.json({ success: true, message: 'Post unliked.', likes_count: Like.count(postId) });
}

module.exports = { likePost, unlikePost };
