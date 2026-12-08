/**
 * api.js — central fetch wrapper + shared utilities
 * Loaded on every page BEFORE the page-specific script.
 */

const API_BASE = 'http://localhost:5000/api';

const Auth = {
  getToken() {
    return localStorage.getItem('token');
  },
  setSession(token, user) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
  },
  getUser() {
    try { return JSON.parse(localStorage.getItem('user')); } catch { return null; }
  },
  clear() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },
  isLoggedIn() {
    return !!Auth.getToken();
  },
  requireLogin() {
    if (!Auth.isLoggedIn()) {
      window.location.href = 'login.html';
    }
  },
};

/**
 * apiFetch — wraps fetch() with base URL, JSON handling, auth header,
 * and consistent error propagation.
 * @param {string} endpoint - e.g. '/posts'
 * @param {object} options - { method, body, isFormData }
 */
async function apiFetch(endpoint, options = {}) {
  const { method = 'GET', body, isFormData = false } = options;

  const headers = {};
  const token = Auth.getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (!isFormData && body) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`${API_BASE}${endpoint}`, {
      method,
      headers,
      credentials: 'include',
      body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
    });
  } catch (networkErr) {
    throw new Error('Cannot reach the server. Is the backend running on port 5000?');
  }

  let data;
  try {
    data = await res.json();
  } catch {
    data = {};
  }

  if (res.status === 401) {
    Auth.clear();
    if (!window.location.pathname.endsWith('login.html') && !window.location.pathname.endsWith('register.html') && !window.location.pathname.endsWith('index.html') && window.location.pathname !== '/') {
      window.location.href = 'login.html';
    }
  }

  if (!res.ok || data.success === false) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }

  return data;
}

/* ---------------- Toast notifications ---------------- */
function ensureToastContainer() {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  return container;
}

function showToast(message, type = 'info', duration = 3500) {
  const container = ensureToastContainer();
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const icons = { success: '✅', error: '⚠️', info: 'ℹ️' };
  toast.innerHTML = `<span>${icons[type] || ''}</span><span>${escapeHTML(message)}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(20px)';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

/* ---------------- Confirm modal (replaces window.confirm) ---------------- */
function showConfirmModal({ title, body, confirmText = 'Confirm', danger = true }) {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay show';
    overlay.innerHTML = `
      <div class="modal-box">
        <div class="modal-title">${escapeHTML(title)}</div>
        <div class="modal-body">${escapeHTML(body)}</div>
        <div class="modal-actions">
          <button class="btn btn-secondary" data-action="cancel">Cancel</button>
          <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-action="confirm">${escapeHTML(confirmText)}</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.dataset.action === 'cancel') {
        overlay.remove();
        resolve(false);
      }
      if (e.target.dataset.action === 'confirm') {
        overlay.remove();
        resolve(true);
      }
    });
  });
}

/* ---------------- Helpers ---------------- */
function escapeHTML(str) {
  if (str === null || str === undefined) return '';
  const div = document.createElement('div');
  div.textContent = String(str);
  return div.innerHTML;
}

function timeAgo(dateString) {
  const date = new Date(dateString.replace(' ', 'T') + 'Z');
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  const intervals = [
    ['y', 31536000], ['mo', 2592000], ['d', 86400], ['h', 3600], ['m', 60],
  ];
  for (const [label, secs] of intervals) {
    const val = Math.floor(seconds / secs);
    if (val >= 1) return `${val}${label} ago`;
  }
  return 'just now';
}

function resolveImage(path, fallback) {
  if (!path) return fallback;
  if (path.startsWith('http')) return path;
  return `http://localhost:5000${path}`;
}

const DEFAULT_AVATAR = 'https://api.dicebear.com/7.x/initials/svg?backgroundType=gradientLinear&seed=';

function avatarFor(user) {
  if (user && user.profile_image) return resolveImage(user.profile_image);
  const seed = encodeURIComponent((user && (user.username || user.fullname)) || 'U');
  return `${DEFAULT_AVATAR}${seed}`;
}

/* ---------------- Theme (dark mode) ---------------- */
function initTheme() {
  const saved = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);
}
function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  const next = current === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('theme', next);
}
initTheme();
