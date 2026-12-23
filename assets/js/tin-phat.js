/* tin-phat.js — Chuẩn hóa link khi mở trực tiếp file://, menu, form soạn tin nhắn, lightbox thư viện ảnh dự án */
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

  // Trang 404 có thẻ <base>: giữ liên kết "bỏ qua" ở đúng trang đang mở
  var skip = document.querySelector('a.skip');
  if (skip && document.querySelector('base')) skip.href = window.location.pathname + window.location.search + skip.getAttribute('href');

  // Menu di động: nhãn nút đổi theo trạng thái; chạm ra ngoài hoặc xoay ngang sang desktop thì đóng
  var burger = document.querySelector('.burger');
  if (burger) {
    new MutationObserver(function () {
      burger.setAttribute('aria-label', burger.getAttribute('aria-expanded') === 'true' ? 'Đóng menu' : 'Mở menu');
    }).observe(burger, { attributes: true, attributeFilter: ['aria-expanded'] });
    window.matchMedia('(min-width:1181px)').addEventListener('change', function (e) {
      if (e.matches && document.body.classList.contains('nav-open')) burger.click();
    });
  }

  // Form chưa có nơi nhận (data-endpoint trống): soạn sẵn tin nhắn để khách tự gửi. Chạy trước app.js (capture).
  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (!f.matches('form[data-form-lien-he]') || f.getAttribute('data-endpoint')) return;
    var v = function (n) { return f.elements[n] ? f.elements[n].value.trim() : ''; };
    var so = v('dien_thoai').replace(/[\s.\-()]/g, '');
    var bao = f.querySelector('.form-bao');
    var noi = function (chu, cls) { bao.textContent = chu; bao.className = 'form-bao ' + cls; };
    ev.preventDefault();
    ev.stopImmediatePropagation();
    if (!v('ho_ten')) { noi('Vui lòng nhập họ tên.', 'loi'); f.elements.ho_ten.focus(); return; }
    if (!/^(0|\+84)\d{9}$/.test(so)) { noi('Số điện thoại chưa đúng (10 số, bắt đầu bằng 0 hoặc +84).', 'loi'); f.elements.dien_thoai.focus(); return; }
    var goi = document.querySelector('.hd__cta');
    var hotline = goi ? goi.getAttribute('href').slice(4) : '';
    var hien = goi ? goi.textContent.replace(/[^\d.]/g, '').replace(/^\.+|\.+$/g, '') : '';
    var tin = 'Chào Tín Phát, tôi là ' + v('ho_ten') + ', SĐT ' + v('dien_thoai') +
      (v('email') ? ', email ' + v('email') : '') + '. ' + (v('nhu_cau') ? 'Nhu cầu: ' + v('nhu_cau') : 'Tôi muốn được tư vấn và hẹn khảo sát.');
    if (window.matchMedia('(pointer:coarse)').matches) {
      noi('Đang mở ứng dụng tin nhắn. Bấm gửi trong ứng dụng để hoàn tất. Nếu không mở được, gọi hotline ' + hien + '.', 'ok');
      window.location.href = 'sms:' + hotline + '?&body=' + encodeURIComponent(tin);
      return;
    }
    var hong = function () { noi('Không chép được tự động. Vui lòng gọi hotline ' + hien + '.', 'loi'); };
    if (!navigator.clipboard) { hong(); return; }
    navigator.clipboard.writeText(tin).then(function () {
      noi('Đã chép nội dung, chưa gửi đi. Dán vào tin nhắn gửi hotline ' + hien + ', hoặc gọi trực tiếp.', 'ok');
    }, hong);
  }, true);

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
    document.documentElement.classList.add('khoa-cuon');
    closeBtn.focus();
  }

  function closeLb() {
    lb.hidden = true;
    document.documentElement.classList.remove('khoa-cuon');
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
    else if (e.key === 'Tab') { // giữ tiêu điểm trong khung ảnh
      var nut = [closeBtn, prevBtn, nextBtn], k = nut.indexOf(document.activeElement);
      e.preventDefault();
      nut[(k + (e.shiftKey ? nut.length - 1 : 1)) % nut.length].focus();
    }
  });

  // Vuốt ngang trên điện thoại
  var x0 = null, y0 = null;
  lb.addEventListener('touchstart', function (e) {
    x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY;
  }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) show(idx + (dx < 0 ? 1 : -1));
    x0 = null;
  });
})();
