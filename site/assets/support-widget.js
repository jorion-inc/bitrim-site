(function () {
  var APP_SLUG = 'bitrim';
  var APP_NAME = 'BitRim';
  var SUPPORT_EMAIL = 'support@bitrim.app';
  var HUB_ORIGIN = 'https://hub.jorzz.com';
  var CONFIG_URL = HUB_ORIGIN + '/api/v1/public/support/widget-config?app=' + APP_SLUG;
  var websiteId = '';
  var booted = false;

  function buildUploadUrl(category) {
    var qs = 'app=' + encodeURIComponent(APP_SLUG) + '&cat=' + encodeURIComponent(category || 'bug');
    try {
      if (window.$crisp && typeof window.$crisp.get === 'function') {
        var sid = window.$crisp.get('session:identifier');
        if (sid) qs += '&session=' + encodeURIComponent(String(sid));
      }
    } catch (e) {}
    return HUB_ORIGIN + '/upload?' + qs;
  }

  function openUpload(category) {
    window.open(buildUploadUrl(category), '_blank');
  }

  function bootCrisp(wid) {
    if (!wid) return;
    websiteId = wid;
    window.$crisp = window.$crisp || [];
    window.CRISP_WEBSITE_ID = wid;
    window.$crisp.push(['set', 'session:segments', [['app:' + APP_SLUG, 'source:landing']]]);
    window.$crisp.push([
      'set',
      'session:data',
      [[
        ['app_id', APP_SLUG],
        ['app_name', APP_NAME],
        ['origin_host', window.location.hostname],
        ['page_path', window.location.pathname],
        ['source', 'landing']
      ]]
    ]);
    if (!booted && !document.getElementById('jorion-crisp-script')) {
      booted = true;
      var s = document.createElement('script');
      s.id = 'jorion-crisp-script';
      s.src = 'https://client.crisp.chat/l.js';
      s.async = true;
      document.head.appendChild(s);
    }
  }

  function showFallback(category, draft) {
    var old = document.getElementById('jorion-support-fallback');
    if (old) old.remove();
    var box = document.createElement('div');
    box.id = 'jorion-support-fallback';
    box.setAttribute('role', 'dialog');
    box.style.cssText = 'position:fixed;right:20px;bottom:72px;z-index:9999;width:min(360px,calc(100vw - 32px));background:#0b1222;color:#e2e8f0;border:1px solid rgba(148,163,184,0.35);border-radius:16px;padding:16px;box-shadow:0 16px 40px rgba(0,0,0,0.4);font-size:13px;font-family:system-ui,-apple-system,sans-serif;';
    var subject = encodeURIComponent(APP_NAME + ' [' + (category || 'support').toUpperCase() + '] Feedback');
    var body = encodeURIComponent(draft || '');
    box.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
      '<strong>' + APP_NAME + ' · Live Support &amp; QA</strong>' +
      '<button type="button" id="jorion-sf-close" style="background:none;border:none;color:#94a3b8;font-size:18px;cursor:pointer;">×</button></div>' +
      '<p style="margin:0 0 10px;color:#cbd5e1;line-height:1.5;">Live Crisp chat activates automatically once bound in Jorion Hub. Redact private server credentials before sending reports.</p>' +
      '<button type="button" id="jorion-sf-upload" style="display:block;width:100%;margin-bottom:8px;padding:9px 14px;border-radius:10px;background:#0f172a;color:#38bdf8;border:1px solid rgba(56,189,248,0.45);font-weight:700;cursor:pointer;">📹 Upload Video / Screen Recording (100MB) →</button>' +
      '<a href="mailto:' + SUPPORT_EMAIL + '?subject=' + subject + '&body=' + body + '" style="display:block;text-align:center;padding:9px 14px;border-radius:10px;background:#38bdf8;color:#082f49;font-weight:700;text-decoration:none;">Email ' + SUPPORT_EMAIL + ' →</a>';
    document.body.appendChild(box);
    var closeBtn = document.getElementById('jorion-sf-close');
    if (closeBtn) closeBtn.addEventListener('click', function () { box.remove(); });
    var upBtn = document.getElementById('jorion-sf-upload');
    if (upBtn) upBtn.addEventListener('click', function () { openUpload(category || 'bug'); });
  }

  function openChat(category, prompt) {
    var cat = category || 'general';
    var text = prompt || '';
    if (websiteId) {
      bootCrisp(websiteId);
      window.$crisp.push(['set', 'session:segments', [['app:' + APP_SLUG, 'source:landing', 'category:' + cat]]]);
      window.$crisp.push(['set', 'session:data', [[['app_id', APP_SLUG], ['category', cat], ['page_path', window.location.pathname]]]]);
      if (text) window.$crisp.push(['set', 'message:text', [text]]);
      window.$crisp.push(['do', 'chat:open']);
      return;
    }
    showFallback(cat, text);
  }

  window.__JORION_OPEN_CRISP__ = openChat;
  window.__JORION_OPEN_UPLOAD__ = openUpload;

  window.addEventListener('message', function (ev) {
    if (ev.origin !== HUB_ORIGIN || !ev.data || ev.data.type !== 'jorion-upload-receipt' || !ev.data.receipt) return;
    if (websiteId) {
      bootCrisp(websiteId);
      window.$crisp.push(['set', 'message:text', [ev.data.receipt]]);
      window.$crisp.push(['do', 'chat:open']);
    } else {
      showFallback('bug', ev.data.receipt);
    }
  });

  function mountUploadPill() {
    if (document.getElementById('jorion-upload-pill')) return;
    var btn = document.createElement('button');
    btn.id = 'jorion-upload-pill';
    btn.type = 'button';
    btn.textContent = '📹 Upload Video (100MB)';
    btn.style.cssText = 'position:fixed;right:92px;bottom:22px;z-index:9998;background:#0f172a;color:#38bdf8;border:1px solid rgba(56,189,248,0.45);border-radius:999px;padding:8px 13px;font-size:12px;font-weight:600;box-shadow:0 6px 18px rgba(0,0,0,0.35);cursor:pointer;font-family:system-ui,-apple-system,sans-serif;';
    btn.addEventListener('click', function () { openUpload('bug'); });
    document.body.appendChild(btn);
  }

  function mountLauncher() {
    if (websiteId || document.getElementById('jorion-support-launcher')) return;
    var btn = document.createElement('button');
    btn.id = 'jorion-support-launcher';
    btn.type = 'button';
    btn.textContent = '💬 Live Chat / Bug & QA';
    btn.style.cssText = 'position:fixed;right:20px;bottom:20px;z-index:9998;background:#0f172a;color:#e2e8f0;border:1px solid rgba(56,189,248,0.45);border-radius:999px;padding:10px 16px;font-size:13px;font-weight:600;box-shadow:0 8px 24px rgba(0,0,0,0.35);cursor:pointer;font-family:system-ui,-apple-system,sans-serif;';
    btn.addEventListener('click', function () { openChat('bug', '[BitRim Bug/QA] '); });
    document.body.appendChild(btn);
  }

  function bindPresetButtons() {
    var nodes = document.querySelectorAll('[data-crisp-category]');
    for (var i = 0; i < nodes.length; i++) {
      (function (el) {
        el.addEventListener('click', function () {
          openChat(el.getAttribute('data-crisp-category') || 'general', el.getAttribute('data-crisp-prompt') || '');
        });
      })(nodes[i]);
    }
    var upNodes = document.querySelectorAll('[data-upload-fallback]');
    for (var j = 0; j < upNodes.length; j++) {
      (function (el) {
        el.addEventListener('click', function () {
          openUpload(el.getAttribute('data-upload-fallback') || 'bug');
        });
      })(upNodes[j]);
    }
  }

  function init() {
    bindPresetButtons();
    fetch(CONFIG_URL, { mode: 'cors' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && d.enabled !== false && d.website_id) {
          bootCrisp(String(d.website_id).trim());
          mountUploadPill();
        } else {
          mountLauncher();
        }
      })
      .catch(function () {
        mountLauncher();
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
