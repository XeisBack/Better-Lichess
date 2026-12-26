(() => {
  const LR = window.LR;
  const { esc, icon } = LR;

  /* ==========================================================================
     Messages / inbox / notifications
     ========================================================================== */
  Object.assign(LR.state.messages, {
    loaded: false, error: '', replyText: '', replyError: '', sending: false, me: null,
  });

  LR.formatMsgDate = (value) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const now = new Date();
    const sameDay = date.toDateString() === now.toDateString();
    if (sameDay) {
      try { return new Intl.DateTimeFormat('en', { hour: '2-digit', minute: '2-digit' }).format(date); } catch (_) { return ''; }
    }
    const days = (now.getTime() - date.getTime()) / 86400000;
    try {
      if (days >= 0 && days < 7) return new Intl.DateTimeFormat('en', { weekday: 'short' }).format(date);
      return new Intl.DateTimeFormat('en', date.getFullYear() === now.getFullYear() ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: '2-digit' }).format(date);
    } catch (_) { return ''; }
  };

  const lightName = (u) => u?.name || u?.username || u?.id || '';
  const contactName = (c) => lightName(c?.user) || c?.name || '';
  const lastMsgPreview = (c) => String(c?.lastMsg?.text || '').replace(/\s+/g, ' ').trim();

  /* ------------------------------------------------------------------ data */
  LR.loadContacts = async () => {
    const m = LR.state.messages;
    const [data, unread] = await Promise.all([
      LR.fetchJson('/inbox'),
      LR.fetchJson('/inbox/unread-count').catch(() => 0),
    ]);
    m.contacts = Array.isArray(data?.contacts) ? data.contacts : [];
    if (data?.me) m.me = data.me;
    m.unread = typeof unread === 'number' ? unread : Number(unread?.unread ?? unread?.count ?? 0) || 0;
    return m;
  };

  LR.loadConversation = async (username) => {
    const m = LR.state.messages;
    const ticket = ++m.request;
    const data = await LR.fetchJson(`/inbox/${encodeURIComponent(username)}`);
    if (ticket !== m.request) return false;
    if (!data?.convo) throw new Error('That conversation is not available.');
    m.activeContact = username;
    m.conversation = data.convo;
    if (Array.isArray(data.contacts)) m.contacts = data.contacts;
    if (data.me) m.me = data.me;
    m.error = '';
    return true;
  };

  LR.notificationArray = (data) => {
    if (Array.isArray(data)) return data;
    return data?.pager?.currentPageResults || data?.pager?.items || data?.pager?.content || data?.notifications || data?.items || [];
  };

  LR.loadNotifications = async () => {
    const m = LR.state.messages;
    const data = await LR.fetchJson('/notify');
    m.notifications = LR.notificationArray(data);
    const unread = data?.unread ?? data?.unreadCount ?? data?.pager?.unread ?? 0;
    m.unread = typeof unread === 'object' && unread !== null ? Number(unread.count ?? unread.value ?? 0) : Number(unread) || 0;
    return m;
  };

  /* ------------------------------------------------------------------ notifications copy */
  const fullName = (u) => {
    const name = lightName(u);
    if (!name) return '';
    return u?.title ? `${u.title} ${name}` : name;
  };

  LR.notificationUser = (n) => {
    const c = n?.content || {};
    const t = n?.type || '';
    switch (t) {
      case 'gameEnd': return `Game vs ${fullName(c.opponent) || 'Anonymous'}`;
      case 'corresAlarm': return 'Time almost up';
      case 'privateMessage': return fullName(c.user) || 'Lichess';
      case 'mention': return fullName(c.mentionedBy) || 'Forum';
      case 'invitedStudy': return fullName(c.invitedBy) || 'Study';
      case 'teamJoined':
      case 'teamUpdate': return c.name || 'Team';
      case 'titledTourney': return 'Lichess Titled Arena';
      case 'streamStart': return c.name || 'Streamer';
      case 'broadcastRound': return c.title || 'Broadcast';
      case 'genericLink': return c.title || 'Lichess';
      case 'ratingRefund': return 'Rating refund';
      case 'irwinDone':
      case 'kaladinDone': return fullName(c.user) || 'Lichess';
      case 'recap': return `Your ${c.year || ''} recap is ready!`.replace(/\s+/g, ' ').trim();
      default: return c.title || c.name || 'Lichess';
    }
  };

  LR.notificationText = (n) => {
    const c = n?.content || {};
    const t = n?.type || '';
    switch (t) {
      case 'gameEnd': return c.win === true ? 'You won the game' : c.win === false ? 'You lost the game' : 'The game ended in a draw';
      case 'corresAlarm': return `Your turn in a correspondence game vs ${c.op || 'an opponent'}`;
      case 'privateMessage': return c.text || 'New private message';
      case 'mention': return `Mentioned you in “${c.topic || 'the forum'}”${c.category ? ` · ${c.category}` : ''}`;
      case 'invitedStudy': return `Invited you to study “${c.studyName || 'Untitled study'}”`;
      case 'teamJoined': return `You are now part of team ${c.name || ''}`.trim();
      case 'teamUpdate': return c.text || 'New team update';
      case 'titledTourney': return c.text || 'Titled tournament invitation';
      case 'ratingRefund': return `Refund of ${c.points ?? 0} points in ${c.perf || 'rating'}`;
      case 'irwinDone': return 'Irwin analysis job complete!';
      case 'kaladinDone': return 'Kaladin analysis job complete!';
      case 'streamStart': return 'Started streaming';
      case 'broadcastRound': return c.text || 'New broadcast round';
      case 'recap': return 'What have you been up to this year?';
      case 'genericLink': return c.text || c.title || 'Lichess update';
      default: return c.text || c.title || c.topic || c.name || (c.year ? `Your ${c.year} recap is ready!` : '') || t || 'Lichess notification';
    }
  };

  LR.notificationLink = (n) => {
    const c = n?.content || {};
    const t = n?.type || '';
    switch (t) {
      case 'gameEnd': return c.id ? `/game/${encodeURIComponent(String(c.id))}` : '/';
      case 'corresAlarm': return c.id ? `/game/${encodeURIComponent(c.id)}` : '/';
      case 'privateMessage': { const u = lightName(c.user); return u ? `/inbox/${encodeURIComponent(u)}` : '/inbox'; }
      case 'mention': return c.postId ? `/forum/redirect/post/${encodeURIComponent(c.postId)}` : '/forum';
      case 'invitedStudy': return c.studyId ? `/study/${encodeURIComponent(c.studyId)}` : '/learn';
      case 'teamJoined': return c.id ? `/team/${encodeURIComponent(c.id)}` : '/team/all';
      case 'teamUpdate': return c.id ? `/team/updates/${encodeURIComponent(c.id)}` : '/team/all';
      case 'titledTourney': return c.id ? `/tournament/${encodeURIComponent(c.id)}` : '/tournament';
      case 'streamStart': return c.sid ? `/streamer/${encodeURIComponent(c.sid)}?redirect=1` : '/streamer';
      case 'broadcastRound': return c.url || '/broadcast';
      case 'genericLink': return c.url || '/';
      case 'ratingRefund': return '/faq#rating-refund';
      case 'irwinDone':
      case 'kaladinDone': { const u = lightName(c.user); return u ? `/@/${encodeURIComponent(u)}?mod` : '/'; }
      case 'recap': return '/recap';
      default: return c.url || '/';
    }
  };

  LR.notificationIcon = (type) => ({
    gameEnd: 'game', corresAlarm: 'clock', privateMessage: 'message', mention: 'message', invitedStudy: 'book',
    teamJoined: 'users', teamUpdate: 'users', titledTourney: 'trophy', ratingRefund: 'activity',
    streamStart: 'monitor', broadcastRound: 'globe', genericLink: 'arrow', recap: 'activity',
    irwinDone: 'shield', kaladinDone: 'shield',
  }[type] || 'bell');

  /* ------------------------------------------------------------------ view: hero */
  function messagesHeroHtml(m) {
    const isNotif = m.view === 'notifications';
    const title = isNotif ? 'Notifications' : 'Messages';
    const description = isNotif
      ? 'Game results, mentions, challenges and other real updates from your Lichess account.'
      : 'Your real conversations with other Lichess players, all in one place.';
    return `<section class="ref-hero ref-hero--knight ref-hero--compact">
      <div class="ref-hero-topline">
        <div class="ref-hero-search">
          <span class="ref-hero-search-icon" aria-hidden="true">${icon('search', 18)}</span>
          <label class="ref-hero-search-pill"><input data-input="msg-search" value="${esc(m.search)}" placeholder="${isNotif ? 'Search notifications…' : 'Search conversations…'}" aria-label="Search ${isNotif ? 'notifications' : 'conversations'}" autocomplete="off" spellcheck="false"></label>
        </div>
        <div class="ref-hero-actions">
          <a class="ref-circle-btn ref-circle-btn--dark" href="/inbox" data-action="msg-view" data-view="inbox" aria-label="Inbox" title="Inbox">${icon('message', 18)}</a>
          <a class="ref-circle-btn ref-circle-btn--dark" href="/inbox?view=notifications" data-action="msg-view" data-view="notifications" aria-label="Notifications" title="Notifications">${icon('bell', 18)}</a>
        </div>
      </div>
      <div class="ref-hero-copy"><h1>${title}</h1><p>${description}</p></div>
      <div class="ref-hero-art" aria-hidden="true"></div>
      <nav class="ref-hero-tabs" aria-label="Message sections">
        <a class="${!isNotif ? 'active' : ''}" href="/inbox" data-action="msg-view" data-view="inbox">Inbox</a>
        <a class="${isNotif ? 'active' : ''}" href="/inbox?view=notifications" data-action="msg-view" data-view="notifications">Notifications</a>
        <a href="/@/${encodeURIComponent(LR.state.me || '')}">Profile</a>
      </nav>
    </section>`;
  }

  /* ------------------------------------------------------------------ inbox */
  LR.contactsListHtml = () => {
    const m = LR.state.messages;
    const query = m.search.trim().toLowerCase();
    const contacts = (m.contacts || []).filter((c) => !query || `${contactName(c)} ${lastMsgPreview(c)}`.toLowerCase().includes(query));
    if (!contacts.length) {
      return `<div class="ref-lobby-empty">${icon('message', 22)}<strong>${m.contacts.length ? 'No conversations found' : 'No conversations yet'}</strong><span>${m.contacts.length ? 'Try another search.' : 'Messages you send and receive on Lichess will appear here.'}</span></div>`;
    }
    return contacts.map((c) => {
      const name = contactName(c);
      const user = c.user || {};
      const active = name.toLowerCase() === String(m.activeContact || '').toLowerCase();
      return `<a class="ref-message-contact ${active ? 'active' : ''}" href="/inbox/${encodeURIComponent(name)}" data-action="msg-contact" data-username="${esc(name)}" title="Open conversation with ${esc(name)}">
        ${LR.avatar('', name, user.online ? 'ref-avatar--yellow' : 'ref-avatar--mono')}
        <span class="ref-message-contact-copy">
          <span class="ref-message-contact-name">${user.title ? `<span class="ref-user-title ref-user-title--sm">${esc(user.title)}</span>` : ''}${esc(name)}${user.online ? '<i title="Online now"></i>' : ''}</span>
          <span class="ref-message-contact-preview">${esc(lastMsgPreview(c) || 'No messages yet')}</span>
        </span>
        <time>${esc(LR.formatMsgDate(c.lastMsg?.date))}</time>
      </a>`;
    }).join('');
  };

  function inboxSideHtml(m) {
    return `<section class="ref-stats-card ref-inbox-card" aria-label="Inbox">
      <div class="ref-stats-heading"><h2>Inbox</h2><span class="ref-live-dot" title="Live Lichess messages"></span></div>
      <div class="ref-stats-summary">
        <div><span>Conversations</span><strong>${(m.contacts || []).length}</strong></div>
        <div><span>Unread</span><strong>${m.unread ?? 0}</strong></div>
        <div><span>Signed in</span><strong>${esc(LR.state.me || '')}</strong></div>
      </div>
      <div class="ref-stats-divider"></div>
      <div class="ref-message-contacts" data-contacts-list>${LR.contactsListHtml()}</div>
    </section>`;
  }

  function conversationHtml(m) {
    const convo = m.conversation;
    const me = m.me || {};
    const name = convo ? (contactName({ user: convo.user }) || m.activeContact) : (m.activeContact || '');
    const msgs = Array.isArray(convo?.msgs) ? convo.msgs : [];
    const meName = me.name || LR.state.me || 'You';
    let body = '';
    if (m.error) {
      body = `<div class="ref-lobby-empty">${icon('message', 22)}<strong>Conversation unavailable</strong><span>${esc(m.error)}</span></div>`;
    } else if (!name) {
      body = `<div class="ref-lobby-empty">${icon('message', 22)}<strong>Select a conversation</strong><span>Choose someone from your inbox to read real Lichess messages.</span></div>`;
    } else if (!msgs.length) {
      body = `<div class="ref-lobby-empty">${icon('message', 22)}<strong>No messages yet</strong><span>${convo?.postable === false ? 'Messaging is not available for this player.' : `Start the conversation with ${esc(name)} below.`}</span></div>`;
    } else {
      body = msgs.map((msg) => {
        const own = (me.id && String(msg.user) === String(me.id)) || (!me.id && String(msg.user || '').toLowerCase() === String(meName).toLowerCase());
        const author = own ? meName : name;
        return `<div class="ref-message-bubble ${own ? 'own' : ''}"><div class="ref-message-bubble-meta"><strong>${esc(author)}</strong><time>${esc(LR.formatMsgDate(msg.date))}</time></div><p>${esc(msg.text || '')}</p></div>`;
      }).join('');
    }
    const head = `<div class="ref-conversation-head">
      ${name ? LR.avatar('', name, 'ref-avatar--mono') : ''}
      <div class="ref-conversation-head-copy"><h2>${name ? esc(name) : 'Conversation'}</h2><p class="ref-card-sub">${name ? `@${esc(name)} · real Lichess messages` : 'Your real Lichess inbox'}</p></div>
      ${name ? `<a class="ref-circle-btn" href="/@/${encodeURIComponent(name)}" aria-label="View ${esc(name)}'s profile" title="View profile">${icon('user', 17)}</a>` : ''}
    </div>`;
    let reply = '';
    if (name && convo && !m.error) {
      if (convo.postable === false) {
        reply = `<div class="ref-notification-note"><strong>Messaging unavailable</strong><span>Lichess does not allow new messages to this player.</span></div>`;
      } else {
        const disabled = m.sending || !(m.replyText || '').trim();
        reply = `<form class="ref-reply-form" data-form="reply" autocomplete="off">
          <input data-input="reply-text" name="text" value="${esc(m.replyText || '')}" placeholder="Write a message to ${esc(name)}…" aria-label="Write a message to ${esc(name)}" autocomplete="off" ${m.sending ? 'disabled' : ''}>
          <button type="submit" aria-label="Send message" title="Send message" ${disabled ? 'disabled' : ''}>${icon('send', 17)}</button>
          ${m.replyError ? `<span class="ref-reply-error">${esc(m.replyError)}</span>` : ''}
        </form>`;
      }
    }
    return `<section class="ref-card ref-conversation-card" aria-label="Conversation">
      ${head}
      <div class="ref-conversation-messages" data-conversation-messages>${body}</div>
      ${reply}
      <div class="ref-conversation-footnote">${name ? `Messages with ${esc(name)} come live from lichess.org` : 'Live data from lichess.org'}</div>
    </section>`;
  }

  /* ------------------------------------------------------------------ notifications view */
  LR.filteredNotifications = () => {
    const m = LR.state.messages;
    const query = m.search.trim().toLowerCase();
    return (m.notifications || []).filter((n) => !query || `${LR.notificationUser(n)} ${LR.notificationText(n)} ${n.type || ''}`.toLowerCase().includes(query));
  };

  LR.notificationRowsHtml = () => {
    const m = LR.state.messages;
    if (m.error) {
      return `<div class="ref-lobby-empty">${icon('bell', 22)}<strong>Unable to load notifications</strong><span>${esc(m.error)}</span></div>`;
    }
    const list = LR.filteredNotifications();
    if (!list.length) {
      return `<div class="ref-lobby-empty">${icon('bell', 22)}<strong>${m.notifications.length ? 'No notifications found' : 'No notifications'}</strong><span>${m.notifications.length ? 'Try another search.' : 'You are all caught up on lichess.org.'}</span></div>`;
    }
    return list.map((n) => {
      const link = LR.notificationLink(n);
      return `<a class="ref-notification-row" href="${esc(link)}" title="Open notification on Lichess">
        <span class="ref-notification-icon">${icon(LR.notificationIcon(n.type), 18)}</span>
        <span class="ref-notification-copy"><strong>${esc(LR.notificationUser(n))}</strong><p>${esc(LR.notificationText(n))}</p></span>
        <time>${esc(LR.formatMsgDate(n.date))}</time>
        ${n.read === false ? '<i title="Unread"></i>' : ''}
      </a>`;
    }).join('');
  };

  function notificationsSideHtml(m) {
    return `<section class="ref-stats-card ref-inbox-card" aria-label="Notifications summary">
      <div class="ref-stats-heading"><h2>Alerts</h2><span class="ref-live-dot" title="Live Lichess notifications"></span></div>
      <div class="ref-stats-summary">
        <div><span>Unread</span><strong>${m.unread ?? 0}</strong></div>
        <div><span>Loaded</span><strong>${(m.notifications || []).length}</strong></div>
        <div><span>Status</span><strong>${m.error ? 'Unavailable' : 'Live'}</strong></div>
      </div>
      <div class="ref-stats-divider"></div>
      <div class="ref-message-contacts">
        <div class="ref-notification-note">
          ${icon('bell', 22)}
          <strong>Stay up to date</strong>
          <span>Game results, messages, mentions and more from your real Lichess account.</span>
          <a class="ref-btn ref-btn--sm" href="/account/preferences/notification">Notification settings ${icon('arrow', 13)}</a>
        </div>
      </div>
    </section>`;
  }

  function notificationsCardHtml(m) {
    return `<section class="ref-card ref-notifications-card" aria-label="Notifications">
      <div class="ref-card-head">
        <div><h2 class="ref-card-title">Notifications</h2><p class="ref-card-sub">Your real Lichess notifications</p></div>
        <div class="ref-hero-actions">
          <a class="ref-circle-btn" href="/account/preferences/notification" aria-label="Notification settings" title="Notification settings">${icon('settings', 17)}</a>
          <button type="button" class="ref-circle-btn" data-action="refresh-notifications" aria-label="Refresh notifications" title="Refresh from lichess.org">${icon('repeat', 17)}</button>
        </div>
      </div>
      <div class="ref-notification-list" data-notification-list>${LR.notificationRowsHtml()}</div>
      <div class="ref-lobby-footer"><span><i></i><span data-notif-count>${LR.filteredNotifications().length} of ${(m.notifications || []).length} notifications</span></span><span>Live from lichess.org ${icon('arrow', 12)}</span></div>
    </section>`;
  }

  /* ------------------------------------------------------------------ page */
  LR.messagesHtml = () => {
    const m = LR.state.messages;
    const isNotif = m.view === 'notifications';
    const grid = isNotif
      ? `<div class="ref-messages-side">${notificationsSideHtml(m)}</div>${notificationsCardHtml(m)}`
      : `<div class="ref-messages-side">${inboxSideHtml(m)}</div>${conversationHtml(m)}`;
    return LR.shell(`${messagesHeroHtml(m)}<div class="ref-messages-grid">${grid}</div>`, { active: '' });
  };

  LR.afterMessagesRender = () => {
    const box = document.querySelector(`#${LR.ROOT_ID} [data-conversation-messages]`);
    if (box) box.scrollTop = box.scrollHeight;
  };

  LR.refreshContactsList = () => {
    const list = document.querySelector(`#${LR.ROOT_ID} [data-contacts-list]`);
    if (list) list.innerHTML = LR.contactsListHtml();
  };

  LR.refreshNotificationList = () => {
    const list = document.querySelector(`#${LR.ROOT_ID} [data-notification-list]`);
    if (list) list.innerHTML = LR.notificationRowsHtml();
    const count = document.querySelector(`#${LR.ROOT_ID} [data-notif-count]`);
    if (count) count.textContent = `${LR.filteredNotifications().length} of ${(LR.state.messages.notifications || []).length} notifications`;
  };

  /* ------------------------------------------------------------------ actions */
  LR.inputs['msg-search'] = (event, el) => {
    const m = LR.state.messages;
    m.search = el.value;
    if (m.view === 'notifications') LR.refreshNotificationList();
    else LR.refreshContactsList();
  };

  LR.actions['msg-contact'] = async (event, el) => {
    event.preventDefault();
    const m = LR.state.messages;
    const username = el.dataset.username || '';
    if (!username) return;
    if (m.activeContact === username && m.conversation && !m.error && !m.replyError) return;
    m.activeContact = username;
    m.error = '';
    m.replyError = '';
    m.replyText = '';
    history.pushState({}, '', `/inbox/${encodeURIComponent(username)}`);
    try {
      await LR.loadConversation(username);
    } catch (error) {
      m.conversation = null;
      m.error = error?.message || 'Conversation could not be loaded.';
    }
    LR.setRoot(LR.messagesHtml());
    LR.afterMessagesRender();
  };

  LR.switchMessagesView = async (view) => {
    const m = LR.state.messages;
    if (m.view === view) return;
    m.view = view;
    m.search = '';
    m.error = '';
    m.replyError = '';
    history.pushState({}, '', view === 'notifications' ? '/inbox?view=notifications' : '/inbox');
    try {
      if (view === 'notifications') {
        await LR.loadNotifications();
      } else {
        await LR.loadContacts();
        const target = m.activeContact || contactName(m.contacts[0] || {});
        if (target) {
          try { await LR.loadConversation(target); } catch (error) { m.conversation = null; m.error = error?.message || 'Conversation could not be loaded.'; }
        } else {
          m.conversation = null;
          m.activeContact = '';
        }
      }
    } catch (error) {
      m.error = error?.message || 'Unable to load this view.';
    }
    LR.setRoot(LR.messagesHtml());
    LR.afterMessagesRender();
  };

  LR.actions['msg-view'] = (event, el) => {
    event.preventDefault();
    LR.switchMessagesView(el.dataset.view === 'notifications' ? 'notifications' : 'inbox');
  };

  LR.actions['refresh-notifications'] = async () => {
    const m = LR.state.messages;
    m.error = '';
    try { await LR.loadNotifications(); } catch (error) { m.error = error?.message || 'Unable to refresh notifications.'; }
    LR.setRoot(LR.messagesHtml());
  };

  LR.inputs['reply-text'] = (event, el) => {
    const m = LR.state.messages;
    m.replyText = el.value;
    m.replyError = '';
    const form = el.closest('.ref-reply-form');
    const btn = form?.querySelector('button[type="submit"]');
    if (btn) btn.disabled = m.sending || !el.value.trim();
    const err = form?.querySelector('.ref-reply-error');
    if (err) err.remove();
  };

  LR.submits.reply = (event) => {
    event.preventDefault();
    LR.sendReply();
  };

  LR.sendReply = async () => {
    const m = LR.state.messages;
    const active = m.activeContact;
    const input = document.querySelector(`#${LR.ROOT_ID} [data-input="reply-text"]`);
    const text = String((input ? input.value : m.replyText) || '').trim();
    if (!text || !active || m.sending) return;
    m.replyText = text;
    m.replyError = '';
    m.sending = true;
    const form = input?.closest('.ref-reply-form');
    const btn = form?.querySelector('button[type="submit"]');
    if (input) input.disabled = true;
    if (btn) btn.disabled = true;
    try {
      const res = await fetch(LR.pageUrl(`/inbox/${encodeURIComponent(active)}`), {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: new URLSearchParams({ text }),
      });
      const raw = await res.text();
      let data = null;
      try { data = raw ? JSON.parse(raw) : null; } catch (_) { data = null; }
      if (!res.ok || (data && data.ok === false)) {
        const detail = data && typeof data === 'object' ? (data.error || data.message || Object.values(data).flat().join(' · ')) : '';
        throw new Error(detail || `Lichess returned ${res.status}`);
      }
      m.replyText = '';
      m.sending = false;
      await LR.loadConversation(active);
      LR.setRoot(LR.messagesHtml());
      LR.afterMessagesRender();
      const nextInput = document.querySelector(`#${LR.ROOT_ID} [data-input="reply-text"]`);
      if (nextInput) nextInput.focus({ preventScroll: true });
    } catch (error) {
      m.sending = false;
      m.replyError = error?.message || 'Message could not be sent.';
      LR.setRoot(LR.messagesHtml());
      LR.afterMessagesRender();
    }
  };

  /* ------------------------------------------------------------------ boot */
  LR.bootMessages = async ({ fromHistory = false } = {}) => {
    const root = LR.ensureRoot();
    LR.state.messagesBooted = true;
    if (!fromHistory && (location.pathname === '/notify' || location.pathname.startsWith('/notify/'))) {
      history.replaceState({}, '', '/inbox?view=notifications');
    }
    const view = (location.pathname === '/notify' || location.pathname.startsWith('/notify/') || new URLSearchParams(location.search).get('view') === 'notifications') ? 'notifications' : 'inbox';
    const m = LR.state.messages;
    m.view = view;
    m.error = '';
    m.replyError = '';
    root.innerHTML = `<div class="ref-backdrop" aria-hidden="true"></div>${LR.loadingHtml(view === 'notifications' ? 'Loading your real notifications…' : 'Loading your real Lichess inbox…')}`;
    try {
      const me = await LR.resolveAccount();
      if (!me) {
        root.innerHTML = `<div class="ref-backdrop" aria-hidden="true"></div>${LR.messageHtml('Sign in to Lichess', 'Your real messages and notifications appear here after you sign in.', `/login?referrer=${encodeURIComponent(location.pathname + location.search)}`, 'Log in')}`;
        return;
      }
      LR.state.me = me;
      LR.state.username = me;
      LR.state.avatar = await LR.avatarFor(me);
      if (view === 'notifications') {
        await LR.loadNotifications();
      } else {
        await LR.loadContacts();
        const match = location.pathname.match(/^\/inbox\/([^/]+)/);
        const requested = match ? decodeURIComponent(match[1]) : '';
        const target = requested || m.activeContact || contactName(m.contacts[0] || {});
        if (target) {
          try {
            await LR.loadConversation(target);
          } catch (error) {
            m.conversation = null;
            m.activeContact = requested || '';
            if (requested) m.error = error?.message || 'That conversation could not be loaded.';
          }
        } else {
          m.conversation = null;
          m.activeContact = '';
        }
      }
      LR.setRoot(LR.messagesHtml());
      LR.afterMessagesRender();
    } catch (error) {
      root.innerHTML = `<div class="ref-backdrop" aria-hidden="true"></div>${LR.messageHtml(view === 'notifications' ? 'Unable to load notifications' : 'Unable to load messages', error?.message || 'Please reload and try again.', '/inbox', 'Retry')}`;
    }
  };

  window.addEventListener('popstate', () => {
    if (!LR.state.messagesBooted) return;
    if (!/^\/inbox(\/|$)/.test(location.pathname) && !/^\/notify(\/|$)/.test(location.pathname)) return;
    LR.bootMessages({ fromHistory: true });
  });

  /* ==========================================================================
     Preferences — real notification settings form
     ========================================================================== */
  LR.prefEventMeta = {
    streamStart: ['Streamer goes live', 'When a streamer you follow starts streaming'],
    mention: ['Forum mentions', 'When someone mentions you in the forum'],
    invitedStudy: ['Study invites', 'When you are invited to a study'],
    privateMessage: ['Direct messages', 'When you receive a new private message'],
    challenge: ['Challenges', 'When another player challenges you'],
    tournamentSoon: ['Tournament start reminders', 'Reminders before a tournament you joined starts'],
    broadcastRound: ['Broadcast rounds', 'When a new round of a broadcast you follow starts'],
    gameEvent: ['Game events', 'When a game you follow has an event'],
    teamUpdate: ['Team updates', 'Updates from teams you are part of'],
  };
  LR.prefRadioMeta = {
    correspondenceEmail: ['Correspondence email', 'Email me when it is my turn in a correspondence game'],
    'notification.playBellSound': ['Notification bell sound', 'Play a sound when a new notification arrives'],
  };
  const PREF_EVENTS = ['streamStart', 'mention', 'invitedStudy', 'privateMessage', 'challenge', 'tournamentSoon', 'broadcastRound', 'gameEvent', 'teamUpdate'];

  const newPrefsState = (search = '') => ({
    loaded: false, loading: false, busy: false, error: '', status: '', statusKind: '',
    hidden: [], rows: [], radioGroups: [], toggles: {}, radioValues: {}, checkValues: {}, snapshot: '',
    action: '/account/preferences/notification', search,
  });
  LR.newPrefsState = newPrefsState;

  LR.parsePrefsForm = (html) => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const form = doc.querySelector('form.autosubmit') || doc.querySelector('form[action*="/account/preferences/notification"]') || doc.querySelector('form');
    if (!form) throw new Error('Lichess did not return the notification preferences form. Please sign in again.');
    const hidden = [];
    form.querySelectorAll('input[type="hidden"][name]').forEach((input) => hidden.push([input.name, input.value]));
    const toggles = {};
    const checkValues = {};
    const rows = [];
    const readControl = (scope, name, allow) => {
      const input = scope.querySelector(`[name="${name}"]`);
      if (!input) return { name, mode: 'fixedOff', checked: false };
      if (input.tagName === 'INPUT' && input.type === 'hidden') {
        return { name, mode: 'alwaysOn', checked: input.value !== 'false' };
      }
      if (input.tagName === 'INPUT' && input.type === 'checkbox') {
        const checked = input.hasAttribute('checked');
        toggles[name] = checked;
        checkValues[name] = input.getAttribute('value') || 'true';
        return { name, mode: 'toggle', checked };
      }
      return { name, mode: 'fixedOff', checked: false };
    };
    const trs = Array.from(form.querySelectorAll('table.allows tbody tr'));
    for (const tr of trs) {
      let event = '';
      for (const ev of PREF_EVENTS) {
        if (tr.querySelector(`[name="${ev}.bell"], [name="${ev}.push"]`)) { event = ev; break; }
      }
      if (!event) continue;
      const firstTd = tr.querySelector('td');
      const htmlLabel = (firstTd?.textContent || '').replace(/\s+/g, ' ').trim();
      const meta = LR.prefEventMeta[event] || [htmlLabel || event, ''];
      rows.push({
        event,
        label: htmlLabel || meta[0],
        description: meta[1] || '',
        bell: readControl(tr, `${event}.bell`, 'bell'),
        push: readControl(tr, `${event}.push`, 'push'),
      });
    }
    if (!rows.length) {
      for (const ev of PREF_EVENTS) {
        const bell = form.querySelector(`[name="${ev}.bell"]`);
        const push = form.querySelector(`[name="${ev}.push"]`);
        if (!bell && !push) continue;
        const meta = LR.prefEventMeta[ev] || [ev, ''];
        rows.push({
          event: ev,
          label: meta[0],
          description: meta[1] || '',
          bell: readControl(form, `${ev}.bell`, 'bell'),
          push: readControl(form, `${ev}.push`, 'push'),
        });
      }
    }
    if (!rows.length) throw new Error('No notification toggles were found in the Lichess form.');

    const radioNames = [];
    form.querySelectorAll('input[type="radio"][name]').forEach((input) => {
      if (!radioNames.includes(input.name)) radioNames.push(input.name);
    });
    const radioGroups = [];
    const radioValues = {};
    for (const name of radioNames) {
      const inputs = Array.from(form.querySelectorAll(`input[type="radio"][name="${CSS.escape(name)}"]`));
      const options = inputs.map((input) => {
        const value = input.getAttribute('value') ?? input.value ?? '';
        const labelEl = input.closest('label');
        let text = labelEl ? labelEl.textContent.replace(/\s+/g, ' ').trim() : '';
        if (!text) text = (value === 'true' || value === '1') ? 'Yes' : 'No';
        return { value, label: text, checked: input.hasAttribute('checked') };
      }).filter((o) => o.value !== '');
      if (!options.length) continue;
      const selected = options.find((o) => o.checked) || options[0];
      const meta = LR.prefRadioMeta[name] || [name.replace(/[._]/g, ' '), ''];
      radioValues[name] = selected.value;
      radioGroups.push({ name, label: meta[0], description: meta[1], options });
    }
    return {
      hidden, rows, radioGroups, toggles, radioValues, checkValues,
      action: form.getAttribute('action') || '/account/preferences/notification',
    };
  };

  LR.prefsSnapshot = (p) => JSON.stringify({ toggles: p.toggles, radioValues: p.radioValues });
  LR.prefsDirty = (p) => p.snapshot !== LR.prefsSnapshot(p);

  LR.buildPrefsBody = () => {
    const p = LR.state.prefs;
    const body = new URLSearchParams();
    for (const [name, value] of p.hidden || []) body.append(name, value);
    for (const row of p.rows || []) {
      for (const allow of ['bell', 'push']) {
        const ctl = row[allow];
        if (ctl.mode !== 'toggle') continue;
        if (p.toggles[ctl.name]) body.append(ctl.name, p.checkValues[ctl.name] || 'true');
      }
    }
    for (const group of p.radioGroups || []) {
      const value = p.radioValues[group.name];
      if (value != null) body.append(group.name, value);
    }
    return body;
  };

  LR.loadPrefsForm = async ({ keepStatus = false } = {}) => {
    const p = LR.state.prefs;
    if (!keepStatus) {
      p.loading = true;
      p.error = '';
      p.status = '';
      p.statusKind = '';
    }
    try {
      const html = await LR.fetchText('/account/preferences/notification');
      const parsed = LR.parsePrefsForm(html);
      Object.assign(p, parsed);
      p.snapshot = LR.prefsSnapshot(p);
      p.loaded = true;
      p.loading = false;
      p.error = '';
      return p;
    } catch (error) {
      p.loaded = false;
      p.loading = false;
      p.error = error?.message || 'Unable to load notification preferences.';
      throw error;
    }
  };

  LR.updatePrefsActions = () => {
    const p = LR.state.prefs;
    const root = document.getElementById(LR.ROOT_ID);
    if (!root) return;
    const dirty = LR.prefsDirty(p);
    const status = root.querySelector('[data-prefs-status]');
    if (status) {
      status.textContent = p.status || (dirty ? 'Unsaved changes' : 'Up to date with lichess.org');
      status.className = `ref-prefs-status ${p.statusKind || (dirty ? 'dirty' : '')}`.trim();
    }
    const save = root.querySelector('[data-prefs-save]');
    if (save) { save.disabled = p.busy || !dirty; save.textContent = p.busy ? 'Saving…' : 'Save changes'; }
    const reset = root.querySelector('[data-prefs-reset]');
    if (reset) reset.disabled = p.busy || !dirty;
  };

  function prefSwitchHtml(ctl, row) {
    const p = LR.state.prefs;
    const allowLabel = ctl.name.endsWith('.bell') ? 'Bell' : 'Push';
    if (ctl.mode === 'toggle') {
      const on = !!p.toggles[ctl.name];
      return `<button type="button" class="ref-switch ${on ? 'on' : ''}" role="switch" aria-checked="${on}" aria-label="${esc(row.label)} ${allowLabel} notifications" data-action="pref-toggle" data-name="${esc(ctl.name)}"></button>`;
    }
    if (ctl.mode === 'alwaysOn') return '<span class="ref-pref-always">Always on</span>';
    return '<span class="ref-pref-always ref-pref-always--off">Off</span>';
  }

  function prefsRowsHtml(p) {
    const q = p.search.trim().toLowerCase();
    const visibleAttr = (text) => (q && !text.includes(q) ? ' hidden' : '');
    const eventRows = (p.rows || []).map((row) => {
      const text = `${row.label} ${row.event} ${row.description}`.toLowerCase();
      return `<div class="ref-pref-row" data-pref-row data-pref-text="${esc(text)}"${visibleAttr(text)}>
        <div class="ref-pref-copy"><strong>${esc(row.label)}</strong><small>${esc(row.description)}</small></div>
        <div class="ref-pref-toggles">
          <div class="ref-pref-toggle-cell"><span>Bell</span>${prefSwitchHtml(row.bell, row)}</div>
          <div class="ref-pref-toggle-cell"><span>Push</span>${prefSwitchHtml(row.push, row)}</div>
        </div>
      </div>`;
    }).join('');
    const radioRows = (p.radioGroups || []).map((group) => {
      const text = `${group.label} ${group.name} ${group.description} ${group.options.map((o) => o.label).join(' ')}`.toLowerCase();
      const selected = p.radioValues[group.name];
      return `<div class="ref-pref-row" data-pref-row data-pref-text="${esc(text)}"${visibleAttr(text)}>
        <div class="ref-pref-copy"><strong>${esc(group.label)}</strong><small>${esc(group.description)}</small></div>
        <div class="ref-seg" role="radiogroup" aria-label="${esc(group.label)}" data-radio-group="${esc(group.name)}">
          ${group.options.map((o) => {
            const active = String(selected) === String(o.value);
            return `<button type="button" class="ref-seg-btn ${active ? 'active' : ''}" role="radio" aria-checked="${active}" data-action="pref-radio" data-name="${esc(group.name)}" data-value="${esc(o.value)}">${esc(o.label)}</button>`;
          }).join('')}
        </div>
      </div>`;
    }).join('');
    return `<div class="ref-pref-col-head" aria-hidden="true"><span>Event</span><span class="ref-pref-col-toggles"><span>Bell</span><span>Push</span></span></div>
      ${eventRows}${radioRows}
      ${q ? `<div class="ref-prefs-empty" data-prefs-empty ${((p.rows || []).concat(p.radioGroups || [])).some((r) => `${r.label} ${r.description} ${r.event || r.name || ''} ${(r.options || []).map((o) => o.label).join(' ')}`.toLowerCase().includes(q)) ? 'hidden' : ''}>No preferences match “${esc(p.search.trim())}”.</div>` : ''}`;
  }

  LR.prefsHtml = () => {
    const p = LR.state.prefs;
    const me = LR.state.me || '';
    const user = LR.state.user || { username: me, name: me };
    const hero = LR.profileHeroHtml({
      user, username: me, avatarUrl: LR.state.avatar, active: 'settings',
      searchValue: p.search, searchPlaceholder: 'Search notifications…', searchInput: 'prefs-search',
    });
    const navLinks = [
      ['user', 'Edit profile', '/account/profile'],
      ['palette', 'Display', '/account/preferences/display'],
      ['clock', 'Chess clock', '/account/preferences/chess-clock'],
      ['sliders', 'Game behavior', '/account/preferences/game-behavior'],
      ['lock', 'Privacy', '/account/preferences/privacy'],
      ['bell', 'Notifications', '/account/preferences/notification'],
      ['globe', 'Network', '/account/preferences/network'],
    ];
    const nav = `<nav class="ref-prefs-nav" aria-label="Preference categories">
      <span class="ref-prefs-nav-kicker">PREFERENCES</span>
      ${navLinks.map(([ic, label, href]) => `<a class="${label === 'Notifications' ? 'active' : ''}" href="${href}">${icon(ic, 17)}<span>${label}</span></a>`).join('')}
    </nav>`;
    const head = `<div class="ref-prefs-panel-head">
      <div><h2>Notifications</h2><p>Real Lichess notification preferences · saved to your account</p></div>
      <button type="button" class="ref-circle-btn" data-action="prefs-reload" aria-label="Reload from lichess.org" title="Reload from lichess.org" ${p.loading || p.busy ? 'disabled' : ''}>${icon('repeat', 17)}</button>
    </div>`;
    const appearance = `<div class="ref-appearance" aria-label="Dashboard appearance">
      <div><strong>Appearance</strong><small>Dashboard theme</small></div>
      <div class="ref-seg" role="group" aria-label="Dashboard theme">
        <button type="button" class="ref-seg-btn ${LR.theme === 'light' ? 'active' : ''}" data-action="theme-set" data-theme="light" aria-pressed="${LR.theme === 'light'}">Light</button>
        <button type="button" class="ref-seg-btn ${LR.theme === 'dark' ? 'active' : ''}" data-action="theme-set" data-theme="dark" aria-pressed="${LR.theme === 'dark'}">Dark</button>
      </div>
    </div>`;
    let body = '';
    if (p.loading && !p.loaded) {
      body = `<div class="ref-prefs-loading">${LR.loadingHtml('Reading your real notification settings…')}</div>`;
    } else if (p.error && !p.loaded) {
      body = `<div class="ref-prefs-error">${icon('bell', 24)}<strong>Could not load notification settings</strong><p>${esc(p.error)}</p><button type="button" class="ref-btn ref-btn--dark" data-action="prefs-reload">Retry</button></div>`;
    } else {
      const dirty = LR.prefsDirty(p);
      const statusText = p.status || (dirty ? 'Unsaved changes' : 'Up to date with lichess.org');
      const statusClass = p.statusKind || (dirty ? 'dirty' : '');
      body = `<div class="ref-prefs-list" data-prefs-list>${prefsRowsHtml(p)}</div>
        <div class="ref-prefs-actions">
          <span class="ref-prefs-status ${statusClass}" data-prefs-status>${esc(statusText)}</span>
          <button type="button" class="ref-btn" data-action="prefs-reset" data-prefs-reset ${p.busy || !dirty ? 'disabled' : ''}>Cancel</button>
          <button type="button" class="ref-btn ref-btn--dark" data-action="prefs-save" data-prefs-save ${p.busy || !dirty ? 'disabled' : ''}>${p.busy ? 'Saving…' : 'Save changes'}</button>
        </div>`;
    }
    return LR.shell(`${hero}<div class="ref-prefs-grid">${nav}<section class="ref-card ref-prefs-panel" aria-label="Notification preferences">${head}${appearance}${body}</section></div>`, { active: 'settings' });
  };

  LR.actions['theme-set'] = async (event, el) => {
    const theme = el.dataset.theme === 'dark' ? 'dark' : 'light';
    LR.applyTheme(theme);
    document.querySelectorAll(`#${LR.ROOT_ID} [data-action="theme-set"]`).forEach((button) => {
      const active = button.dataset.theme === theme;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    try {
      if (typeof browser !== 'undefined' && browser.storage?.local) await browser.storage.local.set({ lrTheme: theme });
    } catch (_) { /* the current page still changes immediately */ }
  };

  LR.actions['pref-toggle'] = (event, el) => {
    const p = LR.state.prefs;
    const name = el.dataset.name;
    if (!p.loaded || p.busy || !name) return;
    p.toggles[name] = !p.toggles[name];
    el.classList.toggle('on', !!p.toggles[name]);
    el.setAttribute('aria-checked', String(!!p.toggles[name]));
    p.status = '';
    p.statusKind = '';
    LR.updatePrefsActions();
  };

  LR.actions['pref-radio'] = (event, el) => {
    const p = LR.state.prefs;
    const name = el.dataset.name;
    const value = el.dataset.value;
    if (!p.loaded || p.busy || !name) return;
    p.radioValues[name] = value;
    const group = el.closest('[data-radio-group]');
    if (group) {
      group.querySelectorAll('.ref-seg-btn').forEach((btn) => {
        const active = btn.dataset.value === value;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-checked', String(active));
      });
    }
    p.status = '';
    p.statusKind = '';
    LR.updatePrefsActions();
  };

  LR.actions['prefs-reset'] = () => {
    const p = LR.state.prefs;
    if (p.busy || !p.snapshot) return;
    const snap = JSON.parse(p.snapshot);
    p.toggles = { ...snap.toggles };
    p.radioValues = { ...snap.radioValues };
    p.status = 'Changes discarded';
    p.statusKind = '';
    LR.setRoot(LR.prefsHtml());
  };

  LR.actions['prefs-reload'] = async () => {
    const p = LR.state.prefs;
    if (p.loading || p.busy) return;
    p.loaded = false;
    p.loading = true;
    p.error = '';
    p.status = '';
    p.statusKind = '';
    LR.setRoot(LR.prefsHtml());
    try { await LR.loadPrefsForm(); } catch (_) { /* error shown by re-render */ }
    LR.setRoot(LR.prefsHtml());
  };

  LR.savePrefs = async () => {
    const p = LR.state.prefs;
    if (p.busy || !p.loaded || !LR.prefsDirty(p)) return;
    p.busy = true;
    p.status = '';
    p.statusKind = '';
    LR.updatePrefsActions();
    try {
      const res = await fetch(LR.pageUrl(p.action || '/account/preferences/notification'), {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          Accept: 'text/plain, application/json;q=0.9, */*;q=0.8',
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: LR.buildPrefsBody(),
      });
      const raw = await res.text();
      if (!res.ok) {
        let detail = raw;
        try {
          const parsed = JSON.parse(raw);
          detail = parsed?.error || parsed?.message || parsed?.toString?.() || raw;
        } catch (_) { /* raw text */ }
        throw new Error(detail && String(detail).length < 220 ? String(detail) : `Lichess returned ${res.status}`);
      }
      p.busy = false;
      try {
        await LR.loadPrefsForm({ keepStatus: true });
      } catch (_) {
        p.loaded = true;
        p.error = '';
        p.snapshot = LR.prefsSnapshot(p);
      }
      p.busy = false;
      p.status = 'Saved to lichess.org';
      p.statusKind = 'ok';
      LR.setRoot(LR.prefsHtml());
    } catch (error) {
      p.busy = false;
      p.status = error?.message || 'Could not save the changes.';
      p.statusKind = 'err';
      LR.updatePrefsActions();
    }
  };

  LR.actions['prefs-save'] = () => LR.savePrefs();

  LR.inputs['prefs-search'] = (event, el) => {
    const p = LR.state.prefs;
    p.search = el.value;
    const q = p.search.trim().toLowerCase();
    let visibleRows = 0;
    document.querySelectorAll(`#${LR.ROOT_ID} [data-pref-row]`).forEach((row) => {
      const show = !q || (row.dataset.prefText || '').includes(q);
      if (show) { row.removeAttribute('hidden'); visibleRows += 1; } else { row.setAttribute('hidden', ''); }
    });
    const empty = document.querySelector(`#${LR.ROOT_ID} [data-prefs-empty]`);
    if (empty) {
      empty.textContent = `No preferences match “${p.search.trim()}”.`;
      if (q && visibleRows === 0) empty.removeAttribute('hidden'); else empty.setAttribute('hidden', '');
    }
  };

  LR.bootPrefs = async () => {
    const root = LR.ensureRoot();
    root.innerHTML = `<div class="ref-backdrop" aria-hidden="true"></div>${LR.loadingHtml('Loading your Lichess preferences…')}`;
    try {
      const me = await LR.resolveAccount();
      if (!me) {
        root.innerHTML = `<div class="ref-backdrop" aria-hidden="true"></div>${LR.messageHtml('Sign in to Lichess', 'Notification preferences are available after you sign in.', `/login?referrer=${encodeURIComponent(location.pathname)}`, 'Log in')}`;
        return;
      }
      LR.state.me = me;
      LR.state.username = me;
      const [userRes, avatarRes] = await Promise.allSettled([LR.api.user(me), LR.avatarFor(me)]);
      LR.state.user = userRes.status === 'fulfilled' && userRes.value ? userRes.value : { username: me, name: me, perfs: {}, count: {} };
      LR.state.avatar = avatarRes.status === 'fulfilled' ? avatarRes.value : '';
      LR.state.prefs = newPrefsState();
      LR.state.prefs.loading = true;
      LR.setRoot(LR.prefsHtml());
      try { await LR.loadPrefsForm(); } catch (_) { /* shown inside the panel */ }
      LR.setRoot(LR.prefsHtml());
      LR.state.prefsBooted = true;
    } catch (error) {
      root.innerHTML = `<div class="ref-backdrop" aria-hidden="true"></div>${LR.messageHtml('Unable to load preferences', error?.message || 'Please reload and try again.', '/account/preferences', 'Retry')}`;
    }
  };

  /* Popstate back/forward between /account/preferences and native prefs categories is a full navigation; nothing to bind here. */
})();
