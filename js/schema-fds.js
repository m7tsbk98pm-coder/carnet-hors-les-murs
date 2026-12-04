// Schéma 3D : le Parvis des sciences et ses stands (disposition imaginée)
(function () {
    const root = document.getElementById('scene');
    if (!root) return;
    const P = 'assets/images/fds/';
    const anim = {};

    // Les stands sont disposés en arc de cercle autour du centre
    const R = 7.5;
    const spot = (i, n = 6) => { const a = Math.PI * (0.1 + 0.8 * i / (n - 1)); return [Math.cos(a) * R, -Math.sin(a) * R * 0.75 + 2]; };

    Scene3D(root, {
        camera: { position: [0, 14, 18.5], target: [0, 1, -1.2], focusDistance: 8, minDistance: 4, maxDistance: 40 },
        shadowSize: 14,
        build: ({ THREE: T, scene, mat }) => {
            const floor = new T.Mesh(new T.PlaneGeometry(120, 120), mat(0xdde3ec, { roughness: 0.95 }));
            floor.rotation.x = -Math.PI / 2; floor.userData.noShadow = true; floor.receiveShadow = true; scene.add(floor);
            // Allée centrale
            const rug = new T.Mesh(new T.CircleGeometry(5, 48), mat(0xc7d2fe, { roughness: 1 }));
            rug.rotation.x = -Math.PI / 2; rug.position.y = 0.01; rug.userData.noShadow = true; scene.add(rug);

            const stand = (i, color) => {
                const [x, z] = spot(i);
                const g = new T.Group();
                const table = new T.Mesh(new T.BoxGeometry(2.6, 0.9, 1.3), mat(0xffffff)); table.position.y = 0.45; g.add(table);
                const banner = new T.Mesh(new T.BoxGeometry(2.6, 1.8, 0.08), mat(color)); banner.position.set(0, 1.8, -0.9); g.add(banner);
                const pole1 = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 2.7, 8), mat(0x94a3b8)); pole1.position.set(-1.25, 1.35, -0.9); g.add(pole1);
                const pole2 = pole1.clone(); pole2.position.x = 1.25; g.add(pole2);
                g.position.set(x, 0, z);
                g.lookAt(0, 0, 4);
                scene.add(g);
                return g;
            };
            const onTable = (g, obj, dx = 0, dz = 0) => { obj.position.x += dx; obj.position.z += dz; obj.position.y += 0.9; g.add(obj); return obj; };

            // 1. STMicroelectronics : une plaquette de silicium couverte de puces
            const g1 = stand(0, 0x1d4ed8);
            const c = document.createElement('canvas'); c.width = c.height = 256;
            const ctx = c.getContext('2d');
            const grad = ctx.createLinearGradient(0, 0, 256, 256);
            grad.addColorStop(0, '#c084fc'); grad.addColorStop(0.5, '#38bdf8'); grad.addColorStop(1, '#a3e635');
            ctx.fillStyle = grad; ctx.fillRect(0, 0, 256, 256);
            ctx.strokeStyle = 'rgba(15,23,42,.55)'; ctx.lineWidth = 2;
            for (let k = 0; k <= 256; k += 16) { ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k, 256); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, k); ctx.lineTo(256, k); ctx.stroke(); }
            const tex = new T.CanvasTexture(c);
            tex.encoding = T.sRGBEncoding;
            const stand1 = new T.Mesh(new T.CylinderGeometry(0.12, 0.2, 0.5, 16), mat(0x334155)); stand1.position.y = 0.25; onTable(g1, stand1);
            const wafer = new T.Mesh(new T.CylinderGeometry(0.75, 0.75, 0.03, 64), [mat(0x9ca3af, { metalness: 0.8 }), new T.MeshStandardMaterial({ map: tex, metalness: 0.6, roughness: 0.25 }), mat(0x9ca3af)]);
            wafer.rotation.x = Math.PI / 2.4; wafer.position.y = 1.15; onTable(g1, wafer);
            anim.wafer = wafer;
            const ingot = new T.Mesh(new T.CylinderGeometry(0.25, 0.25, 0.9, 32), mat(0x6b7280, { metalness: 0.9, roughness: 0.2 })); ingot.rotation.z = Math.PI / 2; ingot.position.y = 0.25; onTable(g1, ingot, 0.85, 0.2);
            const sand = new T.Mesh(new T.ConeGeometry(0.35, 0.3, 24), mat(0xe9d8a6)); sand.position.y = 0.15; onTable(g1, sand, -0.9, 0.2);

            // 2. Bras robotisé collaboratif qui débouche un flacon
            const g2 = stand(1, 0x0f766e);
            const base = new T.Mesh(new T.CylinderGeometry(0.3, 0.35, 0.2, 24), mat(0xf1f5f9)); base.position.y = 0.1; onTable(g2, base);
            const arm = new T.Group(); arm.position.y = 0.2; onTable(g2, arm);
            const seg = (len, r) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, len, 16), mat(0xf8fafc)); m.position.y = len / 2; return m; };
            const shoulder = new T.Group(); arm.add(shoulder); shoulder.add(seg(0.8, 0.1));
            const elbow = new T.Group(); elbow.position.y = 0.8; shoulder.add(elbow); elbow.add(seg(0.7, 0.08));
            const joint = new T.Mesh(new T.SphereGeometry(0.13, 16, 12), mat(0x14b8a6)); elbow.add(joint);
            const wrist = new T.Mesh(new T.BoxGeometry(0.18, 0.12, 0.18), mat(0x14b8a6)); wrist.position.y = 0.72; elbow.add(wrist);
            const bottle = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 0.35, 16), mat(0xfde68a, { transparent: true, opacity: 0.85 })); bottle.position.y = 0.175; onTable(g2, bottle, 0.75, 0.25);
            const cap = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 0.08, 16), mat(0xdc2626)); cap.position.y = 0.39; onTable(g2, cap, 0.75, 0.25);
            Object.assign(anim, { shoulder, elbow, cap, arm });

            // 3. Caméra thermique face à une silhouette « chaude »
            const g3 = stand(2, 0xb91c1c);
            const cam = new T.Mesh(new T.BoxGeometry(0.4, 0.3, 0.5), mat(0x111827)); cam.position.y = 0.45; onTable(g3, cam, -0.7);
            const lens = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.12, 16), mat(0x334155)); lens.rotation.x = Math.PI / 2; lens.position.set(0, 0.45, 0.3); onTable(g3, lens, -0.7);
            const tripod = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.3, 8), mat(0x6b7280)); tripod.position.y = 0.15; onTable(g3, tripod, -0.7);
            const heat = new T.Group(); onTable(g3, heat, 0.6, 0.1);
            const warm = (r, g, b) => new T.MeshStandardMaterial({ color: new T.Color(r, g, b), emissive: new T.Color(r * 0.6, g * 0.3, b * 0.1) });
            const body = new T.Mesh(new T.CylinderGeometry(0.17, 0.2, 0.7, 16), warm(1, 0.55, 0.1)); body.position.y = 0.45; heat.add(body);
            const headH = new T.Mesh(new T.SphereGeometry(0.15, 16, 12), warm(1, 0.95, 0.6)); headH.position.y = 0.95; heat.add(headH);
            anim.heat = [body, headH];

            // 4. Maquette du synchrotron (ESRF) : l'anneau et ses lignes de lumière
            const g4 = stand(3, 0x7c3aed);
            const ring = new T.Mesh(new T.TorusGeometry(0.7, 0.06, 12, 64), mat(0xcbd5e1, { metalness: 0.6 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.1; onTable(g4, ring);
            for (let k = 0; k < 10; k++) {
                const a = k / 10 * Math.PI * 2;
                const line = new T.Mesh(new T.BoxGeometry(0.5, 0.04, 0.04), mat(0xa78bfa));
                line.position.set(Math.cos(a) * 0.95, 0.1, Math.sin(a) * 0.95); line.rotation.y = -a + Math.PI / 2 - 0.5;
                onTable(g4, line);
            }
            const electron = new T.Mesh(new T.SphereGeometry(0.06, 12, 8), new T.MeshBasicMaterial({ color: 0xfacc15 })); electron.position.y = 0.1; onTable(g4, electron);
            anim.electron = electron;

            // 5. Générateur électrostatique (Van de Graaff) qui fait dresser les cheveux
            const g5 = stand(4, 0xca8a04);
            const col = new T.Mesh(new T.CylinderGeometry(0.1, 0.12, 0.9, 16), mat(0x9ca3af)); col.position.y = 0.45; onTable(g5, col, -0.4);
            const dome = new T.Mesh(new T.SphereGeometry(0.35, 32, 20), mat(0xe5e7eb, { metalness: 0.95, roughness: 0.15 })); dome.position.y = 1.1; onTable(g5, dome, -0.4);
            const head5 = new T.Mesh(new T.SphereGeometry(0.16, 16, 12), mat(0xf5d0a9)); head5.position.y = 0.75; onTable(g5, head5, 0.5);
            const hairs = new T.Group(); hairs.position.y = 0.75; onTable(g5, hairs, 0.5);
            for (let k = 0; k < 18; k++) {
                const h = new T.Mesh(new T.CylinderGeometry(0.01, 0.01, 0.25, 4), mat(0x78350f));
                const a = k / 18 * Math.PI * 2, tilt = 0.6;
                h.position.set(Math.cos(a) * 0.12, 0.2, Math.sin(a) * 0.12);
                h.rotation.set(Math.sin(a) * tilt, 0, -Math.cos(a) * tilt);
                hairs.add(h);
            }
            anim.hairs = hairs;

            // 6. G2Elab : un pylône électrique, des matériaux aux réseaux
            const g6 = stand(5, 0x15803d);
            const pylon = new T.Group(); onTable(g6, pylon);
            const steel = mat(0x64748b, { metalness: 0.6 });
            [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]].forEach(([x, z]) => {
                const leg = new T.Mesh(new T.CylinderGeometry(0.02, 0.03, 1.4, 6), steel); leg.position.set(x * 0.6, 0.7, z * 0.6); leg.rotation.set(-z * 0.25, 0, x * 0.25); pylon.add(leg);
            });
            [0.9, 1.15].forEach(y => { const arm6 = new T.Mesh(new T.BoxGeometry(0.9, 0.03, 0.05), steel); arm6.position.y = y; pylon.add(arm6); });
            const wire = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 2.4, 4), mat(0x111827)); wire.rotation.z = Math.PI / 2; wire.position.y = 0.88; pylon.add(wire);
            const bulb = new T.Mesh(new T.SphereGeometry(0.12, 16, 12), new T.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.6 })); bulb.position.set(0.8, 0.12, 0.3); onTable(g6, bulb);
            anim.bulb = bulb;

            // Panneau central
            const sign = new T.Mesh(new T.BoxGeometry(2.6, 0.7, 0.08), mat(0x3730a3)); sign.position.set(0, 2.6, -5.2); scene.add(sign);
            const sp = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 2.3, 8), mat(0x94a3b8)); sp.position.set(0, 1.15, -5.2); scene.add(sp);
        },
        update: (t, state, reduce) => {
            if (reduce) return;
            if (anim.wafer) anim.wafer.rotation.z = t * 0.6;
            if (anim.shoulder) {
                const k = (Math.sin(t * 1.2) + 1) / 2;                    // 0 → 1 → 0
                anim.arm.rotation.y = -0.9 * k;
                anim.shoulder.rotation.z = -0.35 - 0.25 * k;
                anim.elbow.rotation.z = -1.1 + 0.3 * k;
                anim.cap.position.y = 0.9 + 0.39 + 0.25 * Math.max(0, Math.sin(t * 1.2));
            }
            if (anim.heat) { const p = 0.5 + 0.5 * Math.sin(t * 2); anim.heat.forEach(m => m.material.emissiveIntensity = 0.6 + 0.4 * p); }
            if (anim.electron) { const a = t * 2.5; anim.electron.position.x = Math.cos(a) * 0.7; anim.electron.position.z = Math.sin(a) * 0.7; }
            if (anim.hairs) anim.hairs.scale.setScalar(1 + 0.12 * Math.sin(t * 6));
            if (anim.bulb) anim.bulb.material.emissiveIntensity = 0.5 + 0.5 * Math.abs(Math.sin(t * 1.5));
        },
        hotspots: [
            { id: 'st', position: [spot(0)[0], 2.9, spot(0)[1]], title: 'STMicroelectronics : du sable à la puce',
              text: "Le silicium est extrait de la silice du sable, purifié, fondu puis tiré en lingot, avant d'être découpé en plaquettes très fines sur lesquelles on grave des centaines de puces. Ces semi-conducteurs équipent nos téléphones, nos voitures et nos ordinateurs. Ce n'est pas un hasard si ce fabricant est implanté dans une région réputée pour ses micro et nanotechnologies.",
              photo: P + 'stmicro-wafers.webp', thumb: P + 'thumbs/stmicro-wafers.webp', caption: 'STMicroelectronics : du sable à la puce.' },
            { id: 'cobot', position: [spot(1)[0], 2.9, spot(1)[1]], title: 'Le bras robotisé collaboratif',
              text: "Il retire et replace des bouchons sur des flacons. Le geste paraît banal, mais il exige de répéter exactement le même mouvement, au bon endroit et avec la bonne force. Ce type de robot « collaboratif » travaille à côté des opérateurs, dans les usines qui remplissent et ferment des flacons à la chaîne.",
              photo: P + 'cobot-2.webp', thumb: P + 'thumbs/cobot-2.webp', caption: 'Un bras robotisé collaboratif en démonstration.' },
            { id: 'thermique', position: [spot(2)[0], 2.9, spot(2)[1]], title: 'Voir la chaleur',
              text: "Tout corps émet un rayonnement infrarouge, invisible à l'œil nu. La caméra thermique le capte et le traduit en couleurs : les zones les plus chaudes, comme le visage, apparaissent les plus claires.",
              photo: P + 'camera-thermique-1.webp', thumb: P + 'thumbs/camera-thermique-1.webp', caption: "Voir l'invisible grâce à une caméra thermique." },
            { id: 'esrf', position: [spot(3)[0], 2.9, spot(3)[1]], title: 'Le synchrotron européen (ESRF)',
              text: "L'un des grands instruments de Grenoble. Des électrons y tournent presque à la vitesse de la lumière dans un anneau de 844 mètres de circonférence et produisent des rayons X extrêmement brillants, envoyés vers des lignes de lumière pour observer la matière à l'échelle de l'atome.",
              photo: P + 'maquette-synchrotron.webp', thumb: P + 'thumbs/maquette-synchrotron.webp', caption: 'Maquette du synchrotron européen (ESRF).' },
            { id: 'electrostatique', position: [spot(4)[0], 2.9, spot(4)[1]], title: "L'électricité statique",
              text: "En touchant le générateur, le corps se charge en électricité. Tous les cheveux portent alors la même charge : ils se repoussent et se dressent sur la tête. C'est le même phénomène que la petite décharge ressentie en touchant une poignée de porte après avoir marché sur une moquette.",
              photo: P + 'electrostatique-1.webp', thumb: P + 'thumbs/electrostatique-1.webp', caption: "L'électricité statique fait dresser les cheveux." },
            { id: 'g2elab', position: [spot(5)[0], 2.9, spot(5)[1]], title: "G2Elab : l'électricité, des matériaux aux réseaux",
              text: "Le laboratoire de génie électrique de Grenoble explique le chemin de l'électricité, de sa production à nos prises. Un chiffre affiché sur le stand : 548 TWh produits en France en 2024, pour 410 TWh consommés. Ce sont ces réseaux que MasterGrid équipe, comme nous le verrons lors de notre troisième sortie.",
              photo: P + 'g2elab-2.webp', thumb: P + 'thumbs/g2elab-2.webp', caption: "G2Elab : l'électricité, des matériaux aux réseaux." },
        ],
    });
})();
