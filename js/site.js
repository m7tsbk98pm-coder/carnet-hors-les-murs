// ==========================================
// DONNÉES COMMUNES DU SITE
// - NAV_LINKS : liens du menu
// - CARNETS   : les sorties (pied de page, « carnet suivant »)
// - TEAM      : les membres (page équipe + accueil)
// ==========================================
const NAV_LINKS = [
    { page: 'accueil', href: 'index.html', label: 'Accueil' },
    { page: 'carnets', href: 'index.html#destinations', label: 'Carnets' },
    { page: 'equipe', href: 'equipe.html', label: "L'équipe" },
];

const CARNETS = [
    { id: 'chamrousse', titre: 'Chamrousse', sousTitre: 'Héritage & Résilience', href: 'chamrousse.html', image: 'assets/images/thumbs/IMG_0985.webp', date: '23 septembre 2026' },
    { id: 'fds', titre: 'Fête de la Science', sousTitre: 'La science passe à table', href: 'fete-de-la-science.html', image: 'assets/images/fds/thumbs/table-ronde-1.webp', date: 'Octobre 2026' },
    { id: 'mastergrid', titre: 'MasterGrid', sousTitre: 'La haute tension à taille humaine', href: 'mastergrid.html', image: 'assets/images/mastergrid/thumbs/hall-haute-tension.webp', date: '3 décembre 2026' },
    { id: 'conclusion', titre: 'Notre bilan', sousTitre: 'Voyage au cœur des transitions', href: 'conclusion.html', image: 'assets/images/thumbs/IMG_0978.webp', date: 'Décembre 2026' },
];
const NB_SORTIES = 4;

// Photo : déposer le fichier dans assets/images/equipe/ avec le nom indiqué (format carré conseillé).
// "role" est facultatif : il s'affiche sous le nom s'il est rempli.
const TEAM = [
    { name: 'Timoté Leroy',       photo: 'timote-leroy.jpg',       role: '' },
    { name: 'Laura-Line Maillet', photo: 'laura-line-maillet.jpg', role: '' },
    { name: 'Bertille Regnier',   photo: 'bertille-regnier.jpg',   role: '' },
    { name: 'Aubin Talvat',       photo: 'aubin-talvat.jpg',       role: '' },
    { name: 'Killian Le Dimna',   photo: 'killian-le-dimna.jpg',   role: '' },
];

