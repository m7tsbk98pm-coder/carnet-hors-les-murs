// Schéma 3D du bilan : nos trois sorties reliées aux quatre thèmes du cours
(function () {
    const root = document.getElementById('scene');
    if (!root) return;

    // Thèmes au centre, sorties en périphérie
    const THEMES = [
        { id: 'climat', color: 0x0ea5e9, a: -135 },
        { id: 'biodiversite', color: 0x10b981, a: -45 },
        { id: 'ressources', color: 0xf59e0b, a: 45 },
        { id: 'juste', color: 0xf43f5e, a: 135 },
    ];
    const SORTIES = [
        { id: 'chamrousse', color: 0x2563eb, a: -90 },
        { id: 'fds', color: 0xe11d48, a: 30 },
        { id: 'mastergrid', color: 0xea580c, a: 150 },
    ];
    const RT = 3.4, RS = 8;
    const polar = (r, deg) => [Math.cos(deg * Math.PI / 180) * r, Math.sin(deg * Math.PI / 180) * r];
    THEMES.forEach(t => { [t.x, t.z] = polar(RT, t.a); });
    SORTIES.forEach(s => { [s.x, s.z] = polar(RS, s.a); });

    const links = [];   // un arc par couple sortie × thème
    let core = null;
    const spin = [];

    Scene3D(root, {
        camera: { position: [0, 19, 24], target: [0, 1, 1], focusDistance: 11, minDistance: 6, maxDistance: 45 },
        shadowSize: 16,
        controls: [
            { type: 'toggle', id: 'liens', icon: 'fa-diagram-project', label: 'Voir les liens', initial: true,
              onChange: on => links.forEach(l => { l.tube.visible = on; l.pulse.visible = on; }) },
        ],
        build: ({ THREE: T, scene, mat }) => {
            const add = (geo, material, x, y, z, parent = scene) => { const m = new T.Mesh(geo, material); m.position.set(x, y, z); parent.add(m); return m; };
            const glow = c => new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.6, roughness: 0.3 });

            // Sol et anneaux
            const floor = add(new T.CircleGeometry(30, 64), mat(0xe8ebf3, { roughness: 0.95 }), 0, 0, 0);
            floor.rotation.x = -Math.PI / 2; floor.userData.noShadow = true; floor.receiveShadow = true;
            [RT, RS].forEach((r, i) => {
                const ring = add(new T.RingGeometry(r - 0.05, r + 0.05, 96), mat(i ? 0xc7d2fe : 0xa5b4fc, { roughness: 1 }), 0, 0.01, 0);
                ring.rotation.x = -Math.PI / 2; ring.userData.noShadow = true;
            });

            // Cœur : les transitions
            core = add(new T.IcosahedronGeometry(1.1, 0), new T.MeshStandardMaterial({ color: 0x4f46e5, emissive: 0x3730a3, emissiveIntensity: 0.5, metalness: 0.2, roughness: 0.25, flatShading: true }), 0, 2.2, 0);
            add(new T.CylinderGeometry(0.9, 1.1, 0.4, 32), mat(0xffffff), 0, 0.2, 0);

            // Socle commun
            const pedestal = (x, z, color, h = 0.35) => {
                add(new T.CylinderGeometry(1.15, 1.3, h, 40), mat(0xffffff), x, h / 2, z);
                const rim = add(new T.TorusGeometry(1.2, 0.06, 8, 48), glow(color), x, h, z); rim.rotation.x = Math.PI / 2; rim.userData.noShadow = true;
                return h;
            };

            // Thèmes
            const [climat, bio, ress, juste] = THEMES;
            let h = pedestal(climat.x, climat.z, climat.color);
            add(new T.CylinderGeometry(0.16, 0.16, 1.6, 20), mat(0xffffff, { transparent: true, opacity: 0.6 }), climat.x, h + 1.1, climat.z);
            add(new T.CylinderGeometry(0.09, 0.09, 1.3, 16), glow(climat.color), climat.x, h + 0.95, climat.z);
            add(new T.SphereGeometry(0.32, 24, 16), glow(climat.color), climat.x, h + 0.3, climat.z);

            h = pedestal(bio.x, bio.z, bio.color);
            add(new T.CylinderGeometry(0.12, 0.15, 0.6, 12), mat(0x92400e), bio.x, h + 0.3, bio.z);
            [[0.75, 0.9, 0.85], [0.58, 0.75, 1.35], [0.38, 0.6, 1.8]].forEach(([r, hh, y]) => add(new T.ConeGeometry(r, hh, 14), mat(bio.color), bio.x, h + y, bio.z));

            h = pedestal(ress.x, ress.z, ress.color);
            add(new T.SphereGeometry(0.5, 32, 20), glow(ress.color), ress.x, h + 0.75, ress.z);
            add(new T.ConeGeometry(0.47, 0.8, 32), glow(ress.color), ress.x, h + 1.35, ress.z);

            h = pedestal(juste.x, juste.z, juste.color);
            add(new T.CylinderGeometry(0.07, 0.1, 1.5, 12), mat(0x64748b), juste.x, h + 0.75, juste.z);
            const beam = new T.Group(); beam.position.set(juste.x, h + 1.5, juste.z); scene.add(beam);
            add(new T.BoxGeometry(1.8, 0.08, 0.08), mat(0x64748b), 0, 0, 0, beam);
            [-0.85, 0.85].forEach(dx => {
                add(new T.CylinderGeometry(0.015, 0.015, 0.5, 6), mat(0x94a3b8), dx, -0.25, 0, beam);
                add(new T.CylinderGeometry(0.32, 0.22, 0.08, 24), glow(juste.color), dx, -0.5, 0, beam);
            });
            spin.push({ obj: beam, f: t => { beam.rotation.z = Math.sin(t * 0.8) * 0.12; } });

            // Sorties
            const [cham, fds, mg] = SORTIES;
            h = pedestal(cham.x, cham.z, cham.color, 0.25);
            add(new T.ConeGeometry(1.15, 2.2, 7), mat(0x64748b, { flatShading: true }), cham.x, h + 1.1, cham.z);
            add(new T.ConeGeometry(0.55, 0.9, 7), mat(0xffffff, { flatShading: true }), cham.x, h + 1.8, cham.z);
            add(new T.ConeGeometry(0.6, 1.3, 7), mat(0x475569, { flatShading: true }), cham.x + 0.8, h + 0.65, cham.z + 0.3);
            [[-0.7, 0.4], [-0.9, -0.3], [0.2, 0.9]].forEach(([dx, dz]) => add(new T.ConeGeometry(0.18, 0.55, 8), mat(0x166534), cham.x + dx, h + 0.28, cham.z + dz));

            h = pedestal(fds.x, fds.z, fds.color, 0.25);
            add(new T.SphereGeometry(0.75, 32, 24), mat(0xffffff, { transparent: true, opacity: 0.45, roughness: 0.1 }), fds.x, h + 0.75, fds.z);
            add(new T.SphereGeometry(0.62, 32, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), glow(fds.color), fds.x, h + 0.75, fds.z);
            add(new T.CylinderGeometry(0.2, 0.25, 0.9, 20), mat(0xffffff, { transparent: true, opacity: 0.5 }), fds.x, h + 1.8, fds.z);
            const mol = new T.Group(); mol.position.set(fds.x, h + 2.8, fds.z); scene.add(mol);
            [[0, 0, 0, 0xfca5a5], [0.45, 0.25, 0, 0x93c5fd], [-0.45, 0.25, 0, 0x93c5fd], [0, -0.4, 0.3, 0xfde68a]].forEach(([x, y, z, c]) => add(new T.SphereGeometry(0.16, 16, 12), mat(c), x, y, z, mol));
            spin.push({ obj: mol, f: t => { mol.rotation.y = t * 0.9; mol.rotation.x = Math.sin(t * 0.5) * 0.4; } });

            h = pedestal(mg.x, mg.z, mg.color, 0.25);
            const steel = mat(0x94a3b8, { metalness: 0.4 });
            [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]].forEach(([dx, dz]) => {
                const leg = add(new T.CylinderGeometry(0.05, 0.07, 3.2, 6), steel, mg.x + dx * 0.6, h + 1.6, mg.z + dz * 0.6);
                leg.rotation.z = -dx * 0.12; leg.rotation.x = dz * 0.12;
            });
            [2.3, 3.0].forEach((y, i) => add(new T.BoxGeometry(i ? 1.6 : 2.2, 0.08, 0.08), steel, mg.x, h + y, mg.z));
            [-1, 0, 1].forEach(k => add(new T.CylinderGeometry(0.07, 0.07, 0.4, 10), glow(mg.color), mg.x + k * 0.95, h + 2.05, mg.z));

            // Liens : un arc lumineux de chaque sortie vers chaque thème
            SORTIES.forEach(s => THEMES.forEach(t => {
                const a = new T.Vector3(s.x, 1.2, s.z), b = new T.Vector3(t.x, 1.6, t.z);
                const mid = a.clone().add(b).multiplyScalar(0.5); mid.y += 3.2;
                const curve = new T.QuadraticBezierCurve3(a, mid, b);
                const material = new T.MeshBasicMaterial({ color: t.color, transparent: true, opacity: 0.55 });
                const tube = new T.Mesh(new T.TubeGeometry(curve, 48, 0.035, 6, false), material);
                tube.userData.noShadow = true; scene.add(tube);
                const pulse = new T.Mesh(new T.SphereGeometry(0.13, 12, 10), new T.MeshBasicMaterial({ color: t.color }));
                pulse.userData.noShadow = true; scene.add(pulse);
                links.push({ s: s.id, t: t.id, curve, tube, pulse, off: Math.random(), on: true });
            }));
        },
        update: (t, state, reduce) => {
            if (core) { core.rotation.y = t * 0.4; core.rotation.x = Math.sin(t * 0.3) * 0.3; core.position.y = 2.2 + (reduce ? 0 : Math.sin(t * 1.2) * 0.12); }
            if (!reduce) spin.forEach(s => s.f(t));
            links.forEach(l => {
                const k = reduce ? 0.5 : (t * 0.25 + l.off) % 1;
                l.pulse.position.copy(l.curve.getPoint(k));
                l.tube.material.opacity = l.on ? 0.7 : 0.08;
                l.pulse.material.opacity = l.on ? 1 : 0.1;
                l.pulse.material.transparent = !l.on;
            });
        },
        // Sélection : seuls les liens du point choisi restent allumés
        onSelect: id => {
            links.forEach(l => { l.on = l.s === id || l.t === id; });
        },
        hotspots: [
            { id: 'chamrousse', position: [SORTIES[0].x, 3.4, SORTIES[0].z], title: 'Chamrousse',
              text: "Une station de moyenne montagne en première ligne du réchauffement. Elle protège une tourbière millénaire, limite sa neige de culture face à une facture d'énergie multipliée par 3,6, et finance tout sans subvention. Notre Pass VIP y mise sur le covoiturage.",
              photo: 'assets/images/IMG_0978.webp', thumb: 'assets/images/thumbs/IMG_0978.webp', caption: 'Le panorama sur Belledonne depuis Chamrousse.' },
            { id: 'fds', position: [SORTIES[1].x, 3.6, SORTIES[1].z], title: 'Fête de la Science',
              text: "La science pour mesurer et comprendre avant d'agir. Nos assiettes de demain, avec moins de viande et plus de végétal ; le passage du sable à la puce chez STMicroelectronics ; et une alimentation de qualité qui reste une question d'accès.",
              photo: 'assets/images/fds/table-ronde-1.webp', thumb: 'assets/images/fds/thumbs/table-ronde-1.webp', caption: 'La table ronde à La Casemate.' },
            { id: 'mastergrid', position: [SORTIES[2].x, 3.9, SORTIES[2].z], title: 'MasterGrid',
              text: "Le SF6, environ 24 000 fois plus réchauffant que le CO2, à confiner et à remplacer. Rénover plutôt que construire, 60 % du chiffre d'affaires dans la maintenance, des alternants embauchés et la sécurité affichée chaque jour.",
              photo: 'assets/images/mastergrid/hall-haute-tension.webp', thumb: 'assets/images/mastergrid/thumbs/hall-haute-tension.webp', caption: 'Le hall haute tension de MasterGrid.' },
            { id: 'climat', position: [THEMES[0].x, 2.9, THEMES[0].z], title: 'Thème : le climat',
              text: "Chamrousse en première ligne, avec ses dameuses au carburant d'huiles de friture ; la science qui mesure le réchauffement ; le SF6 de MasterGrid, le gaz à effet de serre le plus puissant connu.",
              photo: 'assets/images/mastergrid/bouteille-sf6.webp', thumb: 'assets/images/mastergrid/thumbs/bouteille-sf6.webp', caption: 'Une bouteille de SF6 chez MasterGrid.' },
            { id: 'biodiversite', position: [THEMES[1].x, 2.9, THEMES[1].z], title: 'Thème : la biodiversité',
              text: "La tourbière de Chamrousse et le label Flocon Vert ; des assiettes de demain avec moins de viande ; chez MasterGrid, rénover des sites existants plutôt que d'en construire de nouveaux.",
              photo: 'assets/images/IMG_0991.webp', thumb: 'assets/images/thumbs/IMG_0991.webp', caption: 'Un panneau de sensibilisation dans les espaces protégés de Chamrousse.' },
            { id: 'ressources', position: [THEMES[2].x, 2.9, THEMES[2].z], title: 'Thème : les ressources',
              text: "L'énergie de Chamrousse, dont la facture est multipliée par 3,6 ; le silicium tiré du sable chez STMicroelectronics ; des équipements que MasterGrid fait durer, la maintenance pesant 60 % de son chiffre d'affaires.",
              photo: 'assets/images/fds/stmicro-wafers.webp', thumb: 'assets/images/fds/thumbs/stmicro-wafers.webp', caption: 'Des plaquettes de silicium sur le stand de STMicroelectronics.' },
            { id: 'juste', position: [THEMES[3].x, 2.9, THEMES[3].z], title: 'Thème : la transition juste',
              text: "Une station sans subvention qui concilie emplois, prix et sobriété ; des légumes plus chers de 40 % en un an ; des alternants embauchés chez MasterGrid. Une transition n'a de sens que si elle ne laisse personne de côté.",
              photo: 'assets/images/IMG_1024.webp', thumb: 'assets/images/thumbs/IMG_1024.webp', caption: 'Notre affiche du Pass VIP, pensée pour rendre le covoiturage accessible.' },
        ],
    });
})();
