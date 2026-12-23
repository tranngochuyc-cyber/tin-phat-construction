/* JS nhỏ cho web công ty xây dựng: menu di động, bóng header, hiện dần, lọc dự án, gửi form.
   Không phụ thuộc thư viện. Web vẫn đọc được khi tắt JS (class "js" do script đầu trang thêm). */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;

  // Menu di động. Khung .nav cố định (position:fixed) bám đáy header: ở đầu trang thanh .mau-bar đẩy header xuống,
  // nên top:72px trong CSS sẽ che nút đóng. Đặt top theo đáy header lúc mở, và khi cuộn/đổi cỡ trong lúc menu mở.
  var burger = doc.querySelector('.burger');
  if (burger) {
    var nav = doc.querySelector('.nav'), hdr = doc.querySelector('.hd');
    var place = function () {
      if (nav && hdr) nav.style.top = Math.max(0, hdr.getBoundingClientRect().bottom) + 'px';
    };
    var setOpen = function (open) {
      if (open) place();
      doc.body.classList.toggle('nav-open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    var follow = function () { if (doc.body.classList.contains('nav-open')) place(); };
    window.addEventListener('scroll', follow, { passive: true });
    window.addEventListener('resize', follow);
    burger.addEventListener('click', function () { setOpen(!doc.body.classList.contains('nav-open')); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
    doc.querySelectorAll('.nav a').forEach(function (a) { a.addEventListener('click', function () { setOpen(false); }); });
  }

  // Bóng header khi cuộn
  var hd = doc.querySelector('.hd');
  if (hd) {
    var onScroll = function () { hd.classList.toggle('is-stuck', window.scrollY > 8); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  // Hiện dần (chỉ phần tử có .rv; hero không dùng .rv để không ảnh hưởng LCP)
  var rv = doc.querySelectorAll('.rv');
  if (rv.length) {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      rv.forEach(function (el) { io.observe(el); });
    } else { rv.forEach(function (el) { el.classList.add('is-in'); }); }
  }

  // Lọc dự án theo loại tư liệu; đọc cả hash (#kien-truc, #thuc-te, #3d) để menu "Dự án" mở sẵn đúng bộ lọc
  doc.querySelectorAll('.loc').forEach(function (bar) {
    var grid = doc.querySelector(bar.getAttribute('data-for'));
    if (!grid) return;
    var apply = function (v) {
      bar.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-loc') === v ? 'true' : 'false'); });
      grid.querySelectorAll('[data-loai]').forEach(function (it) {
        var ok = v === 'tat-ca' || it.getAttribute('data-loai').split(' ').indexOf(v) !== -1;
        it.hidden = !ok;
      });
    };
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-loc]'); if (b) apply(b.getAttribute('data-loc'));
    });
    var fromHash = function () {
      var h = decodeURIComponent((window.location.hash || '').replace(/^#/, ''));
      if (h && bar.querySelector('button[data-loc="' + h.replace(/"/g, '') + '"]')) apply(h);
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
  });

  // Form liên hệ: kiểm số điện thoại VN; gửi tới endpoint nếu có, không thì báo chế độ mẫu thử
  doc.querySelectorAll('form[data-form-lien-he]').forEach(function (f) {
    var bao = f.querySelector('.form-bao');
    var say = function (msg, cls) { if (bao) { bao.textContent = msg; bao.className = 'form-bao ' + (cls || ''); } };
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = {}; new FormData(f).forEach(function (v, k) { d[k] = String(v).trim(); });
      var tel = (d.dien_thoai || '').replace(/[\s.\-()]/g, '');
      if (!d.ho_ten) { say('Vui lòng nhập họ tên.', 'loi'); return; }
      if (!/^(0|\+84)\d{9}$/.test(tel)) { say('Số điện thoại chưa đúng (10 số, bắt đầu bằng 0 hoặc +84).', 'loi'); return; }
      var url = f.getAttribute('data-endpoint');
      if (!url) { say(f.getAttribute('data-mau-thu') || 'Biểu mẫu đang ở chế độ mẫu thử: chưa kết nối nơi nhận. Vui lòng gọi hotline.', 'loi'); return; }
      say('Đang gửi…');
      // Gửi dạng form (x-www-form-urlencoded) để là "simple request": không có preflight OPTIONS, thứ Google Apps Script không trả lời được.
      fetch(url, { method: 'POST', headers: { 'Accept': 'application/json' }, body: new URLSearchParams(d) })
        .then(function (r) { if (!r.ok) throw new Error(r.status); f.reset(); say(f.getAttribute('data-cam-on') || 'Đã gửi. Cảm ơn bạn.', 'ok'); })
        .catch(function () { say('Chưa gửi được. Vui lòng gọi hotline hoặc thử lại.', 'loi'); });
    });
  });
})();
