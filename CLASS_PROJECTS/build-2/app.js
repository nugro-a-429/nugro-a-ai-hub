// app.js - Sound Share Complete Script

const client = window.supabase.createClient(
  window.SUPABASE_URL,
  window.SUPABASE_ANON_KEY
);

// UI Elements
const authScreen = document.getElementById('auth-screen');
const usernameScreen = document.getElementById('username-screen');
const appScreen = document.getElementById('app-screen');

const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const btnSignIn = document.getElementById('btn-signin');
const btnSignUp = document.getElementById('btn-signup');
const btnGitHub = document.getElementById('btn-github');
const btnSignOut = document.getElementById('btn-signout');

const btnToggleAuthPrivacy = document.getElementById('btn-toggle-auth-privacy');
const authPrivacyBox = document.getElementById('auth-privacy-box');

const authAlert = document.getElementById('auth-alert');
const authSuccess = document.getElementById('auth-success');
const userDisplay = document.getElementById('user-display');
const roleBadge = document.getElementById('role-badge');
const myWarningsBanner = document.getElementById('my-warnings-banner');

const inputUsername = document.getElementById('input-username');
const btnSaveUsername = document.getElementById('btn-save-username');
const usernameAlert = document.getElementById('username-alert');

const clipTitleInput = document.getElementById('clip-title');
const audioFileInput = document.getElementById('audio-file');
const btnUpload = document.getElementById('btn-upload');
const clipList = document.getElementById('clip-list');
const noClipsMsg = document.getElementById('no-clips-msg');

const uploadAlert = document.getElementById('upload-alert');
const uploadSuccess = document.getElementById('upload-success');
const uploadContainer = document.getElementById('upload-container');
const searchContainer = document.getElementById('search-container');
const searchInput = document.getElementById('search-input');

const staffTab = document.getElementById('staff-tab');
const staffContainer = document.getElementById('staff-container');

const ownerAdminBox = document.getElementById('owner-admin-box');
const inputAdminUsername = document.getElementById('input-admin-username');
const btnAddAdmin = document.getElementById('btn-add-admin');
const adminList = document.getElementById('admin-list');
const adminAlert = document.getElementById('admin-alert');
const adminSuccess = document.getElementById('admin-success');

const adminModBox = document.getElementById('admin-mod-box');
const inputModUsername = document.getElementById('input-mod-username');
const btnAddMod = document.getElementById('btn-add-mod');
const modList = document.getElementById('mod-list');
const modAlert = document.getElementById('mod-alert');
const modSuccess = document.getElementById('mod-success');

const warnedUsersBox = document.getElementById('warned-users-box');
const btnRefreshWarnings = document.getElementById('btn-refresh-warnings');
const inputWarnUsername = document.getElementById('input-warn-username');
const inputWarnReason = document.getElementById('input-warn-reason');
const btnManualWarn = document.getElementById('btn-manual-warn');
const manualWarnAlert = document.getElementById('manual-warn-alert');
const manualWarnSuccess = document.getElementById('manual-warn-success');
const searchWarnedInput = document.getElementById('search-warned-input');
const warnedUsersList = document.getElementById('warned-users-list');

const reportsList = document.getElementById('reports-list');
const btnRefreshReports = document.getElementById('btn-refresh-reports');
const btnAiScanAll = document.getElementById('btn-ai-scan-all');

const blockedUsersList = document.getElementById('blocked-users-list');

const privacyContainer = document.getElementById('privacy-container');
const settingsContainer = document.getElementById('settings-container');
const passwordSettingsBox = document.getElementById('password-settings-box');
const currentPasswordInput = document.getElementById('current-password');
const newPasswordInput = document.getElementById('new-password');
const btnChangePassword = document.getElementById('btn-change-password');
const settingsAlert = document.getElementById('settings-alert');
const settingsSuccess = document.getElementById('settings-success');

const btnDeleteMyData = document.getElementById('btn-delete-my-data');
const deleteDataAlert = document.getElementById('delete-data-alert');

const speakerMonitorSelect = document.getElementById('speaker-monitor');
const speakerCableSelect = document.getElementById('speaker-cable');
const btnRequestPermission = document.getElementById('btn-request-permission');

let currentUser = null;
let currentUsername = '';
let isOwner = false;
let isAdmin = false;
let isModerator = false;
let currentView = 'personal';
let cachedClips = [];
let cachedWarnings = [];
let cachedReports = [];
let hiddenClipIds = new Set();
let blockedUserIds = new Set();

// AI Cooldown Timer (3 Minutes)
const AI_COOLDOWN_MS = 3 * 60 * 1000;
let cooldownInterval = null;

// Global Lookup Maps for Authors & Roles
let profilesMap = {};
let ownerIdsSet = new Set();
let adminIdsSet = new Set();
let modIdsSet = new Set();

// Toggle Privacy Policy on Auth Screen
if (btnToggleAuthPrivacy) {
  btnToggleAuthPrivacy.addEventListener('click', () => {
    authPrivacyBox.classList.toggle('hidden');
    btnToggleAuthPrivacy.textContent = authPrivacyBox.classList.contains('hidden')
      ? '🔒 Read our Privacy Policy'
      : '🔒 Hide Privacy Policy';
  });
}

// Password Complexity Validator
function validatePassword(pass) {
  const minLength = pass.length >= 8;
  const hasUpper = /[A-Z]/.test(pass);
  const hasLower = /[a-z]/.test(pass);
  const hasNum = /[0-9]/.test(pass);
  return minLength && hasUpper && hasLower && hasNum;
}

// Helpers
function clearAuthAlerts() {
  authAlert.style.display = 'none';
  authSuccess.style.display = 'none';
}

function showAuthError(msg) {
  authSuccess.style.display = 'none';
  authAlert.textContent = msg;
  authAlert.style.display = 'block';
}

function showAuthSuccess(msg) {
  authAlert.style.display = 'none';
  authSuccess.textContent = msg;
  authSuccess.style.display = 'block';
}

function getUserRoleInfo(uid) {
  if (ownerIdsSet.has(uid)) return { label: 'Owner', className: 'role-owner' };
  if (adminIdsSet.has(uid)) return { label: 'Admin', className: 'role-admin' };
  if (modIdsSet.has(uid)) return { label: 'Moderator', className: 'role-mod' };
  return { label: 'Member', className: 'role-member' };
}

// AI Scan Cooldown Helpers
function startAiCooldownTimer(untilTimestamp) {
  if (!btnAiScanAll) return;
  localStorage.setItem('soundshare_ai_cooldown_until', String(untilTimestamp));

  if (cooldownInterval) clearInterval(cooldownInterval);

  const tick = () => {
    const remainingMs = untilTimestamp - Date.now();
    if (remainingMs <= 0) {
      clearInterval(cooldownInterval);
      cooldownInterval = null;
      btnAiScanAll.disabled = false;
      btnAiScanAll.textContent = '🤖 AI Scan Queue';
      return;
    }
    const mins = Math.floor(remainingMs / 60000);
    const secs = Math.floor((remainingMs % 60000) / 1000);
    btnAiScanAll.disabled = true;
    btnAiScanAll.textContent = `⏳ Cooldown: ${mins}m ${secs < 10 ? '0' : ''}${secs}s`;
  };

  tick();
  cooldownInterval = setInterval(tick, 1000);
}

