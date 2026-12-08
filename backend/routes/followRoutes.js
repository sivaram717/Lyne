const express = require('express');
const router = express.Router();
const { followUser, unfollowUser } = require('../controllers/followController');
const { requireAuth } = require('../middleware/auth');

router.post('/follow/:id', requireAuth, followUser);
router.delete('/unfollow/:id', requireAuth, unfollowUser);

module.exports = router;
