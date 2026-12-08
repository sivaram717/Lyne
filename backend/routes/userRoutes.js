const express = require('express');
const router = express.Router();
const {
  getAllUsers, getUserById, updateUser, deleteUser, searchUsers, dashboard,
} = require('../controllers/userController');
const { getPostsByUser } = require('../controllers/postController');
const { getFollowers, getFollowing } = require('../controllers/followController');
const { requireAuth, attachUserIfPresent, requireOwnership } = require('../middleware/auth');
const { uploadProfileImage } = require('../middleware/upload');
const User = require('../models/User');

// Search must be defined before the /:id param route
router.get('/search', searchUsers);

router.get('/', getAllUsers);
router.get('/:id', attachUserIfPresent, getUserById);
router.get('/:id/posts', attachUserIfPresent, getPostsByUser);
router.get('/:id/followers', getFollowers);
router.get('/:id/following', getFollowing);
router.get('/:id/dashboard', requireAuth, requireOwnership((req) => Number(req.params.id)), dashboard);

router.put(
  '/:id',
  requireAuth,
  requireOwnership((req) => Number(req.params.id)),
  uploadProfileImage,
  updateUser,
);

router.delete(
  '/:id',
  requireAuth,
  requireOwnership((req) => Number(req.params.id)),
  deleteUser,
);

module.exports = router;