// Resume cooldown if page was refreshed during the 3-minute window
const savedCooldownUntil = Number(localStorage.getItem('soundshare_ai_cooldown_until') || 0);
if (savedCooldownUntil > Date.now()) {
  startAiCooldownTimer(savedCooldownUntil);
}

// Single AI Scan Queue Button (batches up to 10 unscanned reports)
if (btnAiScanAll) {
  btnAiScanAll.addEventListener('click', async () => {
    if (!window.TRIAGE_FUNCTION_URL) {
      alert('Missing TRIAGE_FUNCTION_URL in config.js');
      return;
    }

    const unscanned = cachedReports.filter(r => !r.ai_severity || r.ai_severity === 'UNSCANNED');
    if (unscanned.length === 0) {
      alert('All current reports have already been scanned by AI!');
      return;
    }

    btnAiScanAll.disabled = true;
    btnAiScanAll.textContent = `🤖 Scanning ${Math.min(unscanned.length, 10)} report(s)...`;

    try {
      const { data: sessionData } = await client.auth.getSession();
      const token = sessionData?.session?.access_token;

      const payloadReports = unscanned.slice(0, 10).map(r => ({
        id: r.id,
        clipTitle: String(r.clips?.title || '(Clip removed)').slice(0, 80),
        reason: String(r.reason || '').slice(0, 60),
        details: String(r.details || '').slice(0, 250)
      }));

      const res = await fetch(window.TRIAGE_FUNCTION_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'apikey': window.SUPABASE_ANON_KEY
        },
        body: JSON.stringify({ reports: payloadReports })
      });

      const data = await res.json();

      if (res.status === 429 && data.secondsLeft) {
        startAiCooldownTimer(Date.now() + data.secondsLeft * 1000);
        alert(data.error);
        return;
      }

      if (!res.ok) throw new Error(data.error || 'AI scan failed');

      for (const item of (data.results || [])) {
        await client.from('reports').update({
          ai_severity: item.severity,
          ai_summary: String(item.summary || '').slice(0, 200)
        }).eq('id', item.id);
      }

      startAiCooldownTimer(Date.now() + AI_COOLDOWN_MS);
      await loadReports();
    } catch (err) {
      alert(`AI Scan Error: ${err.message}`);
      btnAiScanAll.disabled = false;
      btnAiScanAll.textContent = '🤖 AI Scan Queue';
    }
  });
}

// Issue Warning Helper (Owners & Admins)
async function issueWarning(targetUserId, defaultPromptText) {
  if (!isOwner && !isAdmin) return;
  const targetName = profilesMap[targetUserId] ? `@${profilesMap[targetUserId]}` : targetUserId;

  if (targetUserId === currentUser.id) {
    alert('You cannot warn yourself.');
    return;
  }
  if (ownerIdsSet.has(targetUserId)) {
    alert('You cannot warn an Owner.');
    return;
  }

  const reason = prompt(`Issue warning to ${targetName}.\nEnter reason (max 200 chars):`, defaultPromptText || '');
  if (!reason || !reason.trim()) return;

  const { error } = await client.from('warnings').insert({
    user_id: targetUserId,
    issued_by: currentUser.id,
    reason: reason.trim().slice(0, 200)
  });

  if (error) {
    alert(`Failed to warn user: ${error.message}`);
  } else {
    alert(`Warning issued to ${targetName}.`);
    await loadAllWarnings();
  }
}

// Manual Warn by @username inside Staff Panel (Owners & Admins)
if (btnManualWarn) {
  btnManualWarn.addEventListener('click', async () => {
    if (!isOwner && !isAdmin) return;
    manualWarnAlert.style.display = 'none';
    manualWarnSuccess.style.display = 'none';

    const targetUsername = inputWarnUsername.value.trim().toLowerCase().replace(/^@/, '').slice(0, 30);
    const reason = inputWarnReason.value.trim().slice(0, 200);

    if (!targetUsername) {
      manualWarnAlert.textContent = 'Please enter a @username.';
      manualWarnAlert.style.display = 'block';
      return;
    }
    if (!reason) {
      manualWarnAlert.textContent = 'Please enter a reason for the warning.';
      manualWarnAlert.style.display = 'block';
      return;
    }

    const { data: targetProfile, error: findErr } = await client
      .from('profiles')
      .select('id, username')
      .eq('username', targetUsername)
      .maybeSingle();

    if (findErr || !targetProfile) {
      manualWarnAlert.textContent = `User @${targetUsername} not found.`;
      manualWarnAlert.style.display = 'block';
      return;
    }

    if (targetProfile.id === currentUser.id) {
      manualWarnAlert.textContent = 'You cannot warn yourself.';
      manualWarnAlert.style.display = 'block';
      return;
    }

    if (ownerIdsSet.has(targetProfile.id)) {
      manualWarnAlert.textContent = 'You cannot warn an Owner.';
      manualWarnAlert.style.display = 'block';
      return;
    }

    const { error: insertErr } = await client.from('warnings').insert({
      user_id: targetProfile.id,
      issued_by: currentUser.id,
      reason: reason
    });

    if (insertErr) {
      manualWarnAlert.textContent = `Failed to issue warning: ${insertErr.message}`;
      manualWarnAlert.style.display = 'block';
    } else {
      manualWarnSuccess.textContent = `Warning issued to @${targetUsername}!`;
      manualWarnSuccess.style.display = 'block';
      inputWarnUsername.value = '';
      inputWarnReason.value = '';
      await loadAllWarnings();
    }
  });
}

// Load Current User's Own Warnings Banner
async function loadMyWarningsBanner() {
  if (!currentUser) return;
  const { data: myWarns } = await client
    .from('warnings')
    .select('reason, created_at')
    .eq('user_id', currentUser.id)
    .order('created_at', { ascending: false });

  if (myWarns && myWarns.length > 0) {
    const listHtml = myWarns
      .map(w => `<li><strong>${w.reason}</strong> <span style="opacity:0.75;">(${new Date(w.created_at).toLocaleDateString()})</span></li>`)
      .join('');
    myWarningsBanner.innerHTML = `
      <strong>⚠️ Account Notice — You have ${myWarns.length} active warning${myWarns.length > 1 ? 's' : ''}:</strong>
      <ul style="margin-top:0.35rem; padding-left:1.25rem;">${listHtml}</ul>
    `;
    myWarningsBanner.style.display = 'block';
  } else {
    myWarningsBanner.style.display = 'none';
  }
}

