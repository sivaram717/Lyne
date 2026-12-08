require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');

const { notFound, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const postRoutes = require('./routes/postRoutes');
const commentRoutes = require('./routes/commentRoutes');
const followRoutes = require('./routes/followRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// ---------- Global middleware ----------
app.use(cors({
  origin: true,
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Serve uploaded images statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ---------- Health check ----------
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'API is running', timestamp: new Date().toISOString() });
});

// ---------- API routes ----------
app.use('/api', authRoutes);                 // /api/register, /api/login, /api/logout, /api/me
app.use('/api/users', userRoutes);            // /api/users, /api/users/:id, /api/search ...
app.use('/api/posts', postRoutes);            // /api/posts, /api/posts/:id, comments & likes nested
app.use('/api/comments', commentRoutes);      // /api/comments/:id
app.use('/api', followRoutes);                // /api/follow/:id, /api/unfollow/:id
app.use('/api/notifications', notificationRoutes);

// ---------- Error handling ----------
app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log('╔══════════════════════════════════════════════╗');
  console.log(`   🚀 Social Media API running on port ${PORT}`);
  console.log(`   🌐 http://localhost:${PORT}/api/health`);
  console.log('╚══════════════════════════════════════════════╝');
});

module.exports = app;
