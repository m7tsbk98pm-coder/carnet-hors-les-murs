// ==========================================
// EFFETS VISUELS (chargé après site.js sur toutes les pages)
// - héros immersifs : parallaxe, zoom lent, particules en profondeur, titre animé
// - cartes inclinées en 3D avec reflet, boutons « aimantés »
// - apparitions en 3D au défilement, carrousel 3D de souvenirs, confettis du quizz
// Tout est désactivé si l'utilisateur a demandé moins d'animations.
// ==========================================
function wow() {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const small = window.innerWidth < 768;
    const DPR = Math.min(window.devicePixelRatio || 1, 2);
    document.documentElement.classList.add('wow');

    const afterLoad = fn => document.readyState === 'complete' ? setTimeout(fn, 200) : addEventListener('load', () => setTimeout(fn, 200), { once: true });

    // Boucle d'animation qui ne tourne que lorsque l'élément est visible
    // (elle démarre une fois la page chargée, pour ne pas retarder le premier affichage)
    function whenVisible(el, draw) {
        let raf = null, on = false;
        const tick = t => { raf = null; if (!on) return; draw(t); raf = requestAnimationFrame(tick); };
        afterLoad(() => new IntersectionObserver(([e]) => {
            on = e.isIntersecting && !document.hidden;
            if (on && !raf) raf = requestAnimationFrame(tick);
        }).observe(el));
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) on = false;
            else if (el.getBoundingClientRect().bottom > 0 && !raf) { on = true; raf = requestAnimationFrame(tick); }
        });
    }

    // ---------- Confettis (exposé pour le quizz) ----------
    let confettiCanvas = null, confetti = [];
    window.wowConfetti = (x = innerWidth / 2, y = innerHeight / 3, n = 120) => {
        if (reduce) return;
        if (!confettiCanvas) {
            confettiCanvas = document.createElement('canvas');
            confettiCanvas.className = 'confetti-canvas';
            confettiCanvas.setAttribute('aria-hidden', 'true');
            document.body.appendChild(confettiCanvas);
        }
        const c = confettiCanvas, ctx = c.getContext('2d');
        c.width = innerWidth * DPR; c.height = innerHeight * DPR;
        const colors = ['#3730a3', '#6366f1', '#f97316', '#fbbf24', '#10b981', '#ec4899'];
        const running = confetti.length > 0;
        for (let i = 0; i < n; i++) {
            const a = Math.random() * Math.PI * 2, v = 4 + Math.random() * 9;
            confetti.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 6, r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.4,
                w: 6 + Math.random() * 6, h: 4 + Math.random() * 4, c: colors[i % colors.length], life: 0, tilt: Math.random() * Math.PI });
        }
        if (running) return;
        const step = () => {
            ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
            ctx.clearRect(0, 0, innerWidth, innerHeight);
            confetti = confetti.filter(p => p.life < 200 && p.y < innerHeight + 40);
            confetti.forEach(p => {
                p.life++; p.vy += 0.22; p.vx *= 0.985; p.vy *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.tilt += 0.1;
                ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
                ctx.scale(1, Math.cos(p.tilt)); // effet de feuille qui tourne sur elle-même
                ctx.globalAlpha = Math.min(1, (200 - p.life) / 40);
                ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
                ctx.restore();
            });
            if (confetti.length) requestAnimationFrame(step); else ctx.clearRect(0, 0, innerWidth, innerHeight);
        };
        requestAnimationFrame(step);
    };

    if (reduce) return;

    // ---------- Particules des héros (profondeur simulée) ----------
    const FX = {
        // Accueil : constellation reliée, qui suit la souris
        constellation(w, h) {
            const n = small ? 38 : 80;
            const pts = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, z: 0.3 + Math.random() * 0.7,
                vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25 }));
            return (ctx, t, m) => {
                const P = pts.map(p => {
                    p.x = (p.x + p.vx + w) % w; p.y = (p.y + p.vy + h) % h;
                    return { x: p.x + m.x * 40 * p.z, y: p.y + m.y * 30 * p.z, z: p.z };
                });
                ctx.lineWidth = 1;
                // Les traits sont regroupés par niveau d'opacité : quelques tracés par image au lieu d'un par trait
                const B = 7, paths = Array.from({ length: B }, () => new Path2D());
                for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
                    const dx = P[i].x - P[j].x, dy = P[i].y - P[j].y, d = dx * dx + dy * dy;
                    if (d < 14000) {
                        const k = Math.min(B - 1, Math.floor((1 - d / 14000) * P[i].z * B));
                        paths[k].moveTo(P[i].x, P[i].y); paths[k].lineTo(P[j].x, P[j].y);
                    }
                }
                paths.forEach((path, k) => { ctx.strokeStyle = `rgba(199,210,254,${((k + 0.5) / B) * 0.35})`; ctx.stroke(path); });
                P.forEach(p => {
                    ctx.fillStyle = `rgba(255,255,255,${0.35 + p.z * 0.6})`;
                    ctx.beginPath(); ctx.arc(p.x, p.y, 0.8 + p.z * 2.2, 0, 7); ctx.fill();
                });
                // Le curseur relie les points proches
                if (m.active) P.forEach(p => {
                    const dx = p.x - m.px, dy = p.y - m.py, d = dx * dx + dy * dy;
                    if (d < 26000) { ctx.strokeStyle = `rgba(251,146,60,${(1 - d / 26000) * 0.6})`; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(m.px, m.py); ctx.stroke(); }
                });
            };
        },
        // Chamrousse : neige en trois plans, poussée par la souris
        snow(w, h) {
            const n = small ? 90 : 190;
            const flakes = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, z: Math.random(), s: Math.random() * 6 }));
            return (ctx, t, m) => {
                flakes.forEach(f => {
                    const sp = 0.4 + f.z * 1.6;
                    f.y += sp; f.x += Math.sin(t / 1200 + f.s) * 0.4 * f.z + m.x * 1.2 * f.z;
                    if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
                    if (f.x > w + 5) f.x = -5; if (f.x < -5) f.x = w + 5;
                    const r = 0.6 + f.z * 2.6;
                    ctx.fillStyle = `rgba(255,255,255,${0.3 + f.z * 0.6})`;
                    ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, 7); ctx.fill();
                });
            };
        },
        // MasterGrid : étincelles qui montent et arcs électriques
        sparks(w, h) {
            const n = small ? 40 : 90;
            const sp = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, z: Math.random(), v: 0.3 + Math.random() }));
            let arc = null, next = 0;
            const bolt = (x1, y1, x2, y2, depth) => {
                if (depth === 0) return [[x1, y1], [x2, y2]];
                const mx = (x1 + x2) / 2 + (Math.random() - 0.5) * Math.hypot(x2 - x1, y2 - y1) * 0.35;
                const my = (y1 + y2) / 2 + (Math.random() - 0.5) * Math.hypot(x2 - x1, y2 - y1) * 0.35;
                return [...bolt(x1, y1, mx, my, depth - 1), ...bolt(mx, my, x2, y2, depth - 1).slice(1)];
            };
            return (ctx, t, m) => {
                sp.forEach(p => {
                    p.y -= p.v * (0.4 + p.z); p.x += Math.sin(t / 700 + p.v * 9) * 0.3;
                    if (p.y < -5) { p.y = h + 5; p.x = Math.random() * w; }
                    const flick = 0.5 + 0.5 * Math.sin(t / 90 + p.v * 50);
                    ctx.fillStyle = p.z > 0.6 ? `rgba(125,211,252,${0.3 + flick * 0.6})` : `rgba(251,191,36,${0.25 + flick * 0.5})`;
                    ctx.beginPath(); ctx.arc(p.x + m.x * 20 * p.z, p.y + m.y * 15 * p.z, 0.6 + p.z * 1.8, 0, 7); ctx.fill();
                });
                if (t > next) {
                    const x = Math.random() * w, y = Math.random() * h * 0.6;
                    arc = { pts: bolt(x, y, x + (Math.random() - 0.5) * w * 0.5, y + h * (0.2 + Math.random() * 0.3), 5), t0: t };
                    next = t + 1800 + Math.random() * 2600;
                }
                if (arc && t - arc.t0 < 260) {
                    const k = 1 - (t - arc.t0) / 260;
                    ctx.save();
                    ctx.shadowColor = '#7dd3fc'; ctx.shadowBlur = 18;
                    ctx.strokeStyle = `rgba(224,242,254,${k * (Math.random() > 0.3 ? 0.9 : 0.4)})`; ctx.lineWidth = 1.6;
                    ctx.beginPath(); arc.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
                    ctx.restore();
                }
            };
        },
        // Fête de la Science : molécules en 3D qui tournent en flottant
        molecules(w, h) {
            const shapes = [
                [[0, 0, 0], [1, 0.6, 0], [-1, 0.6, 0], [0, -1.1, 0.4]],
                [[0, 0, 0], [1.1, 0, 0], [-0.55, 0.95, 0], [-0.55, -0.95, 0], [0, 0, 1.1], [0, 0, -1.1]],
                [[-1.2, 0, 0], [0, 0, 0], [1.2, 0, 0], [0, 1, 0.5], [0, -1, -0.5]],
            ];
            const colors = ['#fca5a5', '#93c5fd', '#fde68a', '#a7f3d0', '#c4b5fd'];
            const mols = Array.from({ length: small ? 7 : 13 }, (_, i) => ({ s: shapes[i % shapes.length], x: Math.random() * w, y: Math.random() * h,
                z: 0.35 + Math.random() * 0.65, ax: Math.random() * 6, ay: Math.random() * 6, v: 0.15 + Math.random() * 0.3, c: i }));
            return (ctx, t, m) => {
                mols.sort((a, b) => a.z - b.z).forEach(o => {
                    o.y -= o.v * o.z; if (o.y < -60) { o.y = h + 60; o.x = Math.random() * w; }
                    const ax = o.ax + t / 2600, ay = o.ay + t / 1900, size = 14 + o.z * 26;
                    const cx = o.x + m.x * 40 * o.z, cy = o.y + m.y * 30 * o.z;
                    const P = o.s.map(([x, y, z]) => {
                        let y1 = y * Math.cos(ax) - z * Math.sin(ax), z1 = y * Math.sin(ax) + z * Math.cos(ax);
                        let x2 = x * Math.cos(ay) + z1 * Math.sin(ay), z2 = -x * Math.sin(ay) + z1 * Math.cos(ay);
                        const k = 3 / (3 + z2);
                        return { x: cx + x2 * size * k, y: cy + y1 * size * k, z: z2, k };
                    });
                    ctx.strokeStyle = `rgba(255,255,255,${0.25 * o.z + 0.1})`; ctx.lineWidth = 1 + o.z * 1.5;
                    P.slice(1).forEach(p => { ctx.beginPath(); ctx.moveTo(P[0].x, P[0].y); ctx.lineTo(p.x, p.y); ctx.stroke(); });
                    [...P].sort((a, b) => b.z - a.z).forEach((p, i) => {
                        const r = (i === P.length - 1 ? 1 : 0.8) * (3 + o.z * 6) * p.k;
                        const g = ctx.createRadialGradient(p.x - r / 3, p.y - r / 3, r / 6, p.x, p.y, r);
                        g.addColorStop(0, '#fff'); g.addColorStop(1, colors[(o.c + i) % colors.length]);
                        ctx.globalAlpha = 0.35 + o.z * 0.55; ctx.fillStyle = g;
                        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
                    });
                });
            };
        },
        // Conclusion : lucioles dorées
        fireflies(w, h) {
            const n = small ? 35 : 70;
            const f = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, z: Math.random(), a: Math.random() * 7, s: Math.random() * 7 }));
            return (ctx, t, m) => {
                f.forEach(p => {
                    p.a += (Math.random() - 0.5) * 0.15; p.x += Math.cos(p.a) * 0.5 * (0.4 + p.z); p.y += Math.sin(p.a) * 0.4 * (0.4 + p.z) - 0.1;
                    if (p.x < -10) p.x = w + 10; if (p.x > w + 10) p.x = -10; if (p.y < -10) p.y = h + 10; if (p.y > h + 10) p.y = -10;
                    const glow = 0.5 + 0.5 * Math.sin(t / 600 + p.s), x = p.x + m.x * 30 * p.z, y = p.y + m.y * 20 * p.z, r = 2 + p.z * 5;
                    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
                    g.addColorStop(0, `rgba(254,240,138,${0.3 + glow * 0.6})`); g.addColorStop(0.3, `rgba(251,191,36,${0.2 * glow})`); g.addColorStop(1, 'rgba(251,191,36,0)');
                    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 3, 0, 7); ctx.fill();
                });
            };
        },
    };

    document.querySelectorAll('[data-fx]').forEach(hero => {
        const make = FX[hero.dataset.fx];
        if (!make) return;
        const canvas = document.createElement('canvas');
        canvas.className = 'hero-fx';
        canvas.setAttribute('aria-hidden', 'true');
        const content = hero.querySelector('.z-10, .relative.max-w-6xl');
        content ? content.before(canvas) : hero.appendChild(canvas);
        const ctx = canvas.getContext('2d');
        let w, h, draw;
        const m = { x: 0, y: 0, tx: 0, ty: 0, px: 0, py: 0, active: false };
        const resize = () => {
            w = hero.clientWidth; h = hero.clientHeight;
            canvas.width = w * DPR; canvas.height = h * DPR;
            draw = make(w, h);
        };
        new ResizeObserver(resize).observe(hero);
        resize();
        hero.addEventListener('pointermove', e => {
            const r = hero.getBoundingClientRect();
            m.px = e.clientX - r.left; m.py = e.clientY - r.top; m.active = e.pointerType === 'mouse';
            m.tx = (m.px / r.width - 0.5) * 2; m.ty = (m.py / r.height - 0.5) * 2;
            hero.style.setProperty('--mx', `${m.px}px`); hero.style.setProperty('--my', `${m.py}px`);
        });
        hero.addEventListener('pointerleave', () => { m.tx = m.ty = 0; m.active = false; });
        whenVisible(hero, t => {
            m.x += (m.tx - m.x) * 0.05; m.y += (m.ty - m.y) * 0.05;
            ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
            ctx.clearRect(0, 0, w, h);
            draw(ctx, t, m);
        });
    });

    // ---------- Héros des carnets : parallaxe au défilement + zoom lent ----------
    document.querySelectorAll('header.parallax').forEach(hero => {
        // L'image peut déjà être dans la page (.hero-bg écrit dans le HTML, affichée sans attendre ce script)
        let bg = hero.querySelector(':scope > .hero-bg');
        const url = hero.style.backgroundImage;
        if (!url && !bg) return;
        hero.style.backgroundImage = 'none';
        hero.classList.add('hero-immersive');
        if (!bg) {
            bg = document.createElement('div');
            bg.className = 'hero-bg';
            bg.setAttribute('aria-hidden', 'true');
            bg.innerHTML = `<div class="hero-bg-img" style="background-image:${url.replace(/"/g, "'")}"></div>`;
            hero.prepend(bg);
        }
        const spot = document.createElement('div');
        spot.className = 'hero-spot';
        spot.setAttribute('aria-hidden', 'true');
        hero.querySelector('.z-10')?.before(spot);
        const content = hero.querySelector('.z-10');
        // Notre propre entrée remplace celle d'AOS, dont la transition lente freinerait la parallaxe
        if (content) { content.removeAttribute('data-aos'); content.removeAttribute('data-aos-duration'); content.classList.add('hero-in'); }
        const cue = hero.querySelector('.animate-bounce');
        let ticking = false;
        const update = () => {
            ticking = false;
            const y = window.scrollY, hh = hero.offsetHeight;
            if (y > hh * 1.2) return;
            bg.style.transform = `translate3d(0, ${y * 0.45}px, 0)`;
            if (content) { content.style.translate = `0 ${y * 0.25}px`; content.style.opacity = Math.max(0, 1 - y / (hh * 0.7)); }
            if (cue) cue.style.opacity = Math.max(0, 1 - y / 150);
        };
        window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
        update();
    });

    // Projecteur qui suit la souris sur l'accueil
    document.querySelectorAll('[data-fx="constellation"]').forEach(hero => {
        const spot = document.createElement('div');
        spot.className = 'hero-spot';
        spot.setAttribute('aria-hidden', 'true');
        hero.querySelector('.relative.max-w-6xl')?.before(spot);
    });

    // ---------- Titres qui se dévoilent mot par mot ----------
    document.querySelectorAll('header h1').forEach(h1 => {
        let i = 0;
        const walk = node => [...node.childNodes].forEach(n => {
            if (n.nodeType === 3) {
                const frag = document.createDocumentFragment();
                n.nodeValue.split(/( +)/).forEach(part => {
                    if (!part) return;
                    if (/^ +$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
                    const outer = document.createElement('span');
                    outer.className = 'word';
                    outer.innerHTML = `<span style="--i:${i++}"></span>`;
                    outer.firstChild.textContent = part;
                    frag.appendChild(outer);
                });
                n.replaceWith(frag);
            } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
        });
        walk(h1);
        h1.classList.add('words-ready');
    });

    // ---------- Polaroïds de l'accueil : flottent en 3D et suivent la souris ----------
    const mosaic = document.querySelector('header .polaroid')?.parentElement;
    if (mosaic) {
        mosaic.classList.add('mosaic-3d');
        mosaic.querySelectorAll('.polaroid').forEach((p, i) => {
            p.style.setProperty('--z', `${[60, 20, 90, 35][i % 4]}px`);
            p.style.animationDelay = `${-i * 1.3}s`;
        });
        if (finePointer) {
            const hero = mosaic.closest('header');
            hero.addEventListener('pointermove', e => {
                const r = hero.getBoundingClientRect();
                const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
                mosaic.style.rotate = `${-y} ${x} 0 ${Math.hypot(x, y) * 22}deg`;
            });
            hero.addEventListener('pointerleave', () => { mosaic.style.rotate = ''; });
        }
    }

    // ---------- Cartes inclinées en 3D avec reflet lumineux ----------
    document.querySelectorAll('[data-count]').forEach(n => n.closest('.rounded-xl')?.classList.add('key-card'));

    // ---------- Chiffres clés : jauge circulaire pour les pourcentages, reflet au passage ----------
    const keyIO = new IntersectionObserver(entries => entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('key-in'); keyIO.unobserve(e.target); }
    }), { threshold: 0.5 });
    document.querySelectorAll('.key-card').forEach((card, i) => {
        card.style.setProperty('--kd', `${(i % 4) * 120}ms`);
        const n = card.querySelector('[data-count]');
        const isPct = /%/.test(n.parentElement.textContent) && Number(n.dataset.count) <= 100;
        if (isPct) {
            const v = Number(n.dataset.count), C = 2 * Math.PI * 26;
            card.insertAdjacentHTML('afterbegin', `<svg class="key-gauge" viewBox="0 0 64 64" aria-hidden="true">
                <circle cx="32" cy="32" r="26" class="key-gauge-bg"/>
                <circle cx="32" cy="32" r="26" class="key-gauge-fg" style="stroke-dasharray:${C};--off:${C * (1 - v / 100)};--full:${C}"/></svg>`);
        }
        keyIO.observe(card);
    });
    if (finePointer) {
        const tiltables = document.querySelectorAll('.card-hover, #sommaire a, [data-tilt], .gallery-item, .key-card, main .polaroid');
        tiltables.forEach(el => {
            const max = el.matches('.gallery-item') ? 6 : 10;
            if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
            el.classList.add('tilt');
            const glare = document.createElement('span');
            glare.className = 'tilt-glare';
            glare.setAttribute('aria-hidden', 'true');
            el.appendChild(glare);
            el.addEventListener('pointermove', e => {
                const r = el.getBoundingClientRect();
                const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
                el.style.transition = 'transform .12s ease-out, box-shadow .3s';
                el.style.transform = `perspective(900px) rotateX(${(0.5 - y) * max}deg) rotateY(${(x - 0.5) * max}deg) translateY(-6px) scale(1.02)`;
                glare.style.background = `radial-gradient(circle at ${x * 100}% ${y * 100}%, rgba(255,255,255,.45), rgba(255,255,255,0) 55%)`;
                glare.style.opacity = 1;
            });
            el.addEventListener('pointerleave', () => {
                el.style.transition = 'transform .6s cubic-bezier(.2,.8,.2,1), box-shadow .3s';
                el.style.transform = '';
                glare.style.opacity = 0;
            });
        });

        // Boutons « aimantés » qui attirent le curseur
        document.querySelectorAll('header a.rounded-full, a.bg-brand.rounded-full, [data-magnetic]').forEach(btn => {
            btn.classList.add('magnetic');
            btn.addEventListener('pointermove', e => {
                const r = btn.getBoundingClientRect();
                btn.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.25}px ${(e.clientY - r.top - r.height / 2) * 0.35}px`;
            });
            btn.addEventListener('pointerleave', () => { btn.style.translate = ''; });
        });
    }

    // ---------- Apparitions en 3D au défilement ----------
    const reveal = [...document.querySelectorAll('.gallery-item, .post-figure, [data-reveal]')].filter(el => !el.hasAttribute('data-aos'));
    reveal.forEach(el => {
        el.classList.add('r3d');
        const sibs = [...el.parentElement.children];
        el.style.setProperty('--d', `${(sibs.indexOf(el) % 6) * 70}ms`);
    });
    const io = new IntersectionObserver(entries => entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('r3d-in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    reveal.forEach(el => io.observe(el));

    // Cartes « avant / après » : la seconde se retourne à l'arrivée
    const pairIO = new IntersectionObserver(entries => entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('is-in'); pairIO.unobserve(e.target); }
    }), { threshold: 0.35 });
    document.querySelectorAll('[data-reveal-pair]').forEach(el => pairIO.observe(el));

    // ---------- Fil du voyage : la ligne avance avec le défilement ----------
    document.querySelectorAll('[data-journey]').forEach(j => {
        const fill = j.querySelector('.journey-fill');
        const stops = [...j.querySelectorAll('.journey-stop')];
        let ticking = false;
        const update = () => {
            ticking = false;
            const r = j.getBoundingClientRect(), vh = innerHeight;
            // 0 quand le fil entre par le bas de l'écran, 1 quand il atteint le tiers supérieur
            const k = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.62)));
            fill.style.transform = `scaleX(${k})`;
            stops.forEach((st, i) => st.classList.toggle('is-on', k >= i / (stops.length - 1) - 0.02));
        };
        addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
        update();
    });

    // ---------- Carrousel 3D des souvenirs (accueil) ----------
    document.querySelectorAll('[data-ring]').forEach(stage => {
        const ring = stage.querySelector('.ring');
        const cards = [...ring.children];
        const n = cards.length;
        let radius, angle = 0, vel = 0.12, dragging = false, lastX = 0, moved = 0;
        const layout = () => {
            const cw = cards[0].offsetWidth;
            radius = Math.round((cw + 24) / (2 * Math.tan(Math.PI / n)));
            cards.forEach((c, i) => { c.style.transform = `rotateY(${(360 / n) * i}deg) translateZ(${radius}px)`; });
        };
        new ResizeObserver(layout).observe(stage);
        layout();
        stage.addEventListener('pointerdown', e => { dragging = true; moved = 0; lastX = e.clientX; });
        stage.addEventListener('pointermove', e => {
            if (!dragging) return;
            const dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx);
            // On ne capture le pointeur qu'une fois le glissement commencé, pour garder le clic sur les photos
            if (moved > 6 && !stage.hasPointerCapture(e.pointerId)) { stage.setPointerCapture(e.pointerId); stage.classList.add('is-dragging'); }
            vel = dx * 0.25; angle += vel;
        });
        const end = () => { dragging = false; stage.classList.remove('is-dragging'); };
        stage.addEventListener('pointerleave', () => { if (!stage.classList.contains('is-dragging')) dragging = false; });
        stage.addEventListener('pointerup', end);
        stage.addEventListener('pointercancel', end);
        // Un glissement ne doit pas ouvrir la photo
        stage.addEventListener('click', e => { if (moved > 6) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
        let lastY = window.scrollY;
        window.addEventListener('scroll', () => { angle += (window.scrollY - lastY) * 0.08; lastY = window.scrollY; }, { passive: true });
        whenVisible(stage, () => {
            if (!dragging) { vel += (0.12 - vel) * 0.02; angle += vel; }
            ring.style.transform = `translateZ(${-radius}px) rotateX(-6deg) rotateY(${-angle}deg)`;
            // Les photos de face sont plus lumineuses
            cards.forEach((c, i) => {
                const a = (((360 / n) * i - angle) % 360 + 360) % 360;
                const front = Math.cos(a * Math.PI / 180);
                c.style.filter = `brightness(${0.55 + 0.45 * Math.max(front, 0)})`;
                c.style.zIndex = Math.round(front * 100);
            });
        });
    });
}
// Après les scripts de page qui génèrent du contenu au chargement (équipe, avatars)
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wow); else wow();
