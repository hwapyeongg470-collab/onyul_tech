(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // 부드러운 스크롤 (Lenis). lerp가 작을수록 더 미끄러지듯 움직입니다
  // 동작 줄이기를 켠 사람에게는 쓰지 않고, 파일을 못 불러오면 브라우저 기본 스크롤로 움직입니다
  const lenis = window.Lenis && !matchMedia('(prefers-reduced-motion:reduce)').matches ? new Lenis({ lerp: .09, autoRaf: true, anchors: true }) : null;

  // 머리글: 첫 화면을 지나면 바탕색을 켭니다
  new IntersectionObserver(([e]) => $('#top').classList.toggle('solid', !e.isIntersecting), { rootMargin: '-64px 0px 0px' }).observe($('.hero'));
  // 공조 그림: 화면에 들어오면 바람이 4초 동안 흐릅니다
  new IntersectionObserver(([e]) => e.isIntersecting && e.target.classList.add('seen'), { threshold: .5 }).observe($('.b'));

  // 시공사례 가로 이동
  const sec = $('#works'), rail = $('.rail'), cases = $('#cases'), pipe = $('#pipe'), joints = $$('.joint'), valve = $('.valve');
  const wide = matchMedia('(min-width:1001px) and (min-height:620px)'), still = matchMedia('(prefers-reduced-motion:reduce)');
  let pin = false, dist = 0, cur = 0, raf = 0, marks = [], x0 = 0, pw = 1;
  const want = () => Math.min(dist, Math.max(0, scrollY - sec.offsetTop));
  const draw = (head, p) => {
    pipe.style.setProperty('--fill', Math.min(1, Math.max(0, (head - x0) / pw)));
    valve.style.setProperty('--turn', p * 300 + 'deg');
    joints.forEach((j, i) => j.classList.toggle('on', head > marks[i]));
  };
  const paint = x => {
    const p = dist ? x / dist : 0;
    rail.style.transform = `translate3d(${-x}px,0,0)`;
    draw(x + innerWidth * (.42 + .58 * p), p);
  };
  // 휠 한 칸마다 끊기지 않게 목표 위치를 부드럽게 따라갑니다
  const tick = () => {
    const t = want(); cur += (t - cur) * (lenis ? 1 : .14); // Lenis가 이미 부드럽게 만들므로 겹치지 않게 합니다
    if (Math.abs(t - cur) < .4) cur = t;
    paint(cur);
    raf = cur === t ? 0 : requestAnimationFrame(tick);
  };
  const swipe = () => {
    if (pin) return;
    const max = cases.scrollWidth - cases.clientWidth, p = max > 0 ? cases.scrollLeft / max : 0;
    draw(cases.scrollLeft + cases.clientWidth * (.35 + .65 * p), p);
  };
  const setup = () => {
    sec.classList.remove('pin', 'slim'); sec.style.removeProperty('--tx');
    rail.style.transform = ''; pipe.style.removeProperty('--tw');
    pin = !still.matches;
    if (pin) sec.classList.add(wide.matches ? 'pin' : 'slim');
    if (pin && !wide.matches) {
      // 가장 긴 설명이 화면 안에 다 들어오도록 사진 높이를 정합니다. 사진이 너무 작아지면 손으로 넘기는 목록으로 둡니다
      const tx = Math.max(...$$('.case .tx').map(e => e.offsetHeight)) + 20, ph = innerHeight - 80 - tx;
      sec.style.setProperty('--tx', tx + 'px');
      if (ph < Math.max(150, $('.intro .in').offsetHeight + 8)) { pin = false; sec.classList.remove('slim'); }
    }
    if (pin) {
      cases.removeAttribute('tabindex'); cases.scrollLeft = 0;
      dist = rail.offsetWidth - innerWidth;
      sec.style.height = `calc(100svh + ${dist}px)`;
      x0 = pipe.getBoundingClientRect().left; pw = pipe.offsetWidth;
      marks = joints.map(j => j.getBoundingClientRect().left);
      cur = want(); paint(cur);
    } else {
      sec.style.height = ''; cases.tabIndex = 0; dist = 0; x0 = 0;
      pw = $('.end').offsetLeft + $('.end .vw').offsetWidth / 2;
      pipe.style.setProperty('--tw', pw + 'px');
      marks = joints.map(j => j.parentNode.offsetLeft + j.offsetLeft); swipe();
    }
  };
  addEventListener('scroll', () => { if (pin && !raf) raf = requestAnimationFrame(tick); }, { passive: true });
  cases.addEventListener('scroll', swipe, { passive: true });
  let w = innerWidth, h = innerHeight;
  addEventListener('resize', () => { if (innerWidth !== w || Math.abs(innerHeight - h) > 120) { w = innerWidth; h = innerHeight; setup(); } });
  wide.addEventListener('change', setup); still.addEventListener('change', setup);
  document.fonts.ready.then(setup);
  // 손가락으로 옆으로 밀어도 넘어갑니다
  let drag = null;
  const go = (y, now) => lenis ? lenis.scrollTo(y, { immediate: now }) : scrollTo({ top: y, behavior: now ? 'instant' : 'smooth' });
  sec.addEventListener('pointerdown', e => { if (pin && e.pointerType === 'touch' && e.isPrimary) drag = { x: e.clientX, y: scrollY, px: e.clientX, t: e.timeStamp, v: 0 }; });
  sec.addEventListener('pointermove', e => {
    if (!drag || !e.isPrimary || (!drag.on && Math.abs(e.clientX - drag.x) < 8)) return;
    drag.on = true;
    const dt = e.timeStamp - drag.t; if (dt > 0) drag.v = .6 * (drag.px - e.clientX) / dt + .4 * drag.v;
    drag.px = e.clientX; drag.t = e.timeStamp;
    go(drag.y + (drag.x - e.clientX) * 1.2, true);
  });
  sec.addEventListener('pointerup', e => { if (drag && drag.on && e.timeStamp - drag.t < 80) go(scrollY + drag.v * 320); drag = null; });
  sec.addEventListener('pointercancel', () => { drag = null; });
  // 트랙패드로 옆으로 밀어도 같은 방향으로 움직입니다
  sec.addEventListener('wheel', e => {
    if (!pin || e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    if (lenis) { e.stopPropagation(); lenis.scrollTo(lenis.targetScroll + e.deltaX); } else scrollBy({ top: e.deltaX, behavior: 'instant' });
  }, { passive: false });
  // 키보드로 마지막 버튼에 오면 그 장면까지 옮깁니다
  $('.end .btn').addEventListener('focus', e => { if (!pin || !e.target.matches(':focus-visible')) return; const top = sec.offsetTop + dist; lenis ? lenis.scrollTo(top, { immediate: true }) : scrollTo({ top, behavior: 'instant' }); });
  setup();

  // 공사할 층 고르기
  $$('.fl button').forEach(b => b.addEventListener('click', () => {
    $$('.fl button').forEach(o => { const on = o === b; o.setAttribute('aria-pressed', on); $('span', o).textContent = on ? '공사 중' : '운전 중'; });
    $('#fl-st').textContent = `${b.dataset.f} 공사 중, 나머지 4개 층은 운전 중`;
  }));

  // 신청서
  const f = $('#f'), msg = $('#msg');
  const rules = { co: v => v.trim(), nm: v => v.trim(), tl: v => /^\d{9,11}$/.test(v.replace(/\D/g, '')), ag: (v, el) => el.checked };
  const check = id => { const el = $('#' + id), good = !!rules[id](el.value, el); el.setAttribute('aria-invalid', !good); $('#e-' + id).hidden = good; return good; };
  Object.keys(rules).forEach(id => $('#' + id).addEventListener(id === 'ag' ? 'change' : 'input', e => { if (e.target.getAttribute('aria-invalid') === 'true') check(id); }));
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const bad = Object.keys(rules).filter(id => !check(id));
    msg.className = bad.length ? 'bad' : '';
    if (bad.length) { msg.textContent = `확인이 필요한 항목이 ${bad.length}개 있습니다. 표시된 칸을 고쳐 주세요.`; $('#' + bad[0]).focus(); return; }
    const url = f.dataset.endpoint;
    // 접수처 주소(data-endpoint)가 비어 있으면 보내지 않습니다
    if (!url) { msg.textContent = '포트폴리오용 가상 업체라 신청 내용은 전송되지 않습니다. 입력부터 확인까지의 흐름만 보여 드립니다.'; return; }
    const btn = $('.btn', f); btn.disabled = true; msg.textContent = '보내는 중입니다.';
    try {
      const r = await fetch(url, { method: 'POST', body: new URLSearchParams(new FormData(f)) });
      if (!r.ok || (await r.json().catch(() => ({}))).ok === false) throw 0;
      msg.textContent = '신청을 받았습니다. 영업일 하루 안에 담당 엔지니어가 연락드립니다.'; f.reset();
    } catch { msg.className = 'bad'; msg.textContent = '전송되지 않았습니다. 잠시 뒤 다시 눌러 주시거나 02-0123-4567로 전화 주세요.'; }
    btn.disabled = false;
  });
})();
