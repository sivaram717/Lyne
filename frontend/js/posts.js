/**
 * posts.js — shared post-card rendering + interactions
 * (like, unlike, comment, delete). Used by feed.html and profile.html.
 */

function postCardHTML(post) {
  const currentUser = Auth.getUser();
  const isOwner = currentUser && currentUser.id === post.user_id;

  return `
    <div class="card post-card" data-post-id="${post.id}">
      <div class="post-header">
        <a href="profile.html?id=${post.user_id}">
          <img class="post-avatar" src="${avatarFor({ username: post.username, profile_image: post.profile_image })}" alt="${escapeHTML(post.username)}" />
        </a>
        <div class="post-meta">
          <a href="profile.html?id=${post.user_id}" class="post-username">${escapeHTML(post.fullname || post.username)}</a>
          <div class="post-time">@${escapeHTML(post.username)} · ${timeAgo(post.created_at)}</div>
        </div>
        ${isOwner ? `
          <div style="position:relative;">
            <button class="post-menu-btn" onclick="togglePostMenu(${post.id})">⋯</button>
            <div class="navbar-search-results" id="postMenu-${post.id}" style="right:0; left:auto; width:150px;">
              <a href="create-post.html?edit=${post.id}" class="user-result-row" style="padding:10px 14px;">✏️ Edit</a>
              <a class="user-result-row" style="padding:10px 14px; color:var(--color-danger);" onclick="deletePost(${post.id})">🗑️ Delete</a>
            </div>
          </div>` : ''}
      </div>

      <div class="post-caption">${escapeHTML(post.caption)}</div>
      ${post.image ? `<img class="post-image" src="${resolveImage(post.image)}" alt="post image" loading="lazy" />` : ''}

      <div class="post-actions">
        <button class="post-action-btn ${post.is_liked ? 'liked' : ''}" onclick="toggleLike(${post.id}, this)">
          <span class="icon">${post.is_liked ? '❤️' : '🤍'}</span>
          <span class="like-count">${post.likes_count}</span> Like${post.likes_count === 1 ? '' : 's'}
        </button>
        <button class="post-action-btn" onclick="toggleComments(${post.id})">
          💬 <span class="comment-count">${post.comments_count}</span> Comment${post.comments_count === 1 ? '' : 's'}
        </button>
      </div>

      <div class="comments-section" id="comments-${post.id}">
        <div class="comments-list" id="commentsList-${post.id}"></div>
        <form class="comment-form" onsubmit="submitComment(event, ${post.id})">
          <input type="text" placeholder="Write a comment..." maxlength="300" required />
          <button type="submit" class="btn btn-primary btn-sm">Post</button>
        </form>
      </div>
    </div>
  `;
}

function togglePostMenu(postId) {
  document.querySelectorAll('.navbar-search-results[id^="postMenu-"]').forEach((el) => {
    if (el.id !== `postMenu-${postId}`) el.classList.remove('show');
  });
  document.getElementById(`postMenu-${postId}`).classList.toggle('show');
}
document.addEventListener('click', (e) => {
  if (!e.target.closest('.post-menu-btn')) {
    document.querySelectorAll('.navbar-search-results[id^="postMenu-"]').forEach((el) => el.classList.remove('show'));
  }
});

async function toggleLike(postId, btnEl) {
  const isLiked = btnEl.classList.contains('liked');
  const countEl = btnEl.querySelector('.like-count');
  const iconEl = btnEl.querySelector('.icon');
  let count = parseInt(countEl.textContent, 10);

  // Optimistic UI update
  btnEl.classList.toggle('liked');
  iconEl.textContent = isLiked ? '🤍' : '❤️';
  countEl.textContent = isLiked ? count - 1 : count + 1;

  try {
    if (isLiked) {
      await apiFetch(`/posts/${postId}/unlike`, { method: 'DELETE' });
    } else {
      await apiFetch(`/posts/${postId}/like`, { method: 'POST' });
    }
  } catch (err) {
    // Revert on failure
    btnEl.classList.toggle('liked');
    iconEl.textContent = isLiked ? '❤️' : '🤍';
    countEl.textContent = count;
    showToast(err.message, 'error');
  }
}

async function toggleComments(postId) {
  const section = document.getElementById(`comments-${postId}`);
  const wasShown = section.classList.contains('show');
  section.classList.toggle('show');
  if (!wasShown) await loadComments(postId);
}

async function loadComments(postId) {
  const listEl = document.getElementById(`commentsList-${postId}`);
  listEl.innerHTML = '<div class="spinner" style="width:20px;height:20px;margin:10px auto;"></div>';
  try {
    const data = await apiFetch(`/posts/${postId}/comments`);
    const currentUser = Auth.getUser();
    if (!data.comments.length) {
      listEl.innerHTML = `<div style="font-size:0.82rem; color:var(--text-muted); padding:6px 0;">No comments yet. Be the first!</div>`;
      return;
    }
    listEl.innerHTML = data.comments.map((c) => `
      <div class="comment-item" data-comment-id="${c.id}">
        <img class="comment-avatar" src="${avatarFor({ username: c.username, profile_image: c.profile_image })}" />
        <div class="comment-bubble">
          <span class="comment-username">@${escapeHTML(c.username)}</span>
          <span class="comment-text">${escapeHTML(c.comment)}</span>
          <div class="comment-time">
            ${timeAgo(c.created_at)}
            ${currentUser && currentUser.id === c.user_id ? `<span class="comment-delete" onclick="deleteComment(${c.id}, ${postId})">Delete</span>` : ''}
          </div>
        </div>
      </div>
    `).join('');
  } catch (err) {
    listEl.innerHTML = `<div style="color:var(--color-danger); font-size:0.82rem;">Failed to load comments.</div>`;
  }
}

async function submitComment(event, postId) {
  event.preventDefault();
  const form = event.target;
  const input = form.querySelector('input');
  const text = input.value.trim();
  if (!text) return;

  try {
    await apiFetch(`/posts/${postId}/comments`, { method: 'POST', body: { comment: text } });
    input.value = '';
    await loadComments(postId);
    const card = document.querySelector(`.post-card[data-post-id="${postId}"]`);
    const countEl = card.querySelector('.comment-count');
    countEl.textContent = parseInt(countEl.textContent, 10) + 1;
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function deleteComment(commentId, postId) {
  const ok = await showConfirmModal({ title: 'Delete comment?', body: 'This cannot be undone.', confirmText: 'Delete' });
  if (!ok) return;
  try {
    await apiFetch(`/comments/${commentId}`, { method: 'DELETE' });
    await loadComments(postId);
    const card = document.querySelector(`.post-card[data-post-id="${postId}"]`);
    const countEl = card.querySelector('.comment-count');
    countEl.textContent = Math.max(0, parseInt(countEl.textContent, 10) - 1);
    showToast('Comment deleted', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function deletePost(postId) {
  const ok = await showConfirmModal({ title: 'Delete this post?', body: 'This action is permanent and cannot be undone.', confirmText: 'Delete' });
  if (!ok) return;
  try {
    await apiFetch(`/posts/${postId}`, { method: 'DELETE' });
    const card = document.querySelector(`.post-card[data-post-id="${postId}"]`);
    if (card) card.remove();
    showToast('Post deleted', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}
