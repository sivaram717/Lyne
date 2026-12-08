const express = require('express');
const router = express.Router();
const { deleteComment } = require('../controllers/commentController');
const { requireAuth, requireOwnership } = require('../middleware/auth');
const Comment = require('../models/Comment');

router.delete(
  '/:id',
  requireAuth,
  requireOwnership((req) => {
    const comment = Comment.findById(req.params.id);
    return comment ? comment.user_id : null;
  }),
  deleteComment,
);

module.exports = router;