// Auth Event Handlers
btnSignUp.addEventListener('click', async () => {
  clearAuthAlerts();
  const email = emailInput.value.trim().slice(0, 100);
  const password = passwordInput.value.slice(0, 72);

  if (!email || !password) return showAuthError('Please enter email and password.');
  if (!validatePassword(password)) {
    return showAuthError('Password must be at least 8 characters long and contain uppercase, lowercase, and numbers.');
  }

  const { data, error } = await client.auth.signUp({ email, password });
  if (error) showAuthError(error.message);
  else if (data.user) showAuthSuccess('Account created! Please sign in.');
});

btnSignIn.addEventListener('click', async () => {
  clearAuthAlerts();
  const email = emailInput.value.trim().slice(0, 100);
  const password = passwordInput.value.slice(0, 72);
  if (!email || !password) return showAuthError('Please enter email and password.');

  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) showAuthError('Invalid credentials or user not found.');
});

btnGitHub.addEventListener('click', async () => {
  clearAuthAlerts();
  const { error } = await client.auth.signInWithOAuth({
    provider: 'github',
    options: { redirectTo: window.location.origin + window.location.pathname }
  });
  if (error) showAuthError(error.message);
});

btnSignOut.addEventListener('click', async () => {
  await client.auth.signOut();
});

// Change Password Handler
btnChangePassword.addEventListener('click', async () => {
  settingsAlert.style.display = 'none';
  settingsSuccess.style.display = 'none';

  const currentPassword = currentPasswordInput.value.slice(0, 72);
  const newPassword = newPasswordInput.value.slice(0, 72);

  if (!currentPassword) {
    settingsAlert.textContent = 'Please enter your current password.';
    settingsAlert.style.display = 'block';
    return;
  }

  if (!validatePassword(newPassword)) {
    settingsAlert.textContent = 'New password must be at least 8 characters long and contain uppercase, lowercase, and numbers.';
    settingsAlert.style.display = 'block';
    return;
  }

  const { error: verifyError } = await client.auth.signInWithPassword({
    email: currentUser.email,
    password: currentPassword
  });

  if (verifyError) {
    settingsAlert.textContent = 'Incorrect current password.';
    settingsAlert.style.display = 'block';
    return;
  }

  const { error: updateError } = await client.auth.updateUser({ password: newPassword });
  if (updateError) {
    settingsAlert.textContent = updateError.message;
    settingsAlert.style.display = 'block';
  } else {
    settingsSuccess.textContent = 'Password updated successfully!';
    settingsSuccess.style.display = 'block';
    currentPasswordInput.value = '';
    newPasswordInput.value = '';
  }
});

// Delete My Data & Account Handler
btnDeleteMyData.addEventListener('click', async () => {
  deleteDataAlert.style.display = 'none';

  const confirmed = confirm(
    'Are you sure you want to permanently delete your account and ALL your data? This removes your login, username, and all uploaded audio files.'
  );
  if (!confirmed) return;

  btnDeleteMyData.disabled = true;
  btnDeleteMyData.textContent = 'Deleting account & data...';

  try {
    const { data: userClips, error: fetchError } = await client
      .from('clips')
      .select('id, file_path')
      .eq('user_id', currentUser.id);

    if (fetchError) throw fetchError;

    if (userClips && userClips.length > 0) {
      const filePaths = userClips.map(c => c.file_path).filter(Boolean);
      if (filePaths.length > 0) {
        await client.storage.from('audio_clips').remove(filePaths);
      }

      const { error: clipsDeleteError } = await client
        .from('clips')
        .delete()
        .eq('user_id', currentUser.id);
      if (clipsDeleteError) throw clipsDeleteError;
    }

    const { error: profileDeleteError } = await client
      .from('profiles')
      .delete()
      .eq('id', currentUser.id);
    if (profileDeleteError) throw profileDeleteError;

    const { error: accountDeleteError } = await client.rpc('delete_own_account');
    if (accountDeleteError) throw accountDeleteError;

    alert('Your account and all saved data have been permanently deleted.');
    await client.auth.signOut();
  } catch (err) {
    deleteDataAlert.textContent = `Could not delete account: ${err.message}`;
    deleteDataAlert.style.display = 'block';
    btnDeleteMyData.disabled = false;
    btnDeleteMyData.textContent = '🗑️ Delete My Data & Account';
  }
});

// Username Prompt Handler
btnSaveUsername.addEventListener('click', async () => {
  usernameAlert.style.display = 'none';
  const username = inputUsername.value.trim().toLowerCase().slice(0, 30);

  if (!username || username.length < 3) {
    usernameAlert.textContent = 'Username must be at least 3 characters long.';
    usernameAlert.style.display = 'block';
    return;
  }

  const { error } = await client.from('profiles').insert({
    id: currentUser.id,
    username: username
  });

  if (error) {
    usernameAlert.textContent = error.message.includes('unique') 
      ? 'That username is already taken. Please choose another.' 
      : error.message;
    usernameAlert.style.display = 'block';
  } else {
    currentUsername = username;
    usernameScreen.classList.add('hidden');
    appScreen.classList.remove('hidden');
    userDisplay.textContent = `@${currentUsername}`;
    await refreshDirectoryAndRoles();
    await loadMyWarningsBanner();
    configureProviderUI();
    populateAudioDevices();
    loadClips();
  }
});

// Fetch All Profiles, Owners, Admins, Moderators, and Blocked Users
async function refreshDirectoryAndRoles() {
  const [profilesRes, ownersRes, adminsRes, modsRes, blocksRes] = await Promise.all([
    client.from('profiles').select('id, username'),
    client.from('owners').select('user_id'),
    client.from('admins').select('user_id'),
    client.from('moderators').select('user_id'),
    client.from('blocked_users').select('blocked_id').eq('blocker_id', currentUser.id)
  ]);

  profilesMap = {};
  (profilesRes.data || []).forEach(p => { profilesMap[p.id] = p.username; });

  ownerIdsSet = new Set((ownersRes.data || []).map(r => r.user_id));
  adminIdsSet = new Set((adminsRes.data || []).map(r => r.user_id));
  modIdsSet = new Set((modsRes.data || []).map(r => r.user_id));
  blockedUserIds = new Set((blocksRes.data || []).map(r => r.blocked_id));

  isOwner = ownerIdsSet.has(currentUser.id);
  isAdmin = adminIdsSet.has(currentUser.id);
  isModerator = modIdsSet.has(currentUser.id);

  // Update Header Role Badge & Staff Panel Visibility
  const myRole = getUserRoleInfo(currentUser.id);
  roleBadge.textContent = myRole.label;
  roleBadge.className = `role-pill ${myRole.className}`;

  if (isOwner) {
    staffTab.classList.remove('hidden');
    ownerAdminBox.classList.remove('hidden');
    adminModBox.classList.remove('hidden');
    warnedUsersBox.classList.remove('hidden');
    renderAdminsList();
    renderModsList();
    loadAllWarnings();
    loadReports();
  } else if (isAdmin) {
    staffTab.classList.remove('hidden');
    ownerAdminBox.classList.add('hidden');
    adminModBox.classList.remove('hidden');
    warnedUsersBox.classList.remove('hidden');
    renderModsList();
    loadAllWarnings();
    loadReports();
  } else if (isModerator) {
    staffTab.classList.remove('hidden');
    ownerAdminBox.classList.add('hidden');
    adminModBox.classList.add('hidden');
    warnedUsersBox.classList.add('hidden');
    loadReports();
  } else {
    staffTab.classList.add('hidden');
    ownerAdminBox.classList.add('hidden');
    adminModBox.classList.add('hidden');
    warnedUsersBox.classList.add('hidden');
  }
}

