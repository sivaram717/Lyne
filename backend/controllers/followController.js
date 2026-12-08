const Follow = require('../models/Follow');
const User = require('../models/User');
const Notification = require('../models/Notification');

// POST /api/follow/:id
function followUser(req, res) {
  const targetId = Number(req.params.id);
  const target = User.findById(targetId);
  if (!target) return res.status(404).json({ success: false, message: 'User not found.' });

  if (targetId === req.user.id) {
    return res.status(400).json({ success: false, message: 'You cannot follow yourself.' });
  }
  if (Follow.isFollowing(req.user.id, targetId)) {
    return res.status(409).json({ success: false, message: 'Already following this user.' });
  }

  Follow.follow(req.user.id, targetId);
  Notification.create({ recipient_id: targetId, actor_id: req.user.id, type: 'follow' });

  res.json({ success: true, message: `You are now following ${target.username}.` });
}

// DELETE /api/unfollow/:id
function unfollowUser(req, res) {
  const targetId = Number(req.params.id);
  Follow.unfollow(req.user.id, targetId);
  res.json({ success: true, message: 'Unfollowed successfully.' });
}

// GET /api/users/:id/followers
function getFollowers(req, res) {
  res.json({ success: true, followers: Follow.followersOf(req.params.id) });
}

// GET /api/users/:id/following
function getFollowing(req, res) {
  res.json({ success: true, following: Follow.followingOf(req.params.id) });
}

module.exports = { followUser, unfollowUser, getFollowers, getFollowing };
