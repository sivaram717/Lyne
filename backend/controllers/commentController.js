const Comment = require('../models/Comment');
const Post = require('../models/Post');
const Notification = require('../models/Notification');

const COMMENT_MAX_LEN = 300;

// GET /api/posts/:id/comments
function getComments(req, res) {
  const comments = Comment.byPost(req.params.id);
  res.json({ success: true, comments });
}

// POST /api/posts/:id/comments
function addComment(req, res) {
  const { comment } = req.body;
  const postId = req.params.id;

  if (!comment || !comment.trim()) {
    return res.status(400).json({ success: false, message: 'Comment cannot be empty.' });
  }
  if (comment.length > COMMENT_MAX_LEN) {
    return res.status(400).json({ success: false, message: `Comment cannot exceed ${COMMENT_MAX_LEN} characters.` });
  }

  const post = Post.findById(postId);
  if (!post) return res.status(404).json({ success: false, message: 'Post not found.' });

  const created = Comment.create({ post_id: postId, user_id: req.user.id, comment: comment.trim() });

  Notification.create({
    recipient_id: post.user_id,
    actor_id: req.user.id,
    type: 'comment',
    post_id: postId,
  });

  res.status(201).json({ success: true, message: 'Comment added.', comment: Comment.findById(created.id) });
}

// DELETE /api/comments/:id  (owner only - enforced by requireOwnership)
function deleteComment(req, res) {
  Comment.delete(req.params.id);
  res.json({ success: true, message: 'Comment deleted.' });
}

module.exports = { getComments, addComment, deleteComment };
