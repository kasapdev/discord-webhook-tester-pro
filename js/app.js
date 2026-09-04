/* =====================================================================
   Discord Webhook Tester Pro — app.js
   Build, preview and send-test Discord webhook messages/embeds.
   Classic script (no modules). Depends on window.WUS (core.js).

   The one deliberate exception to "fully offline": Send Test performs a
   real, direct client-side fetch() from the browser straight to the
   Discord webhook URL the user supplies. Discord's webhook API is a
   public, browser-CORS-friendly endpoint — this is intended functionality.
   ===================================================================== */
(function () {
  'use strict';

  var WUS = window.WUS;
  var STORE_KEY = 'discordWebhookTester.state';
  var WEBHOOK_RE = /^https:\/\/(discord|discordapp)\.com\/api\/webhooks\/\d+\/[\w-]+\/?$/i;

  /* ----------------------------- DOM refs ---------------------------- */
  var webhookUrl   = document.getElementById('webhookUrl');
  var btnToggleUrl = document.getElementById('btnToggleUrl');
  var urlHint      = document.getElementById('urlHint');

  var btnSend        = document.getElementById('btnSend');
  var btnCopyPayload = document.getElementById('btnCopyPayload');
  var btnClear       = document.getElementById('btnClear');
  var sendStatus     = document.getElementById('sendStatus');

  var errorPanel = document.getElementById('errorPanel');
  var errorCode  = document.getElementById('errorCode');
  var errorMsg   = document.getElementById('errorMsg');

  var content        = document.getElementById('content');
  var contentCounter = document.getElementById('contentCounter');
  var username        = document.getElementById('username');
  var avatarUrl        = document.getElementById('avatarUrl');

  var embedTitle       = document.getElementById('embedTitle');
  var embedTitleUrl    = document.getElementById('embedTitleUrl');
  var embedDescription = document.getElementById('embedDescription');
  var embedColor       = document.getElementById('embedColor');
  var embedColorHex    = document.getElementById('embedColorHex');
  var authorNameEl     = document.getElementById('authorName');
  var authorIcon       = document.getElementById('authorIcon');
  var imageUrl         = document.getElementById('imageUrl');
  var thumbnailUrl     = document.getElementById('thumbnailUrl');
  var footerText       = document.getElementById('footerText');
  var footerIcon       = document.getElementById('footerIcon');
  var includeTimestamp = document.getElementById('includeTimestamp');

  var btnAddField = document.getElementById('btnAddField');
  var fieldRows   = document.getElementById('fieldRows');
  var fieldsEmpty = document.getElementById('fieldsEmpty');

  var previewAvatar         = document.getElementById('previewAvatar');
  var previewAvatarFallback = document.getElementById('previewAvatarFallback');
  var previewUsername       = document.getElementById('previewUsername');
  var previewContent        = document.getElementById('previewContent');
  var previewEmbed          = document.getElementById('previewEmbed');
  var previewEmbedAuthor     = document.getElementById('previewEmbedAuthor');
  var previewEmbedAuthorIcon = document.getElementById('previewEmbedAuthorIcon');
  var previewEmbedAuthorName = document.getElementById('previewEmbedAuthorName');
  var previewEmbedTitle       = document.getElementById('previewEmbedTitle');
  var previewEmbedDescription = document.getElementById('previewEmbedDescription');
  var previewEmbedFields      = document.getElementById('previewEmbedFields');
  var previewEmbedImage       = document.getElementById('previewEmbedImage');
  var previewEmbedThumbnailWrap = document.getElementById('previewEmbedThumbnailWrap');
  var previewEmbedThumbnail     = document.getElementById('previewEmbedThumbnail');
  var previewEmbedFooter      = document.getElementById('previewEmbedFooter');
  var previewEmbedFooterIcon  = document.getElementById('previewEmbedFooterIcon');
  var previewEmbedFooterText  = document.getElementById('previewEmbedFooterText');
  var previewEmbedFooterDot   = document.getElementById('previewEmbedFooterDot');
  var previewEmbedTimestamp   = document.getElementById('previewEmbedTimestamp');
  var previewEmpty            = document.getElementById('previewEmpty');

  var payloadPreview = document.getElementById('payloadPreview');

  /* Repeatable embed fields state: [{ id, name, value, inline }] */
  var fieldsState = [];

  /* =================================================================
     WEBHOOK URL — mask/show + loose validation
     ================================================================= */
  function isValidWebhookUrl(url) { return WEBHOOK_RE.test(url.trim()); }

  function updateUrlHint() {
    var v = webhookUrl.value.trim();
    if (!v) { urlHint.textContent = ''; return; }
    urlHint.textContent = isValidWebhookUrl(v)
      ? 'Looks like a valid Discord webhook URL.'
      : "This doesn't look like a Discord webhook URL — sending may fail.";
  }

  btnToggleUrl.addEventListener('click', function () {
    var visible = webhookUrl.type === 'text';
    webhookUrl.type = visible ? 'password' : 'text';
    btnToggleUrl.classList.toggle('is-visible', !visible);
  });

  webhookUrl.addEventListener('input', function () {
    updateUrlHint();
    persistDebounced();
  });

  /* =================================================================
     COLOR — sync <input type=color> with hex text field
     ================================================================= */
  embedColor.addEventListener('input', function () {
    embedColorHex.value = embedColor.value.toUpperCase();
    refresh();
  });
  embedColorHex.addEventListener('input', function () {
    var v = embedColorHex.value.trim();
    if (/^#[0-9a-fA-F]{6}$/.test(v)) embedColor.value = v;
    refresh();
  });

  /* =================================================================
     CONTENT — character counter
     ================================================================= */
  function updateContentCounter() {
    var len = content.value.length;
    contentCounter.textContent = len + ' / 2000';
    contentCounter.classList.toggle('warning', len >= 1900);
  }
  content.addEventListener('input', updateContentCounter);

  /* =================================================================
     EMBED FIELDS — repeatable rows via event delegation
     ================================================================= */
  function addField() {
    fieldsState.push({ id: WUS.uid(), name: '', value: '', inline: true });
    renderFieldRows();
    refresh();
  }

  function removeField(id) {
    fieldsState = fieldsState.filter(function (f) { return f.id !== id; });
    renderFieldRows();
    refresh();
  }

  function renderFieldRows() {
    fieldsEmpty.hidden = fieldsState.length > 0;
    fieldRows.innerHTML = fieldsState.map(function (f) {
      return '<div class="field-row" data-field-id="' + f.id + '">' +
        '<input type="text" data-role="name" placeholder="Field name" maxlength="256" value="' + WUS.escapeHtml(f.name) + '">' +
        '<input type="text" data-role="value" placeholder="Field value" maxlength="1024" value="' + WUS.escapeHtml(f.value) + '">' +
        '<label class="check"><span class="switch"><input type="checkbox" data-role="inline"' + (f.inline ? ' checked' : '') + '><span class="track"></span><span class="thumb"></span></span><span class="secondary">Inline</span></label>' +
        '<button type="button" class="btn--remove-field" data-role="remove" aria-label="Remove field" title="Remove field">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>' +
        '</button></div>';
    }).join('');
  }

  btnAddField.addEventListener('click', addField);

  fieldRows.addEventListener('input', function (e) {
    var row = e.target.closest ? e.target.closest('.field-row') : null;
    if (!row) return;
    var f = fieldsState.filter(function (x) { return x.id === row.getAttribute('data-field-id'); })[0];
    if (!f) return;
    var role = e.target.getAttribute('data-role');
    if (role === 'name') f.name = e.target.value;
    else if (role === 'value') f.value = e.target.value;
    refresh();
  });

  fieldRows.addEventListener('change', function (e) {
    var row = e.target.closest ? e.target.closest('.field-row') : null;
    if (!row) return;
    var f = fieldsState.filter(function (x) { return x.id === row.getAttribute('data-field-id'); })[0];
    if (!f) return;
    if (e.target.getAttribute('data-role') === 'inline') {
      f.inline = e.target.checked;
      refresh();
    }
  });

  fieldRows.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('[data-role="remove"]') : null;
    if (!btn) return;
    var row = btn.closest('.field-row');
    if (row) removeField(row.getAttribute('data-field-id'));
  });

  /* =================================================================
     PAYLOAD — build the exact object that will be sent to Discord.
     Empty/unset fields are omitted entirely (Discord rejects/ignores
     malformed empty values), and no `embeds`/`fields` array is added
     unless there is real content for it.
     ================================================================= */
  function buildEmbed() {
    var title       = embedTitle.value.trim();
    var titleUrl    = embedTitleUrl.value.trim();
    var description = embedDescription.value.trim();
    var colorHex    = embedColorHex.value.trim();
    var aName       = authorNameEl.value.trim();
    var aIcon       = authorIcon.value.trim();
    var fText       = footerText.value.trim();
    var fIcon       = footerIcon.value.trim();
    var image       = imageUrl.value.trim();
    var thumb       = thumbnailUrl.value.trim();
    var wantsTimestamp = includeTimestamp.checked;

    var fields = fieldsState
      .filter(function (f) { return f.name.trim() && f.value.trim(); })
      .map(function (f) { return { name: f.name.trim(), value: f.value.trim(), inline: !!f.inline }; });

    var hasAuthor = !!(aName || aIcon);
    var hasFooter = !!(fText || fIcon);
    var hasAny = !!(title || titleUrl || description || image || thumb ||
      hasAuthor || hasFooter || fields.length || wantsTimestamp);

    if (!hasAny) return null;

    var embed = {};
    if (title) embed.title = title;
    if (titleUrl) embed.url = titleUrl;
    if (description) embed.description = description;
    if (/^#[0-9a-fA-F]{6}$/.test(colorHex)) embed.color = parseInt(colorHex.slice(1), 16);
    if (hasAuthor) {
      embed.author = {};
      if (aName) embed.author.name = aName;
      if (aIcon) embed.author.icon_url = aIcon;
    }
    if (hasFooter) {
      embed.footer = {};
      if (fText) embed.footer.text = fText;
      if (fIcon) embed.footer.icon_url = fIcon;
    }
    if (image) embed.image = { url: image };
    if (thumb) embed.thumbnail = { url: thumb };
    if (fields.length) embed.fields = fields;
    if (wantsTimestamp) embed.timestamp = new Date().toISOString();

    return embed;
  }

  function buildPayload() {
    var payload = {};
    var contentVal = content.value.trim();
    var usernameVal = username.value.trim();
    var avatarVal = avatarUrl.value.trim();

    if (contentVal) payload.content = contentVal;
    if (usernameVal) payload.username = usernameVal;
    if (avatarVal) payload.avatar_url = avatarVal;

    var embed = buildEmbed();
    if (embed) payload.embeds = [embed];

    return payload;
  }

  /* =================================================================
     PREVIEW — render a Discord-styled preview from the built payload
     ================================================================= */
  function renderPreview(payload) {
    previewUsername.textContent = payload.username || 'Webhook';

    if (payload.avatar_url) {
      previewAvatar.src = payload.avatar_url;
      previewAvatar.hidden = false;
      previewAvatarFallback.hidden = true;
    } else {
      previewAvatar.hidden = true;
      previewAvatarFallback.hidden = false;
    }

    previewContent.textContent = payload.content || '';

    var embed = payload.embeds && payload.embeds[0];
    if (embed) {
      previewEmbed.hidden = false;
      var accent = previewEmbed.querySelector('.discord-embed-accent');
      if (accent) accent.style.background = embed.color != null
        ? '#' + ('000000' + embed.color.toString(16)).slice(-6)
        : '#5865f2';

      if (embed.author) {
        previewEmbedAuthor.hidden = false;
        previewEmbedAuthorName.textContent = embed.author.name || '';
        if (embed.author.icon_url) { previewEmbedAuthorIcon.src = embed.author.icon_url; previewEmbedAuthorIcon.hidden = false; }
        else previewEmbedAuthorIcon.hidden = true;
      } else {
        previewEmbedAuthor.hidden = true;
      }

      if (embed.title) {
        previewEmbedTitle.hidden = false;
        previewEmbedTitle.textContent = embed.title;
        if (embed.url) {
          previewEmbedTitle.href = embed.url;
          previewEmbedTitle.target = '_blank';
          previewEmbedTitle.rel = 'noopener noreferrer';
          previewEmbedTitle.classList.add('is-link');
        } else {
          previewEmbedTitle.removeAttribute('href');
          previewEmbedTitle.classList.remove('is-link');
        }
      } else {
        previewEmbedTitle.hidden = true;
      }

      if (embed.description) {
        previewEmbedDescription.hidden = false;
        previewEmbedDescription.textContent = embed.description;
      } else {
        previewEmbedDescription.hidden = true;
      }

      if (embed.fields && embed.fields.length) {
        previewEmbedFields.hidden = false;
        previewEmbedFields.innerHTML = embed.fields.map(function (f) {
          return '<div class="discord-embed-field' + (f.inline ? '' : ' is-full') + '">' +
            '<div class="discord-embed-field-name">' + WUS.escapeHtml(f.name) + '</div>' +
            '<div class="discord-embed-field-value">' + WUS.escapeHtml(f.value) + '</div></div>';
        }).join('');
      } else {
        previewEmbedFields.hidden = true;
        previewEmbedFields.innerHTML = '';
      }

      if (embed.image && embed.image.url) { previewEmbedImage.src = embed.image.url; previewEmbedImage.hidden = false; }
      else previewEmbedImage.hidden = true;

      if (embed.thumbnail && embed.thumbnail.url) {
        previewEmbedThumbnail.src = embed.thumbnail.url;
        previewEmbedThumbnailWrap.hidden = false;
      } else {
        previewEmbedThumbnailWrap.hidden = true;
      }

      var hasFooterText = !!(embed.footer && embed.footer.text);
      var hasFooterIcon = !!(embed.footer && embed.footer.icon_url);
      var hasTimestamp = !!embed.timestamp;
      if (hasFooterText || hasFooterIcon || hasTimestamp) {
        previewEmbedFooter.hidden = false;
        previewEmbedFooterText.textContent = hasFooterText ? embed.footer.text : '';
        if (hasFooterIcon) { previewEmbedFooterIcon.src = embed.footer.icon_url; previewEmbedFooterIcon.hidden = false; }
        else previewEmbedFooterIcon.hidden = true;
        previewEmbedFooterDot.hidden = !(hasFooterText && hasTimestamp);
        previewEmbedTimestamp.textContent = hasTimestamp ? WUS.formatDate(embed.timestamp) : '';
      } else {
        previewEmbedFooter.hidden = true;
      }
    } else {
      previewEmbed.hidden = true;
    }

    previewEmpty.classList.toggle('is-hidden', !!(payload.content || embed));
  }

  /* =================================================================
     REFRESH — single source of truth: build payload, render preview
     + raw JSON, persist (debounced)
     ================================================================= */
  function refresh() {
    var payload = buildPayload();
    renderPreview(payload);
    payloadPreview.textContent = JSON.stringify(payload, null, 2);
    persistDebounced();
    return payload;
  }

  var watchedInputs = [
    content, username, avatarUrl, embedTitle, embedTitleUrl, embedDescription,
    authorNameEl, authorIcon, imageUrl, thumbnailUrl, footerText, footerIcon
  ];
  watchedInputs.forEach(function (el) {
    el.addEventListener('input', function () { refresh(); });
  });
  includeTimestamp.addEventListener('change', function () { refresh(); });

  /* =================================================================
     SEND TEST — real fetch() straight to Discord
     ================================================================= */
  function setSendStatus(type, text) {
    sendStatus.hidden = false;
    sendStatus.className = 'badge badge--' + type;
    sendStatus.textContent = text;
  }
  function clearSendStatus() { sendStatus.hidden = true; }

  function showApiError(code, message) {
    errorCode.textContent = typeof code === 'number' ? 'HTTP ' + code : String(code);
    errorMsg.textContent = message;
    errorPanel.hidden = false;
  }
  function clearApiError() { errorPanel.hidden = true; }

  function sendTest() {
    var url = webhookUrl.value.trim();
    if (!url) { WUS.toast('Enter a webhook URL first', 'error'); webhookUrl.focus(); return; }
    if (!isValidWebhookUrl(url)) {
      WUS.toast('That does not look like a valid Discord webhook URL', 'error');
      webhookUrl.focus();
      return;
    }

    var payload = buildPayload();
    if (!payload.content && !payload.embeds) {
      WUS.toast('Add a message or fill in the embed before sending', 'error');
      return;
    }

    clearApiError();
    btnSend.disabled = true;
    setSendStatus('info', 'Sending…');

    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (res) {
      if (res.status === 204) {
        setSendStatus('success', '✓ Sent ' + WUS.formatDate(Date.now()));
        WUS.toast('Message sent to Discord');
        return;
      }
      return res.json().catch(function () { return null; }).then(function (body) {
        var msg = (body && body.message) ? body.message : ('Request failed with status ' + res.status);
        if (body && body.code != null) msg += ' (Discord error code ' + body.code + ')';
        showApiError(res.status, msg);
        setSendStatus('danger', 'Failed (' + res.status + ')');
        WUS.toast('Discord returned an error', 'error');
      });
    }).catch(function (err) {
      showApiError('Network error', 'Could not reach Discord: ' + (err && err.message ? err.message : 'network or CORS error') + '. Double-check the webhook URL and your connection.');
      setSendStatus('danger', 'Failed');
      WUS.toast('Network error sending to Discord', 'error');
    }).then(function () {
      btnSend.disabled = false;
    });
  }

  function copyPayload() {
    var payload = buildPayload();
    WUS.copy(JSON.stringify(payload, null, 2), 'Payload JSON copied to clipboard');
  }

  btnSend.addEventListener('click', sendTest);
  btnCopyPayload.addEventListener('click', copyPayload);

  /* =================================================================
     CLEAR
     ================================================================= */
  function clearForm() {
    webhookUrl.value = '';
    webhookUrl.type = 'password';
    btnToggleUrl.classList.remove('is-visible');
    content.value = '';
    username.value = '';
    avatarUrl.value = '';
    embedTitle.value = '';
    embedTitleUrl.value = '';
    embedDescription.value = '';
    embedColor.value = '#5865f2';
    embedColorHex.value = '#5865F2';
    authorNameEl.value = '';
    authorIcon.value = '';
    imageUrl.value = '';
    thumbnailUrl.value = '';
    footerText.value = '';
    footerIcon.value = '';
    includeTimestamp.checked = false;
    fieldsState = [];
    renderFieldRows();
    clearApiError();
    clearSendStatus();
    updateContentCounter();
    updateUrlHint();
    refresh();
    WUS.store.remove(STORE_KEY);
    WUS.toast('Form cleared');
  }
  btnClear.addEventListener('click', clearForm);

  /* =================================================================
     PERSISTENCE — debounced save of the whole form, restore on load
     ================================================================= */
  function persist() {
    WUS.store.set(STORE_KEY, {
      webhookUrl: webhookUrl.value,
      content: content.value,
      username: username.value,
      avatarUrl: avatarUrl.value,
      embedTitle: embedTitle.value,
      embedTitleUrl: embedTitleUrl.value,
      embedDescription: embedDescription.value,
      embedColorHex: embedColorHex.value,
      authorName: authorNameEl.value,
      authorIcon: authorIcon.value,
      imageUrl: imageUrl.value,
      thumbnailUrl: thumbnailUrl.value,
      footerText: footerText.value,
      footerIcon: footerIcon.value,
      includeTimestamp: includeTimestamp.checked,
      fields: fieldsState
    });
  }
  var persistDebounced = WUS.debounce(persist, 400);

  function restore() {
    var saved = WUS.store.get(STORE_KEY, null);
    if (saved) {
      webhookUrl.value = saved.webhookUrl || '';
      content.value = saved.content || '';
      username.value = saved.username || '';
      avatarUrl.value = saved.avatarUrl || '';
      embedTitle.value = saved.embedTitle || '';
      embedTitleUrl.value = saved.embedTitleUrl || '';
      embedDescription.value = saved.embedDescription || '';
      if (saved.embedColorHex && /^#[0-9a-fA-F]{6}$/.test(saved.embedColorHex)) {
        embedColorHex.value = saved.embedColorHex.toUpperCase();
        embedColor.value = saved.embedColorHex;
      }
      authorNameEl.value = saved.authorName || '';
      authorIcon.value = saved.authorIcon || '';
      imageUrl.value = saved.imageUrl || '';
      thumbnailUrl.value = saved.thumbnailUrl || '';
      footerText.value = saved.footerText || '';
      footerIcon.value = saved.footerIcon || '';
      includeTimestamp.checked = !!saved.includeTimestamp;
      fieldsState = Array.isArray(saved.fields) ? saved.fields.map(function (f) {
        return { id: f.id || WUS.uid(), name: f.name || '', value: f.value || '', inline: f.inline !== false };
      }) : [];
    }
    renderFieldRows();
    updateContentCounter();
    updateUrlHint();
    refresh();
  }

  /* =================================================================
     SHORTCUTS HELP MODAL
     ================================================================= */
  var helpBackdrop = document.getElementById('helpBackdrop');
  var helpClose    = document.getElementById('helpClose');
  var shortcutRows = document.getElementById('shortcutRows');

  var SHORTCUTS = [
    { keys: ['mod', '⏎'], desc: 'Send test message' },
    { keys: ['mod', 'C'], desc: 'Copy JSON payload' },
    { keys: ['?'], desc: 'Show this help' },
    { keys: ['Esc'], desc: 'Close dialog' }
  ];

  function buildShortcutTable() {
    var html = '';
    SHORTCUTS.forEach(function (s) {
      var kbds = s.keys.map(function (k) { return '<kbd>' + WUS.escapeHtml(k) + '</kbd>'; }).join('');
      html += '<tr><td>' + WUS.escapeHtml(s.desc) + '</td><td>' + kbds + '</td></tr>';
    });
    shortcutRows.innerHTML = html;
  }

  function openHelp() { helpBackdrop.hidden = false; helpClose.focus(); }
  function closeHelp() { helpBackdrop.hidden = true; }

  helpClose.addEventListener('click', closeHelp);
  helpBackdrop.addEventListener('click', function (e) {
    if (e.target === helpBackdrop) closeHelp();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !helpBackdrop.hidden) closeHelp();
  });

  var helpBtns = document.querySelectorAll('[data-shortcut-help]');
  for (var i = 0; i < helpBtns.length; i++) helpBtns[i].addEventListener('click', openHelp);

  /* Global keyboard shortcuts via WUS. */
  WUS.registerShortcut('mod+enter', function () { sendTest(); }, 'Send test message');
  WUS.registerShortcut('mod+c', function () { copyPayload(); }, 'Copy JSON payload');
  WUS.registerShortcut('?', function () { openHelp(); }, 'Show shortcuts');

  /* =================================================================
     INIT
     ================================================================= */
  buildShortcutTable();
  restore();
})();
