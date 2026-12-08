const Notification = require('../models/Notification');

// GET /api/notifications
function getNotifications(req, res) {
  const notifications = Notification.forUser(req.user.id);
  res.json({ success: true, notifications });
}

// PUT /api/notifications/read
function markAllRead(req, res) {
  Notification.markAllRead(req.user.id);
  res.json({ success: true, message: 'All notifications marked as read.' });
}

module.exports = { getNotifications, markAllRead };