// Warned Users Leaderboard (Sorted Most Warns -> Least Warns, Owners & Admins)
if (btnRefreshWarnings) {
  btnRefreshWarnings.addEventListener('click', loadAllWarnings);
}
if (searchWarnedInput) {
  searchWarnedInput.addEventListener('input', renderWarnedUsersList);
}

async function loadAllWarnings() {
  if (!isOwner && !isAdmin) return;
  warnedUsersList.innerHTML = '<p style="font-size:0.85rem; color:var(--text-muted);">Loading warned users...</p>';

  const { data, error } = await client
    .from('warnings')
    .select('id, user_id, issued_by, reason, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    warnedUsersList.innerHTML = `<p style="font-size:0.85rem; color:#fca5a5;">Could not load warnings: ${error.message}</p>`;
    return;
  }

  cachedWarnings = data || [];
  renderWarnedUsersList();
}

function renderWarnedUsersList() {
  if (!isOwner && !isAdmin) return;
  const searchTerm = (searchWarnedInput?.value || '').trim().toLowerCase().replace(/^@/, '');

  const grouped = {};
  cachedWarnings.forEach(w => {
    if (!grouped[w.user_id]) {
      grouped[w.user_id] = {
        user_id: w.user_id,
        username: profilesMap[w.user_id] || 'unknown',
        warnings: []
      };
    }
    grouped[w.user_id].warnings.push(w);
  });

  let sortedUsers = Object.values(grouped).sort((a, b) => b.warnings.length - a.warnings.length);

  if (searchTerm) {
    sortedUsers = sortedUsers.filter(entry => {
      const matchesUser = entry.username.toLowerCase().includes(searchTerm);
      const matchesReason = entry.warnings.some(w => w.reason.toLowerCase().includes(searchTerm));
      return matchesUser || matchesReason;
    });
  }

  if (sortedUsers.length === 0) {
    warnedUsersList.innerHTML = searchTerm
      ? '<p style="font-size:0.85rem; color:var(--text-muted);">No warned users match your search.</p>'
      : '<p style="font-size:0.85rem; color:var(--text-muted);">No users have warnings right now.</p>';
    return;
  }

  warnedUsersList.innerHTML = '';
  sortedUsers.forEach(entry => {
    const roleInfo = getUserRoleInfo(entry.user_id);
    const count = entry.warnings.length;

    const card = document.createElement('div');
    card.className = 'report-card';

    const reasonsHtml = entry.warnings.map(w => {
      const issuerName = profilesMap[w.issued_by] ? `@${profilesMap[w.issued_by]}` : 'Staff';
      const dateStr = new Date(w.created_at).toLocaleDateString();
      return `
        <div class="warn-reason-item">
          <span>
            <strong>${w.reason}</strong>
            <span style="color:var(--text-muted); font-size:0.75rem;"> — by ${issuerName} (${dateStr})</span>
          </span>
          <button type="button" class="btn-secondary btn-sm btn-clear-single-warn" data-wid="${w.id}" title="Remove this warning">✕</button>
        </div>
      `;
    }).join('');

    card.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
        <div>
          <strong style="font-size:0.95rem;">@${entry.username}</strong>
          <span class="role-pill ${roleInfo.className}">${roleInfo.label}</span>
          <span class="warn-count-pill">⚠️ ${count} ${count === 1 ? 'Warning' : 'Warnings'}</span>
        </div>
        <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
          <button type="button" class="btn-warning btn-sm btn-warn-again">+ Warn</button>
          ${isOwner && !ownerIdsSet.has(entry.user_id) ? `
            <button type="button" class="btn-danger btn-sm btn-ban-user">🔨 Ban & Delete Account</button>
          ` : ''}
        </div>
      </div>
      <div>${reasonsHtml}</div>
    `;

    card.querySelector('.btn-warn-again').addEventListener('click', () => {
      issueWarning(entry.user_id, '');
    });

    card.querySelectorAll('.btn-clear-single-warn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const wid = btn.getAttribute('data-wid');
        const { error } = await client.from('warnings').delete().eq('id', wid);
        if (error) alert(`Failed to remove warning: ${error.message}`);
        else await loadAllWarnings();
      });
    });

    const banBtn = card.querySelector('.btn-ban-user');
    if (banBtn) {
      banBtn.addEventListener('click', async () => {
        const confirmed = confirm(
          `PERMANENT BAN: Are you sure you want to delete @${entry.username}'s account, all their clips, and clear them from the warnings list? This cannot be undone.`
        );
        if (!confirmed) return;

        const { data: theirClips } = await client
          .from('clips')
          .select('file_path')
          .eq('user_id', entry.user_id);

        if (theirClips && theirClips.length > 0) {
          const paths = theirClips.map(c => c.file_path).filter(Boolean);
          if (paths.length > 0) {
            await client.storage.from('audio_clips').remove(paths);
          }
        }

        const { error: banErr } = await client.rpc('ban_user_account', {
          target_user_id: entry.user_id
        });

        if (banErr) {
          alert(`Ban failed: ${banErr.message}`);
        } else {
          alert(`@${entry.username} has been banned and their account & warnings were removed.`);
          await refreshDirectoryAndRoles();
          loadClips();
        }
      });
    }

    warnedUsersList.appendChild(card);
  });
}

// Render Blocked Users List (Settings)
function renderBlockedUsersList() {
  const blockedIds = Array.from(blockedUserIds);
  if (blockedIds.length === 0) {
    blockedUsersList.innerHTML = '<p style="font-size:0.85rem; color:var(--text-muted);">You have not blocked anyone.</p>';
    return;
  }

  blockedUsersList.innerHTML = '';
  blockedIds.forEach(uid => {
    const uname = profilesMap[uid] ? `@${profilesMap[uid]}` : uid;
    const item = document.createElement('div');
    item.className = 'mod-item';
    item.innerHTML = `
      <span style="font-size:0.9rem; font-weight:600;">${uname}</span>
      <button type="button" class="btn-secondary btn-sm btn-unblock">Unblock</button>
    `;
    item.querySelector('.btn-unblock').addEventListener('click', async () => {
      const { error } = await client
        .from('blocked_users')
        .delete()
        .eq('blocker_id', currentUser.id)
        .eq('blocked_id', uid);

      if (error) {
        alert(`Unblock failed: ${error.message}`);
      } else {
        await refreshDirectoryAndRoles();
        renderBlockedUsersList();
      }
    });
    blockedUsersList.appendChild(item);
  });
}

