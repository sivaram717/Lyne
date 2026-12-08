const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * requireAuth - protects a route. Rejects the request with 401 if no
 * valid JWT is present (checked in the Authorization header OR a cookie).
 */
function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const headerToken = authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;
    const cookieToken = req.cookies ? req.cookies.token : null;
    const token = headerToken || cookieToken;

    if (!token) {
      return res.status(401).json({ success: false, message: 'Authentication required. Please log in.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({ success: false, message: 'User no longer exists.' });
    }

    req.user = user; // attach full user record for downstream handlers
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
  }
}

/**
 * attachUserIfPresent - does NOT block the request, but attaches req.user
 * if a valid token is present. Useful for public routes that behave
 * slightly differently for logged-in users (e.g. "is_liked" flags).
 */
function attachUserIfPresent(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const headerToken = authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;
    const cookieToken = req.cookies ? req.cookies.token : null;
    const token = headerToken || cookieToken;

    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = User.findById(decoded.id);
      if (user) req.user = user;
    }
  } catch (err) {
    // Silently ignore invalid tokens on optional-auth routes
  }
  next();
}

/**
 * requireOwnership - factory that checks the resource's owner id matches
 * the logged-in user. Pass a function that fetches the resource and
 * returns its owner's user_id.
 */
function requireOwnership(getOwnerId) {
  return (req, res, next) => {
    try {
      const ownerId = getOwnerId(req);
      if (ownerId === undefined || ownerId === null) {
        return res.status(404).json({ success: false, message: 'Resource not found.' });
      }
      if (ownerId !== req.user.id) {
        return res.status(403).json({ success: false, message: 'You are not authorized to perform this action.' });
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

module.exports = { requireAuth, attachUserIfPresent, requireOwnership };
