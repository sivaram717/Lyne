const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Post = require('../models/Post');
const Follow = require('../models/Follow');

// GET /api/users
function getAllUsers(req, res) {
  res.json({ success: true, users: User.all() });
}

// GET /api/users/:id
function getUserById(req, res) {
  const user = User.findById(req.params.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

  const stats = User.getStats(user.id);
  const isFollowing = req.user ? Follow.isFollowing(req.user.id, user.id) : false;

  res.json({
    success: true,
    user: { ...User.toPublicJSON(user), stats, is_following: isFollowing },
  });
}

// PUT /api/users/:id  (owner only - enforced by requireOwnership middleware)
async function updateUser(req, res, next) {
  try {
    const { fullname, bio, email, password } = req.body;
    const updates = {};

    if (fullname !== undefined) updates.fullname = fullname;
    if (bio !== undefined) {
      if (bio.length > 300) {
        return res.status(400).json({ success: false, message: 'Bio cannot exceed 300 characters.' });
      }
      updates.bio = bio;
    }
    if (email !== undefined) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
      }
      updates.email = email;
    }

    // Uploaded profile picture (multer attaches req.file)
    if (req.file) {
      updates.profile_image = `/uploads/profiles/${req.file.filename}`;
    }

    if (password) {
      if (password.length < 8) {
        return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
      }
      updates.password = await bcrypt.hash(password, 10);
    }

    const user = User.update(req.params.id, updates);
    res.json({ success: true, message: 'Profile updated.', user: User.toPublicJSON(user) });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/users/:id  (owner only)
function deleteUser(req, res) {
  User.delete(req.params.id);
  res.clearCookie('token');
  res.json({ success: true, message: 'Account deleted.' });
}

// GET /api/search?username=
function searchUsers(req, res) {
  const q = (req.query.username || req.query.q || '').trim();
  if (!q) return res.json({ success: true, users: [] });
  const users = User.search(q);
  res.json({ success: true, users });
}

// GET /api/users/:id/dashboard  (owner only)
function dashboard(req, res) {
  const userId = req.params.id;
  const stats = User.getStats(userId);
  const recentPosts = Post.byUser(userId, { limit: 5 });
  res.json({
    success: true,
    stats: {
      totalPosts: stats.posts,
      totalLikesReceived: stats.totalLikesReceived,
      followers: stats.followers,
      following: stats.following,
    },
    recentActivity: recentPosts,
  });
}

module.exports = { getAllUsers, getUserById, updateUser, deleteUser, searchUsers, dashboard };
