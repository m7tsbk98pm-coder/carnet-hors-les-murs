// ==========================================
// LE GRAND JEU : LE RÉSEAU DES TRANSITIONS
// Une télécabine parcourt une maquette 3D de la région grenobloise.
// À chaque station : un mini-jeu (js/jeu-defis.js), puis quelques questions de js/questions.js
// (les mêmes que le quizz texte). La station s'allume avec au moins la moitié des points.
// ==========================================
(function jeu() {
    const root = document.getElementById('jeu');
    if (!root) return;
    const $ = sel => root.querySelector(sel);
    const stage = $('[data-stage]');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const QUESTIONS = window.QUIZ_QUESTIONS || (typeof QUIZ_QUESTIONS !== 'undefined' ? QUIZ_QUESTIONS : []);
    // Les mini-jeux de chaque station (js/jeu-defis.js), suivis de quelques questions tirées au sort
    const DEFIS = window.JEU_DEFIS || (typeof JEU_DEFIS !== 'undefined' ? JEU_DEFIS : {});
    const QUESTIONS_PAR_STATION = { conclusion: 2, default: 4 };

    // ---------- Les stations ----------
    const STATIONS = [
        { id: 'chamrousse', nom: 'Chamrousse', lieu: 'Station du Recoin, massif de Belledonne', icon: 'fa-mountain', couleur: 0x2563eb, css: '#2563eb', pos: [15, 8.5], page: 'chamrousse.html' },
        { id: 'fds', nom: 'Fête de la Science', lieu: 'Parvis des sciences, Maison Minatec', icon: 'fa-flask', couleur: 0xe11d48, css: '#e11d48', pos: [-8, 2.5], page: 'fete-de-la-science.html' },
        { id: 'mastergrid', nom: 'MasterGrid', lieu: 'Usine haute tension, Grenoble', icon: 'fa-bolt', couleur: 0xea580c, css: '#ea580c', pos: [7.5, -5], page: 'mastergrid.html' },
        { id: 'conclusion', nom: 'Le sommet du bilan', lieu: 'Voyage au cœur des transitions', icon: 'fa-mountain-sun', couleur: 0x6d28d9, css: '#6d28d9', pos: [-3, -11], page: 'conclusion.html' },
    ];
    const HUB = { id: 'hub', nom: 'Gare de départ', pos: [1, 4] };
    const SORTIES = STATIONS.filter(s => s.id !== 'conclusion').map(s => s.id);
    STATIONS.forEach(s => {
        s.questions = QUESTIONS.filter(q => q.sortie === s.id);
        s.nq = Math.min(QUESTIONS_PAR_STATION[s.id] ?? QUESTIONS_PAR_STATION.default, s.questions.length);
        // Points en jeu : 1 par épreuve du défi (1 par carte pour le tri du bilan) et 1 par question
        s.maxPoints = (DEFIS[s.id]?.steps || []).reduce((n, st) => n + (st.type === 'match' ? st.rounds.reduce((k, r) => k + r.cards.length, 0) : 1), 0) + s.nq;
    });

    const MODES = [{ id: 'all', label: 'Le parcours complet' }, ...STATIONS.map(s => ({ id: s.id, label: s.nom }))];
    const requested = new URLSearchParams(location.search).get('station') || new URLSearchParams(location.search).get('carnet');
    let mode = MODES.some(m => m.id === requested) ? requested : 'all';

    // ---------- État de la partie ----------
    const ENERGY_COST = 8;
    let game = null;
    const newGame = () => ({
        energy: 100, score: 0, max: 0, fresh: [],
        at: 'hub', busy: false,
        stations: Object.fromEntries(STATIONS.map(s => [s.id, { done: false, lit: false, correct: 0, total: 0 }])),
    });

    // ---------- Petits outils ----------
    const shuffle = arr => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const stationById = id => STATIONS.find(s => s.id === id);
    const inPlay = () => mode === 'all' ? STATIONS : STATIONS.filter(s => s.id === mode);
    const bilanLocked = () => mode === 'all' && SORTIES.some(id => !game.stations[id].done);
    const hint = text => { const h = $('[data-hint]'); h.textContent = text || ''; h.hidden = !text; };

    // ---------- Meilleurs parcours (gardés sur l'appareil, rien n'est envoyé) ----------
    const RECORDS_KEY = 'carnet-jeu-records';
    const loadRecords = () => { try { return JSON.parse(localStorage.getItem(RECORDS_KEY)) || []; } catch (e) { return []; } };
    const modeLabel = id => MODES.find(m => m.id === id)?.label || id;
    function saveRecord(rec) {
        const all = loadRecords();
        const ratio = r => r.points / r.total;
        const best = Math.max(0, ...all.filter(r => r.mode === rec.mode).map(ratio));
        all.push(rec);
        all.sort((a, b) => ratio(b) - ratio(a) || b.energy - a.energy || b.total - a.total);
        try { localStorage.setItem(RECORDS_KEY, JSON.stringify(all.slice(0, 20))); } catch (e) {}
        return ratio(rec) > best && rec.points > 0;
    }

    // ==========================================
    // SONS COURTS (coupés par défaut, synthétisés : aucun fichier à charger)
    // ==========================================
    const SOUND_KEY = 'carnet-jeu-son';
    let soundOn = false;
    try { soundOn = localStorage.getItem(SOUND_KEY) === 'on'; } catch (e) {}
    let audio = null;
    function tone(freq, at, dur, type = 'sine', vol = 0.12, slide = 0) {
        const t = audio.currentTime + at;
        const o = audio.createOscillator(), g = audio.createGain();
        o.type = type;
        o.frequency.setValueAtTime(freq, t);
        if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g).connect(audio.destination);
        o.start(t);
        o.stop(t + dur + 0.05);
    }
    const SONS = {
        good: () => { tone(660, 0, 0.12, 'triangle'); tone(990, 0.09, 0.18, 'triangle'); },
        bad: () => tone(200, 0, 0.28, 'sawtooth', 0.05, 0.6),
        tap: () => tone(520, 0, 0.08, 'triangle', 0.08),
        light: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.3, 'triangle', 0.1)),
        badge: () => { tone(880, 0, 0.12, 'sine', 0.1); tone(1320, 0.1, 0.35, 'sine', 0.1); },
        end: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, i === 4 ? 0.6 : 0.22, 'triangle', 0.1)),
    };
    function sfx(name) {
        if (!soundOn) return;
        try {
            audio = audio || new (window.AudioContext || window.webkitAudioContext)();
            if (audio.state === 'suspended') audio.resume();
            SONS[name]?.();
        } catch (e) {}
    }
    const soundBtn = $('[data-sound]');
    function renderSound() {
        soundBtn.setAttribute('aria-pressed', soundOn);
        soundBtn.querySelector('i').className = `fas ${soundOn ? 'fa-volume-high' : 'fa-volume-xmark'}`;
        soundBtn.querySelector('span').textContent = soundOn ? 'Son activé' : 'Son coupé';
    }
    soundBtn.addEventListener('click', () => {
        soundOn = !soundOn;
        try { localStorage.setItem(SOUND_KEY, soundOn ? 'on' : 'off'); } catch (e) {}
        renderSound();
        sfx('tap');
    });
    renderSound();

    // Annonces pour les lecteurs d'écran (ce que l'on ne voit que sur la maquette ou par une couleur)
    const srBox = $('[data-sr]');
    const announce = text => { srBox.textContent = ''; setTimeout(() => { srBox.textContent = text; }, 60); };

    // ==========================================
    // BADGES (gardés sur l'appareil, rien n'est envoyé)
    // ==========================================
    const BADGES_KEY = 'carnet-jeu-badges';
    const BADGES = [
        { id: 'chamrousse', nom: 'Quatre saisons', icon: 'fa-snowflake', desc: 'Station Chamrousse allumée' },
        { id: 'fds', nom: 'Du sable à la puce', icon: 'fa-microchip', desc: 'Station Fête de la Science allumée' },
        { id: 'mastergrid', nom: 'Le poste blindé', icon: 'fa-bolt', desc: 'Station MasterGrid allumée' },
        { id: 'conclusion', nom: 'Le grand réseau', icon: 'fa-diagram-project', desc: 'Sommet du bilan allumé' },
        { id: 'reseau', nom: 'Réseau complet', icon: 'fa-network-wired', desc: 'Les quatre stations allumées en un seul parcours' },
        { id: 'econome', nom: 'Télécabine économe', icon: 'fa-leaf', desc: 'Parcours complet terminé avec au moins 80 d\'énergie' },
    ];
    const loadBadges = () => { try { return JSON.parse(localStorage.getItem(BADGES_KEY)) || {}; } catch (e) { return {}; } };
    // Niveau : « argent » = station allumée, « or » = tous les points de la station
    function earnBadge(id, level = 'or') {
        const all = loadBadges();
        const rank = { argent: 1, or: 2 };
        if ((rank[all[id]] || 0) >= rank[level]) return false;
        all[id] = level;
        try { localStorage.setItem(BADGES_KEY, JSON.stringify(all)); } catch (e) {}
        return true;
    }
    const badgeById = id => BADGES.find(b => b.id === id);
    const levelLabel = l => l === 'or' ? 'or' : 'argent';
    function renderBadges(box, fresh = []) {
        const got = loadBadges();
        box.querySelector('ul').innerHTML = BADGES.map(b => {
            const l = got[b.id];
            const state = l ? `badge ${levelLabel(l)} obtenu` : 'pas encore obtenu';
            return `<li class="jeu-badge ${l ? 'is-' + l : 'is-off'} ${fresh.includes(b.id) ? 'is-new' : ''}" title="${b.desc}">
                <span class="jeu-badge-icon" aria-hidden="true"><i class="fas ${l ? b.icon : 'fa-lock'}"></i></span>
                <span class="jeu-badge-name">${b.nom}</span>
                <span class="sr-only">: ${b.desc}, ${state}${fresh.includes(b.id) ? ', nouveau' : ''}</span></li>`;
        }).join('');
        const n = BADGES.filter(b => got[b.id]).length;
        box.querySelector('[data-badges-count]').textContent = `${n} / ${BADGES.length}`;
        box.hidden = false;
    }

    // ==========================================
    // ÉCRAN D'ACCUEIL
    // ==========================================
    function renderModes() {
        $('[data-modes]').innerHTML = MODES.map(m => {
            const n = m.id === 'all' ? STATIONS.reduce((k, s) => k + s.maxPoints, 0) : stationById(m.id).maxPoints;
            return `<button type="button" role="radio" aria-checked="${m.id === mode}" data-mode="${m.id}" class="jeu-mode">${m.label} <span>(${n} pts)</span></button>`;
        }).join('');
        const mine = loadRecords().filter(r => r.mode === mode);
        const best = $('[data-best]');
        best.hidden = !mine.length;
        if (Object.keys(loadBadges()).length) renderBadges($('[data-start-badges]'));
        if (mine.length) best.querySelector('span').textContent = `Votre meilleur score sur « ${modeLabel(mode)} » : ${mine[0].points} / ${mine[0].total}, énergie ${mine[0].energy}`;
    }
    $('[data-modes]').addEventListener('click', e => {
        const b = e.target.closest('[data-mode]');
        if (!b) return;
        mode = b.dataset.mode;
        renderModes();
    });
    renderModes();

    // ==========================================
    // LA MAQUETTE 3D
    // ==========================================
    const webgl = (() => {
        try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); }
        catch (e) { return false; }
    })();
    if (!window.THREE || !webgl) {
        $('[data-start] .jeu-card').innerHTML = `
            <p class="jeu-kicker"><i class="fas fa-cube mr-2" aria-hidden="true"></i>Le Grand Jeu</p>
            <h1 class="jeu-title">La 3D n'est pas disponible</h1>
            <p class="jeu-lead">Cet appareil ou ce navigateur ne peut pas afficher la maquette 3D. Les mêmes questions vous attendent dans la version texte.</p>
            <a class="jeu-btn jeu-btn-primary" href="quizz.html${mode !== 'all' ? '?carnet=' + mode : ''}">Ouvrir la version texte <i class="fas fa-arrow-right ml-2" aria-hidden="true"></i></a>`;
        return;
    }

    const T = THREE;
    const small = () => innerWidth < 640;
    const R = 26; // rayon de la maquette

    // Relief : vallée au centre, Belledonne à l'est, Vercors à l'ouest, Chartreuse au nord
    const smooth = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
    function height(x, z) {
        const r = Math.hypot(x, z);
        const edge = 1 - smooth(R - 5, R - 0.5, r);
        let h = 0;
        h += 9.5 * Math.exp(-((x - 18.5) ** 2) / 34) * (0.75 + 0.25 * Math.sin(z * 0.45 + 1)) * smooth(-24, -6, z) ; // Belledonne
        h += 2.2 * Math.exp(-((x - 21) ** 2 + (z - 2) ** 2) / 10); // sommets
        h += 6 * smooth(-10.5, -14, x) * (0.9 + 0.1 * Math.sin(z * 0.6)); // Vercors, en plateau
        h += 7 * Math.exp(-((z + 19) ** 2) / 22) * Math.exp(-((x - 2) ** 2) / 110); // Chartreuse
        h += 4.2 * Math.exp(-((x + 3) ** 2 + (z + 11) ** 2) / 9); // colline du bilan
        const relief = Math.min(h / 3, 1);
        h += (0.35 + 0.6 * relief) * (Math.sin(x * 0.9) * Math.cos(z * 0.7) * 0.5 + Math.sin(x * 0.31 + z * 0.53) * 0.6) * (0.25 + relief);
        return Math.max(h, 0) * edge;
    }
    const ground = (x, z) => height(x, z);

    const scene = new T.Scene();
    const renderer = new T.WebGLRenderer({ antialias: !small(), alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, small() ? 1.5 : 2));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.shadowMap.enabled = !small();
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    stage.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-hidden', 'true');

    const camera = new T.PerspectiveCamera(40, 1, 0.5, 400);
    const controls = new T.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 8;
    controls.maxDistance = 160;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.enablePan = false;

    const hemi = new T.HemisphereLight(0xffffff, 0x9aa7b8, 0.8);
    scene.add(hemi);
    const sun = new T.DirectionalLight(0xfff4e0, 0.9);
    sun.position.set(20, 32, 14);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 100 });
    scene.add(sun);

    const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.05, flatShading: true, ...o });
    const add = (parent, geo, material, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, material); m.position.set(x, y, z); parent.add(m); return m; };

    // --- Terrain en facettes, couleur selon l'altitude ---
    (function terrain() {
        const geo = new T.RingGeometry(0.001, R, small() ? 72 : 110, small() ? 26 : 40);
        geo.rotateX(-Math.PI / 2);
        const g = geo.toNonIndexed();
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
        const colors = new Float32Array(p.count * 3);
        const c = new T.Color();
        const pal = { val: new T.Color(0x8fbf5a), foret: new T.Color(0x3f7f44), roche: new T.Color(0x8a8578), neige: new T.Color(0xf4f7fb) };
        Object.values(pal).forEach(col => col.convertSRGBToLinear());
        for (let i = 0; i < p.count; i += 3) {
            const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
            const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3;
            if (y > 7.8) c.copy(pal.neige);
            else if (y > 5.6) c.copy(pal.roche);
            else if (y > 1.4) c.copy(pal.foret).lerp(pal.roche, (y - 1.4) / 6);
            else c.copy(pal.val).lerp(pal.foret, y / 1.6);
            if (x < -10.5 && y > 4.6 && y < 7.4) c.lerp(new T.Color(0xc9c0a8).convertSRGBToLinear(), 0.35); // falaises calcaires du Vercors
            for (let k = 0; k < 3; k++) c.toArray(colors, (i + k) * 3);
        }
        g.setAttribute('color', new T.BufferAttribute(colors, 3));
        g.computeVertexNormals();
        const mesh = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 }));
        mesh.receiveShadow = true;
        scene.add(mesh);

        // Socle de la maquette
        const base = add(scene, new T.CylinderGeometry(R, R + 0.8, 3.2, 96, 1, true), mat(0x7a5c43, { side: T.DoubleSide, flatShading: false }), 0, -1.6, 0);
        base.userData.noShadow = true;
        add(scene, new T.CircleGeometry(R + 0.8, 96).rotateX(Math.PI / 2), mat(0x5b4331), 0, -3.2, 0);
        add(scene, new T.TorusGeometry(R + 0.4, 0.18, 8, 120).rotateX(Math.PI / 2), mat(0x4b5563, { metalness: 0.4 }), 0, -0.05, 0);
    })();

    // --- L'Isère et le Drac, en ruban ---
    function river(points, width) {
        const curve = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)));
        const pts = curve.getPoints(90);
        const pos = [];
        for (let i = 0; i < pts.length - 1; i++) {
            const a = pts[i], b = pts[i + 1];
            const d = new T.Vector3().subVectors(b, a).normalize();
            const n = new T.Vector3(-d.z, 0, d.x).multiplyScalar(width / 2);
            const q = [a.clone().add(n), a.clone().sub(n), b.clone().add(n), b.clone().sub(n)];
            q.forEach(v => { v.y = ground(v.x, v.z) + 0.08; });
            pos.push(...q[0].toArray(), ...q[1].toArray(), ...q[2].toArray(), ...q[1].toArray(), ...q[3].toArray(), ...q[2].toArray());
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        g.computeVertexNormals();
        const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: new T.Color(0x3b8fd0).convertSRGBToLinear(), roughness: 0.25, metalness: 0.1, side: T.DoubleSide }));
        m.userData.noShadow = true;
        m.receiveShadow = true;
        scene.add(m);
    }
    river([[24, -9], [16, -6], [9, -1], [3, 0], [-3, -3], [-9, -5], [-16, -2], [-25, 3]], 1.1); // Isère
    river([[-2, 25], [-3, 16], [-4, 8], [-4.5, 1], [-5, -4]], 0.8); // Drac

    // --- Forêts (sapins en instances) et ville ---
    (function decor() {
        let seed = 7;
        const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        const near = (x, z, d) => [...STATIONS, HUB].some(s => Math.hypot(s.pos[0] - x, s.pos[1] - z) < d);
        const n = small() ? 160 : 320;
        const cone = new T.ConeGeometry(0.42, 1.3, 6);
        cone.translate(0, 0.65, 0);
        const trees = new T.InstancedMesh(cone, mat(new T.Color(0x2f6b3f).convertSRGBToLinear()), n);
        const m4 = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3();
        let k = 0, tries = 0;
        while (k < n && tries++ < 6000) {
            const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * (R - 2);
            const x = Math.cos(a) * r, z = Math.sin(a) * r;
            const y = ground(x, z);
            if (y < 1.2 || y > 6.8 || near(x, z, 3.2)) continue;
            const s = 0.7 + rnd() * 0.7;
            m4.compose(new T.Vector3(x, y - 0.05, z), q, sc.set(s, s, s));
            trees.setMatrixAt(k++, m4);
        }
        trees.count = k;
        trees.castShadow = true;
        scene.add(trees);

        // Ville : petits immeubles dans la vallée
        const box = new T.BoxGeometry(1, 1, 1);
        box.translate(0, 0.5, 0);
        const city = new T.InstancedMesh(box, mat(0xe8e2d6, { flatShading: false }), 90);
        const cityColor = [0xe8e2d6, 0xd6d3cb, 0xf1ece4, 0xc9c4ba];
        k = 0; tries = 0;
        while (k < 90 && tries++ < 3000) {
            const x = -9 + rnd() * 15, z = -6 + rnd() * 14;
            if (ground(x, z) > 0.6 || near(x, z, 3.7)) continue;
            const w = 0.6 + rnd() * 0.7, hh = 0.5 + rnd() * (Math.hypot(x, z) < 5 ? 2.2 : 1);
            m4.compose(new T.Vector3(x, ground(x, z), z), q.setFromAxisAngle(new T.Vector3(0, 1, 0), rnd() * 0.6), sc.set(w, hh, w));
            city.setMatrixAt(k, m4);
            city.setColorAt(k, new T.Color(cityColor[k % 4]));
            k++;
        }
        city.count = k;
        city.castShadow = city.receiveShadow = true;
        scene.add(city);
    })();

    // --- Les stations ---
    const stationObjs = {};
    function buildStation(s) {
        const [x, z] = s.pos;
        const g = new T.Group();
        g.position.set(x, ground(x, z), z);
        scene.add(g);
        add(g, new T.CylinderGeometry(2.3, 2.5, 0.5, 28), mat(0xd9dde3, { flatShading: false }), 0, 0.05, 0);
        const ring = add(g, new T.TorusGeometry(2.4, 0.09, 8, 48).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: 0x9ca3af }), 0, 0.32, 0);
        ring.userData.noShadow = true;
        // Pylône d'arrivée du câble
        add(g, new T.CylinderGeometry(0.09, 0.14, 3, 8), mat(0x4b5563, { metalness: 0.5 }), 0, 1.8, 0);
        add(g, new T.BoxGeometry(0.9, 0.12, 0.2), mat(0x4b5563, { metalness: 0.5 }), 0, 3.25, 0);
        const anchor = new T.Vector3(x, g.position.y + 3.3, z);

        const deco = new T.Group();
        deco.position.set(0, 0.3, 0);
        g.add(deco);
        const glow = []; // matériaux qui s'illuminent quand la station s'allume
        const lightMat = (c) => { const m = mat(c, { emissive: 0x000000 }); glow.push(m); return m; };
        const C = s.couleur;
        if (s.id === 'chamrousse') {
            add(deco, new T.BoxGeometry(1.6, 1, 1.2), mat(0x8b5a3c), -0.9, 0.5, 0.4);
            const roof = add(deco, new T.ConeGeometry(1.35, 0.8, 4), mat(0xf4f7fb), -0.9, 1.4, 0.4);
            roof.rotation.y = Math.PI / 4;
            add(deco, new T.BoxGeometry(0.4, 0.35, 0.05), lightMat(0xfde68a), -0.9, 0.55, 1.02);
            [[1, -0.6], [1.4, 0.7], [0.5, -1.4]].forEach(([a, b], i) => {
                add(deco, new T.ConeGeometry(0.45, 1.4 - i * 0.2, 6), mat(0x2f6b3f), a, 0.7, b);
                add(deco, new T.ConeGeometry(0.3, 0.4, 6), mat(0xf4f7fb), a, 1.3 - i * 0.1, b);
            });
            add(deco, new T.SphereGeometry(0.28, 12, 10), lightMat(C), 0.2, 2.1, 0.2);
        }
        if (s.id === 'fds') {
            const glass = mat(0x93c5fd, { transparent: true, opacity: 0.75, metalness: 0.3, roughness: 0.2, flatShading: false });
            add(deco, new T.BoxGeometry(1.3, 2.2, 1.1), glass, -0.9, 1.1, 0.2);
            add(deco, new T.BoxGeometry(1.4, 0.12, 1.2), mat(0xf8fafc), -0.9, 2.25, 0.2);
            add(deco, new T.SphereGeometry(0.62, 16, 12), lightMat(C), 1, 0.62, 0.4);
            add(deco, new T.CylinderGeometry(0.18, 0.2, 0.8, 12), mat(0xe5e7eb, { transparent: true, opacity: 0.85 }), 1, 1.5, 0.4);
            const atom = new T.Group(); atom.position.set(1, 2.4, 0.4); deco.add(atom);
            add(atom, new T.SphereGeometry(0.14, 12, 10), lightMat(C));
            [0, 1, 2].forEach(i => { const o = add(atom, new T.TorusGeometry(0.42, 0.025, 6, 40), mat(0x64748b)); o.rotation.set(i, i * 1.1, 0); });
            s.spin = atom;
        }
        if (s.id === 'mastergrid') {
            add(deco, new T.BoxGeometry(2.2, 1, 1.4), mat(0xcbd5e1), -0.5, 0.5, 0.3);
            for (let i = 0; i < 3; i++) {
                const t = add(deco, new T.CylinderGeometry(0.42, 0.42, 1.4, 3, 1), mat(0x94a3b8), -1.25 + i * 0.73, 1.15, 0.3);
                t.rotation.x = -Math.PI / 2;
            }
            add(deco, new T.BoxGeometry(0.5, 0.4, 0.05), lightMat(0xfde68a), -0.5, 0.45, 1.02);
            // Pylône haute tension
            const py = new T.Group(); py.position.set(1.3, 0, -0.6); deco.add(py);
            add(py, new T.CylinderGeometry(0.06, 0.32, 2.6, 4), mat(0x64748b, { metalness: 0.6 }), 0, 1.3, 0);
            add(py, new T.BoxGeometry(1.3, 0.08, 0.08), mat(0x64748b, { metalness: 0.6 }), 0, 2.2, 0);
            [-0.55, 0, 0.55].forEach(a => add(py, new T.CylinderGeometry(0.05, 0.05, 0.28, 8), lightMat(C), a, 2.05, 0));
        }
        if (s.id === 'conclusion') {
            add(deco, new T.CylinderGeometry(0.5, 0.8, 1.2, 6), mat(0x9ca3af), 0.8, 0.6, 0.3);
            const ico = add(deco, new T.IcosahedronGeometry(0.75, 0), lightMat(C), 0.8, 2.1, 0.3);
            s.spin = ico;
            ['climat', 'biodiversite', 'ressources', 'juste'].forEach((_, i) => {
                const a = i * Math.PI / 2 + 0.4;
                add(deco, new T.SphereGeometry(0.2, 10, 8), lightMat([0x0ea5e9, 0x10b981, 0xf59e0b, 0xf43f5e][i]), 0.8 + Math.cos(a) * 1.3, 0.35, 0.3 + Math.sin(a) * 1.3);
            });
        }
        const light = new T.PointLight(C, 0, 9, 2);
        light.position.set(0, 3, 0);
        g.add(light);
        // Point d'où partent les étincelles (haut du pylône de MasterGrid)
        const spark = s.id === 'mastergrid' ? new T.Vector3(x + 1.3, g.position.y + 2.5, z - 0.6) : anchor;
        stationObjs[s.id] = { group: g, ring, glow, light, anchor, spark };
    }
    STATIONS.forEach(buildStation);

    // Gare de départ
    (function hub() {
        const [x, z] = HUB.pos;
        const g = new T.Group();
        g.position.set(x, ground(x, z), z);
        scene.add(g);
        add(g, new T.CylinderGeometry(1.6, 1.8, 0.4, 24), mat(0xd9dde3, { flatShading: false }), 0, 0.05, 0);
        add(g, new T.BoxGeometry(1.8, 0.9, 1), mat(0x3730a3), 0, 0.7, 0.5);
        add(g, new T.BoxGeometry(2, 0.12, 1.2), mat(0xf8fafc), 0, 1.2, 0.5);
        add(g, new T.CylinderGeometry(0.1, 0.16, 3.4, 8), mat(0x4b5563, { metalness: 0.5 }), 0, 1.9, -0.5);
        add(g, new T.BoxGeometry(1, 0.14, 0.24), mat(0x4b5563, { metalness: 0.5 }), 0, 3.55, -0.5);
        HUB.anchor = new T.Vector3(x, g.position.y + 3.6, z - 0.5);
    })();

    // --- Les câbles, de la gare vers chaque station ---
    const cables = {};
    STATIONS.forEach(s => {
        const a = HUB.anchor, b = stationObjs[s.id].anchor;
        let top = Math.max(a.y, b.y);
        for (let i = 1; i < 20; i++) {
            const t = i / 20;
            top = Math.max(top, ground(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t) + 2.2);
        }
        const mid = new T.Vector3((a.x + b.x) / 2, 0, (a.z + b.z) / 2);
        mid.y = Math.max((top + 1.2 - 0.25 * a.y - 0.25 * b.y) / 0.5, (a.y + b.y) / 2 + 1);
        const curve = new T.QuadraticBezierCurve3(a.clone(), mid, b.clone());
        const tube = new T.Mesh(new T.TubeGeometry(curve, 64, 0.06, 6, false), new T.MeshStandardMaterial({ color: 0x374151, emissive: 0x000000, roughness: 0.5, metalness: 0.4 }));
        tube.userData.noShadow = true;
        scene.add(tube);
        cables[s.id] = { curve, tube, length: curve.getLength() };
    });

    // --- La télécabine ---
    const cabin = new T.Group();
    (function buildCabin() {
        add(cabin, new T.CylinderGeometry(0.04, 0.04, 0.9, 6), mat(0x374151, { metalness: 0.6 }), 0, -0.45, 0);
        add(cabin, new T.CylinderGeometry(0.16, 0.16, 0.12, 12).rotateZ(Math.PI / 2), mat(0x374151, { metalness: 0.6 }), 0, 0, 0);
        const body = new T.Group(); body.position.y = -1.3; cabin.add(body);
        add(body, new T.BoxGeometry(1.1, 0.9, 0.9), mat(0x3730a3, { flatShading: false, roughness: 0.4 }));
        add(body, new T.BoxGeometry(1.14, 0.32, 0.94), mat(0xe0f2fe, { emissive: 0x93c5fd, emissiveIntensity: 0.35, flatShading: false }), 0, 0.12, 0);
        add(body, new T.BoxGeometry(1.2, 0.08, 1), mat(0xf59e0b, { flatShading: false }), 0, 0.5, 0);
        cabin.position.copy(HUB.anchor);
        scene.add(cabin);
    })();

    scene.traverse(o => { if (o.isMesh && !o.userData.noShadow) { o.castShadow = true; o.receiveShadow = true; } });

    // Étoiles et lumières pour le mode nuit du site
    const stars = (() => {
        const pts = [];
        for (let i = 0, n = small() ? 220 : 500; i < n; i++) {
            const a = Math.random() * Math.PI * 2, e = Math.random() * 0.45 + 0.08, r = 150;
            pts.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r);
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
        const p = new T.Points(g, new T.PointsMaterial({ color: 0xffffff, size: 0.9, sizeAttenuation: true, transparent: true, opacity: 0.85 }));
        scene.add(p);
        return p;
    })();
    const applyTheme = () => {
        const nuit = document.documentElement.classList.contains('nuit');
        stars.visible = nuit;
        hemi.intensity = nuit ? 0.38 : 0.8;
        hemi.color.set(nuit ? 0x9fb3ff : 0xffffff);
        sun.intensity = nuit ? 0.35 : 0.9;
        sun.color.set(nuit ? 0xb8c6ff : 0xfff4e0);
        Object.values(stationObjs).forEach(o => { o.light.distance = nuit ? 14 : 9; });
        render();
    };
    new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    // ---------- Étiquettes des stations (boutons, donc utilisables au clavier) ----------
    const markers = STATIONS.map(s => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'jeu-marker';
        b.dataset.station = s.id;
        b.style.setProperty('--c', s.css);
        stage.appendChild(b);
        return { s, el: b, v: stationObjs[s.id].anchor.clone().add(new T.Vector3(0, 1.1, 0)) };
    });
    function renderMarkers() {
        markers.forEach(({ s, el }) => {
            const st = game ? game.stations[s.id] : null;
            const visible = !game || inPlay().includes(s);
            el.hidden = !visible;
            const locked = game && s.id === 'conclusion' && bilanLocked();
            const state = !st ? '' : st.lit ? 'lit' : st.done ? 'redo' : locked ? 'locked' : '';
            el.dataset.state = state;
            const icon = state === 'lit' ? 'fa-lightbulb' : state === 'redo' ? 'fa-rotate-right' : state === 'locked' ? 'fa-lock' : s.icon;
            const etat = state === 'lit' ? 'allumée' : state === 'redo' ? 'à revoir' : state === 'locked' ? 'verrouillée' : 'éteinte';
            el.innerHTML = `<i class="fas ${icon}" aria-hidden="true"></i><span>${s.nom}</span>`;
            el.setAttribute('aria-label', `${s.nom}, station ${etat}${state === 'locked' ? ' : visitez d\'abord les trois sorties' : ''}`);
            el.disabled = !game || game.busy;
        });
    }
    renderMarkers();
    stage.addEventListener('click', e => {
        const b = e.target.closest('[data-station]');
        if (b) goTo(b.dataset.station);
    });

    // ---------- Caméra ----------
    const HOME = { pos: new T.Vector3(0, 40, 47), target: new T.Vector3(0, 0, 1.5) };
    const homePos = () => {
        const off = HOME.pos.clone().sub(HOME.target);
        const aspect = stage.clientWidth / Math.max(stage.clientHeight, 1);
        // Écran en hauteur (téléphone) : vue plus plongeante, cadrée sur les stations plutôt que sur toute la maquette
        if (aspect < 0.9) return homeTarget().add(new T.Vector3(0, 62, 44).multiplyScalar(Math.min(0.9 / aspect, 1.9)));
        if (aspect < 1.3) off.multiplyScalar(Math.min(1.3 / aspect, 2.6));
        return HOME.target.clone().add(off);
    };
    const homeTarget = () => stage.clientWidth / Math.max(stage.clientHeight, 1) < 0.9 ? new T.Vector3(3.5, 0, 0) : HOME.target.clone();
    let tween = null;
    const flyTo = (toTarget, toPos, dur = 1400) => {
        tween = { t0: performance.now(), dur: reduce ? 1 : dur, fromT: controls.target.clone(), toT: toTarget.clone(), fromP: camera.position.clone(), toP: toPos.clone() };
        wake();
    };
    const flyHome = () => flyTo(homeTarget(), homePos());
    const flyToStation = id => {
        const o = stationObjs[id];
        const target = o.group.position.clone().add(new T.Vector3(0, 1.4, 0));
        const dir = camera.position.clone().sub(controls.target).setY(0);
        if (dir.lengthSq() < 0.01) dir.set(0, 0, 1);
        dir.normalize().multiplyScalar(small() ? 17 : 15).setY(small() ? 13 : 10);
        flyTo(target, target.clone().add(dir));
    };
    $('[data-recenter]').addEventListener('click', () => { if (!follow) flyHome(); });

    // Le panneau de questions masque une partie de la vue : on décale le cadrage
    let panelOpen = false;
    function frame() {
        const w = stage.clientWidth, h = stage.clientHeight;
        root.classList.toggle('jeu-panel-open', panelOpen);
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        if (panelOpen && w >= 900) camera.setViewOffset(w, h, w * 0.2, 0, w, h);
        else if (panelOpen) camera.setViewOffset(w, h, 0, h * 0.26, w, h);
        else camera.clearViewOffset();
        camera.updateProjectionMatrix();
        render();
    }
    new ResizeObserver(frame).observe(stage);

    // ---------- Trajet de la télécabine ----------
    // Toujours en passant par la gare : station → gare → station
    let follow = null;
    function travel(from, to) {
        const legs = [];
        if (from !== 'hub') legs.push({ cable: cables[from], back: true });
        if (to !== 'hub') legs.push({ cable: cables[to], back: false });
        const speed = 10;
        let start = performance.now();
        return new Promise(resolve => {
            let i = 0;
            const step = now => {
                const leg = legs[i];
                if (!leg) { follow = null; resolve(); return; }
                const dur = reduce ? 1 : Math.max(900, leg.cable.length / speed * 1000);
                let t = Math.min((now - start) / dur, 1);
                const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
                const u = leg.back ? 1 - e : e;
                const p = leg.cable.curve.getPoint(u);
                cabin.position.copy(p);
                const tan = leg.cable.curve.getTangent(u).multiplyScalar(leg.back ? -1 : 1);
                cabin.rotation.y = Math.atan2(tan.x, tan.z);
                if (t >= 1) { i++; start = now; }
                follow = { step };
            };
            follow = { step };
            wake();
        });
    }

    async function goTo(id) {
        if (!game || game.busy) return;
        const s = stationById(id);
        if (!inPlay().includes(s)) return;
        if (game.stations[id].lit) {
            hint(`${s.nom} : station déjà allumée, choisissez-en une autre.`);
            return;
        }
        if (id === 'conclusion' && bilanLocked()) {
            hint('Le sommet du bilan s\'ouvre quand les trois sorties ont été visitées.');
            return;
        }
        game.busy = true;
        renderMarkers();
        hint(`En route vers ${s.nom}…`);
        if (game.at !== id) await travel(game.at, id);
        game.at = id;
        hint('');
        flyToStation(id);
        openStation(s);
    }

    // ==========================================
    // À LA STATION : LE DÉFI, PUIS QUELQUES QUESTIONS
    // ==========================================
    const DEFI_COST = 5;
    const panel = $('[data-panel]');
    const body = $('[data-panel-body]');
    let run = null;

    // Une « unité » = une étape du défi (une manche pour le tri du bilan) ou une question : un trait de progression chacune
    const unitsOf = defi => (defi?.steps || []).reduce((n, st) => n + (st.type === 'match' ? st.rounds.length : 1), 0);

    function openStation(s) {
        const st = game.stations[s.id];
        const defi = DEFIS[s.id] || null;
        run = { s, defi, step: 0, list: shuffle(s.questions).slice(0, s.nq), i: 0, u: 0, results: [], points: 0, max: 0 };
        // Une station refaite remplace son ancien résultat dans le score
        game.score -= st.correct;
        game.max -= st.total;
        st.correct = 0;
        st.total = 0;
        panel.style.setProperty('--c', s.css);
        $('[data-panel-icon]').innerHTML = `<i class="fas ${s.icon}"></i>`;
        $('[data-panel-kicker]').textContent = s.lieu;
        $('[data-panel-title]').textContent = s.nom;
        $('[data-dots]').innerHTML = Array.from({ length: unitsOf(defi) + run.list.length }, () => '<li></li>').join('');
        panel.hidden = false;
        panelOpen = true;
        frame();
        if (defi) showDefiIntro(); else showQuestion();
    }

    const markDots = () => $('[data-dots]').querySelectorAll('li').forEach((li, k) => {
        li.className = k < run.u ? (run.results[k] ? 'ok' : 'ko') : k === run.u ? 'now' : '';
    });
    const focusTitle = () => { body.scrollTop = 0; markDots(); body.querySelector('.jeu-q-text, h3')?.focus({ preventScroll: true }); };
    const scrollToFeedback = fb => {
        // On fait défiler le panneau seul (pas la page) pour montrer l'explication
        const over = fb.offsetTop + fb.offsetHeight - (body.scrollTop + body.clientHeight);
        if (over > 0) body.scrollTo({ top: body.scrollTop + over + 16, behavior: reduce ? 'auto' : 'smooth' });
    };
    const shake = () => { root.classList.remove('jeu-shake'); void root.offsetWidth; root.classList.add('jeu-shake'); };
    const spend = cost => { game.energy = Math.max(0, game.energy - cost); updateHud(); shake(); };
    const gain = (n = 1) => { run.points += n; game.score += n; };
    const count = (n = 1) => { run.max += n; game.max += n; };
    const confettiAt = el => { const r = el.getBoundingClientRect(); window.wowConfetti?.(r.left + r.width / 2, r.top + r.height / 2, 30); };
    const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

    // Encadré de réponse commun : titre, explication, bouton suivant
    function feedback(ok, title, text, nextLabel, action = 'next') {
        const fb = body.querySelector('[data-feedback]');
        fb.className = `jeu-feedback ${ok ? 'is-good' : 'is-bad'}`;
        fb.innerHTML = `<p class="jeu-feedback-title"><i class="fas ${ok ? 'fa-check-circle' : 'fa-times-circle'}" aria-hidden="true"></i>${title}</p>
            <p class="jeu-feedback-text"></p>
            <button type="button" class="jeu-btn jeu-btn-primary jeu-btn-block" data-${action}>${nextLabel} <i class="fas fa-arrow-right ml-2" aria-hidden="true"></i></button>`;
        fb.querySelector('.jeu-feedback-text').textContent = text;
        fb.querySelector(`[data-${action}]`).focus({ preventScroll: true });
        scrollToFeedback(fb);
    }

    // ---------- Le défi ----------
    function showDefiIntro() {
        const d = run.defi;
        body.innerHTML = `
            <div class="jeu-defi-intro">
                <p class="jeu-defi-kicker"><i class="fas fa-puzzle-piece" aria-hidden="true"></i> Le défi de la station</p>
                <h3 tabindex="-1">${esc(d.titre)}</h3>
                <p>${esc(d.intro)}</p>
                <p class="jeu-defi-plan"><i class="fas fa-list-ol" aria-hidden="true"></i> ${unitsOf(d)} épreuve${unitsOf(d) > 1 ? 's' : ''}, puis ${run.list.length} question${run.list.length > 1 ? 's' : ''}. Chaque réussite fait apparaître un élément sur la maquette.</p>
                <button type="button" class="jeu-btn jeu-btn-primary jeu-btn-block" data-step>Relever le défi <i class="fas fa-arrow-right ml-2" aria-hidden="true"></i></button>
            </div>`;
        focusTitle();
    }

    function showStep() {
        const st = run.defi.steps[run.step];
        if (!st) return showRetenir();
        const head = `<p class="jeu-q-meta"><span>Défi · ${esc(run.defi.titre)}</span><span>Épreuve ${run.u + 1} / ${unitsOf(run.defi)}</span></p>`;
        if (st.type === 'choice') {
            body.innerHTML = `${head}<h3 class="jeu-q-text" tabindex="-1"></h3>
                <div class="jeu-options" role="group" aria-label="Choix">${shuffle(st.options.map((_, i) => i)).map(i => `<button type="button" class="jeu-option" data-choice="${i}"></button>`).join('')}</div>
                <div class="jeu-feedback" data-feedback aria-live="polite"></div>`;
            body.querySelectorAll('[data-choice]').forEach(b => { b.textContent = st.options[+b.dataset.choice]; });
        }
        if (st.type === 'order') {
            run.order = { next: 0, errors: 0 };
            body.innerHTML = `${head}<h3 class="jeu-q-text" tabindex="-1"></h3>
                <p class="jeu-defi-help">Touchez les étapes dans l'ordre, de la première à la dernière.</p>
                <ol class="jeu-order-slots" data-slots>${st.items.map((_, i) => `<li><span>${i + 1}</span><em></em></li>`).join('')}</ol>
                <div class="jeu-options" role="group" aria-label="Étapes à remettre dans l'ordre">${shuffle(st.items.map((_, i) => i)).map(i => `<button type="button" class="jeu-option" data-order="${i}"></button>`).join('')}</div>
                <div class="jeu-feedback" data-feedback aria-live="polite"></div>`;
            body.querySelectorAll('[data-order]').forEach(b => { b.textContent = st.items[+b.dataset.order]; });
        }
        if (st.type === 'multi') {
            body.innerHTML = `${head}<h3 class="jeu-q-text" tabindex="-1"></h3>
                <div class="jeu-options" role="group" aria-label="Plusieurs réponses possibles">${shuffle(st.options.map((_, i) => i)).map(i => `<button type="button" class="jeu-option jeu-check" aria-pressed="false" data-multi="${i}"></button>`).join('')}</div>
                <button type="button" class="jeu-btn jeu-btn-primary jeu-btn-block mb-3" data-validate>Valider ma sélection</button>
                <div class="jeu-feedback" data-feedback aria-live="polite"></div>`;
            body.querySelectorAll('[data-multi]').forEach(b => { b.textContent = st.options[+b.dataset.multi]; });
        }
        if (st.type === 'match') return showRound();
        body.querySelector('.jeu-q-text').textContent = st.q;
        focusTitle();
    }

    function stepDone(ok, text, prop) {
        run.results[run.u] = ok;
        if (ok && prop) addProp(run.s.id, prop);
        run.u++;
        markDots();
        updateHud();
        const last = run.step === run.defi.steps.length - 1;
        sfx(ok ? 'good' : 'bad');
        if (ok && prop) announce(`Un nouvel élément apparaît près de la station ${run.s.nom}.`);
        feedback(ok, ok ? 'Bien joué !' : `Pas tout à fait… (−${DEFI_COST} d'énergie)`, text, last ? 'Terminer le défi' : 'Épreuve suivante', 'nextstep');
    }

    function onChoice(btn) {
        const st = run.defi.steps[run.step];
        const i = +btn.dataset.choice, ok = i === st.ok;
        body.querySelectorAll('[data-choice]').forEach(b => { b.disabled = true; if (+b.dataset.choice === st.ok) b.classList.add('is-good'); });
        count();
        if (ok) { gain(); confettiAt(btn); } else { btn.classList.add('is-bad'); spend(DEFI_COST); }
        stepDone(ok, st.expl, st.prop);
    }

    function onOrder(btn) {
        const st = run.defi.steps[run.step], o = run.order;
        const i = +btn.dataset.order;
        if (i !== o.next) {
            o.errors++;
            spend(DEFI_COST);
            sfx('bad');
            announce(`Ce n'est pas l'étape ${o.next + 1}. −${DEFI_COST} d'énergie.`);
            btn.classList.add('is-bad');
            setTimeout(() => btn.classList.remove('is-bad'), 600);
            return;
        }
        btn.disabled = true;
        btn.classList.add('is-placed');
        const slot = body.querySelectorAll('[data-slots] li')[o.next];
        slot.classList.add('is-filled');
        slot.querySelector('em').textContent = st.items[i];
        o.next++;
        if (o.next < st.items.length) {
            sfx('tap');
            announce(`Étape ${o.next} : ${st.items[i]}.`);
            body.querySelector('[data-order]:not(:disabled)')?.focus({ preventScroll: true });
            return;
        }
        count();
        const ok = o.errors === 0;
        if (ok) { gain(); confettiAt(body.querySelector('[data-slots]')); }
        stepDone(ok, (ok ? 'Sans erreur ! ' : `${o.errors} erreur${o.errors > 1 ? 's' : ''} en route. `) + st.expl, st.prop);
    }

    function onValidate() {
        const st = run.defi.steps[run.step];
        const picked = [...body.querySelectorAll('[data-multi]')].filter(b => b.getAttribute('aria-pressed') === 'true').map(b => +b.dataset.multi);
        if (!picked.length) return hint('Cochez au moins une réponse avant de valider.');
        hint('');
        let mistakes = 0;
        body.querySelectorAll('[data-multi]').forEach(b => {
            const i = +b.dataset.multi, good = st.ok.includes(i), on = picked.includes(i);
            b.disabled = true;
            if (good && on) b.classList.add('is-good');
            if (!good && on) { b.classList.add('is-bad'); mistakes++; }
            if (good && !on) { b.classList.add('is-missed'); mistakes++; }
        });
        body.querySelector('[data-validate]').remove();
        count();
        const ok = mistakes === 0;
        if (ok) { gain(); confettiAt(body.querySelector('.jeu-options')); } else spend(DEFI_COST);
        stepDone(ok, (ok ? '' : `${mistakes} réponse${mistakes > 1 ? 's' : ''} à corriger (en pointillés : celles qu'il fallait cocher). `) + st.expl, st.prop);
    }

    // Tri du bilan : une manche par sortie, une carte à la fois
    const THEME_COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#f43f5e'];
    function showRound() {
        const st = run.defi.steps[run.step];
        const r = run.round || (run.round = { k: 0, card: 0, firstTry: true, cards: null });
        const round = st.rounds[r.k];
        if (!r.cards) r.cards = shuffle(round.cards);
        const card = r.cards[r.card];
        body.innerHTML = `
            <p class="jeu-q-meta"><span>Défi · ${esc(run.defi.titre)}</span><span>Manche ${r.k + 1} / ${st.rounds.length} : ${esc(round.label)}</span></p>
            <h3 class="jeu-q-text" tabindex="-1">Dans quel thème du cours rangez-vous cet exemple ?</h3>
            <div class="jeu-match-card" style="--s:${stationById(round.sortie).css}"><span>${esc(round.label)}</span><p></p><small>Carte ${r.card + 1} / ${r.cards.length}</small></div>
            <div class="jeu-match-themes" role="group" aria-label="Thèmes du cours">${st.categories.map((c, i) => `<button type="button" class="jeu-theme" style="--t:${THEME_COLORS[i]}" data-theme="${i}">${esc(c)}</button>`).join('')}</div>
            <div class="jeu-feedback" data-feedback aria-live="polite"></div>`;
        body.querySelector('.jeu-match-card p').textContent = card[0];
        focusTitle();
        announce(`${round.label}, carte ${r.card + 1} sur ${r.cards.length} : ${card[0]}`);
    }

    function onTheme(btn) {
        const st = run.defi.steps[run.step], r = run.round, round = st.rounds[r.k];
        const card = r.cards[r.card];
        const i = +btn.dataset.theme;
        if (i !== card[1]) {
            r.firstTry = false;
            r.miss = (r.miss || 0) + 1;
            spend(DEFI_COST);
            sfx('bad');
            announce(`Pas « ${st.categories[i]} ». −${DEFI_COST} d'énergie, essayez un autre thème.`);
            btn.classList.add('is-bad');
            btn.disabled = true;
            body.querySelector('[data-theme]:not(:disabled)')?.focus({ preventScroll: true });
            return;
        }
        count();
        if (r.firstTry) gain();
        r.ok = (r.ok || 0) + (r.firstTry ? 1 : 0);
        updateHud();
        btn.classList.add('is-good');
        sfx(r.firstTry ? 'good' : 'tap');
        body.querySelectorAll('[data-theme]').forEach(b => { b.disabled = true; });
        r.card++;
        r.firstTry = true;
        if (r.card < r.cards.length) { setTimeout(showRound, reduce ? 0 : 550); return; }
        // Manche finie : le câble entre la sortie et le sommet du bilan s'allume
        const ok = r.ok === r.cards.length;
        run.results[run.u] = r.ok * 2 >= r.cards.length;
        run.u++;
        addLink(round.sortie);
        markDots();
        const lastRound = r.k === st.rounds.length - 1;
        feedback(ok, `${round.label} : ${r.ok} / ${r.cards.length} du premier coup`, lastRound ? st.expl : `Le câble entre ${round.label} et le sommet du bilan s'allume.`, lastRound ? 'Terminer le défi' : 'Manche suivante', lastRound ? 'nextstep' : 'nextround');
        if (!lastRound) { r.k++; r.card = 0; r.cards = null; r.ok = 0; }
    }

    function showRetenir() {
        body.innerHTML = `
            <div class="jeu-defi-intro">
                <p class="jeu-defi-kicker"><i class="fas fa-bookmark" aria-hidden="true"></i> Ce qu'il faut retenir</p>
                <h3 tabindex="-1">Défi terminé : ${run.points} / ${run.max}</h3>
                <p>${esc(run.defi.retenir)}</p>
                <button type="button" class="jeu-btn jeu-btn-primary jeu-btn-block" data-toquestions>${run.list.length ? `Passer aux questions (${run.list.length})` : 'Voir le résultat de la station'} <i class="fas fa-arrow-right ml-2" aria-hidden="true"></i></button>
            </div>`;
        focusTitle();
    }

    // ---------- Les questions ----------
    function showQuestion() {
        const q = run.list[run.i];
        if (!q) return finishStation();
        const order = shuffle(q.options.map((_, i) => i));
        body.innerHTML = `
            <p class="jeu-q-meta"><span>Question ${run.i + 1} / ${run.list.length}</span><span>${esc(q.category)}</span></p>
            ${q.photo ? `<figure class="jeu-q-photo"><img src="${q.photo}" alt="${esc(q.photoAlt || '')}" decoding="async"></figure>` : ''}
            <h3 class="jeu-q-text" tabindex="-1"></h3>
            <div class="jeu-options" role="group" aria-label="Réponses">
                ${order.map(i => `<button type="button" class="jeu-option" data-i="${i}"></button>`).join('')}
            </div>
            <div class="jeu-feedback" data-feedback aria-live="polite"></div>`;
        body.querySelector('.jeu-q-text').textContent = q.question;
        body.querySelectorAll('[data-i]').forEach(b => { b.textContent = q.options[+b.dataset.i]; });
        focusTitle();
    }

    function answer(i, btn) {
        const q = run.list[run.i];
        const ok = i === q.correctAnswer;
        run.results[run.u] = ok;
        body.querySelectorAll('[data-i]').forEach(b => { b.disabled = true; if (+b.dataset.i === q.correctAnswer) b.classList.add('is-good'); });
        count();
        if (ok) { gain(); confettiAt(btn); } else { btn.classList.add('is-bad'); game.energy = Math.max(0, game.energy - ENERGY_COST); shake(); }
        run.u++;
        updateHud();
        markDots();
        const last = run.i === run.list.length - 1;
        sfx(ok ? 'good' : 'bad');
        feedback(ok, ok ? 'Bonne réponse !' : `Raté : −${ENERGY_COST} d'énergie`, q.explanation, last ? 'Voir le résultat de la station' : 'Question suivante');
    }

    body.addEventListener('click', e => {
        const t = e.target;
        const b = t.closest('button');
        if (!b || b.disabled) return;
        if (b.matches('[data-i]')) return answer(+b.dataset.i, b);
        if (b.matches('[data-choice]')) return onChoice(b);
        if (b.matches('[data-order]')) return onOrder(b);
        if (b.matches('[data-multi]')) { sfx('tap'); return b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); }
        if (b.matches('[data-validate]')) return onValidate();
        if (b.matches('[data-theme]')) return onTheme(b);
        if (b.matches('[data-step]')) return showStep();
        if (b.matches('[data-nextstep]')) { run.step++; run.round = null; return showStep(); }
        if (b.matches('[data-nextround]')) return showRound();
        if (b.matches('[data-toquestions]')) return showQuestion();
        if (b.matches('[data-next]')) { run.i++; return showQuestion(); }
        if (b.matches('[data-leave]')) return leaveStation();
    });

    function finishStation() {
        const s = run.s, st = game.stations[s.id];
        st.done = true;
        st.correct = run.points;
        st.total = run.max;
        const lit = run.points * 2 >= run.max;
        const wasLit = st.lit;
        st.lit = st.lit || lit;
        markDots();
        if (lit && !wasLit) lightUp(s.id);
        const level = run.points === run.max ? 'or' : 'argent';
        const newBadge = lit && earnBadge(s.id, level);
        if (newBadge) game.fresh.push(s.id);
        updateHud();
        renderMarkers();
        const allDone = inPlay().every(x => game.stations[x.id].done);
        body.innerHTML = `
            <div class="jeu-station-result ${lit ? 'is-lit' : ''}">
                <div class="jeu-station-badge" aria-hidden="true"><i class="fas ${lit ? 'fa-lightbulb' : 'fa-rotate-right'}"></i></div>
                <h3 tabindex="-1">${lit ? 'Station allumée !' : 'Station à revoir'}</h3>
                <p><strong>${run.points} / ${run.max}</strong> points (défi et questions). ${lit ? (s.id === 'conclusion' ? 'Le sommet du bilan brille de nouveau.' : 'Le câble vers ' + s.nom + ' est rallumé.') : 'Il fallait au moins la moitié des points : relisez le carnet, puis revenez tenter votre chance.'}</p>
                ${newBadge ? `<p class="jeu-badge-won is-${level}"><i class="fas ${badgeById(s.id).icon}" aria-hidden="true"></i>Badge « ${badgeById(s.id).nom} » ${level === 'or' ? 'en or (sans faute)' : 'en argent'} obtenu !</p>` : ''}
                <a class="jeu-link" href="${s.page}" target="_blank" rel="noopener"><i class="fas fa-book-open mr-2" aria-hidden="true"></i>Relire le carnet ${s.id === 'conclusion' ? 'du bilan' : s.nom}</a>
                <button type="button" class="jeu-btn jeu-btn-primary jeu-btn-block" data-leave>${allDone ? 'Voir le bilan de la partie' : 'Reprendre la télécabine'} <i class="fas fa-arrow-right ml-2" aria-hidden="true"></i></button>
            </div>`;
        body.scrollTop = 0;
        body.querySelector('[data-leave]').focus({ preventScroll: true });
        if (lit) setTimeout(() => window.wowConfetti?.(innerWidth / 2, innerHeight / 3, 120), 200);
        if (newBadge) setTimeout(() => sfx('badge'), 600);
    }

    function leaveStation() {
        panel.hidden = true;
        panelOpen = false;
        frame();
        game.busy = false;
        run = null;
        renderMarkers();
        if (inPlay().every(x => game.stations[x.id].done)) return endGame();
        flyHome();
        const left = inPlay().filter(x => !game.stations[x.id].done && !(x.id === 'conclusion' && bilanLocked()));
        hint(left.length ? `Prochaine étape au choix : ${left.map(x => x.nom).join(', ')}.` : '');
        markers.find(m => !m.el.hidden && !m.el.disabled && m.el.dataset.state !== 'locked' && m.el.dataset.state !== 'lit')?.el.focus({ preventScroll: true });
    }

    // ==========================================
    // OBJETS 3D GAGNÉS PENDANT LES DÉFIS
    // ==========================================
    const won = []; // objets ajoutés pendant la partie (retirés à la suivante)
    const pops = [];
    const slotCount = {};
    function addProp(stationId, name) {
        const o = stationObjs[stationId];
        const k = slotCount[stationId] = (slotCount[stationId] || 0) + 1;
        // Autour du quai, sur le relief : un emplacement différent pour chaque objet
        const a = Math.PI * 0.85 + k * 0.95;
        const r = 3.35;
        const x = o.group.position.x + Math.cos(a) * r, z = o.group.position.z + Math.sin(a) * r;
        const g = new T.Group();
        g.position.set(x, ground(x, z), z);
        g.rotation.y = -a + Math.PI / 2;
        (PROPS[name] || PROPS.etoile)(g);
        g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
        g.scale.setScalar(0.001);
        scene.add(g);
        won.push(g);
        pops.push({ g, t0: performance.now() });
        wake();
    }
    // Câble lumineux entre une sortie et le sommet du bilan (défi du bilan)
    function addLink(sortieId) {
        const a = stationObjs[sortieId].anchor, b = stationObjs.conclusion.anchor;
        const mid = a.clone().add(b).multiplyScalar(0.5);
        mid.y = Math.max(a.y, b.y) + a.distanceTo(b) * 0.35;
        const curve = new T.QuadraticBezierCurve3(a.clone(), mid, b.clone());
        const c = new T.Color(stationById(sortieId).couleur);
        const tube = new T.Mesh(new T.TubeGeometry(curve, 60, 0.09, 6, false), new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.9, transparent: true, opacity: 0.9 }));
        tube.scale.setScalar(1);
        scene.add(tube);
        won.push(tube);
        // le tube « pousse » de la sortie vers le bilan
        tube.geometry.setDrawRange(0, 0);
        pops.push({ tube, t0: performance.now(), n: tube.geometry.index ? tube.geometry.index.count : tube.geometry.attributes.position.count });
        wake();
    }
    function clearProps() {
        won.splice(0).forEach(o => { scene.remove(o); o.traverse(m => { m.geometry?.dispose(); }); });
        pops.length = 0;
        Object.keys(slotCount).forEach(k => delete slotCount[k]);
    }
    const PROP_SCALE = 1.35; // un peu plus gros que nature pour rester lisibles vus de haut
    const M = (c, o) => mat(c, o);
    const PROPS = {
        canon(g) {
            add(g, new T.CylinderGeometry(0.08, 0.12, 0.9, 8), M(0x6b7280), 0, 0.45, 0);
            const tube = add(g, new T.CylinderGeometry(0.22, 0.16, 0.9, 12), M(0xf8fafc), 0, 1.05, 0.2);
            tube.rotation.x = -0.9;
            [[0, 1.55, 0.75, 0.22], [0.15, 1.75, 1.05, 0.17], [-0.12, 1.9, 1.3, 0.13]].forEach(([x, y, z, r]) => add(g, new T.SphereGeometry(r, 10, 8), M(0xffffff, { roughness: 1 }), x, y, z));
        },
        dameuse(g) {
            add(g, new T.BoxGeometry(1.1, 0.45, 0.7), M(0x16a34a), 0, 0.5, 0);
            add(g, new T.BoxGeometry(0.5, 0.4, 0.6), M(0xdcfce7, { emissive: 0x16a34a, emissiveIntensity: 0.15 }), -0.2, 0.92, 0);
            [-0.38, 0.38].forEach(z => add(g, new T.BoxGeometry(1.2, 0.28, 0.18), M(0x1f2937), 0, 0.18, z));
            add(g, new T.BoxGeometry(0.15, 0.4, 0.9), M(0xf59e0b), 0.65, 0.35, 0);
        },
        tyrolienne(g) {
            [[-0.9, 1.6], [0.9, 1.1]].forEach(([x, h]) => add(g, new T.CylinderGeometry(0.06, 0.08, h, 6), M(0x92400e), x, h / 2, 0));
            const cable = add(g, new T.CylinderGeometry(0.02, 0.02, 1.85, 4), M(0x374151), 0, 1.35, 0);
            cable.rotation.z = Math.PI / 2 - Math.atan2(0.5, 1.8);
            add(g, new T.SphereGeometry(0.13, 10, 8), M(0xef4444), 0.1, 1.12, 0);
            add(g, new T.BoxGeometry(0.9, 0.08, 0.3), M(0xfacc15), 0.1, 0.05, 0.7); // luge sur rail
        },
        panneau(g) {
            add(g, new T.CircleGeometry(0.75, 20).rotateX(-Math.PI / 2), M(0x4d7c0f, { roughness: 1 }), 0.4, 0.04, 0.3);
            add(g, new T.CylinderGeometry(0.05, 0.05, 0.9, 6), M(0x78350f), -0.5, 0.45, 0);
            add(g, new T.BoxGeometry(0.6, 0.38, 0.05), M(0x15803d), -0.5, 0.95, 0);
            add(g, new T.SphereGeometry(0.1, 8, 6), M(0xf9fafb), -0.5, 1.25, 0);
        },
        voitures(g) {
            [[-0.45, 0x3b82f6], [0.45, 0xf97316]].forEach(([x, c]) => {
                add(g, new T.BoxGeometry(0.6, 0.22, 0.34), M(c), x, 0.22, 0);
                add(g, new T.BoxGeometry(0.34, 0.18, 0.3), M(0xe0f2fe), x - 0.03, 0.42, 0);
            });
            add(g, new T.TorusGeometry(0.28, 0.05, 6, 20), M(0x3730a3, { emissive: 0x3730a3, emissiveIntensity: 0.6 }), 0, 0.85, 0);
        },
        puce(g) {
            add(g, new T.ConeGeometry(0.35, 0.35, 10), M(0xe7d3a1), -0.9, 0.18, 0);
            add(g, new T.CylinderGeometry(0.16, 0.16, 0.6, 12).rotateZ(Math.PI / 2), M(0x9ca3af, { metalness: 0.6, roughness: 0.3 }), -0.3, 0.17, 0);
            add(g, new T.CylinderGeometry(0.32, 0.32, 0.04, 24), M(0xc7d2fe, { metalness: 0.8, roughness: 0.15 }), 0.35, 0.05, 0);
            add(g, new T.BoxGeometry(0.34, 0.08, 0.34), M(0x111827), 0.95, 0.06, 0);
            [-0.12, 0, 0.12].forEach(o => { add(g, new T.BoxGeometry(0.05, 0.02, 0.46), M(0xfbbf24, { metalness: 0.8 }), 0.95 + o, 0.03, 0); });
        },
        assiette(g) {
            add(g, new T.CylinderGeometry(0.55, 0.45, 0.08, 24), M(0xffffff), 0, 0.06, 0);
            [[0.2, 0.15, 0x22c55e], [-0.15, 0.2, 0x84cc16], [0.05, -0.22, 0xf97316], [-0.25, -0.1, 0x16a34a]].forEach(([x, z, c]) => add(g, new T.SphereGeometry(0.12, 10, 8), M(c), x, 0.17, z));
        },
        cookie(g) {
            add(g, new T.CylinderGeometry(0.4, 0.4, 0.12, 20), M(0xb45309), 0, 0.08, 0);
            [[0.15, 0.1], [-0.12, 0.18], [0.05, -0.2], [-0.2, -0.05]].forEach(([x, z]) => add(g, new T.SphereGeometry(0.05, 6, 5), M(0x3f1d0b), x, 0.15, z));
        },
        tableau(g) {
            [-0.6, 0.6].forEach(x => add(g, new T.CylinderGeometry(0.04, 0.04, 1.2, 6), M(0x6b7280), x, 0.6, 0));
            add(g, new T.BoxGeometry(1.3, 0.75, 0.05), M(0xf8fafc), 0, 1.05, 0);
            for (let i = 0; i < 4; i++) add(g, new T.SphereGeometry(0.09, 10, 8), M(0x22c55e, { emissive: 0x22c55e, emissiveIntensity: 0.5 }), -0.45 + i * 0.3, 1.05, 0.05);
        },
        bouteille(g) {
            add(g, new T.CylinderGeometry(0.2, 0.2, 0.9, 14), M(0x9ca3af, { metalness: 0.5, roughness: 0.3 }), 0, 0.45, 0);
            add(g, new T.SphereGeometry(0.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0x9ca3af, { metalness: 0.5 }), 0, 0.9, 0);
            add(g, new T.CylinderGeometry(0.07, 0.07, 0.15, 8), M(0x16a34a), 0, 1.15, 0);
            add(g, new T.TorusGeometry(0.42, 0.04, 8, 32).rotateX(Math.PI / 2), M(0x16a34a, { emissive: 0x16a34a, emissiveIntensity: 0.7 }), 0, 0.5, 0);
        },
        outil(g) {
            add(g, new T.TorusGeometry(0.3, 0.1, 6, 10), M(0xea580c, { metalness: 0.4 }), 0, 0.5, 0);
            add(g, new T.CylinderGeometry(0.08, 0.08, 0.5, 8), M(0x6b7280, { metalness: 0.6 }), 0, 0.15, 0);
        },
        etoile(g) { add(g, new T.OctahedronGeometry(0.35), M(0xfacc15, { emissive: 0xfacc15, emissiveIntensity: 0.5 }), 0, 0.6, 0); },
    };
    function animatePops(now) {
        for (let i = pops.length - 1; i >= 0; i--) {
            const p = pops[i];
            const t = reduce ? 1 : Math.min((now - p.t0) / 700, 1);
            if (p.g) {
                const e = t < 1 ? 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2) : 1; // petit rebond
                p.g.scale.setScalar(Math.max(e * PROP_SCALE, 0.001));
            }
            if (p.tube) p.tube.geometry.setDrawRange(0, Math.floor(p.n * Math.min((now - p.t0) / (reduce ? 1 : 1400), 1)));
            if (t >= 1 && (!p.tube || now - p.t0 >= (reduce ? 1 : 1400))) pops.splice(i, 1);
        }
        return pops.length > 0;
    }

    // ==========================================
    // EFFETS : NEIGE, ÉTINCELLES, IMPULSIONS SUR LES CÂBLES
    // (rien ne bouge si l'appareil demande de réduire les animations)
    // ==========================================
    const LOW = small(); // téléphone : moins de particules
    const fx = { snow: null, sparks: [], pulses: [], nextPulse: {}, nextSpark: 0 };
    const dotTex = (() => {
        const c = document.createElement('canvas');
        c.width = c.height = 64;
        const x = c.getContext('2d');
        const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.4, 'rgba(255,255,255,.85)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g;
        x.fillRect(0, 0, 64, 64);
        return new T.CanvasTexture(c);
    })();
    const pointsMat = (color, size) => new T.PointsMaterial({ color, size, map: dotTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending });

    // Chamrousse allumée : il neige au-dessus de la station
    function startSnow() {
        if (fx.snow) return;
        const o = stationObjs.chamrousse.group.position;
        const n = LOW ? 70 : 160, H = 9;
        const pos = new Float32Array(n * 3), spd = new Float32Array(n);
        for (let i = 0; i < n; i++) {
            const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 4.6;
            pos[i * 3] = o.x + Math.cos(a) * r;
            pos[i * 3 + 1] = o.y + 0.4 + Math.random() * H;
            pos[i * 3 + 2] = o.z + Math.sin(a) * r;
            spd[i] = 0.7 + Math.random() * 0.9;
        }
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.BufferAttribute(pos, 3));
        const m = new T.PointsMaterial({ color: 0xffffff, size: 0.3, map: dotTex, transparent: true, depthWrite: false, opacity: 0.95 });
        fx.snow = new T.Points(geo, m);
        fx.snow.userData = { spd, base: o.y + 0.4, H };
        scene.add(fx.snow);
    }
    function updateSnow(dt, now) {
        const s = fx.snow;
        if (!s || reduce) return;
        const a = s.geometry.attributes.position.array, { spd, base, H } = s.userData;
        for (let i = 0; i < spd.length; i++) {
            a[i * 3 + 1] -= spd[i] * dt;
            a[i * 3] += Math.sin(now / 700 + i) * 0.25 * dt;
            if (a[i * 3 + 1] < base) a[i * 3 + 1] += H;
        }
        s.geometry.attributes.position.needsUpdate = true;
    }

    // Gerbe d'étincelles (station qui s'allume, pylône de MasterGrid, finale)
    function sparkBurst(at, color, n = 50, power = 1) {
        if (reduce) return;
        n = LOW ? Math.ceil(n / 2) : n;
        const pos = new Float32Array(n * 3), vel = [];
        for (let i = 0; i < n; i++) {
            pos.set([at.x, at.y, at.z], i * 3);
            const a = Math.random() * Math.PI * 2, up = 0.4 + Math.random() * 0.9;
            const sp = (1.5 + Math.random() * 3) * power;
            vel.push(new T.Vector3(Math.cos(a) * sp * (1 - up * 0.5), up * sp * 1.4, Math.sin(a) * sp * (1 - up * 0.5)));
        }
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.BufferAttribute(pos, 3));
        const p = new T.Points(geo, pointsMat(color, 0.32));
        scene.add(p);
        fx.sparks.push({ p, vel, t: 0, life: 1.2 });
        wake();
    }
    function updateSparks(dt) {
        for (let k = fx.sparks.length - 1; k >= 0; k--) {
            const s = fx.sparks[k];
            s.t += dt;
            const a = s.p.geometry.attributes.position.array;
            s.vel.forEach((v, i) => {
                v.y -= 6 * dt;
                a[i * 3] += v.x * dt; a[i * 3 + 1] += v.y * dt; a[i * 3 + 2] += v.z * dt;
            });
            s.p.geometry.attributes.position.needsUpdate = true;
            s.p.material.opacity = Math.max(0, 1 - s.t / s.life);
            if (s.t >= s.life) { scene.remove(s.p); s.p.geometry.dispose(); s.p.material.dispose(); fx.sparks.splice(k, 1); }
        }
    }

    // Une impulsion lumineuse parcourt le câble des stations allumées, de la gare vers la station
    const pulseGeo = new T.SphereGeometry(0.17, 10, 8);
    function sendPulse(id, curve, speedUp = 1) {
        const m = new T.Mesh(pulseGeo, new T.MeshBasicMaterial({ color: new T.Color(stationById(id).couleur).lerp(new T.Color(0xffffff), 0.45) }));
        m.userData.noShadow = true;
        scene.add(m);
        fx.pulses.push({ m, curve, t: 0, dur: Math.max(1.2, curve.getLength() / 9) / speedUp });
    }
    function updatePulses(dt, now) {
        if (!game || reduce) return;
        STATIONS.forEach(s => {
            if (!game.stations[s.id].lit) return;
            if (!(fx.nextPulse[s.id] > now)) { sendPulse(s.id, cables[s.id].curve); fx.nextPulse[s.id] = now + 2600 + Math.random() * 1400; }
        });
        for (let k = fx.pulses.length - 1; k >= 0; k--) {
            const p = fx.pulses[k];
            p.t += dt / p.dur;
            if (p.t >= 1) { scene.remove(p.m); p.m.material.dispose(); fx.pulses.splice(k, 1); continue; }
            p.m.position.copy(p.curve.getPoint(p.t));
            p.m.scale.setScalar(0.6 + Math.sin(p.t * Math.PI) * 0.6);
        }
        // Le pylône de MasterGrid crépite de temps en temps
        if (game.stations.mastergrid?.lit && now > fx.nextSpark) {
            fx.nextSpark = now + 2400 + Math.random() * 2200;
            sparkBurst(stationObjs.mastergrid.spark, 0xfbbf24, 14, 0.55);
        }
    }
    function clearFx() {
        if (fx.snow) { scene.remove(fx.snow); fx.snow.geometry.dispose(); fx.snow = null; }
        fx.sparks.splice(0).forEach(s => scene.remove(s.p));
        fx.pulses.splice(0).forEach(p => scene.remove(p.m));
        fx.nextPulse = {};
    }
    // Animation finale : chaque station allumée lance une gerbe et une salve d'impulsions, l'une après l'autre
    function finale() {
        if (reduce) return;
        inPlay().filter(s => game.stations[s.id].lit).forEach((s, i) => setTimeout(() => {
            if (!game) return;
            const o = stationObjs[s.id];
            sparkBurst(o.anchor.clone().add(new T.Vector3(0, 0.5, 0)), stationById(s.id).couleur, 70, 1.2);
            for (let k = 0; k < 3; k++) setTimeout(() => game && sendPulse(s.id, cables[s.id].curve, 2.2), k * 260);
            wake();
        }, 300 + i * 380));
    }
    const fxRunning = () => !reduce && (fx.snow || fx.sparks.length || fx.pulses.length || (game && STATIONS.some(s => game.stations[s.id].lit)));

    // Une station qui s'allume : anneau, lumière, objets lumineux et câble
    const lighting = {};
    function lightUp(id) {
        lighting[id] = performance.now();
        const o = stationObjs[id];
        sparkBurst(o.anchor.clone().add(new T.Vector3(0, 0.4, 0)), stationById(id).couleur, 60);
        if (id === 'chamrousse') startSnow();
        if (id === 'mastergrid') { sparkBurst(o.spark, 0xfbbf24, 40, 0.8); fx.nextSpark = performance.now() + 1800; }
        sfx('light');
        wake();
    }
    function applyLit(id, k) {
        const o = stationObjs[id], s = stationById(id);
        const c = new T.Color(s.couleur);
        o.ring.material.color.copy(new T.Color(0x9ca3af)).lerp(c, k);
        o.glow.forEach(m => { m.emissive.copy(c).multiplyScalar(0.9 * k); });
        o.light.intensity = 1.6 * k;
        cables[id].tube.material.emissive.copy(c).multiplyScalar(0.9 * k);
        cables[id].tube.material.color.copy(new T.Color(0x374151)).lerp(c, k);
    }
    function resetLights() { STATIONS.forEach(s => applyLit(s.id, 0)); }

    // ---------- Tableau de bord ----------
    function updateHud() {
        const e = game.energy;
        $('[data-energy-bar]').style.width = e + '%';
        $('[data-energy-bar]').dataset.level = e > 50 ? 'high' : e > 25 ? 'mid' : 'low';
        $('[data-energy-text]').textContent = e;
        $('[data-energy-meter]').setAttribute('aria-valuenow', e);
        $('[data-score]').textContent = `${game.score} / ${game.max}`;
        $('[data-lit]').textContent = `${inPlay().filter(s => game.stations[s.id].lit).length} / ${inPlay().length}`;
    }

    // ==========================================
    // DÉBUT ET FIN DE PARTIE
    // ==========================================
    function startGame() {
        game = newGame();
        controls.autoRotate = false;
        resetLights();
        clearProps();
        clearFx();
        cabin.position.copy(HUB.anchor);
        $('[data-start]').hidden = true;
        $('[data-end]').hidden = true;
        $('[data-hud]').hidden = false;
        updateHud();
        renderMarkers();
        flyHome();
        if (mode === 'all') {
            hint('Choisissez une station pour y envoyer la télécabine, en commençant par la sortie de votre choix.');
            setTimeout(() => markers[0].el.focus({ preventScroll: true }), 50);
        } else {
            setTimeout(() => goTo(mode), reduce ? 0 : 700);
        }
    }
    $('[data-play]').addEventListener('click', startGame);
    $('[data-replay]').addEventListener('click', () => {
        $('[data-end]').hidden = true;
        $('[data-start]').hidden = false;
        $('[data-hud]').hidden = true;
        hint('');
        game = null;
        renderModes();
        renderMarkers();
        $('[data-play]').focus();
    });

    function endGame() {
        hint('');
        const list = inPlay();
        const total = game.max;
        const lit = list.filter(s => game.stations[s.id].lit).length;
        const rec = { mode, points: game.score, total, energy: game.energy, lit, date: new Date().toISOString().slice(0, 10) };
        const isRecord = saveRecord(rec);
        // Badges du parcours complet
        if (mode === 'all' && lit === list.length && earnBadge('reseau')) game.fresh.push('reseau');
        if (mode === 'all' && lit === list.length && game.energy >= 80 && earnBadge('econome')) game.fresh.push('econome');
        renderBadges($('[data-end-badges]'), game.fresh);
        lastShare = { lit, n: list.length, points: game.score, total, label: modeLabel(mode) };
        $('[data-share-status]').textContent = '';
        const full = lit === list.length;
        const ratio = game.score / Math.max(total, 1);
        $('[data-end-icon]').textContent = full && ratio === 1 ? '🏆' : full ? '✨' : '📚';
        $('[data-end-title]').textContent = full ? (list.length > 1 ? 'Réseau rallumé !' : 'Station rallumée !') : (list.length > 1 ? 'Le réseau reste en partie éteint' : 'La station reste éteinte');
        $('[data-end-text]').textContent = full
            ? (ratio === 1 ? 'Sans faute : vous maîtrisez les enjeux de chacune de nos sorties.' : 'Toutes les stations brillent. Quelques notions méritent encore un coup d\'œil dans les carnets.')
            : (list.length > 1 ? 'Certaines stations sont à revoir : relisez les carnets concernés puis retentez votre chance.' : 'Cette station est à revoir : relisez le carnet puis retentez votre chance.');
        $('[data-end-score]').textContent = `${game.score} / ${total}`;
        $('[data-end-lit]').textContent = `${lit} / ${list.length}`;
        $('[data-end-energy]').textContent = game.energy;
        $('[data-end-list]').innerHTML = list.map(s => {
            const st = game.stations[s.id];
            return `<li style="--c:${s.css}"><i class="fas ${st.lit ? 'fa-lightbulb' : 'fa-rotate-right'}" aria-hidden="true"></i>
                <span class="flex-1">${s.nom}</span><strong>${st.correct} / ${st.total}</strong>
                ${st.lit ? '' : `<a href="${s.page}">Relire</a>`}</li>`;
        }).join('');
        $('[data-end] .record-badge')?.remove();
        if (isRecord) $('[data-end-text]').insertAdjacentHTML('beforebegin', '<p class="record-badge"><i class="fas fa-star mr-1"></i>Nouveau record !</p>');
        const top = loadRecords().slice(0, 5);
        const box = $('[data-records]');
        box.hidden = !top.length;
        box.querySelector('ol').innerHTML = top.map((r, i) => `
            <li><span class="jeu-rank">${i + 1}</span><span class="flex-1">${modeLabel(r.mode)}</span>
            <strong>${r.points} / ${r.total}</strong><span class="jeu-rec-energy"><i class="fas fa-bolt" aria-hidden="true"></i> ${r.energy}</span>
            <span class="jeu-rec-date">${new Date(r.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</span></li>`).join('');
        $('[data-hud]').hidden = true;
        // Le réseau entier en vue, puis l'écran de fin
        flyTo(homeTarget(), homePos(), 1800);
        controls.autoRotate = !reduce;
        finale();
        if (lit) setTimeout(() => sfx('end'), reduce ? 0 : 600);
        setTimeout(() => {
            $('[data-end]').hidden = false;
            $('[data-replay]').focus({ preventScroll: true });
            if (ratio >= 0.6) window.wowConfetti?.(innerWidth / 2, innerHeight / 3, full ? 220 : 120);
        }, reduce ? 0 : 1200);
    }

    // Partage du score : le partage du téléphone, sinon une copie dans le presse-papiers (rien n'est envoyé par le site)
    let lastShare = null;
    $('[data-share]').addEventListener('click', async () => {
        if (!lastShare) return;
        const r = lastShare;
        const text = `J'ai rallumé ${r.lit} station${r.lit > 1 ? 's' : ''} sur ${r.n} du « Réseau des transitions » (${r.label}), avec ${r.points} points sur ${r.total}. Saurez-vous faire mieux ?`;
        const url = location.origin + location.pathname;
        const status = $('[data-share-status]');
        if (navigator.share) {
            try { await navigator.share({ title: 'Le réseau des transitions', text, url }); return; }
            catch (e) { if (e.name === 'AbortError') return; }
        }
        try {
            await navigator.clipboard.writeText(`${text} ${url}`);
            status.textContent = 'Score copié : il ne reste qu\'à le coller où vous voulez.';
        } catch (e) {
            status.textContent = `${text} ${url}`;
        }
    });

    // ==========================================
    // BOUCLE D'ANIMATION (s'arrête quand rien ne bouge)
    // ==========================================
    let raf = null, idleSince = 0;
    controls.addEventListener('change', () => wake());
    renderer.domElement.addEventListener('pointerdown', () => { controls.autoRotate = false; });
    function wake() { idleSince = performance.now(); if (!raf) raf = requestAnimationFrame(loop); }
    function render() {
        renderer.render(scene, camera);
        const w = stage.clientWidth, h = stage.clientHeight;
        const proj = new T.Vector3();
        markers.forEach(m => {
            proj.copy(m.v).project(camera);
            const behind = proj.z > 1;
            m.el.style.transform = `translate(${(proj.x * 0.5 + 0.5) * w}px, ${(-proj.y * 0.5 + 0.5) * h}px) translate(-50%, -100%)`;
            m.el.style.visibility = behind ? 'hidden' : '';
        });
    }
    let lastNow = 0, lastDraw = 0;
    function loop(now) {
        // raf reste occupé pendant ce passage : un wake() déclenché ici ne lance pas une seconde boucle
        let busy = false;
        const dt = Math.min((now - (lastNow || now)) / 1000, 0.05);
        lastNow = now;
        if (tween) {
            const t = Math.min((now - tween.t0) / tween.dur, 1);
            const e = 1 - Math.pow(1 - t, 3);
            controls.target.lerpVectors(tween.fromT, tween.toT, e);
            camera.position.lerpVectors(tween.fromP, tween.toP, e);
            if (t >= 1) tween = null;
            busy = true;
        }
        if (follow) {
            follow.step(now);
            // La caméra accompagne la télécabine
            const want = cabin.position.clone().add(new T.Vector3(0, -0.6, 0));
            controls.target.lerp(want, reduce ? 1 : 0.08);
            const off = camera.position.clone().sub(controls.target);
            const len = THREE.MathUtils.lerp(off.length(), small() ? 20 : 16, 0.04);
            camera.position.copy(controls.target).add(off.setLength(len));
            busy = true;
        }
        Object.entries(lighting).forEach(([id, t0]) => {
            const k = reduce ? 1 : Math.min((now - t0) / 1200, 1);
            applyLit(id, k);
            if (k >= 1) delete lighting[id];
            busy = true;
        });
        if (animatePops(now)) busy = true;
        const action = busy || controls.autoRotate;
        updateSnow(dt, now);
        updateSparks(dt);
        updatePulses(dt, now);
        if (fxRunning() && onScreen) busy = true;
        STATIONS.forEach(s => { if (s.spin) { s.spin.rotation.y = now / 1400; busy = busy || (!reduce && onScreen); } });
        if (controls.autoRotate && onScreen) busy = true;
        controls.update();
        // Sur téléphone, les animations de décor seules tournent à 30 images par seconde pour ménager la batterie
        if (action || !LOW || now - lastDraw > 30 || now - idleSince < 600) { render(); lastDraw = now; }
        raf = null;
        if (busy || now - idleSince < 600) raf = requestAnimationFrame(loop);
    }

    // Pas de calcul quand la maquette n'est pas à l'écran
    let onScreen = true;
    new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) wake(); }, { threshold: 0.05 }).observe(stage);

    camera.position.copy(homePos());
    controls.target.copy(homeTarget());
    controls.autoRotate = !reduce;
    controls.autoRotateSpeed = 0.35;
    frame();
    applyTheme();
    camera.position.copy(homePos());
    wake();

    // Accès direct depuis un carnet : jeu.html?station=fds présélectionne la station
    if (requested && mode !== 'all') renderModes();
})();
