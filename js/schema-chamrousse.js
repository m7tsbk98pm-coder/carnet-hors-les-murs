// Schéma 3D : de Grenoble à la Croix de Chamrousse, et la limite de la neige
(function () {
    const root = document.getElementById('scene');
    if (!root) return;
    const P = 'assets/images/';

    // ---------- Relief stylisé (altitudes en mètres) ----------
    const smooth = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
    const bump = (x, z, cx, cz, r) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));
    function altitude(x, z) {
        let a = 212 + 1450 * smooth(-19, -5, x);                       // de la cuvette grenobloise au plateau
        a += 560 * bump(x, z, 8, -3, 5.5);                              // Croix de Chamrousse (2 253 m)
        a += 900 * smooth(10, 24, x) * (0.75 + 0.25 * Math.sin(z * 0.35 + 1)); // chaîne de Belledonne au loin
        a += 120 * bump(x, z, 2, 7, 4) * -1;                           // léger creux : la zone humide
        a += 45 * Math.sin(x * 0.9 + z * 0.6) + 35 * Math.sin(z * 1.3 - x * 0.4) + 25 * Math.sin(x * 2.1 + z * 1.7);
        return Math.max(a, 205);
    }
    const SCALE = 1 / 230;                         // 230 m d'altitude par unité : relief exagéré
    const H = (x, z) => altitude(x, z) * SCALE;
    const at = (x, z, dy = 0.8) => [x, H(x, z) + dy, z];

    let terrain = null;
    let trees = null;
    let snowFlakes = null;
    const LAPSE = 150;                             // ≈ +150 m de limite pluie-neige par degré
    const BASE_SNOW = 1200;                         // limite de la neige d'un jour d'hiver « type » (illustration)
    const snowLine = state => state.summer ? 99999 : BASE_SNOW + LAPSE * (state.warming || 0);
    const info = document.createElement('p');
    info.className = 'text-sm text-gray-600 bg-sky-50 border border-sky-100 rounded-xl px-4 py-3';

    function paint(state) {
        if (!terrain) return;
        const pos = terrain.geometry.attributes.position;
        const col = terrain.geometry.attributes.color;
        const line = snowLine(state);
        const c = { r: 0, g: 0, b: 0 };
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i), z = pos.getZ(i);
            const a = altitude(x, z);
            if (a < 420) Object.assign(c, { r: 0.50, g: 0.56, b: 0.44 });          // vallée urbanisée
            else if (a < 1600) Object.assign(c, { r: 0.20, g: 0.40, b: 0.24 });     // forêt de résineux
            else if (a < 2050) Object.assign(c, { r: 0.47, g: 0.62, b: 0.33 });     // alpages et pistes
            else Object.assign(c, { r: 0.56, g: 0.55, b: 0.52 });                   // roche
            const k = smooth(line - 60, line + 60, a);
            col.setXYZ(i, c.r + (0.97 - c.r) * k, c.g + (0.98 - c.g) * k, c.b + (1.0 - c.b) * k);
        }
        col.needsUpdate = true;
        if (snowFlakes) snowFlakes.visible = !state.summer;
        const station = 1700;
        const shown = Math.round(line / 10) * 10;
        info.innerHTML = state.summer
            ? '<i class="fas fa-sun text-amber-500 mr-2"></i><strong>Été :</strong> plus de neige, mais une station à près de 10 °C de moins qu\'en ville : un atout pour les citadins en quête de fraîcheur.'
            : `<i class="fas fa-snowflake text-sky-500 mr-2"></i>Limite de la neige ≈ <strong>${shown.toLocaleString('fr-FR')} m</strong>. ` +
              (line < station - 100 ? 'Le plateau de la station (≈ 1 700 m) est bien enneigé.'
                : line < station + 100 ? 'La station est tout juste à la limite : la neige devient incertaine.'
                : 'Le plateau de la station passe sous la limite : il pleut au lieu de neiger.');
    }

    Scene3D(root, {
        camera: { position: [-38, 24, 30], target: [-3, 5, 0], focusDistance: 18, minDistance: 8, maxDistance: 80 },
        shadowSize: 34,
        controls: [
            { type: 'toggle', id: 'summer', icon: 'fa-sun', label: 'Été', initial: false, onChange: (v, s) => paint(s) },
            { type: 'range', id: 'warming', where: 'below', label: 'Réchauffement', min: 0, max: 4, step: 0.5, initial: 0,
              format: v => `+${String(v).replace('.', ',')} °C`, onChange: (v, s) => paint(s) },
        ],
        build: ({ THREE: T, scene, mat, state }) => {
            // Terrain
            const geo = new T.PlaneGeometry(64, 40, 192, 120);
            geo.rotateX(-Math.PI / 2);
            const pos = geo.attributes.position;
            for (let i = 0; i < pos.count; i++) pos.setY(i, H(pos.getX(i), pos.getZ(i)));
            geo.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(pos.count * 3), 3));
            geo.computeVertexNormals();
            terrain = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: false }));
            terrain.castShadow = false; terrain.receiveShadow = true; terrain.userData.noShadow = true;
            scene.add(terrain);

            // Grenoble : petits immeubles dans la cuvette
            const city = mat(0xd6d3d1);
            for (let i = 0; i < 70; i++) {
                const x = -30 + Math.random() * 9, z = -14 + Math.random() * 28;
                const h = 0.15 + Math.random() * 0.45;
                const b = new T.Mesh(new T.BoxGeometry(0.45, h, 0.45), city);
                b.position.set(x, H(x, z) + h / 2, z);
                scene.add(b);
            }
            // La station : chalets et résidences sur le plateau
            const chalet = mat(0xf8fafc), roof = mat(0x7f1d1d);
            [[-1.5, 0.5], [-0.6, 1.6], [0.4, 0.2], [-2.2, -0.8], [1.2, 1.3], [-0.8, -1.4]].forEach(([x, z]) => {
                const y = H(x, z);
                const b = new T.Mesh(new T.BoxGeometry(0.7, 0.45, 0.5), chalet); b.position.set(x, y + 0.22, z); scene.add(b);
                const r = new T.Mesh(new T.ConeGeometry(0.55, 0.3, 4), roof); r.position.set(x, y + 0.6, z); r.rotation.y = Math.PI / 4; scene.add(r);
            });
            // Télésiège : du plateau à la Croix de Chamrousse
            const from = [0.5, -0.5], to = [7.6, -3];
            const pts = [];
            for (let i = 0; i <= 8; i++) {
                const t = i / 8, x = from[0] + (to[0] - from[0]) * t, z = from[1] + (to[1] - from[1]) * t;
                const y = H(x, z);
                const pole = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.9, 8), mat(0x475569)); pole.position.set(x, y + 0.45, z); scene.add(pole);
                pts.push(new T.Vector3(x, y + 0.9, z));
            }
            const cable = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: 0x111827 }));
            scene.add(cable);
            // Piste de VTT (tracé rouge)
            const trail = [];
            for (let i = 0; i <= 40; i++) {
                const t = i / 40, x = 6.5 - 7 * t + Math.sin(t * 12) * 0.8, z = -4 + 7 * t;
                trail.push(new T.Vector3(x, H(x, z) + 0.06, z));
            }
            const tube = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(trail), 120, 0.07, 6), mat(0xb45309));
            tube.userData.noShadow = true; scene.add(tube);
            // Zone humide protégée (tourbière)
            const bog = new T.Mesh(new T.CircleGeometry(1.6, 32), mat(0x5b6b4a, { roughness: 0.3 }));
            bog.rotation.x = -Math.PI / 2; bog.position.set(2, H(2, 7) + 0.05, 7); bog.userData.noShadow = true; scene.add(bog);
            const water = new T.Mesh(new T.CircleGeometry(0.6, 24), mat(0x60a5fa, { roughness: 0.1 }));
            water.rotation.x = -Math.PI / 2; water.position.set(2.3, H(2, 7) + 0.07, 6.8); water.userData.noShadow = true; scene.add(water);

            // Forêt : des centaines de conifères (instanciés)
            const treeGeo = new T.ConeGeometry(0.13, 0.42, 6);
            treeGeo.translate(0, 0.21, 0);
            trees = new T.InstancedMesh(treeGeo, mat(0x14532d, { roughness: 0.9 }), 1600);
            const m = new T.Matrix4();
            let n = 0;
            for (let k = 0; k < 9000 && n < 1600; k++) {
                const x = -18 + Math.random() * 32, z = -19 + Math.random() * 38;
                const a = altitude(x, z);
                if (a < 500 || a > 1850) continue;
                if (Math.hypot(x + 0.5, z) < 3.2 || Math.hypot(x - 2, z - 7) < 2) continue; // station et tourbière
                const s = 0.7 + Math.random() * 0.6;
                m.makeScale(s, s, s).setPosition(x, H(x, z) - 0.02, z);
                trees.setMatrixAt(n++, m);
            }
            trees.count = n;
            scene.add(trees);

            // Flocons qui tombent (hiver)
            const flakes = new Float32Array(600 * 3);
            for (let i = 0; i < 600; i++) { flakes[i * 3] = -20 + Math.random() * 44; flakes[i * 3 + 1] = Math.random() * 14; flakes[i * 3 + 2] = -18 + Math.random() * 36; }
            const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(flakes, 3));
            snowFlakes = new T.Points(fg, new T.PointsMaterial({ color: 0xffffff, size: 0.12, transparent: true, opacity: 0.85 }));
            scene.add(snowFlakes);

            paint(state);
            root.querySelector('[data-scene-below]').appendChild(info);
        },
        update: (t, state, reduce) => {
            if (!snowFlakes || reduce || state.summer) return;
            const p = snowFlakes.geometry.attributes.position;
            for (let i = 0; i < p.count; i++) {
                let y = p.getY(i) - 0.03;
                if (y < 0) y = 14;
                p.setY(i, y);
            }
            p.needsUpdate = true;
        },
        hotspots: [
            { id: 'grenoble', position: at(-25, 0, 1.2), title: 'Grenoble, 212 m',
              text: "Notre point de départ, au fond de la cuvette grenobloise. De là, la route monte de près de 1 500 mètres jusqu'à la station : c'est cette proximité qui fait de Chamrousse le « stade de neige » des Grenoblois, et le sommet que l'on observe depuis la ville pour savoir s'il a neigé.",
              photo: P + 'IMG_0976.webp', thumb: P + 'thumbs/IMG_0976.webp', caption: 'En route vers la station.' },
            { id: 'station', position: at(-0.5, 0.3, 1.4), title: 'La station, ≈ 1 700 m',
              text: "En montagne, la température baisse en moyenne d'environ 0,65 °C tous les 100 mètres : près de 10 °C d'écart avec Grenoble. Le jour de notre visite, nous avons ressenti environ 11 °C de moins qu'en ville. Un handicap pour la neige quand le climat se réchauffe, mais un atout pour l'été. Faites glisser le curseur « Réchauffement » pour voir la limite de la neige monter.",
              photo: P + 'IMG_0977.webp', thumb: P + 'thumbs/IMG_0977.webp', caption: 'Le plateau et, au loin, les sommets de Belledonne.' },
            { id: 'croix', position: at(8, -3, 1.0), title: 'La Croix de Chamrousse, 2 253 m',
              text: "Le point culminant du domaine skiable, face aux sommets du massif de Belledonne. Un massif cristallin, né d'anciennes roches soulevées par les forces tectoniques puis sculptées par les glaciers.",
              photo: P + 'IMG_0997.webp', thumb: P + 'thumbs/IMG_0997.webp', caption: 'Les sommets de Belledonne.' },
            { id: 'remontees', position: at(4, -1.8, 1.6), title: 'Les remontées mécaniques',
              text: "Elles consomment beaucoup d'énergie, alors que la facture énergétique de la station explose. Quand la fréquentation est faible, Chamrousse en fait tourner moins, ce qui économise environ 25 % d'énergie. La neige de culture, elle, n'est plus produite qu'au strict nécessaire.",
              photo: P + 'IMG_1001.webp', thumb: P + 'thumbs/IMG_1001.webp', caption: 'Les remontées mécaniques hors saison.' },
            { id: 'vtt', position: at(3.5, 0.5, 1.0), title: 'Pistes de VTT et « 4 saisons »',
              text: "Pour moins dépendre de l'hiver, qui fait 97 % du chiffre d'affaires, la station développe le VTT, les tyroliennes ou la luge sur rail. Le pari reste difficile : environ 31 clients par jour au bike park l'été, contre jusqu'à 13 000 skieurs en hiver. Activez le mode « Été » pour voir la montagne sans neige.",
              photo: P + 'IMG_0999.webp', thumb: P + 'thumbs/IMG_0999.webp', caption: "Pistes de VTT, remontées et aires de pique-nique." },
            { id: 'tourbiere', position: at(2, 7, 1.0), title: 'La tourbière, un milieu protégé',
              text: "Une zone humide fragile, où poussent des plantes rares, très sensible au piétinement. Avec l'afflux de promeneurs l'été, la station interdit le bivouac sauvage et mise sur une signalétique pédagogique, dans le cadre de son label Flocon Vert.",
              photo: P + 'IMG_0991.webp', thumb: P + 'thumbs/IMG_0991.webp', caption: 'Un panneau de sensibilisation au cœur des espaces protégés.' },
        ],
    });
})();
