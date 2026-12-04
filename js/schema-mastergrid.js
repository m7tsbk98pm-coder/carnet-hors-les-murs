// Schéma 3D : un poste sous enveloppe métallique (PSEM), simplifié
(function () {
    const root = document.getElementById('scene');
    if (!root) return;
    const P = 'assets/images/mastergrid/';
    let shells = [];      // enveloppes rendues transparentes en « vue intérieure »
    let inner = [];       // conducteurs visibles seulement en vue intérieure
    let gasCart = null;

    Scene3D(root, {
        camera: { position: [15, 11, 18], target: [0, 3.8, 1.8], focusDistance: 11, minDistance: 5, maxDistance: 40 },
        shadowSize: 12,
        controls: [
            { type: 'toggle', id: 'inside', icon: 'fa-eye', label: "Voir l'intérieur", initial: false,
              onChange: on => {
                  shells.forEach(m => { m.material.transparent = on; m.material.opacity = on ? 0.18 : 1; m.material.depthWrite = !on; m.material.needsUpdate = true; });
                  inner.forEach(m => { m.visible = on; });
              } },
        ],
        build: ({ THREE: T, scene, mat }) => {
            const grey = () => mat(0xc9ccd1, { metalness: 0.35, roughness: 0.4 });
            const yellow = mat(0xf2c230, { roughness: 0.5 });
            const copper = mat(0xd08a4a, { metalness: 0.8, roughness: 0.3 });
            const steel = mat(0x7c8796, { metalness: 0.5 });
            const add = (geo, material, x, y, z, rx = 0, ry = 0, rz = 0, list) => {
                const m = new T.Mesh(geo, material);
                m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
                scene.add(m); if (list) list.push(m); return m;
            };

            // Sol de l'atelier et marquage jaune
            const floor = add(new T.PlaneGeometry(120, 120), mat(0xe5e7eb, { roughness: 0.9 }), 0, 0, 0, -Math.PI / 2);
            floor.userData.noShadow = true; floor.receiveShadow = true;
            [[-7.5, 0, 0.12, 14], [7.5, 0, 0.12, 14]].forEach(([x, , w, d]) => add(new T.BoxGeometry(w, 0.01, d), yellow, x, 0.01, 1.5).userData.noShadow = true);

            // Châssis
            add(new T.BoxGeometry(14, 0.25, 0.3), steel, 0, 0.6, -1.2);
            add(new T.BoxGeometry(14, 0.25, 0.3), steel, 0, 0.6, 0.6);
            for (let x = -6; x <= 6; x += 3) {
                add(new T.BoxGeometry(0.25, 0.6, 0.25), steel, x, 0.3, -1.2);
                add(new T.BoxGeometry(0.25, 0.6, 0.25), steel, x, 0.3, 0.6);
            }

            // 1. Double jeu de barres : deux tubes horizontaux
            [-1.2, 0.6].forEach(z => {
                const tube = add(new T.CylinderGeometry(0.48, 0.48, 13, 40), grey(), 0, 1.55, z, 0, 0, Math.PI / 2, shells);
                for (let x = -6; x <= 6; x += 3) add(new T.CylinderGeometry(0.6, 0.6, 0.14, 40), yellow, x, 1.55, z, 0, 0, Math.PI / 2);
                // trois conducteurs (les trois phases)
                [[0, 0.18], [0.16, -0.1], [-0.16, -0.1]].forEach(([dy, dz]) => {
                    const c = add(new T.CylinderGeometry(0.06, 0.06, 13, 12), copper, 0, 1.55 + dy, z + dz, 0, 0, Math.PI / 2, inner);
                    c.visible = false; c.userData.noShadow = true;
                });
                tube.userData.kind = 'bus';
            });

            // 2. Sectionneurs : blocs en croix au-dessus de chaque barre
            [-1.2, 0.6].forEach(z => {
                add(new T.SphereGeometry(0.55, 32, 20), grey(), 0, 2.55, z, 0, 0, 0, shells);
                add(new T.CylinderGeometry(0.38, 0.38, 1, 32), grey(), 0, 2.05, z, 0, 0, 0, shells);
                add(new T.CylinderGeometry(0.62, 0.62, 0.12, 32), yellow, 0, 2.1, z);
                // couvercle de visite
                add(new T.CylinderGeometry(0.3, 0.3, 0.2, 24), mat(0x94a3b8, { metalness: 0.6 }), 0.55, 2.55, z, 0, 0, Math.PI / 2);
            });
            // liaison horizontale vers le disjoncteur
            add(new T.CylinderGeometry(0.38, 0.38, 4.2, 32), grey(), 0, 2.55, 1.0, Math.PI / 2, 0, 0, shells);
            const link = add(new T.CylinderGeometry(0.05, 0.05, 4.2, 10), copper, 0, 2.55, 1.0, Math.PI / 2, 0, 0, inner);
            link.visible = false;

            // 3. Disjoncteur : grande enveloppe verticale
            add(new T.CylinderGeometry(0.72, 0.72, 4.4, 40), grey(), 0, 3.0, 3.2, 0, 0, 0, shells);
            add(new T.SphereGeometry(0.72, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), grey(), 0, 5.2, 3.2, 0, 0, 0, shells);
            [1.3, 3.0, 4.6].forEach(y => add(new T.CylinderGeometry(0.86, 0.86, 0.14, 40), yellow, 0, y, 3.2));
            const pole = add(new T.CylinderGeometry(0.12, 0.12, 3.6, 16), copper, 0, 3.1, 3.2, 0, 0, 0, inner);
            pole.visible = false;
            add(new T.BoxGeometry(0.5, 0.3, 0.3), mat(0x60a5fa), 0, 3.3, 3.2, 0, 0, 0, inner).visible = false; // chambre de coupure
            // pied du disjoncteur
            add(new T.BoxGeometry(1.4, 0.8, 1.4), steel, 0, 0.4, 3.2);

            // 4. Mécanisme de commande (armoire noire)
            add(new T.BoxGeometry(1.0, 1.5, 0.7), mat(0x1f2937, { roughness: 0.6 }), 1.25, 1.9, 3.2);
            add(new T.CylinderGeometry(0.18, 0.18, 0.08, 24), mat(0x22c55e), 1.77, 2.2, 3.2, 0, 0, Math.PI / 2);

            // 5. Densimètre SF6 (cadran) + chariot de traitement du gaz
            add(new T.CylinderGeometry(0.2, 0.2, 0.08, 24), mat(0xffffff), -0.78, 3.8, 3.2, 0, 0, Math.PI / 2);
            add(new T.CylinderGeometry(0.22, 0.22, 0.04, 24), mat(0xef4444), -0.83, 3.8, 3.2, 0, 0, Math.PI / 2);
            gasCart = new T.Group();
            const orange = mat(0xea580c, { roughness: 0.45 });
            const body = new T.Mesh(new T.BoxGeometry(1.6, 1.1, 1.0), orange); body.position.y = 0.85; gasCart.add(body);
            const screen = new T.Mesh(new T.BoxGeometry(0.5, 0.35, 0.02), mat(0x111827)); screen.position.set(0.3, 1.0, 0.51); gasCart.add(screen);
            [[-0.6, 0.4], [0.6, 0.4], [-0.6, -0.4], [0.6, -0.4]].forEach(([x, z]) => {
                const w = new T.Mesh(new T.CylinderGeometry(0.15, 0.15, 0.1, 16), mat(0x374151)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.15, z); gasCart.add(w);
            });
            const bottle = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 1.3, 20), mat(0x22c55e)); bottle.position.set(-1.0, 0.65, 0.2); gasCart.add(bottle);
            const hose = new T.Mesh(new T.TorusGeometry(0.9, 0.04, 8, 40, Math.PI), mat(0x111827)); hose.position.set(-1.3, 1.2, 0); hose.rotation.y = Math.PI / 2; gasCart.add(hose);
            gasCart.position.set(-3.2, 0, 4.2);
            gasCart.rotation.y = 0.5;
            scene.add(gasCart);

            // 6. Traversée isolante (sortie vers la ligne aérienne)
            add(new T.CylinderGeometry(0.38, 0.38, 2.4, 32), grey(), 0, 5.3, 4.4, Math.PI / 2, 0, 0, shells);
            const base = 5.6;
            add(new T.CylinderGeometry(0.32, 0.4, 3.6, 24), mat(0x6b2d1f, { roughness: 0.35 }), 0, 5.3 + 1.9, 5.6);
            for (let i = 0; i < 12; i++) add(new T.CylinderGeometry(0.62, 0.62, 0.07, 28), mat(0x7c3a26, { roughness: 0.35 }), 0, base + 0.15 + i * 0.28, 5.6);
            add(new T.CylinderGeometry(0.22, 0.22, 0.4, 16), mat(0x9ca3af, { metalness: 0.7 }), 0, 9.25, 5.6);

            // 7. Silhouette humaine (1,80 m) pour l'échelle, comme sur la maquette de MasterGrid
            const human = new T.Group();
            const hm = mat(0xf97316);
            const torso = new T.Mesh(new T.CylinderGeometry(0.22, 0.2, 0.75, 16), hm); torso.position.y = 1.2; human.add(torso);
            const head = new T.Mesh(new T.SphereGeometry(0.15, 16, 12), hm); head.position.y = 1.7; human.add(head);
            [-0.1, 0.1].forEach(x => { const leg = new T.Mesh(new T.CylinderGeometry(0.08, 0.08, 0.85, 10), hm); leg.position.set(x, 0.42, 0); human.add(leg); });
            human.position.set(3.2, 0, 3.6);
            scene.add(human);
        },
        update: (t, state, reduce) => {
            if (gasCart && !reduce) gasCart.children[1].material.emissive?.setHex(Math.sin(t * 3) > 0 ? 0x0f766e : 0x000000);
        },
        hotspots: [
            { id: 'barres', position: [-4.5, 2.3, -0.3], title: 'Le jeu de barres',
              text: "Ce sont les « autoroutes » du poste : deux gros tubes qui distribuent le courant entre les différents départs. Dans un poste blindé, les trois phases voyagent ensemble dans une enveloppe métallique remplie de gaz SF6 isolant. Activez « Voir l'intérieur » pour apercevoir les conducteurs.",
              photo: P + 'psem-assemblage-2.webp', thumb: P + 'thumbs/psem-assemblage-2.webp', caption: 'Les enveloppes d\'un poste blindé en cours d\'assemblage.' },
            { id: 'sectionneur', position: [0, 3.3, -0.3], title: 'Les sectionneurs',
              text: "Ils ouvrent ou ferment le circuit hors charge, pour isoler une partie du poste en toute sécurité avant une intervention. Leur montage occupe une zone dédiée de l'atelier, que nous avons visitée.",
              photo: P + 'montage-sectionneurs.webp', thumb: P + 'thumbs/montage-sectionneurs.webp', caption: 'La zone de montage des sectionneurs et des isolateurs.' },
            { id: 'disjoncteur', position: [0, 5.9, 3.2], title: 'Le disjoncteur',
              text: "C'est l'organe de protection : il coupe le courant, y compris lors d'un court-circuit, en quelques centièmes de seconde. À l'ouverture, un arc électrique se forme ; le SF6 sert justement à l'éteindre. En vue intérieure, la chambre de coupure apparaît en bleu.",
              photo: P + 'explication-psem.webp', thumb: P + 'thumbs/explication-psem.webp', caption: 'Notre guide présente un poste sous enveloppe métallique.' },
            { id: 'mecanisme', position: [1.8, 2.7, 3.2], title: 'Le mécanisme de commande',
              text: "Le « muscle » du disjoncteur : un ensemble de ressorts et de leviers qui l'ouvre ou le ferme à la demande, très vite. Dans l'atelier, ces mécanismes sont assemblés et réglés à la main.",
              photo: P + 'mecanisme-commande.webp', thumb: P + 'thumbs/mecanisme-commande.webp', caption: 'Un mécanisme de commande, réglé à la main.' },
            { id: 'sf6', position: [-3.2, 2.2, 4.2], focusTarget: [-1.6, 2, 3.8], title: 'Le gaz SF6 sous surveillance',
              text: "Chaque compartiment est rempli de SF6 sous pression et équipé d'un densimètre (le cadran rouge) qui alerte en cas de fuite. Lors des maintenances, un chariot de traitement récupère le gaz pour le recycler plutôt que de le relâcher : le SF6 est environ 24 000 fois plus réchauffant que le CO₂.",
              photo: P + 'chariot-sf6.webp', thumb: P + 'thumbs/chariot-sf6.webp', caption: 'Un chariot de traitement du gaz SF6.' },
            { id: 'traversee', position: [0, 9.6, 5.6], title: 'La traversée isolante',
              text: "Elle fait sortir le courant de l'enveloppe vers une ligne aérienne. Ses ailettes allongent le chemin qu'un courant de fuite devrait parcourir à sa surface, ce qui limite le risque d'amorçage.",
              photo: P + 'isolateurs.webp', thumb: P + 'thumbs/isolateurs.webp', caption: 'Des isolateurs prêts à être montés.' },
            { id: 'humain', position: [3.2, 2.2, 3.6], title: "À l'échelle humaine",
              text: "La silhouette mesure 1,80 m : un poste blindé dépasse largement la taille d'un homme, et pourtant il reste bien plus compact qu'un poste installé à l'air libre. Dans l'atelier, les techniciens montent ces enveloppes à la main, perchés sur des escabeaux.",
              photo: P + 'montage-psem.webp', thumb: P + 'thumbs/montage-psem.webp', caption: "Montage d'un poste blindé, sur escabeau." },
        ],
    });
})();