const initials = name => {
    const parts = name.split(' ');
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

// Avatar d'un membre : sa photo si elle existe, sinon ses initiales
function avatarHTML(member, sizeClasses, textClass) {
    return `
        <div class="relative ${sizeClasses} rounded-full overflow-hidden shadow-lg ring-4 ring-white flex-shrink-0">
            <img src="assets/images/equipe/thumbs/${member.photo.replace(/\.jpg$/, '.webp')}" width="400" height="400" loading="lazy" decoding="async" alt="Portrait de ${member.name}" class="w-full h-full object-cover" data-photo>
            <div class="photo-placeholder hidden avatar-fallback absolute inset-0 flex items-center justify-center text-brand-dark font-serif font-bold ${textClass}" aria-hidden="true">${initials(member.name)}</div>
        </div>`;
}

// Tant qu'une photo n'existe pas, on affiche l'emplacement de remplacement
function watchPhotos(root = document) {
    root.querySelectorAll('img[data-photo]').forEach(img => {
        const showPlaceholder = () => {
            img.classList.add('hidden');
            img.parentElement.querySelector('.photo-placeholder')?.classList.remove('hidden');
        };
        if (img.complete && img.naturalWidth === 0) showPlaceholder();
        img.addEventListener('error', showPlaceholder);
    });
}

// ==========================================
// MENU ET PIED DE PAGE COMMUNS
// ==========================================
(function renderLayout() {
    const current = document.body.dataset.page;

    // Lien d'évitement pour la navigation au clavier
    const main = document.querySelector('main');
    if (main) {
        main.id = main.id || 'contenu';
        const skip = document.createElement('a');
        skip.href = `#${main.id}`;
        skip.className = 'skip-link';
        skip.textContent = 'Aller au contenu';
        document.body.prepend(skip);
    }

    const header = document.getElementById('site-header');
    if (header) {
        const links = NAV_LINKS.map(l => {
            const active = l.page === current;
            return `<a href="${l.href}" class="${active ? 'text-brand' : 'text-gray-600 hover:text-brand'} transition"${active ? ' aria-current="page"' : ''}>${l.label}</a>`;
        }).join('');
        const mobileLinks = NAV_LINKS.map(l => {
            const active = l.page === current;
            return `<a href="${l.href}" class="block px-4 py-3 rounded-lg ${active ? 'bg-brand-light text-brand' : 'text-gray-700 hover:bg-gray-100'}">${l.label}</a>`;
        }).join('');
        const quizActive = current === 'jeu' || current === 'quizz';

        header.outerHTML = `
        <nav class="sticky top-0 bg-white/90 backdrop-blur shadow-md z-50" aria-label="Menu principal">
            <div class="max-w-6xl mx-auto px-4">
                <div class="flex justify-between items-center py-4">
                    <a href="index.html" class="font-bold text-xl font-serif text-brand-dark"><i class="fas fa-book-open mr-2" aria-hidden="true"></i>Carnet de Voyage.</a>
                    <div class="hidden md:flex space-x-6 text-sm font-semibold items-center">
                        ${links}
                        <button type="button" data-theme-toggle class="theme-toggle" aria-pressed="false" aria-label="Mode nuit en montagne" title="Mode nuit en montagne"><i class="fas fa-moon" aria-hidden="true"></i></button>
                        <a href="jeu.html" class="${quizActive ? 'bg-brand-dark' : 'bg-brand'} text-white px-4 py-2 rounded-full hover:bg-brand-dark transition"${current === 'jeu' ? ' aria-current="page"' : ''}><i class="fas fa-gamepad mr-2" aria-hidden="true"></i>Le Grand Jeu</a>
                    </div>
                    <div class="md:hidden flex items-center gap-1"><button type="button" data-theme-toggle class="theme-toggle" aria-pressed="false" aria-label="Mode nuit en montagne" title="Mode nuit en montagne"><i class="fas fa-moon" aria-hidden="true"></i></button>
                    <button id="menu-toggle" class="md:hidden text-brand-dark text-2xl w-10 h-10 flex items-center justify-center rounded-lg hover:bg-gray-100" aria-label="Ouvrir le menu" aria-expanded="false" aria-controls="mobile-menu">
                        <i class="fas fa-bars" aria-hidden="true"></i>
                    </button>
                    </div>
                </div>
                <div id="mobile-menu" class="hidden md:hidden pb-4 space-y-1 font-semibold">
                    ${mobileLinks}
                    <a href="jeu.html" class="block px-4 py-3 rounded-lg bg-brand text-white text-center mt-2"><i class="fas fa-gamepad mr-2" aria-hidden="true"></i>Le Grand Jeu</a>
                </div>
            </div>
        </nav>`;

        const toggle = document.getElementById('menu-toggle');
        const menu = document.getElementById('mobile-menu');
        const setOpen = open => {
            menu.classList.toggle('hidden', !open);
            toggle.setAttribute('aria-expanded', open);
            toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
            toggle.innerHTML = open ? '<i class="fas fa-xmark" aria-hidden="true"></i>' : '<i class="fas fa-bars" aria-hidden="true"></i>';
        };
        toggle.addEventListener('click', () => setOpen(menu.classList.contains('hidden')));
        menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setOpen(false)));

        // Mode nuit en montagne : mémorisé sur l'appareil
        const syncTheme = () => {
            const on = document.documentElement.classList.contains('nuit');
            document.querySelectorAll('[data-theme-toggle]').forEach(b => {
                b.setAttribute('aria-pressed', on);
                b.innerHTML = `<i class="fas ${on ? 'fa-sun' : 'fa-moon'}" aria-hidden="true"></i>`;
                b.title = b.ariaLabel = on ? 'Revenir au mode jour' : 'Mode nuit en montagne';
            });
        };
        document.querySelectorAll('[data-theme-toggle]').forEach(b => b.addEventListener('click', () => {
            const on = document.documentElement.classList.toggle('nuit');
            try { localStorage.setItem('carnet-theme', on ? 'nuit' : 'jour'); } catch (e) {}
            syncTheme();
        }));
        syncTheme();
    }

    const footer = document.getElementById('site-footer');
    if (footer) {
        const tags = (footer.dataset.tags || '').split('|').filter(Boolean)
            .map(t => `<span class="px-3 py-1 bg-gray-800 rounded text-sm">${t}</span>`).join('');
        const carnetLinks = CARNETS.map(c => `<li><a href="${c.href}" class="hover:text-white transition">${c.titre}</a></li>`).join('');
        footer.outerHTML = `
        <footer class="bg-gray-900 text-gray-400 mt-auto">
            ${tags ? `<div class="border-b border-gray-800"><div class="max-w-6xl mx-auto px-4 py-6 flex flex-wrap justify-center gap-3"><span class="text-xs uppercase tracking-widest text-gray-500 self-center mr-2">Notions mobilisées</span>${tags}</div></div>` : ''}
            <div class="max-w-6xl mx-auto px-4 py-12 grid gap-10 md:grid-cols-3 text-center md:text-left">
                <div>
                    <p class="font-serif text-xl text-white mb-2"><i class="fas fa-book-open mr-2" aria-hidden="true"></i>Carnet de Voyage</p>
                    <p class="text-sm leading-relaxed">Réalisé dans le cadre des sorties « Hors les Murs » de Grenoble École de Management.</p>
                </div>
                <div>
                    <p class="text-white font-semibold mb-3">Les carnets</p>
                    <ul class="space-y-2 text-sm">${carnetLinks}</ul>
                </div>
                <div>
                    <p class="text-white font-semibold mb-3">Le site</p>
                    <ul class="space-y-2 text-sm">
                        <li><a href="index.html" class="hover:text-white transition">Accueil</a></li>
                        <li><a href="equipe.html" class="hover:text-white transition">L'équipe</a></li>
                        <li><a href="jeu.html" class="hover:text-white transition">Le Grand Jeu</a></li>
                        <li><a href="quizz.html" class="hover:text-white transition">Le quizz (version texte)</a></li>
                    </ul>
                </div>
            </div>
            <div class="border-t border-gray-800 py-5 text-center text-xs text-gray-500">© 2026 · Carnet de Voyage · Grenoble École de Management</div>
        </footer>`;
    }
})();

