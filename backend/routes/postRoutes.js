const express = require('express');
const router = express.Router();
const {
  getFeed, getPostById, createPost, updatePost, deletePost,
} = require('../controllers/postController');
const { getComments, addComment } = require('../controllers/commentController');
const { likePost, unlikePost } = require('../controllers/likeController');
const { requireAuth, attachUserIfPresent, requireOwnership } = require('../middleware/auth');
const { uploadPostImage } = require('../middleware/upload');
const Post = require('../models/Post');

router.get('/', attachUserIfPresent, getFeed);
router.get('/:id', attachUserIfPresent, getPostById);
router.post('/', requireAuth, uploadPostImage, createPost);

router.put(
  '/:id',
  requireAuth,
  requireOwnership((req) => {
    const post = Post.findById(req.params.id);
    return post ? post.user_id : null;
  }),
  uploadPostImage,
  updatePost,
);

router.delete(
  '/:id',
  requireAuth,
  requireOwnership((req) => {
    const post = Post.findById(req.params.id);
    return post ? post.user_id : null;
  }),
  deletePost,
);

// Nested comment routes
router.get('/:id/comments', getComments);
router.post('/:id/comments', requireAuth, addComment);

// Like routes
router.post('/:id/like', requireAuth, likePost);
router.delete('/:id/unlike', requireAuth, unlikePost);

module.exports = router;
