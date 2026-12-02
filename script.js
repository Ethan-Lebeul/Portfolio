/* ==========================================================
   Portfolio — Ethan Lebeul
   - menu mobile, filtre des réalisations (d'origine)
   - animations : apparition au scroll, timeline, barre de progression,
     texte tapé, inclinaison 3D des cartes, halo qui suit la souris
   - 3D (Three.js, fichier local vendor/three.min.js) :
       · formes flottantes dans le hero
       · constellation interactive des 6 compétences
   Tout est « best effort » : si un module échoue, le reste du site
   continue de fonctionner, et la page reste lisible sans JS ni WebGL.
   ========================================================== */
(function () {
  'use strict';

  window.__portfolioReady = true;

  const root = document.documentElement;
  const reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => reduceMQ.matches;

  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // Couleurs des 6 compétences (identiques aux variables --c1 … --c6 du CSS)
  const COLORS = ['#2b4c7e', '#6b4c9a', '#3d6b5a', '#a0572b', '#8a6d1f', '#9a3f55'];
  const WORDS = ['réaliser', 'optimiser', 'administrer', 'gérer', 'conduire', 'collaborer'];
  const NAMES = ['Réaliser', 'Optimiser', 'Administrer', 'Gérer', 'Conduire', 'Collaborer'];

  function safe(name, fn, critical) {
    try { fn(); }
    catch (err) {
      console.error('[portfolio] module « ' + name + ' » en échec :', err);
      // Un module qui cache du contenu en cas d'échec doit rendre la main
      if (critical) root.classList.add('no-anim');
    }
  }

  /* ---------------------------------------------------------
     Menu mobile
     --------------------------------------------------------- */
  safe('menu', () => {
    const toggle = $('.nav__toggle');
    const links = $('.nav__links');
    if (!toggle || !links) return;
    toggle.addEventListener('click', () => {
      const open = links.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open);
    });
    $$('a', links).forEach(a =>
      a.addEventListener('click', () => {
        links.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      })
    );
  });

  /* ---------------------------------------------------------
     Année du footer
     --------------------------------------------------------- */
  safe('annee', () => {
    const y = document.getElementById('year');
    if (y) y.textContent = new Date().getFullYear();
  });

  /* ---------------------------------------------------------
     Titre du hero : apparition lettre par lettre
     --------------------------------------------------------- */
  safe('titre', () => {
    const h1 = $('.hero h1');
    if (!h1 || reduced()) return;
    const text = h1.textContent.trim();
    let i = 0;
    h1.setAttribute('aria-label', text);
    h1.innerHTML = text.split(' ').map(word =>
      '<span class="w" aria-hidden="true">' +
      Array.from(word).map(ch => '<span class="ch" style="--i:' + (i++) + '">' + ch + '</span>').join('') +
      '</span>'
    ).join(' ');
  });

  /* ---------------------------------------------------------
     « Mes 6 compétences : … » en machine à écrire
     --------------------------------------------------------- */
  safe('typed', () => {
    const el = $('#typed');
    const holder = $('.hero__typed');
    if (!el || !holder || reduced()) return;

    // Les lecteurs d'écran lisent la liste complète, pas l'animation
    const sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = el.textContent;
    el.after(sr);
    el.setAttribute('aria-hidden', 'true');
    el.textContent = '';

    let w = 0, c = 0, deleting = false;
    holder.style.setProperty('--tc', 'var(--c1)');
    function tick() {
      if (reduced()) { el.textContent = WORDS.join(' · '); return; }
      const word = WORDS[w];
      holder.style.setProperty('--tc', 'var(--c' + (w + 1) + ')');
      if (!deleting) {
        c++;
        el.textContent = word.slice(0, c);
        if (c === word.length) { deleting = true; return setTimeout(tick, 1500); }
        return setTimeout(tick, 75);
      }
      c--;
      el.textContent = word.slice(0, c);
      if (c === 0) { deleting = false; w = (w + 1) % WORDS.length; return setTimeout(tick, 320); }
      setTimeout(tick, 38);
    }
    setTimeout(tick, 1300);
  });

  /* ---------------------------------------------------------
     Apparition des éléments au scroll
     --------------------------------------------------------- */
  safe('reveal', () => {
    const SELECTOR = '.section__title, .section__intro, .group-title, .timeline li, .comp-hub, ' +
      '.comp, .star, .filters, .card, .two-col > div, .contact__links';
    const els = $$(SELECTOR);
    const show = el => el.classList.add('is-in');

    if (reduced() || !('IntersectionObserver' in window)) { els.forEach(show); return; }

    const io = new IntersectionObserver(entries => {
      entries
        .filter(e => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top ||
                        a.boundingClientRect.left - b.boundingClientRect.left)
        .forEach((e, i) => {
          e.target.style.setProperty('--d', Math.min(i, 6) * 0.09 + 's');
          show(e.target);
          io.unobserve(e.target);
        });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    els.forEach(el => io.observe(el));
  }, true);

  /* ---------------------------------------------------------
     Scroll : progression, menu actif, timeline, rail des compétences
     --------------------------------------------------------- */
  safe('scroll', () => {
    const progress = $('.progress');
    const runner = $('.runner');
    let runTimer = 0, lastY = -1;
    const nav = $('.nav');
    const timeline = $('.timeline');
    const tlItems = $$('.timeline li');
    const rail = $('.rail');
    const railLinks = $$('.rail a');
    const navLinks = $$('.nav__links a');
    const sections = ['parcours', 'competences', 'realisations', 'bilan', 'contact']
      .map(id => document.getElementById(id)).filter(Boolean);
    const comps = [1, 2, 3, 4, 5, 6].map(n => document.getElementById('c' + n));
    const competences = document.getElementById('competences');
    let ticking = false;

    function update() {
      ticking = false;
      const y = window.scrollY || window.pageYOffset;
      const vh = window.innerHeight;
      const max = document.documentElement.scrollHeight - vh;

      if (progress) progress.style.transform = 'scaleX(' + (max > 0 ? clamp(y / max, 0, 1) : 0) + ')';
      if (runner) {
        runner.style.transform = 'translateX(' + ((max > 0 ? clamp(y / max, 0, 1) : 0) * (window.innerWidth - 26)).toFixed(1) + 'px)';
        if (y !== lastY) {
          runner.classList.add('is-running');
          clearTimeout(runTimer);
          runTimer = setTimeout(() => runner.classList.remove('is-running'), 160);
        }
        lastY = y;
      }
      if (nav) nav.classList.toggle('is-scrolled', y > 8);

      // Lien actif dans le menu
      let activeId = null;
      sections.forEach(s => { if (s.getBoundingClientRect().top <= 120) activeId = s.id; });
      // Tout en bas de page, la dernière section (Contact) est trop courte pour atteindre le haut
      if (max > 0 && y >= max - 4 && sections.length) activeId = sections[sections.length - 1].id;
      navLinks.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + activeId));

      // Timeline : la ligne se remplit, les points s'allument
      if (timeline) {
        if (reduced()) {
          timeline.style.setProperty('--p', 1);
          tlItems.forEach(li => li.classList.add('is-passed'));
        } else {
          const r = timeline.getBoundingClientRect();
          timeline.style.setProperty('--p', clamp((vh * 0.62 - r.top) / r.height, 0, 1).toFixed(3));
          tlItems.forEach(li => li.classList.toggle('is-passed', li.getBoundingClientRect().top < vh * 0.62));
        }
      }

      // Rail latéral des compétences
      if (rail && competences) {
        const cr = competences.getBoundingClientRect();
        rail.classList.toggle('is-visible', cr.top < vh * 0.4 && cr.bottom > vh * 0.4);
        let current = -1;
        comps.forEach((c, i) => { if (c && c.getBoundingClientRect().top <= vh * 0.4) current = i; });
        railLinks.forEach((a, i) => a.classList.toggle('is-active', i === current));
        // Le dino prend la couleur de la compétence en cours de lecture
        if (runner) runner.style.color = (current >= 0 && rail.classList.contains('is-visible')) ? COLORS[current] : '';
      }
    }
    function request() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }

    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    window.addEventListener('load', request);
    update();
  });

  /* ---------------------------------------------------------
     Inclinaison 3D (photo, cartes) + halo qui suit la souris
     --------------------------------------------------------- */
  safe('tilt', () => {
    $$('[data-tilt], .card').forEach(el => {
      const max = parseFloat(el.getAttribute('data-tilt')) || 6;
      el.addEventListener('pointerenter', e => {
        if (e.pointerType === 'touch' || reduced()) return;
        el.classList.add('is-tilting');
      });
      el.addEventListener('pointermove', e => {
        if (e.pointerType === 'touch' || reduced()) return;
        const r = el.getBoundingClientRect();
        const px = clamp((e.clientX - r.left) / r.width, 0, 1);
        const py = clamp((e.clientY - r.top) / r.height, 0, 1);
        el.style.transform = 'perspective(900px) rotateX(' + ((0.5 - py) * max * 2).toFixed(2) +
          'deg) rotateY(' + ((px - 0.5) * max * 2).toFixed(2) + 'deg)';
      });
      el.addEventListener('pointerleave', () => {
        el.classList.remove('is-tilting');
        el.style.transform = '';
      });
    });

    // Halo lumineux sur les cartes et les blocs STAR
    document.addEventListener('pointermove', e => {
      const t = e.target.closest && e.target.closest('.card, .star');
      if (!t) return;
      const r = t.getBoundingClientRect();
      t.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      t.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
  });

  /* ---------------------------------------------------------
     Filtre des réalisations (avec animation)
     --------------------------------------------------------- */
  safe('filtres', () => {
    const filters = $$('.filter');
    const cards = $$('.card');
    cards.forEach(card => card.addEventListener('animationend', () => card.classList.remove('is-pop')));

    filters.forEach(btn =>
      btn.addEventListener('click', () => {
        filters.forEach(f => f.classList.remove('is-active'));
        btn.classList.add('is-active');
        const tag = btn.dataset.filter;
        let k = 0;
        cards.forEach(card => {
          const show = tag === 'all' || card.dataset.tags.split(' ').includes(tag);
          card.classList.toggle('is-hidden', !show);
          if (!show) return;
          card.classList.add('is-in'); // une carte jamais vue doit apparaître quand même
          if (reduced()) return;
          card.classList.remove('is-pop');
          void card.offsetWidth; // relance l'animation
          card.style.setProperty('--k', k++);
          card.classList.add('is-pop');
        });
      })
    );
  });

  /* ---------------------------------------------------------
     Un clic vers une compétence fait « pulser » son bloc
     --------------------------------------------------------- */
  function flash(el, delay) {
    if (!el || reduced()) return;
    setTimeout(() => {
      el.classList.remove('is-flash');
      void el.offsetWidth;
      el.classList.add('is-flash');
      el.addEventListener('animationend', () => el.classList.remove('is-flash'), { once: true });
    }, delay);
  }
  function goToComp(index) {
    const target = document.getElementById('c' + (index + 1));
    if (!target) return;
    target.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
    try { history.replaceState(null, '', '#c' + (index + 1)); } catch (e) { /* file:// */ }
    flash(target, 550);
  }
  safe('flash', () => {
    document.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('a[href^="#c"]');
      if (!a) return;
      const id = a.getAttribute('href').slice(1);
      if (/^c[1-6]$/.test(id)) flash(document.getElementById(id), 550);
    });
  });

  /* ---------------------------------------------------------
     Clins d'œil « explorateur » : notes à débloquer, dino à apprivoiser
     (textes et dessins originaux)
     --------------------------------------------------------- */
  const HEX_ICON = '<svg class="hud__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">' +
    '<polygon points="12,2 21,7 21,17 12,22 3,17 3,7"/>' +
    '<polygon points="12,8 16,10.3 16,13.7 12,16 8,13.7 8,10.3" fill="currentColor" stroke="none" opacity=".85"/></svg>';

  function hudToast(small, strong, pips) {
    const hud = $('.hud');
    if (!hud) return;
    while (hud.children.length >= 3) hud.firstChild.remove();
    const el = document.createElement('div');
    el.className = 'hud__toast';
    el.innerHTML = HEX_ICON + '<div><small></small><strong></strong>' +
      (pips ? '<div class="hud__pips">' + [0, 1, 2, 3, 4, 5].map(i => '<i' + (i < pips ? ' class="on"' : '') + '></i>').join('') + '</div>' : '') +
      '</div>';
    el.querySelector('small').textContent = small;
    el.querySelector('strong').textContent = strong;
    hud.appendChild(el);
    setTimeout(() => el.remove(), 4900);
  }

  // Une note est débloquée quand on lit réellement la compétence (pas quand on la survole en scrollant vite)
  safe('notes', () => {
    if (!('IntersectionObserver' in window)) return;
    const unlocked = new Set();
    const timers = new Map();
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      const i = Number(e.target.id.slice(1)) - 1;
      if (e.isIntersecting) {
        if (unlocked.has(i) || timers.has(i)) return;
        timers.set(i, setTimeout(() => {
          timers.delete(i);
          unlocked.add(i);
          hudToast("Note d'explorateur " + unlocked.size + '/6', NAMES[i], unlocked.size);
          if (unlocked.size === 6) setTimeout(() => hudToast("Carnet d'explorateur", 'Complet : 6/6 notes', 6), 1700);
        }, 900));
      } else if (timers.has(i)) {
        clearTimeout(timers.get(i));
        timers.delete(i);
      }
    }), { rootMargin: '-30% 0px -30% 0px', threshold: 0 });
    [1, 2, 3, 4, 5, 6].forEach(n => { const el = document.getElementById('c' + n); if (el) io.observe(el); });
  });

  safe('creature', () => {
    const c = $('.creature');
    if (!c) return;
    let clicks = 0;
    c.addEventListener('click', () => {
      clicks++;
      c.classList.add('is-tamed');
      if (!reduced()) { c.classList.remove('is-wobble'); void c.offsetWidth; c.classList.add('is-wobble'); }
      if (clicks === 1) hudToast('Apprivoisement terminé', 'Raptor · niveau 150', 0);
      else hudToast('Fidélité 100 %', 'Bon dino !', 0);
    });
  });

  /* =========================================================
     Scènes 3D (Three.js)
     ========================================================= */
  safe('3d', () => {
    if (typeof THREE === 'undefined') { root.classList.add('no-webgl'); return; }

    const scenes = [];

    // Enregistre une scène : elle ne tourne que lorsqu'elle est visible
    function register(host, scene) {
      scene.visible = !('IntersectionObserver' in window);
      scene.dirty = true;
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(entries => {
          scene.visible = entries[0].isIntersecting;
          if (scene.visible) scene.dirty = true;
        }, { rootMargin: '80px' }).observe(host);
      }
      const resize = () => {
        const r = host.getBoundingClientRect();
        scene.resize(Math.max(1, Math.round(r.width)), Math.max(1, Math.round(r.height)));
        scene.dirty = true;
      };
      if ('ResizeObserver' in window) new ResizeObserver(resize).observe(host);
      else { window.addEventListener('resize', resize); resize(); }
      scenes.push(scene);
    }

    /* ---------- Hero : formes flottantes ---------- */
    safe('3d-hero', () => {
      const host = $('.hero');
      const canvas = $('.hero__canvas');
      if (!host || !canvas) return;

      let renderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
      } catch (e) { canvas.style.display = 'none'; throw e; }
      renderer.setClearColor(0x000000, 0);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
      camera.position.set(0, 0, 14);

      scene.add(new THREE.AmbientLight(0xffffff, 0.85));
      const key = new THREE.DirectionalLight(0xffffff, 0.95); key.position.set(4, 6, 5); scene.add(key);
      const fill = new THREE.DirectionalLight(0xbcd2ff, 0.4); fill.position.set(-5, -3, 3); scene.add(fill);

      // x / y : position en fraction de la demi-largeur / demi-hauteur visible
      const defs = [
        { geo: () => new THREE.IcosahedronGeometry(1, 0),            c: 0, x: 0.80,  y: 0.50,  par: 0.55, rx: 0.25, ry: 0.35, edges: true },
        { geo: () => new THREE.TorusKnotGeometry(0.55, 0.18, 120, 16), c: 1, x: 0.93,  y: -0.62, par: 0.80, rx: 0.30, ry: 0.20, smooth: true },
        { geo: () => new THREE.OctahedronGeometry(0.8, 0),           c: 2, x: 0.56,  y: -0.80, par: 0.35, rx: 0.40, ry: 0.30, edges: true },
        { geo: () => new THREE.DodecahedronGeometry(0.7, 0),         c: 3, x: -0.86, y: 0.52,  par: 0.90, rx: 0.20, ry: 0.40, edges: true, wide: true },
        { geo: () => new THREE.TorusGeometry(0.62, 0.2, 16, 48),     c: 4, x: -0.08, y: 0.72,  par: 0.45, rx: 0.50, ry: 0.20, smooth: true, wide: true },
        { geo: () => new THREE.TetrahedronGeometry(0.75, 0),         c: 5, x: 0.30,  y: -0.74, par: 0.65, rx: 0.30, ry: 0.45, edges: true, wide: true }
      ];

      const shapes = defs.map((d, i) => {
        const geo = d.geo();
        const color = new THREE.Color(COLORS[d.c]);
        const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
          color, roughness: 0.38, metalness: 0.1, flatShading: !d.smooth, transparent: true, opacity: 0.9
        }));
        if (d.edges) {
          mesh.add(new THREE.LineSegments(
            new THREE.EdgesGeometry(geo),
            new THREE.LineBasicMaterial({ color: color.clone().multiplyScalar(0.55), transparent: true, opacity: 0.55 })
          ));
        }
        mesh.rotation.set(i * 0.7, i * 1.1, 0);
        scene.add(mesh);
        return { d, mesh, base: new THREE.Vector3(), phase: i * 1.3, speed: 0.55 + (i % 3) * 0.12 };
      });

      // Poussière de fond
      const N = 90;
      const pos = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 26;
        pos[i * 3 + 1] = (Math.random() - 0.5) * 14;
        pos[i * 3 + 2] = (Math.random() - 0.5) * 8 - 2;
      }
      const dustGeo = new THREE.BufferGeometry();
      dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
        color: 0x2b4c7e, size: 0.055, transparent: true, opacity: 0.35
      }));
      scene.add(dust);

      const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
      window.addEventListener('pointermove', e => {
        mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
        mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
        sceneObj.dirty = true;
      }, { passive: true });

      function resize(w, h) {
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        const visH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
        const visW = visH * camera.aspect;
        const small = w < 720;
        shapes.forEach(s => {
          s.base.set(s.d.x * visW / 2, s.d.y * visH / 2, 0);
          s.mesh.scale.setScalar(small ? 0.55 : (w > 1400 ? 1.15 : 1));
          s.mesh.visible = !(small && s.d.wide);
        });
      }

      const sceneObj = {
        resize,
        render(t, dt, still) {
          mouse.x += (mouse.tx - mouse.x) * (still ? 1 : 0.06);
          mouse.y += (mouse.ty - mouse.y) * (still ? 1 : 0.06);
          const sy = clamp(window.scrollY || 0, 0, 1000);
          shapes.forEach(s => {
            s.mesh.position.set(
              s.base.x + mouse.x * s.d.par * 0.6,
              s.base.y + Math.sin(t * s.speed + s.phase) * 0.22 + sy * 0.0045 * (0.4 + s.d.par) - mouse.y * s.d.par * 0.25,
              s.base.z
            );
            s.mesh.rotation.x += dt * s.d.rx;
            s.mesh.rotation.y += dt * s.d.ry;
          });
          camera.position.x = mouse.x * 0.35;
          camera.position.y = -mouse.y * 0.25;
          camera.lookAt(0, 0, 0);
          dust.rotation.y = t * 0.02 + mouse.x * 0.05;
          renderer.render(scene, camera);
        }
      };
      register(host, sceneObj);
    });

    /* ---------- Constellation des 6 compétences ---------- */
    safe('3d-stage', () => {
      const host = $('.stage__view');
      const canvas = $('.stage__canvas');
      if (!host || !canvas) return;

      let renderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
      } catch (e) { root.classList.add('no-webgl'); throw e; }
      renderer.setClearColor(0x000000, 0);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
      scene.add(new THREE.AmbientLight(0xffffff, 0.85));
      const key = new THREE.DirectionalLight(0xffffff, 0.9); key.position.set(3, 5, 4); scene.add(key);
      const fill = new THREE.DirectionalLight(0xbcd2ff, 0.35); fill.position.set(-4, -2, 2); scene.add(fill);

      const rig = new THREE.Group();
      rig.rotation.set(0.28, 0.6, 0);
      scene.add(rig);

      // Octaèdre posé sur une face : deux triangles superposés
      //  - bas  : compétences communes (c1, c2, c3)
      //  - haut : compétences du parcours C (c4, c5, c6)
      const E = 2.3;
      const R = E / Math.sqrt(3);
      const H = (E * Math.sqrt(2 / 3)) / 2;
      const P = [];
      for (let k = 0; k < 3; k++) { const a = (30 + 120 * k) * Math.PI / 180; P.push(new THREE.Vector3(R * Math.cos(a), -H, R * Math.sin(a))); }
      for (let k = 0; k < 3; k++) { const a = (90 + 120 * k) * Math.PI / 180; P.push(new THREE.Vector3(R * Math.cos(a), H, R * Math.sin(a))); }

      // Faces translucides des deux groupes
      [[0, 1, 2, 0x2b4c7e], [3, 4, 5, 0xa0572b]].forEach(([a, b, c, col]) => {
        const g = new THREE.BufferGeometry().setFromPoints([P[a], P[b], P[c]]);
        rig.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({
          color: col, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false
        })));
      });

      // Halo doux (sprite)
      const haloCanvas = document.createElement('canvas');
      haloCanvas.width = haloCanvas.height = 128;
      const hctx = haloCanvas.getContext('2d');
      const grad = hctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.35, 'rgba(255,255,255,.45)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      hctx.fillStyle = grad; hctx.fillRect(0, 0, 128, 128);
      const haloTex = new THREE.CanvasTexture(haloCanvas);

      const nodes = P.map((p, i) => {
        const col = new THREE.Color(COLORS[i]);
        const mesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.2, 32, 24),
          new THREE.MeshStandardMaterial({ color: col, roughness: 0.28, metalness: 0.15 })
        );
        mesh.position.copy(p);
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({
          map: haloTex, color: col, transparent: true, opacity: 0.35, depthWrite: false
        }));
        halo.position.copy(p);
        halo.scale.setScalar(1.1);
        const hit = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
        hit.position.copy(p);
        hit.userData.i = i;
        rig.add(halo, mesh, hit);
        return { mesh, halo, hit, col, p, k: 1 };
      });

      // Arêtes (entre les noeuds) et rayons (du centre vers les noeuds)
      const yAxis = new THREE.Vector3(0, 1, 0);
      const baseColor = new THREE.Color(0xaeb3bb);
      function tube(a, b, radius, opacity) {
        const m = new THREE.Mesh(
          new THREE.CylinderGeometry(radius, radius, a.distanceTo(b), 6, 1, true),
          new THREE.MeshBasicMaterial({ color: baseColor.clone(), transparent: true, opacity })
        );
        m.position.copy(a).add(b).multiplyScalar(0.5);
        m.quaternion.setFromUnitVectors(yAxis, b.clone().sub(a).normalize());
        rig.add(m);
        return m;
      }
      const links = [];
      for (let i = 0; i < 6; i++) {
        for (let j = i + 1; j < 6; j++) {
          if (Math.abs(P[i].distanceTo(P[j]) - E) < 0.05) links.push({ i, j, base: 0.55, mesh: tube(P[i], P[j], 0.012, 0.55) });
        }
        links.push({ i, j: -1, base: 0.28, mesh: tube(new THREE.Vector3(), P[i], 0.007, 0.28) });
      }

      // Coeur central
      const core = new THREE.Group();
      core.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 24), new THREE.MeshStandardMaterial({ color: 0x1c1f24, roughness: 0.3 })));
      core.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), new THREE.MeshBasicMaterial({
        color: 0x1c1f24, wireframe: true, transparent: true, opacity: 0.3
      })));
      rig.add(core);

      // Anneaux hexagonaux lumineux autour de la figure
      const tekRings = [[1.95, 0.55, 0.16], [2.2, 0.3, -0.1]].map(([r, op], k) => {
        const g = new THREE.Group();
        g.rotation.x = Math.PI / 2;
        const m = new THREE.Mesh(
          new THREE.RingGeometry(r, r + 0.03, 6),
          new THREE.MeshBasicMaterial({ color: 0x19a9bd, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false })
        );
        m.rotation.z = k * Math.PI / 6;
        g.add(m);
        rig.add(g);
        return { mesh: m, speed: k === 0 ? 0.16 : -0.1 };
      });

      // Poussière autour de la figure
      const N = 70;
      const pos = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) {
        const a = Math.random() * Math.PI * 2, r = 2.4 + Math.random() * 1.4;
        pos[i * 3] = Math.cos(a) * r;
        pos[i * 3 + 1] = (Math.random() - 0.5) * 3.4;
        pos[i * 3 + 2] = Math.sin(a) * r;
      }
      const dustGeo = new THREE.BufferGeometry();
      dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      rig.add(new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0x2b4c7e, size: 0.04, transparent: true, opacity: 0.35 })));

      // ----- Étiquettes HTML (de vrais liens, donc accessibles au clavier) -----
      const labels = $$('.stage__label', host);
      let hoverLabel = -1;
      labels.forEach((el, i) => {
        el.addEventListener('mouseenter', () => { hoverLabel = i; sceneObj.dirty = true; });
        el.addEventListener('mouseleave', () => { hoverLabel = -1; sceneObj.dirty = true; });
        el.addEventListener('focus', () => { hoverLabel = i; sceneObj.dirty = true; });
        el.addEventListener('blur', () => { hoverLabel = -1; sceneObj.dirty = true; });
      });

      // ----- Interaction : glisser pour tourner, survol, clic -----
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2(9, 9);
      let pointerIn = false, dragging = false, moved = 0, lastX = 0, lastY = 0, vy = 0, hover = -1;

      canvas.addEventListener('pointerdown', e => {
        dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY; vy = 0;
        try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignoré */ }
        canvas.classList.add('is-grabbing');
      });
      canvas.addEventListener('pointermove', e => {
        const r = canvas.getBoundingClientRect();
        pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        pointerIn = true;
        if (dragging) {
          const dx = e.clientX - lastX, dy = e.clientY - lastY;
          moved += Math.abs(dx) + Math.abs(dy);
          rig.rotation.y += dx * 0.01;
          rig.rotation.x = clamp(rig.rotation.x + dy * 0.008, -0.9, 0.9);
          vy = dx * 0.01;
          lastX = e.clientX; lastY = e.clientY;
        }
        sceneObj.dirty = true;
      });
      const endDrag = () => { dragging = false; canvas.classList.remove('is-grabbing'); sceneObj.dirty = true; };
      canvas.addEventListener('pointerup', () => {
        const wasClick = dragging && moved < 6;
        endDrag();
        if (wasClick && hover >= 0) goToComp(hover);
      });
      canvas.addEventListener('pointercancel', endDrag);
      canvas.addEventListener('pointerleave', () => {
        pointerIn = false; pointer.set(9, 9); hover = -1;
        canvas.classList.remove('is-pointing');
        sceneObj.dirty = true;
      });

      // ----- Rendu -----
      let W = 1, H_ = 1, camZ = 5.5;
      const tmp = new THREE.Vector3();
      const targetColor = new THREE.Color();

      function resize(w, h) {
        W = w; H_ = h;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camZ = 5.9 / Math.min(1, camera.aspect / 1.15);
        camera.position.set(0, 0, camZ);
        camera.updateProjectionMatrix();
      }

      const sceneObj = {
        resize,
        render(t, dt, still) {
          // Rotation automatique + inertie
          if (!still && !dragging) {
            rig.rotation.y += vy;
            vy *= 0.93;
          }
          const active = dragging ? -1 : (hover >= 0 ? hover : hoverLabel);
          if (!still && !dragging && active < 0) rig.rotation.y += dt * 0.22 * (1 - Math.min(1, Math.abs(vy) * 60));
          core.rotation.y += dt * 0.8;
          core.rotation.x += dt * 0.35;
          tekRings.forEach(t => { t.mesh.rotation.z += dt * t.speed; });

          // Survol des noeuds (rayon depuis le pointeur)
          if (pointerIn && !dragging) {
            raycaster.setFromCamera(pointer, camera);
            const hits = raycaster.intersectObjects(nodes.map(n => n.hit), false);
            hover = hits.length ? hits[0].object.userData.i : -1;
            canvas.classList.toggle('is-pointing', hover >= 0);
          }

          // Noeuds : gonflent au survol
          const ease = still ? 1 : Math.min(1, dt * 10);
          nodes.forEach((n, i) => {
            const target = i === active ? 1.45 : 1;
            n.k += (target - n.k) * ease;
            n.mesh.scale.setScalar(n.k);
            n.halo.scale.setScalar(1.1 * n.k * (i === active ? 1.25 : 1));
            n.halo.material.opacity = i === active ? 0.6 : 0.35;
          });

          // Liens : prennent la couleur du noeud actif
          links.forEach(l => {
            const on = active >= 0 && (l.i === active || l.j === active);
            targetColor.copy(on ? nodes[active].col : baseColor);
            const m = l.mesh.material;
            m.color.lerp(targetColor, still ? 1 : Math.min(1, dt * 12));
            m.opacity += ((on ? 0.95 : l.base) - m.opacity) * ease;
          });

          // Étiquettes HTML placées sur la projection 2D des noeuds
          rig.updateMatrixWorld(true);
          camera.updateMatrixWorld(true);
          const sizes = labels.map(el => [el.offsetWidth, el.offsetHeight]); // lectures groupées avant les écritures
          nodes.forEach((n, i) => {
            const el = labels[i];
            if (!el) return;
            tmp.copy(n.p).applyMatrix4(rig.matrixWorld);
            const dist = camera.position.distanceTo(tmp);
            tmp.project(camera);
            const x = (tmp.x * 0.5 + 0.5) * W;
            const y = (-tmp.y * 0.5 + 0.5) * H_;
            const depth = clamp((dist - (camZ - 1.7)) / 3.4, 0, 1); // 0 = devant, 1 = derrière
            const [lw, lh] = sizes[i];
            // Le triangle du haut a ses étiquettes au-dessus, celui du bas en dessous.
            // Si l'étiquette sortirait du cadre, elle passe de l'autre côté du noeud.
            let top = i >= 3 ? y - lh - 20 : y + 20;
            if (top + lh > H_ - 4) top = y - lh - 20;
            if (top < 4) top = y + 20;
            top = clamp(top, 4, Math.max(4, H_ - lh - 4));
            const left = clamp(x - lw / 2, 4, Math.max(4, W - lw - 4));
            el.style.transform = 'translate(' + left.toFixed(1) + 'px,' + top.toFixed(1) + 'px) scale(' + (1.05 - depth * 0.2).toFixed(3) + ')';
            el.style.opacity = i === active ? 1 : (1 - depth * 0.5).toFixed(2);
            el.style.zIndex = i === active ? 20 : Math.round((1 - depth) * 10);
            el.classList.toggle('is-hot', i === active);
          });

          renderer.render(scene, camera);
        }
      };
      register(host, sceneObj);
    });

    // Boucle unique pour toutes les scènes
    let last = performance.now();
    function frame(now) {
      requestAnimationFrame(frame);
      if (document.hidden) { last = now; return; }
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const still = reduced();
      scenes.forEach(s => {
        if (!s.visible || (still && !s.dirty)) return;
        s.render(still ? 0 : now / 1000, still ? 0 : dt, still);
        s.dirty = false;
      });
    }
    requestAnimationFrame(frame);
  });
})();