// ==========================================
// TYPOGRAPHIE FRANÇAISE
// Espaces insécables avant : ; ! ? », après «, entre nombre et unité.
// Appliquée aussi au contenu ajouté plus tard (quizz, etc.).
// ==========================================
(function frenchTypography() {
    const NBSP = ' ', NNBSP = ' ';
    const fix = text => text
        .replace(/ ([;!?])/g, NNBSP + '$1')
        .replace(/ :(?=\s|$)/g, NBSP + ':')
        .replace(/ »/g, NBSP + '»')
        .replace(/« /g, '«' + NBSP)
        .replace(/(\d) (\d{3})(?!\d)/g, '$1' + NNBSP + '$2')
        .replace(/(\d) (%|€|M€|k€|TWh|kg|g|m\/s|h)(?=[\s.,)]|$)/g, '$1' + NBSP + '$2');
    const skip = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE']);
    const walk = root => {
        const it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
            acceptNode: n => skip.has(n.parentNode?.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
        });
        let node;
        while ((node = it.nextNode())) {
            const fixed = fix(node.nodeValue);
            if (fixed !== node.nodeValue) node.nodeValue = fixed;
        }
    };
    walk(document.body);
    new MutationObserver(muts => muts.forEach(m => {
        m.addedNodes.forEach(n => {
            if (n.nodeType === 1) walk(n);
            else if (n.nodeType === 3 && !skip.has(n.parentNode?.nodeName)) {
                const fixed = fix(n.nodeValue);
                if (fixed !== n.nodeValue) n.nodeValue = fixed;
            }
        });
    })).observe(document.body, { childList: true, subtree: true });
})();