// Render Admin List (Owner Panel)
function renderAdminsList() {
  if (!isOwner) return;
  const adminIds = Array.from(adminIdsSet);

  if (adminIds.length === 0) {
    adminList.innerHTML = '<p style="font-size:0.85rem; color:var(--text-muted); margin-top:0.4rem;">No admins assigned yet.</p>';
    return;
  }

  adminList.innerHTML = '';
  adminIds.forEach(uid => {
    const uname = profilesMap[uid] ? `@${profilesMap[uid]}` : uid;
    const item = document.createElement('div');
    item.className = 'mod-item';
    item.innerHTML = `
      <span style="font-size:0.9rem; font-weight:600;">${uname}</span>
      <button type="button" class="btn-danger btn-sm btn-remove-admin">Remove</button>
    `;
    item.querySelector('.btn-remove-admin').addEventListener('click', async () => {
      const { error } = await client.from('admins').delete().eq('user_id', uid);
      if (error) {
        alert(`Failed to remove admin: ${error.message}`);
      } else {
        await refreshDirectoryAndRoles();
        renderClips();
      }
    });
    adminList.appendChild(item);
  });
}

// Add Admin by Username (Owner Panel)
if (btnAddAdmin) {
  btnAddAdmin.addEventListener('click', async () => {
    adminAlert.style.display = 'none';
    adminSuccess.style.display = 'none';

    const targetUsername = inputAdminUsername.value.trim().toLowerCase().replace(/^@/, '').slice(0, 30);
    if (!targetUsername) {
      adminAlert.textContent = 'Please enter a username.';
      adminAlert.style.display = 'block';
      return;
    }

    const { data: targetProfile, error: findErr } = await client
      .from('profiles')
      .select('id, username')
      .eq('username', targetUsername)
      .maybeSingle();

    if (findErr || !targetProfile) {
      adminAlert.textContent = `User @${targetUsername} not found.`;
      adminAlert.style.display = 'block';
      return;
    }

    const { error: insertErr } = await client.from('admins').insert({
      user_id: targetProfile.id,
      added_by: currentUser.id
    });

    if (insertErr) {
      adminAlert.textContent = insertErr.message.includes('duplicate')
        ? `@${targetUsername} is already an admin.`
        : insertErr.message;
      adminAlert.style.display = 'block';
    } else {
      adminSuccess.textContent = `@${targetUsername} is now an admin!`;
      adminSuccess.style.display = 'block';
      inputAdminUsername.value = '';
      await refreshDirectoryAndRoles();
      renderClips();
    }
  });
}

// Render Moderator List (Owner & Admin Panel)
function renderModsList() {
  if (!isOwner && !isAdmin) return;
  const modIds = Array.from(modIdsSet);

  if (modIds.length === 0) {
    modList.innerHTML = '<p style="font-size:0.85rem; color:var(--text-muted); margin-top:0.4rem;">No moderators assigned yet.</p>';
    return;
  }

  modList.innerHTML = '';
  modIds.forEach(uid => {
    const uname = profilesMap[uid] ? `@${profilesMap[uid]}` : uid;
    const item = document.createElement('div');
    item.className = 'mod-item';
    item.innerHTML = `
      <span style="font-size:0.9rem; font-weight:600;">${uname}</span>
      <button type="button" class="btn-danger btn-sm btn-remove-mod">Remove</button>
    `;
    item.querySelector('.btn-remove-mod').addEventListener('click', async () => {
      const { error } = await client.from('moderators').delete().eq('user_id', uid);
      if (error) {
        alert(`Failed to remove moderator: ${error.message}`);
      } else {
        await refreshDirectoryAndRoles();
        renderClips();
      }
    });
    modList.appendChild(item);
  });
}

// Add Moderator by Username (Owner & Admin Panel)
if (btnAddMod) {
  btnAddMod.addEventListener('click', async () => {
    modAlert.style.display = 'none';
    modSuccess.style.display = 'none';

    const targetUsername = inputModUsername.value.trim().toLowerCase().replace(/^@/, '').slice(0, 30);
    if (!targetUsername) {
      modAlert.textContent = 'Please enter a username.';
      modAlert.style.display = 'block';
      return;
    }

    const { data: targetProfile, error: findErr } = await client
      .from('profiles')
      .select('id, username')
      .eq('username', targetUsername)
      .maybeSingle();

    if (findErr || !targetProfile) {
      modAlert.textContent = `User @${targetUsername} not found.`;
      modAlert.style.display = 'block';
      return;
    }

    const { error: insertErr } = await client.from('moderators').insert({
      user_id: targetProfile.id,
      added_by: currentUser.id
    });

    if (insertErr) {
      modAlert.textContent = insertErr.message.includes('duplicate')
        ? `@${targetUsername} is already a moderator.`
        : insertErr.message;
      modAlert.style.display = 'block';
    } else {
      modSuccess.textContent = `@${targetUsername} is now a moderator!`;
      modSuccess.style.display = 'block';
      inputModUsername.value = '';
      await refreshDirectoryAndRoles();
      renderClips();
    }
  });
}

// Staff Panel: Load & Manage Reports (Sorted by AI Severity)
if (btnRefreshReports) {
  btnRefreshReports.addEventListener('click', loadReports);
}

