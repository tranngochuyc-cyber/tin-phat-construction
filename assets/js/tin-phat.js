/* tin-phat.js — Chuẩn hóa link khi mở trực tiếp file:// + Lightbox thư viện ảnh dự án */
(function () {
  'use strict';

  // Sửa lỗi mở trực tiếp file:///.../index.html hiện "Chỉ mục của thư mục": chuyển href thư mục sang .../index.html
  if (window.location.protocol === 'file:') {
    document.querySelectorAll('a[href]').forEach(function (a) {
      var raw = a.getAttribute('href');
      if (!raw || /^(?:[a-z][a-z0-9+.-]*:|#|\/\/)/i.test(raw)) return;
      var parts = raw.split('#');
      var pathPart = parts[0];
      var hashPart = parts.length > 1 ? '#' + parts.slice(1).join('#') : '';
      if (pathPart === '.' || pathPart === './') {
        a.setAttribute('href', 'index.html' + hashPart);
      } else if (pathPart === '' && hashPart) {
        return;
      } else if (pathPart.endsWith('/')) {
        a.setAttribute('href', pathPart + 'index.html' + hashPart);
      }
    });
  }

  var figs = Array.prototype.slice.call(document.querySelectorAll('.da-gallery .da-fig'));
  if (!figs.length) return;

  var items = figs.map(function (fig) {
    var img = fig.querySelector('img');
    var cap = fig.querySelector('figcaption');
    return {
      src: img ? img.getAttribute('src') : '',
      alt: img ? (img.getAttribute('alt') || '') : '',
      w: img ? (img.getAttribute('width') || '1040') : '1040',
      h: img ? (img.getAttribute('height') || '780') : '780',
      cap: cap ? cap.textContent.trim() : ''
    };
  });

  var lb = document.createElement('div');
  lb.className = 'lb';
  lb.hidden = true;
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.setAttribute('aria-label', 'Xem ảnh phóng to');
  lb.innerHTML =
    '<div class="lb__top">' +
      '<span class="lb__count" aria-live="polite"></span>' +
      '<button type="button" class="lb__btn" data-lb-close aria-label="Đóng xem ảnh">Đóng ×</button>' +
    '</div>' +
    '<div class="lb__stage">' +
      '<button type="button" class="lb__btn lb__prev" data-lb-prev aria-label="Ảnh trước">‹ Trước</button>' +
      '<img class="lb__img" src="" alt="" width="1040" height="780">' +
      '<button type="button" class="lb__btn lb__next" data-lb-next aria-label="Ảnh tiếp theo">Sau ›</button>' +
    '</div>' +
    '<p class="lb__cap"></p>';
  document.body.appendChild(lb);

  var imgEl = lb.querySelector('.lb__img');
  var capEl = lb.querySelector('.lb__cap');
  var cntEl = lb.querySelector('.lb__count');
  var closeBtn = lb.querySelector('[data-lb-close]');
  var prevBtn = lb.querySelector('[data-lb-prev]');
  var nextBtn = lb.querySelector('[data-lb-next]');
  var idx = 0;
  var lastFocus = null;

  function show(i) {
    idx = (i + items.length) % items.length;
    var it = items[idx];
    imgEl.src = it.src;
    imgEl.alt = it.alt;
    imgEl.setAttribute('width', it.w);
    imgEl.setAttribute('height', it.h);
    capEl.textContent = it.cap;
    cntEl.textContent = (idx + 1) + ' / ' + items.length;
  }

  function openAt(i, trigger) {
    lastFocus = trigger || document.activeElement;
    show(i);
    lb.hidden = false;
    closeBtn.focus();
  }

  function closeLb() {
    lb.hidden = true;
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  figs.forEach(function (fig, i) {
    var btn = fig.querySelector('.da-fig__btn');
    if (btn) {
      btn.addEventListener('click', function () {
        openAt(i, btn);
      });
    }
  });

  closeBtn.addEventListener('click', closeLb);
  prevBtn.addEventListener('click', function () { show(idx - 1); });
  nextBtn.addEventListener('click', function () { show(idx + 1); });
  lb.addEventListener('click', function (e) {
    if (e.target === lb || e.target.classList.contains('lb__stage')) closeLb();
  });
  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLb();
    else if (e.key === 'ArrowLeft') show(idx - 1);
    else if (e.key === 'ArrowRight') show(idx + 1);
  });
})();
