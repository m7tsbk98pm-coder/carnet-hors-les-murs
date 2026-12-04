// ==========================================
// CARTE INTERACTIVE DES SORTIES (accueil)
// Leaflet + fond OpenStreetMap. Le trajet se dessine dans l'ordre des sorties.
// ==========================================
// Leaflet et les tuiles ne sont chargés qu'à l'approche de la carte (rien au premier affichage de l'accueil).
(function carte() {
    const el = document.getElementById('carte-sorties');
    if (!el) return;
    const LEAFLET = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
    const fail = () => { el.innerHTML = '<p class="p-6 text-gray-500 text-center">La carte n\'a pas pu se charger.</p>'; };
    const load = () => new Promise((ok, ko) => {
        if (window.L) return ok();
        const sc = document.createElement('script');
        sc.src = LEAFLET; sc.onload = ok; sc.onerror = ko;
        document.head.appendChild(sc);
    });
    const go = () => load().then(() => (window.L ? init() : fail()), fail);
    if (!('IntersectionObserver' in window)) return go();
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); go(); } }, { rootMargin: '600px 0px' });
    io.observe(el);

    function init() {
    const list = document.querySelector('[data-carte-list]');

    const LIEUX = [
        { id: 'chamrousse', n: 1, couleur: '#2563eb', pos: [45.1262, 5.8770], titre: 'Chamrousse', lieu: 'Station du Recoin, 1 650 m', date: '23 sept. 2026',
          texte: 'Une station de moyenne montagne face au réchauffement.', photo: 'assets/images/thumbs/IMG_0985.webp', href: 'chamrousse.html' },
        { id: 'casemate', n: 2, couleur: '#e11d48', pos: [45.1979, 5.7321], titre: 'La Casemate', lieu: 'Fête de la Science, table ronde', date: '8 oct. 2026',
          texte: 'Interrogeons les assiettes d\'aujourd\'hui et goûtons celles de demain.', photo: 'assets/images/fds/thumbs/table-ronde-1.webp', href: 'fete-de-la-science.html' },
        { id: 'minatec', n: 2, couleur: '#e11d48', pos: [45.1952, 5.7086], titre: 'Maison Minatec', lieu: 'Fête de la Science, Parvis des sciences', date: 'Oct. 2026',
          texte: 'Plus de cinquante stands de l\'écosystème grenoblois.', photo: 'assets/images/fds/thumbs/stmicro-wafers.webp', href: 'fete-de-la-science.html' },
        { id: 'mastergrid', n: 3, couleur: '#ea580c', pos: [45.2019, 5.7127], titre: 'MasterGrid', lieu: 'Siège et usine, rue de la Néva', date: '3 déc. 2026',
          texte: 'La haute tension à taille humaine.', photo: 'assets/images/mastergrid/thumbs/hall-haute-tension.webp', href: 'mastergrid.html' },
    ];

    const touch = matchMedia('(pointer: coarse)').matches;
    const map = L.map(el, { scrollWheelZoom: false, dragging: !touch, zoomSnap: 0.25, attributionControl: true });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18, subdomains: 'abc',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">contributeurs OpenStreetMap</a>',
    }).addTo(map);
    // La molette ne zoome qu'après un clic sur la carte, pour ne pas piéger le défilement de la page
    map.on('click', () => map.scrollWheelZoom.enable());
    map.on('mouseout', () => map.scrollWheelZoom.disable());

    const bounds = L.latLngBounds(LIEUX.map(l => l.pos)).pad(0.15);
    map.fitBounds(bounds);

    const markers = {};
    LIEUX.forEach(l => {
        const icon = L.divIcon({ className: 'carte-pin-wrap', html: `<span class="carte-pin" style="--c:${l.couleur}">${l.n}</span>`, iconSize: [36, 36], iconAnchor: [18, 18], popupAnchor: [0, -16] });
        markers[l.id] = L.marker(l.pos, { icon, title: `${l.titre} (${l.date})`, riseOnHover: true }).addTo(map).bindPopup(`
            <div class="carte-popup">
                <img src="${l.photo}" alt="">
                <div class="text-xs font-bold uppercase tracking-wide" style="color:${l.couleur}">${l.date}</div>
                <div class="font-serif font-bold text-base text-gray-800">${l.titre}</div>
                <div class="text-xs text-gray-500 mb-1">${l.lieu}</div>
                <p class="text-sm text-gray-600 !my-1">${l.texte}</p>
                <a href="${l.href}" class="text-sm font-semibold">Lire le carnet <i class="fas fa-arrow-right ml-1"></i></a>
            </div>`, { maxWidth: 240 });
    });

    // Trajet dans l'ordre chronologique, qui se dessine quand la carte apparaît
    const route = L.polyline(LIEUX.map(l => l.pos), { color: '#3730a3', weight: 3, opacity: 0.8, dashArray: '8 10', className: 'carte-route' }).addTo(map);
    new IntersectionObserver(([e], obs) => {
        if (!e.isIntersecting) return;
        route.getElement()?.classList.add('is-drawn');
        obs.disconnect();
    }, { threshold: 0.4 }).observe(el);

    // Liste des étapes : survol et clic centrent la carte sur le lieu
    if (list) {
        list.addEventListener('click', e => {
            const b = e.target.closest('[data-lieu]');
            if (!b) return;
            const l = LIEUX.find(x => x.id === b.dataset.lieu);
            map.flyTo(l.pos, 14, { duration: 1.2 });
            map.once('moveend', () => markers[l.id].openPopup());
            list.querySelectorAll('[data-lieu]').forEach(x => x.classList.toggle('is-active', x === b));
        });
        list.querySelector('[data-reset]')?.addEventListener('click', () => { map.closePopup(); map.flyToBounds(bounds, { duration: 1 }); list.querySelectorAll('[data-lieu]').forEach(x => x.classList.remove('is-active')); });
    }
    }
})();
