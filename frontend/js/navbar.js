/**
 * navbar.js — injects the top navbar into any page with a
 * <div id="navbar-root"></div> placeholder, and wires up search + logout.
 */

function renderNavbar(activePage = '') {
  const root = document.getElementById('navbar-root');
  if (!root) return;

  const user = Auth.getUser();

  root.innerHTML = `
    <nav class="navbar">
      <div class="navbar-inner">
        <a href="feed.html" class="navbar-brand">Lyne</a>

        <div class="navbar-search">
          <span class="icon">🔍</span>
          <input type="text" id="navSearchInput" placeholder="Search people..." autocomplete="off" />
          <div class="navbar-search-results" id="navSearchResults"></div>
        </div>

        <div class="navbar-links">
          <a href="feed.html" class="navbar-icon-btn" title="Home">🏠</a>
          <a href="create-post.html" class="navbar-icon-btn" title="Create post">➕</a>
          <button class="navbar-icon-btn" id="notifBtn" title="Notifications">
            🔔<span class="badge-dot" id="notifDot" style="display:none;"></span>
          </button>
          <button class="navbar-icon-btn" id="themeToggleBtn" title="Toggle dark mode">🌙</button>
          <a href="profile.html?id=${user ? user.id : ''}" title="Profile">
            <img class="navbar-avatar" src="${avatarFor(user)}" alt="avatar" />
          </a>
          <button class="navbar-icon-btn" id="logoutBtn" title="Log out">🚪</button>
        </div>
      </div>
    </nav>
  `;

  // ---- Search ----
  const searchInput = document.getElementById('navSearchInput');
  const searchResults = document.getElementById('navSearchResults');
  let debounceTimer;

  searchInput.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    const q = searchInput.value.trim();
    if (!q) { searchResults.classList.remove('show'); return; }
    debounceTimer = setTimeout(async () => {
      try {
        const data = await apiFetch(`/users/search?username=${encodeURIComponent(q)}`);
        renderSearchDropdown(data.users);
      } catch (err) {
        searchResults.classList.remove('show');
      }
    }, 300);
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.navbar-search')) searchResults.classList.remove('show');
  });

  function renderSearchDropdown(users) {
    if (!users.length) {
      searchResults.innerHTML = `<div class="empty-state" style="padding:20px;"><div class="icon">🔎</div>No users found</div>`;
    } else {
      searchResults.innerHTML = users.map((u) => `
        <a href="profile.html?id=${u.id}" class="user-result-row" style="border-bottom:1px solid var(--border-color);">
          <img class="avatar" src="${avatarFor(u)}" alt="${escapeHTML(u.username)}" />
          <div class="user-result-info">
            <div class="user-result-name">${escapeHTML(u.fullname)}</div>
            <div class="user-result-username">@${escapeHTML(u.username)}</div>
          </div>
        </a>
      `).join('');
    }
    searchResults.classList.add('show');
  }

  // ---- Theme toggle ----
  document.getElementById('themeToggleBtn').addEventListener('click', toggleTheme);

  // ---- Logout ----
  document.getElementById('logoutBtn').addEventListener('click', async () => {
    const ok = await showConfirmModal({
      title: 'Log out?',
      body: 'You will need to log in again to access your account.',
      confirmText: 'Log out',
      danger: false,
    });
    if (!ok) return;
    try { await apiFetch('/logout', { method: 'POST' }); } catch (e) { /* ignore */ }
    Auth.clear();
    window.location.href = 'login.html';
  });

  // ---- Notifications ----
  loadNotificationDot();
  document.getElementById('notifBtn').addEventListener('click', openNotificationsModal);
}

async function loadNotificationDot() {
  try {
    const data = await apiFetch('/notifications');
    const unread = data.notifications.filter((n) => !n.is_read).length;
    document.getElementById('notifDot').style.display = unread > 0 ? 'block' : 'none';
  } catch (err) { /* silent */ }
}

async function openNotificationsModal() {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay show';
  overlay.innerHTML = `
    <div class="modal-box modal-list">
      <div class="modal-title">Notifications</div>
      <div id="notifListBody"><div class="spinner"></div></div>
    </div>`;
  document.body.appendChild(overlay);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });

  try {
    const data = await apiFetch('/notifications');
    const body = document.getElementById('notifListBody');
    if (!data.notifications.length) {
      body.innerHTML = `<div class="empty-state"><div class="icon">🔔</div><div class="title">No notifications yet</div></div>`;
    } else {
      const verbs = { like: 'liked your post', comment: 'commented on your post', follow: 'started following you' };
      body.innerHTML = data.notifications.map((n) => `
        <div class="user-result-row" style="padding:10px 4px;">
          <img class="avatar" src="${avatarFor({ username: n.actor_username, profile_image: n.actor_profile_image })}" style="width:38px;height:38px;" />
          <div class="user-result-info">
            <div style="font-size:0.88rem;"><strong>@${escapeHTML(n.actor_username)}</strong> ${verbs[n.type] || n.type}</div>
            <div class="comment-time">${timeAgo(n.created_at)}</div>
          </div>
        </div>
      `).join('');
    }
    await apiFetch('/notifications/read', { method: 'PUT' });
    document.getElementById('notifDot').style.display = 'none';
  } catch (err) {
    document.getElementById('notifListBody').innerHTML = `<div class="empty-state">Could not load notifications.</div>`;
  }
}