async function loadReports() {
  if (!isOwner && !isAdmin && !isModerator) return;
  reportsList.innerHTML = '<p style="font-size:0.85rem; color:var(--text-muted);">Loading reports...</p>';

  const { data: reports, error } = await client
    .from('reports')
    .select('id, clip_id, reported_user_id, reporter_id, reason, details, status, ai_severity, ai_summary, created_at, clips(title, file_path)')
    .order('created_at', { ascending: false });

  if (error) {
    reportsList.innerHTML = `<p style="font-size:0.85rem; color:#fca5a5;">Could not load reports: ${error.message}</p>`;
    return;
  }

  cachedReports = reports || [];

  if (cachedReports.length === 0) {
    reportsList.innerHTML = '<p style="font-size:0.85rem; color:var(--text-muted);">No reports submitted yet.</p>';
    return;
  }

  // Sort HIGH severity to the very top, then MEDIUM, UNSCANNED, LOW
  const rank = { HIGH: 1, MEDIUM: 2, UNSCANNED: 3, LOW: 4 };
  cachedReports.sort((a, b) => {
    const rA = rank[a.ai_severity || 'UNSCANNED'] || 3;
    const rB = rank[b.ai_severity || 'UNSCANNED'] || 3;
    if (rA !== rB) return rA - rB;
    return new Date(b.created_at) - new Date(a.created_at);
  });

  reportsList.innerHTML = '';
  cachedReports.forEach(rep => {
    const reporterName = profilesMap[rep.reporter_id] ? `@${profilesMap[rep.reporter_id]}` : '@unknown';
    const targetName = profilesMap[rep.reported_user_id] ? `@${profilesMap[rep.reported_user_id]}` : '@unknown';
    const clipTitle = rep.clips?.title || '(Clip removed or unavailable)';
    const dateStr = new Date(rep.created_at).toLocaleString();
    const sev = rep.ai_severity || 'UNSCANNED';

    const sevStyles = {
      HIGH: 'background:rgba(239,68,68,0.25); color:#fca5a5; border:1px solid #ef4444;',
      MEDIUM: 'background:rgba(245,158,11,0.2); color:#fcd34d; border:1px solid #f59e0b;',
      LOW: 'background:rgba(16,185,129,0.15); color:#6ee7b7; border:1px solid #10b981;',
      UNSCANNED: 'background:rgba(148,163,184,0.15); color:#94a3b8; border:1px solid #475569;'
    };

    const card = document.createElement('div');
    card.className = 'report-card';
    if (sev === 'HIGH') card.style.borderColor = '#ef4444';

    card.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
        <div>
          <strong style="font-size:0.95rem;">Clip: "${clipTitle}"</strong>
          <span class="status-pill status-${rep.status}" style="margin-left:0.4rem;">${rep.status}</span>
          <span class="status-pill" style="margin-left:0.3rem; ${sevStyles[sev] || sevStyles.UNSCANNED}">🤖 ${sev}</span>
        </div>
        <span style="font-size:0.75rem; color:var(--text-muted);">${dateStr}</span>
      </div>
      <div style="font-size:0.83rem; color:#cbd5e1;">
        <strong>Reported User:</strong> ${targetName} &nbsp;•&nbsp;
        <strong>Reported By:</strong> ${reporterName}
      </div>
      <div style="font-size:0.83rem; color:#fcd34d;">
        <strong>Reason:</strong> ${rep.reason} ${rep.details ? `— <em>${rep.details}</em>` : ''}
      </div>
      ${rep.ai_summary ? `
        <div style="font-size:0.8rem; color:#a5b4fc; background:rgba(99,102,241,0.1); padding:0.35rem 0.6rem; border-radius:6px;">
          <strong>🤖 AI Triage:</strong> ${rep.ai_summary}
        </div>
      ` : ''}
      <div style="display:flex; gap:0.4rem; flex-wrap:wrap; margin-top:0.25rem;">
        ${rep.clip_id ? `
          <button type="button" class="btn-warning btn-sm btn-rep-hide">🙈 Hide Clip</button>
        ` : ''}
        ${rep.clip_id && (isOwner || isAdmin) ? `
          <button type="button" class="btn-danger btn-sm btn-rep-delete">🗑️ Delete Clip</button>
        ` : ''}
        ${(isOwner || isAdmin) && rep.reported_user_id ? `
          <button type="button" class="btn-warning btn-sm btn-warn-target">⚠️ Warn ${targetName}</button>
        ` : ''}
        ${(isOwner || isAdmin) && rep.reporter_id ? `
          <button type="button" class="btn-warning btn-sm btn-warn-reporter">⚠️ Warn Reporter (${reporterName})</button>
        ` : ''}
        <button type="button" class="btn-secondary btn-sm btn-rep-status" data-status="reviewed">Mark Reviewed</button>
        <button type="button" class="btn-success btn-sm btn-rep-status" data-status="resolved">Mark Resolved</button>
        <button type="button" class="btn-secondary btn-sm btn-rep-status" data-status="dismissed">Dismiss</button>
        ${isOwner ? `
          <button type="button" class="btn-danger btn-sm btn-rep-remove-entry">❌ Delete Report</button>
        ` : ''}
      </div>
    `;

    // Hide Clip from Report
    const repHideBtn = card.querySelector('.btn-rep-hide');
    if (repHideBtn) {
      repHideBtn.addEventListener('click', async () => {
        const { error: hideErr } = await client.from('hidden_clips').upsert({
          clip_id: rep.clip_id,
          hidden_by: currentUser.id,
          reason: rep.reason
        });
        if (hideErr) {
          alert(`Hide failed: ${hideErr.message}`);
        } else {
          alert('Clip hidden from normal users.');
          loadClips();
        }
      });
    }

    // Delete Clip from Report (Owner & Admin ONLY)
    const repDelBtn = card.querySelector('.btn-rep-delete');
    if (repDelBtn) {
      repDelBtn.addEventListener('click', async () => {
        if (!confirm(`Permanently delete "${clipTitle}"?`)) return;
        const { error: delErr } = await client.from('clips').delete().eq('id', rep.clip_id);
        if (delErr) {
          alert(`Delete failed: ${delErr.message}`);
          return;
        }
        if (rep.clips?.file_path) {
          await client.storage.from('audio_clips').remove([rep.clips.file_path]);
        }
        await client.from('reports').update({ status: 'resolved' }).eq('id', rep.id);
        loadReports();
        loadClips();
      });
    }

    // Warn Reported User (Owner & Admin)
    const warnTargetBtn = card.querySelector('.btn-warn-target');
    if (warnTargetBtn) {
      warnTargetBtn.addEventListener('click', () => {
        issueWarning(rep.reported_user_id, `Rule violation on "${clipTitle}" (${rep.reason})`);
      });
    }

    // Warn Reporter for False Report (Owner & Admin)
    const warnReporterBtn = card.querySelector('.btn-warn-reporter');
    if (warnReporterBtn) {
      warnReporterBtn.addEventListener('click', () => {
        issueWarning(rep.reporter_id, `False report submitted on "${clipTitle}"`);
      });
    }

    // Update Report Status
    card.querySelectorAll('.btn-rep-status').forEach(btn => {
      btn.addEventListener('click', async () => {
        const newStatus = btn.getAttribute('data-status');
        const { error: upErr } = await client.from('reports').update({ status: newStatus }).eq('id', rep.id);
        if (upErr) {
          alert(`Status update failed: ${upErr.message}`);
        } else {
          loadReports();
        }
      });
    });

    // Delete Report Entry (Owner ONLY)
    const removeReportBtn = card.querySelector('.btn-rep-remove-entry');
    if (removeReportBtn) {
      removeReportBtn.addEventListener('click', async () => {
        if (!confirm('Permanently delete this report from the queue?')) return;
        const { error: remErr } = await client.from('reports').delete().eq('id', rep.id);
        if (remErr) {
          alert(`Failed to delete report: ${remErr.message}`);
        } else {
          loadReports();
        }
      });
    }

    reportsList.appendChild(card);
  });
}

// Show/Hide Password Box inside Settings based on login provider
function configureProviderUI() {
  const isEmailUser = currentUser?.app_metadata?.provider === 'email';
  if (passwordSettingsBox) {
    passwordSettingsBox.style.display = isEmailUser ? 'block' : 'none';
  }
}

// Navigation Views
document.querySelectorAll('.tab-btn').forEach(button => {
  button.addEventListener('click', async (e) => {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');
    currentView = e.target.getAttribute('data-view');

    const isClipView = ['personal', 'shared', 'public'].includes(currentView);

    uploadContainer.style.display = currentView === 'personal' ? 'block' : 'none';
    searchContainer.style.display = isClipView ? 'block' : 'none';
    clipList.style.display = isClipView ? 'flex' : 'none';
    staffContainer.classList.toggle('hidden', currentView !== 'staff');
    privacyContainer.classList.toggle('hidden', currentView !== 'privacy');
    settingsContainer.classList.toggle('hidden', currentView !== 'settings');

    if (isClipView) {
      await refreshDirectoryAndRoles();
      loadClips();
    }
    if (currentView === 'staff') {
      await refreshDirectoryAndRoles();
    }
    if (currentView === 'settings') {
      await refreshDirectoryAndRoles();
      renderBlockedUsersList();
    }
  });
});

// Search Filtering
searchInput.addEventListener('input', () => {
  renderClips();
});

// Device Routing
if (btnRequestPermission) {
  btnRequestPermission.addEventListener('click', requestAudioPermissions);
}

async function requestAudioPermissions() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach(track => track.stop());
    await populateAudioDevices();
  } catch (err) {
    alert("Audio device access was denied.");
  }
}

async function populateAudioDevices() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;

  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const audioOutputs = devices.filter(device => device.kind === 'audiooutput');

    speakerMonitorSelect.innerHTML = '<option value="default">Default Speaker</option>';
    speakerCableSelect.innerHTML = '<option value="default">Default Speaker / Cable</option>';

    audioOutputs.forEach((device) => {
      const label = device.label || `Device (${device.deviceId.slice(0, 8)}...)`;
      speakerMonitorSelect.add(new Option(label, device.deviceId));
      speakerCableSelect.add(new Option(label, device.deviceId));
    });
  } catch (err) {
    console.warn("Unable to enumerate audio devices:", err);
  }
}

async function routeAudioElement(audioElem, deviceId) {
  if (typeof audioElem.setSinkId === 'function' && deviceId && deviceId !== 'default') {
    try {
      await audioElem.setSinkId(deviceId);
    } catch (err) {
      console.warn('setSinkId routing failed:', err);
    }
  }
}

// Upload Audio
btnUpload.addEventListener('click', async () => {
  uploadAlert.style.display = 'none';
  uploadSuccess.style.display = 'none';

  const title = (clipTitleInput.value.trim() || 'Untitled Clip').slice(0, 80);
  const file = audioFileInput.files[0];

  if (!file) {
    uploadAlert.textContent = 'Please select an audio file.';
    uploadAlert.style.display = 'block';
    return;
  }

  if (file.size > 15 * 1024 * 1024) {
    uploadAlert.textContent = 'File size exceeds the 15MB limit.';
    uploadAlert.style.display = 'block';
    return;
  }

  btnUpload.disabled = true;
  btnUpload.textContent = 'Uploading...';

  const storagePath = `${currentUser.id}/${Date.now()}_${file.name}`;
  const { error: storageError } = await client.storage.from('audio_clips').upload(storagePath, file);

  if (storageError) {
    btnUpload.disabled = false;
    btnUpload.textContent = 'Upload Audio';
    uploadAlert.textContent = storageError.message;
    uploadAlert.style.display = 'block';
    return;
  }

  const { error: dbError } = await client.from('clips').insert({
    user_id: currentUser.id,
    title: title,
    file_path: storagePath,
    visibility: 'private',
    shared_with: []
  });

  btnUpload.disabled = false;
  btnUpload.textContent = 'Upload Audio';

  if (dbError) {
    uploadAlert.textContent = dbError.message;
    uploadAlert.style.display = 'block';
  } else {
    uploadSuccess.textContent = 'Audio clip uploaded privately!';
    uploadSuccess.style.display = 'block';
    clipTitleInput.value = '';
    audioFileInput.value = '';
    loadClips();
  }
});

// Fetch Clips & Hidden Status
async function loadClips() {
  if (!currentUser) return;

  let query = client.from('clips').select('*').order('created_at', { ascending: false });

  if (currentView === 'personal') {
    query = query.eq('user_id', currentUser.id);
  } else if (currentView === 'shared') {
    query = query.eq('visibility', 'shared').contains('shared_with', [currentUsername]);
  } else if (currentView === 'public') {
    query = query.eq('visibility', 'public');
  }

  const { data, error } = await query;
  if (error) {
    console.error("DB Query Error:", error);
    return;
  }

  const { data: hiddenRows } = await client.from('hidden_clips').select('clip_id');
  hiddenClipIds = new Set((hiddenRows || []).map(r => r.clip_id));

  cachedClips = data || [];
  renderClips();
}

// Render Clips
async function renderClips() {
  const searchTerm = searchInput.value.trim().toLowerCase().slice(0, 60);
  clipList.innerHTML = '';

  const filtered = cachedClips.filter(clip => {
    const matchesSearch = clip.title.toLowerCase().includes(searchTerm);
    const notBlocked = clip.user_id === currentUser.id || !blockedUserIds.has(clip.user_id);
    return matchesSearch && notBlocked;
  });

  if (filtered.length === 0) {
    noClipsMsg.textContent = searchTerm ? 'No clips match your search.' : 'No clips found in this view.';
    clipList.appendChild(noClipsMsg);
    noClipsMsg.style.display = 'block';
    return;
  }

  noClipsMsg.style.display = 'none';

  for (const clip of filtered) {
    let audioUrl = '';
    const { data: signedData } = await client.storage.from('audio_clips').createSignedUrl(clip.file_path, 3600);

    if (signedData && signedData.signedUrl) {
      audioUrl = signedData.signedUrl;
    } else {
      const { data: publicData } = client.storage.from('audio_clips').getPublicUrl(clip.file_path);
      audioUrl = publicData.publicUrl;
    }

    const isClipUploader = clip.user_id === currentUser.id;
    const isStaff = isOwner || isAdmin || isModerator;
    const canDelete = isClipUploader || isOwner || isAdmin;
    const isHidden = hiddenClipIds.has(clip.id);

    const authorUsername = profilesMap[clip.user_id] ? `@${profilesMap[clip.user_id]}` : '@unknown';
    const authorRole = getUserRoleInfo(clip.user_id);

    const clipCard = document.createElement('div');
    clipCard.className = `clip-item ${isHidden ? 'is-hidden-clip' : ''}`;
    clipCard.innerHTML = `
      <div class="clip-top-row">
        <div>
          <div>
            <span class="clip-title">${clip.title}</span>
            ${isHidden ? '<span class="hidden-badge">HIDDEN BY STAFF</span>' : ''}
          </div>
          <div class="clip-author">
            Posted by <strong>${authorUsername}</strong>
            <span class="role-pill ${authorRole.className}">${authorRole.label}</span>
          </div>
        </div>
        <div class="clip-controls-row">
          ${isClipUploader ? `
            <select class="clip-select visibility-select" data-id="${clip.id}">
              <option value="private" ${clip.visibility === 'private' ? 'selected' : ''}>🔒 Private</option>
              <option value="public" ${clip.visibility === 'public' ? 'selected' : ''}>🌐 Public</option>
              <option value="shared" ${clip.visibility === 'shared' ? 'selected' : ''}>👥 Shared</option>
            </select>
          ` : `
            <span style="font-size:0.75rem; color:var(--text-muted);">${clip.visibility.toUpperCase()}</span>
          `}

          ${!isClipUploader ? `
            <button class="btn-secondary btn-sm btn-report" title="Report clip or user">🚩 Report</button>
            <button class="btn-secondary btn-sm btn-block" title="Block user">🚫 Block</button>
          ` : ''}

          ${!isClipUploader && (isOwner || isAdmin) && !ownerIdsSet.has(clip.user_id) ? `
            <button class="btn-warning btn-sm btn-warn-clip-author" title="Warn user">⚠️ Warn</button>
          ` : ''}

          ${isStaff && clip.visibility === 'public' ? `
            <button class="btn-warning btn-sm btn-toggle-hide" data-id="${clip.id}">
              ${isHidden ? '👁️ Unhide' : '🙈 Hide'}
            </button>
          ` : ''}

          ${canDelete ? `
            <button class="btn-danger btn-sm btn-delete" data-id="${clip.id}" data-path="${clip.file_path}">🗑️ Delete</button>
          ` : ''}
        </div>
      </div>
      <audio controls src="${audioUrl}" class="audio-player" preload="metadata"></audio>
    `;

    const audioElem = clipCard.querySelector('.audio-player');
    const applyRouting = () => routeAudioElement(audioElem, speakerCableSelect.value);
    audioElem.addEventListener('play', applyRouting);
    speakerCableSelect.addEventListener('change', applyRouting);

    // Owner Visibility Controls
    if (isClipUploader) {
      const visSelect = clipCard.querySelector('.visibility-select');
      visSelect.addEventListener('change', async (e) => {
        const newVis = e.target.value;
        let sharedUsernames = clip.shared_with || [];

        if (newVis === 'shared') {
          const userInputPrompt = prompt(
            'Enter usernames to share with (separated by commas, without @):', 
            sharedUsernames.join(', ')
          );
          if (userInputPrompt !== null) {
            sharedUsernames = userInputPrompt
              .slice(0, 300)
              .split(',')
              .map(u => u.trim().toLowerCase().replace(/^@/, '').slice(0, 30))
              .filter(u => u.length > 0);
          } else {
            e.target.value = clip.visibility;
            return;
          }
        } else {
          sharedUsernames = [];
        }

        const { error } = await client.from('clips').update({
          visibility: newVis,
          shared_with: sharedUsernames
        }).eq('id', clip.id);

        if (error) {
          alert(`Update failed: ${error.message}`);
          e.target.value = clip.visibility;
        } else {
          loadClips();
        }
      });
    }

    // Report Clip & User
    const reportBtn = clipCard.querySelector('.btn-report');
    if (reportBtn) {
      reportBtn.addEventListener('click', async () => {
        const choice = prompt(
          `Report "${clip.title}" by ${authorUsername}\n\nType 1, 2, or 3:\n1 = Inappropriate content\n2 = Spam\n3 = Other`
        );
        if (!choice) return;

        let reason = 'Other';
        if (choice.trim() === '1') reason = 'Inappropriate content';
        else if (choice.trim() === '2') reason = 'Spam';

        const details = (prompt('Optional details (max 250 chars, or click OK to submit):') || '').trim().slice(0, 250);

        const { error } = await client.from('reports').insert({
          clip_id: clip.id,
          reported_user_id: clip.user_id,
          reporter_id: currentUser.id,
          reason: reason,
          details: details
        });

        if (error) {
          alert(`Report failed: ${error.message}`);
        } else {
          alert('Thank you. Your report has been submitted to staff.');
        }
      });
    }

    // Block User
    const blockBtn = clipCard.querySelector('.btn-block');
    if (blockBtn) {
      blockBtn.addEventListener('click', async () => {
        if (!confirm(`Block ${authorUsername}? You will no longer see clips from them.`)) return;

        const { error } = await client.from('blocked_users').insert({
          blocker_id: currentUser.id,
          blocked_id: clip.user_id
        });

        if (error) {
          alert(`Block failed: ${error.message}`);
        } else {
          await refreshDirectoryAndRoles();
          renderClips();
        }
      });
    }

    // Warn Clip Author (Owners & Admins)
    const warnAuthorBtn = clipCard.querySelector('.btn-warn-clip-author');
    if (warnAuthorBtn) {
      warnAuthorBtn.addEventListener('click', () => {
        issueWarning(clip.user_id, `Rule violation on "${clip.title}"`);
      });
    }

    // Staff Hide / Unhide Controls (Owners, Admins, Moderators)
    const hideBtn = clipCard.querySelector('.btn-toggle-hide');
    if (hideBtn) {
      hideBtn.addEventListener('click', async () => {
        if (isHidden) {
          const { error } = await client.from('hidden_clips').delete().eq('clip_id', clip.id);
          if (error) alert(`Unhide failed: ${error.message}`);
        } else {
          const { error } = await client.from('hidden_clips').insert({
            clip_id: clip.id,
            hidden_by: currentUser.id
          });
          if (error) alert(`Hide failed: ${error.message}`);
        }
        loadClips();
      });
    }

    // Delete Controls (Clip Uploader, Owner, or Admin — NOT Moderator)
    const delBtn = clipCard.querySelector('.btn-delete');
    if (delBtn) {
      delBtn.addEventListener('click', async () => {
        if (confirm('Are you sure you want to permanently delete this clip?')) {
          const { error: dbDelErr } = await client.from('clips').delete().eq('id', clip.id);
          if (dbDelErr) {
            alert(`Delete failed: ${dbDelErr.message}`);
            return;
          }
          await client.storage.from('audio_clips').remove([clip.file_path]);
          loadClips();
        }
      });
    }

    clipList.appendChild(clipCard);
  }
}

// Session State Observer
client.auth.onAuthStateChange(async (event, session) => {
  if (session && session.user) {
    currentUser = session.user;
    authScreen.classList.add('hidden');

    const { data: profile } = await client
      .from('profiles')
      .select('username')
      .eq('id', currentUser.id)
      .single();

    if (profile && profile.username) {
      currentUsername = profile.username;
      usernameScreen.classList.add('hidden');
      appScreen.classList.remove('hidden');
      userDisplay.textContent = `@${currentUsername}`;
      await refreshDirectoryAndRoles();
      await loadMyWarningsBanner();
      configureProviderUI();
      populateAudioDevices();
      loadClips();
    } else {
      appScreen.classList.add('hidden');
      usernameScreen.classList.remove('hidden');
    }
  } else {
    currentUser = null;
    currentUsername = '';
    isOwner = false;
    isAdmin = false;
    isModerator = false;
    myWarningsBanner.style.display = 'none';
    btnDeleteMyData.disabled = false;
    btnDeleteMyData.textContent = '🗑️ Delete My Data & Account';
    appScreen.classList.add('hidden');
    usernameScreen.classList.add('hidden');
    authScreen.classList.remove('hidden');
    userDisplay.textContent = '@---';
  }
});