// ==========================================
// SCHÉMAS 3D INTERACTIFS
// Usage : Scene3D(document.getElementById('schema'), {
//   camera: { position: [x, y, z], target: [x, y, z] },
//   build: ({ THREE, scene, mat, state }) => { ... },   // construit la scène
//   hotspots: [{ id, position: [x, y, z], title, text, photo, caption, focus }],
//   controls: [{ type: 'toggle' | 'range', ... }],      // boutons et curseurs facultatifs
//   update: (time, state) => { ... },                    // animation facultative
// })
// La liste des points reste utilisable même sans WebGL.
// ==========================================
function Scene3D(root, cfg) {
    const stage = root.querySelector('[data-scene-stage]');
    const list = root.querySelector('[data-scene-list]');
    const detail = root.querySelector('[data-scene-detail]');
    const toolbar = root.querySelector('[data-scene-toolbar]');
    const state = {};
    let active = null;
    let api = null;

    // ---------- Liste des points et fiche détail ----------
    list.innerHTML = cfg.hotspots.map((h, i) => `
        <li><button type="button" data-hotspot="${h.id}" class="w-full flex items-center gap-3 text-left px-3 py-2 rounded-lg hover:bg-gray-100 transition">
            <span class="scene-num">${i + 1}</span><span class="font-semibold text-gray-700">${h.title}</span>
        </button></li>`).join('');

    const openPhoto = src => {
        const link = [...document.querySelectorAll('[data-lightbox]')].find(a => a.getAttribute('href') === src);
        if (link) link.click(); else window.open(src, '_blank');
    };

    function select(id, fromScene) {
        const h = cfg.hotspots.find(x => x.id === id);
        if (!h) return;
        active = id;
        root.querySelectorAll('[data-hotspot]').forEach(b => b.classList.toggle('is-active', b.dataset.hotspot === id));
        const n = cfg.hotspots.indexOf(h) + 1;
        detail.innerHTML = `
            <div class="flex items-center gap-3 mb-3"><span class="scene-num">${n}</span><h4 class="text-lg font-bold text-gray-800">${h.title}</h4></div>
            <p class="text-gray-600 leading-relaxed">${h.text}</p>
            ${h.photo ? `<button type="button" data-photo="${h.photo}" class="mt-4 group flex items-center gap-3 text-left w-full bg-gray-50 hover:bg-gray-100 rounded-xl p-2 transition">
                <img src="${h.thumb || h.photo}" alt="" class="w-16 h-16 rounded-lg object-cover flex-shrink-0" loading="lazy">
                <span class="text-sm text-gray-600"><span class="font-semibold text-brand block"><i class="fas fa-camera mr-1"></i>Notre photo</span>${h.caption || ''}</span>
            </button>` : ''}`;
        detail.classList.remove('hidden');
        detail.querySelector('[data-photo]')?.addEventListener('click', e => openPhoto(e.currentTarget.dataset.photo));
        cfg.onSelect?.(id, state);
        if (api && !fromScene) api.focus(h);
    }
    root.addEventListener('click', e => {
        const b = e.target.closest('[data-hotspot]');
        if (b) select(b.dataset.hotspot);
    });

    // ---------- Commandes (boutons, curseurs) ----------
    (cfg.controls || []).forEach(c => {
        if (c.type === 'toggle') {
            state[c.id] = !!c.initial;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'scene-btn';
            btn.setAttribute('aria-pressed', state[c.id]);
            btn.innerHTML = `<i class="fas ${c.icon} mr-2" aria-hidden="true"></i>${c.label}`;
            btn.addEventListener('click', () => {
                state[c.id] = !state[c.id];
                btn.setAttribute('aria-pressed', state[c.id]);
                c.onChange?.(state[c.id], state);
                api?.render();
            });
            toolbar.appendChild(btn);
        }
        if (c.type === 'range') {
            state[c.id] = c.initial;
            const wrap = document.createElement('label');
            wrap.className = 'scene-range';
            wrap.innerHTML = `<span class="font-semibold">${c.label}</span>
                <input type="range" min="${c.min}" max="${c.max}" step="${c.step}" value="${c.initial}">
                <output class="font-bold text-brand">${c.format(c.initial)}</output>`;
            const input = wrap.querySelector('input');
            const out = wrap.querySelector('output');
            input.addEventListener('input', () => {
                state[c.id] = Number(input.value);
                out.textContent = c.format(state[c.id]);
                c.onChange?.(state[c.id], state);
                api?.render();
            });
            (c.where === 'below' ? root.querySelector('[data-scene-below]') : toolbar).appendChild(wrap);
        }
    });

    // ---------- Scène WebGL ----------
    // Three.js n'est téléchargé qu'à l'approche du schéma : la page s'affiche sans l'attendre.
    select(cfg.hotspots[0].id, true);
    // Le schéma est désormais en tête de carnet : on attend aussi la fin du chargement de la page
    // (image d'en-tête, polices) pour que Three.js ne la ralentisse pas.
    const go = () => Scene3D.loadThree().then(startScene, startScene);
    const afterLoad = (fn) => {
        const later = () => setTimeout(() => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 1500 }) : fn()), 200);
        if (document.readyState === 'complete') later(); else window.addEventListener('load', later, { once: true });
    };
    afterLoad(() => {
        if ('IntersectionObserver' in window) {
            const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); go(); } }, { rootMargin: '800px 0px' });
            io.observe(stage);
        } else go();
    });

    function startScene() {
        const webgl = (() => {
            try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); }
            catch (e) { return false; }
        })();
        if (!window.THREE || !webgl) {
            stage.innerHTML = `<div class="absolute inset-0 flex flex-col items-center justify-center text-center p-6 text-gray-500">
                <i class="fas fa-cube text-4xl mb-3"></i><p>La vue 3D n'est pas disponible sur cet appareil.<br>Les explications restent accessibles dans la liste.</p></div>`;
            select(cfg.hotspots[0].id);
            return;
        }

        const T = window.THREE;
        const scene = new T.Scene();
        const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = T.PCFSoftShadowMap;
        renderer.outputEncoding = T.sRGBEncoding;
        stage.prepend(renderer.domElement);

        const camera = new T.PerspectiveCamera(cfg.fov || 40, 1, 0.1, 500);
        camera.position.set(...cfg.camera.position);
        const controls = new T.OrbitControls(camera, renderer.domElement);
        controls.target.set(...cfg.camera.target);
        controls.enableDamping = true;
        controls.dampingFactor = 0.08;
        controls.minDistance = cfg.camera.minDistance || 3;
        controls.maxDistance = (cfg.camera.maxDistance || 60) * 1.6;
        controls.maxPolarAngle = cfg.camera.maxPolar || Math.PI * 0.49;
        const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
        controls.autoRotate = !reduce;
        controls.autoRotateSpeed = 0.6;
        const stopAuto = () => { controls.autoRotate = false; };
        renderer.domElement.addEventListener('pointerdown', stopAuto);
        renderer.domElement.addEventListener('wheel', stopAuto, { passive: true });

        scene.add(new T.HemisphereLight(0xffffff, 0xb9c2d0, 0.75));
        const sun = new T.DirectionalLight(0xffffff, 0.85);
        sun.position.set(12, 20, 10);
        sun.castShadow = true;
        sun.shadow.mapSize.set(1024, 1024);
        const s = cfg.shadowSize || 15;
        Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 80 });
        scene.add(sun);

        const mat = (color, opts = {}) => new T.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.1, ...opts });
        try { cfg.build({ THREE: T, scene, mat, state }); }
        catch (err) {
            console.error(err);
            renderer.domElement.remove();
            stage.insertAdjacentHTML('beforeend', '<div class="absolute inset-0 flex items-center justify-center text-center p-6 text-gray-500"><p>La vue 3D n\'a pas pu se charger. Les explications restent accessibles dans la liste.</p></div>');
            select(cfg.hotspots[0].id);
            return;
        }
        scene.traverse(o => { if (o.isMesh && !o.userData.noShadow) { o.castShadow = true; o.receiveShadow = true; } });

        // Marqueurs numérotés, positionnés sur la scène
        const markers = cfg.hotspots.map((h, i) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'scene-marker';
            b.dataset.hotspot = h.id;
            b.textContent = i + 1;
            b.setAttribute('aria-label', `${i + 1}. ${h.title}`);
            stage.appendChild(b);
            return { h, el: b, v: new T.Vector3(...h.position) };
        });

        // Recentrage doux de la caméra sur un point
        let tween = null;
        const focus = h => {
            stopAuto();
            const to = new T.Vector3(...(h.focusTarget || h.position));
            const offset = camera.position.clone().sub(controls.target);
            const dist = h.focusDistance || Math.min(offset.length(), cfg.camera.focusDistance || 14);
            offset.setLength(dist);
            tween = { t0: performance.now(), fromT: controls.target.clone(), toT: to, fromP: camera.position.clone(), toP: to.clone().add(offset) };
        };
        // Position de départ, reculée sur les écrans étroits (téléphone) pour tout garder dans le cadre
        const homePosition = () => {
            const tgt = new T.Vector3(...cfg.camera.target);
            const off = new T.Vector3(...cfg.camera.position).sub(tgt);
            const aspect = stage.clientWidth / Math.max(stage.clientHeight, 1);
            if (aspect < 1.2) off.multiplyScalar(Math.min(Math.pow(1.2 / aspect, 0.8), 2));
            return tgt.add(off);
        };
        const reset = () => {
            tween = { t0: performance.now(), fromT: controls.target.clone(), toT: new T.Vector3(...cfg.camera.target), fromP: camera.position.clone(), toP: homePosition() };
        };
        const resetBtn = document.createElement('button');
        resetBtn.type = 'button';
        resetBtn.className = 'scene-btn';
        resetBtn.innerHTML = '<i class="fas fa-rotate-left mr-2" aria-hidden="true"></i>Recentrer';
        resetBtn.addEventListener('click', reset);
        toolbar.prepend(resetBtn);

        const resize = () => {
            const w = stage.clientWidth, h = stage.clientHeight;
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
        };
        new ResizeObserver(resize).observe(stage);
        resize();
        camera.position.copy(homePosition());

        let visible = false;
        new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) loop(); }, { threshold: 0.05 }).observe(stage);
        let raf = null;
        const p = new T.Vector3();
        function frame(now) {
            if (tween) {
                const k = Math.min((now - tween.t0) / 900, 1), e = 1 - Math.pow(1 - k, 3);
                controls.target.lerpVectors(tween.fromT, tween.toT, e);
                camera.position.lerpVectors(tween.fromP, tween.toP, e);
                if (k === 1) tween = null;
            }
            controls.update();
            cfg.update?.(now / 1000, state, reduce);
            renderer.render(scene, camera);
            const w = stage.clientWidth, hgt = stage.clientHeight;
            markers.forEach(m => {
                p.copy(m.v).project(camera);
                const hidden = p.z > 1;
                m.el.style.display = hidden ? 'none' : '';
                m.el.style.transform = `translate(${(p.x * 0.5 + 0.5) * w}px, ${(-p.y * 0.5 + 0.5) * hgt}px) translate(-50%, -50%)`;
                m.el.classList.toggle('is-active', m.h.id === active);
            });
        }
        function loop() {
            if (raf) return;
            const tick = now => { raf = null; if (!visible) return; frame(now); raf = requestAnimationFrame(tick); };
            raf = requestAnimationFrame(tick);
        }
        api = { focus, render: () => frame(performance.now()) };
        select(cfg.hotspots[0].id, true);
    }
}

// Chargement unique de Three.js et de ses commandes d'orbite (dans cet ordre)
Scene3D.loadThree = (() => {
    let p = null;
    const add = src => new Promise((ok, ko) => {
        const sc = document.createElement('script');
        sc.src = src; sc.onload = ok; sc.onerror = ko;
        document.head.appendChild(sc);
    });
    return () => p || (p = (window.THREE ? Promise.resolve() : add('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'))
        .then(() => (window.THREE && !THREE.OrbitControls ? add('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js') : null)));
})();