// Animations au défilement
if (window.AOS) {
    AOS.init({ once: true, offset: 50, disable: () => matchMedia('(prefers-reduced-motion: reduce)').matches });
}

// Photos d'équipe (accueil, page équipe)
watchPhotos();

// ==========================================
// CARNETS : progression de lecture, repère d'étapes, carnet suivant
// ==========================================
(function readingProgress() {
    const bar = document.getElementById('reading-progress');
    if (!bar) return;
    const update = () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.width = max > 0 ? `${(window.scrollY / max) * 100}%` : '0';
    };
    window.addEventListener('scroll', update, { passive: true });
    update();
})();

// Repère d'étapes sur le côté (grand écran) : construit à partir du sommaire
(function stepRail() {
    const links = [...document.querySelectorAll('#sommaire a[href^="#post-"]')];
    if (!links.length) return;
    const steps = links.map(a => ({
        id: a.getAttribute('href').slice(1),
        label: a.querySelector('.step-label')?.textContent.trim() || a.textContent.trim(),
    }));

    const rail = document.createElement('nav');
    rail.className = 'step-rail hidden xl:flex';
    rail.setAttribute('aria-label', 'Étapes du carnet');
    rail.innerHTML = steps.map((s, i) => `
        <a href="#${s.id}" data-step="${s.id}" class="step-rail-item">
            <span class="step-rail-label">${s.label}</span>
            <span class="step-rail-dot">${i + 1}</span>
        </a>`).join('');
    document.body.appendChild(rail);

    const items = new Map([...rail.querySelectorAll('[data-step]')].map(a => [a.dataset.step, a]));
    const sections = steps.map(s => document.getElementById(s.id)).filter(Boolean);
    const sommaire = document.getElementById('sommaire');
    const end = document.getElementById('carnet-nav') || document.querySelector('footer');

    // Étape en cours = dernière étape dont le haut a dépassé le milieu de l'écran.
    // Le repère n'apparaît qu'entre la fin du sommaire et le bas du carnet.
    const update = () => {
        const middle = window.innerHeight * 0.5;
        let current = sections[0]?.id;
        sections.forEach(el => { if (el.getBoundingClientRect().top < middle) current = el.id; });
        items.forEach((a, key) => a.classList.toggle('is-active', key === current));
        const afterSommaire = sommaire.getBoundingClientRect().bottom < 0;
        const beforeEnd = !end || end.getBoundingClientRect().top > middle;
        rail.classList.toggle('is-visible', afterSommaire && beforeEnd);
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
})();

// Carte « carnet précédent / suivant » en bas des carnets
(function carnetNav() {
    const slot = document.getElementById('carnet-nav');
    if (!slot) return;
    const index = CARNETS.findIndex(c => c.id === slot.dataset.carnet);
    const prev = CARNETS[index - 1];
    const next = CARNETS[index + 1];
    const card = (c, dir) => `
        <a href="${c.href}" class="group flex items-center gap-4 bg-white rounded-2xl p-4 shadow-sm border border-gray-100 hover:shadow-lg hover:-translate-y-1 transition ${dir === 'next' ? 'sm:flex-row-reverse sm:text-right' : ''}">
            <img src="${c.image}" alt="" class="w-20 h-20 rounded-xl object-cover flex-shrink-0">
            <div>
                <div class="text-xs font-bold uppercase tracking-wide text-gray-500 mb-1">${dir === 'next' ? 'Carnet suivant <i class="fas fa-arrow-right ml-1"></i>' : '<i class="fas fa-arrow-left mr-1"></i> Carnet précédent'}</div>
                <div class="font-serif text-xl font-bold text-gray-800 group-hover:text-brand transition">${c.titre}</div>
                <div class="text-sm text-gray-500">${c.sousTitre}</div>
            </div>
        </a>`;
    const upcoming = `
        <div class="flex items-center gap-4 rounded-2xl p-4 border-2 border-dashed border-gray-200 text-gray-400 sm:flex-row-reverse sm:text-right">
            <div class="w-20 h-20 rounded-xl bg-gray-100 flex items-center justify-center flex-shrink-0"><i class="fas fa-compass text-2xl"></i></div>
            <div>
                <div class="text-xs font-bold uppercase tracking-wide mb-1">Prochaine sortie</div>
                <div class="font-serif text-xl font-bold">Bientôt en ligne</div>
            </div>
        </div>`;
    slot.innerHTML = `
        <div class="grid sm:grid-cols-2 gap-4">
            ${prev ? card(prev, 'prev') : '<div class="hidden sm:block"></div>'}
            ${next ? card(next, 'next') : (CARNETS.length < NB_SORTIES ? upcoming : '')}
        </div>`;
})();

// Bouton « retour en haut »
(function backToTop() {
    const btn = document.createElement('button');
    btn.className = 'back-to-top';
    btn.setAttribute('aria-label', 'Revenir en haut de la page');
    btn.innerHTML = '<i class="fas fa-arrow-up" aria-hidden="true"></i>';
    btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    document.body.appendChild(btn);
    const toggle = () => btn.classList.toggle('is-visible', window.scrollY > 800);
    window.addEventListener('scroll', toggle, { passive: true });
    toggle();
})();

// ==========================================
// VISIONNEUSE PHOTO
// Tout lien avec l'attribut data-lightbox s'ouvre en grand.
// ==========================================
(function lightbox() {
    const items = [...document.querySelectorAll('[data-lightbox]')];
    if (!items.length) return;

    const box = document.createElement('div');
    box.id = 'lightbox';
    box.className = 'fixed inset-0 z-[70] hidden flex-col items-center justify-center p-4';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Visionneuse photo');
    box.innerHTML = `
        <button data-lb="close" class="absolute top-4 right-4 text-white text-3xl w-12 h-12" aria-label="Fermer"><i class="fas fa-xmark"></i></button>
        <button data-lb="prev" class="absolute left-2 md:left-6 top-1/2 -translate-y-1/2 text-white text-3xl w-12 h-12" aria-label="Photo précédente"><i class="fas fa-chevron-left"></i></button>
        <button data-lb="next" class="absolute right-2 md:right-6 top-1/2 -translate-y-1/2 text-white text-3xl w-12 h-12" aria-label="Photo suivante"><i class="fas fa-chevron-right"></i></button>
        <img alt="" class="rounded-lg shadow-2xl object-contain">
        <p class="text-gray-200 mt-4 text-center max-w-2xl"></p>
        <p data-lb="count" class="text-gray-500 text-sm mt-1"></p>`;
    document.body.appendChild(box);

    const img = box.querySelector('img');
    const caption = box.querySelector('p');
    const count = box.querySelector('[data-lb="count"]');
    let index = 0;
    let lastFocus = null;

    const show = i => {
        index = (i + items.length) % items.length;
        const item = items[index];
        img.src = item.getAttribute('href');
        img.alt = item.querySelector('img')?.alt || '';
        caption.textContent = item.dataset.caption || '';
        count.textContent = `${index + 1} / ${items.length}`;
    };
    const open = i => {
        lastFocus = document.activeElement;
        show(i);
        box.classList.remove('hidden');
        box.classList.add('flex');
        document.body.style.overflow = 'hidden';
        box.querySelector('[data-lb="close"]').focus();
    };
    const close = () => {
        box.classList.add('hidden');
        box.classList.remove('flex');
        document.body.style.overflow = '';
        lastFocus?.focus();
    };

    items.forEach((item, i) => item.addEventListener('click', e => { e.preventDefault(); open(i); }));
    box.addEventListener('click', e => {
        const action = e.target.closest('[data-lb]')?.dataset.lb;
        if (action === 'close' || e.target === box) close();
        if (action === 'prev') show(index - 1);
        if (action === 'next') show(index + 1);
    });
    document.addEventListener('keydown', e => {
        if (box.classList.contains('hidden')) return;
        if (e.key === 'Escape') close();
        if (e.key === 'ArrowLeft') show(index - 1);
        if (e.key === 'ArrowRight') show(index + 1);
    });

    // Balayage gauche / droite sur mobile
    let startX = null;
    box.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', e => {
        if (startX === null) return;
        const dx = e.changedTouches[0].clientX - startX;
        if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
        startX = null;
    });
})();
