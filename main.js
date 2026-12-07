/* ============================================================
   lNan Photography — 交互脚本
   预加载 / 自定义光标 / 横向画廊 / 视差 / 主题
   ============================================================ */

/* ============================================================
   ★★★ 照片配置区 —— 在这里填你的照片路径 ★★★

   使用方法：
   1. 在 redesign 文件夹里建一个 photos 文件夹，把照片放进去
   2. 在下面把对应位置的路径改成你的照片文件名
   3. 留空字符串 '' 或删掉该行 → 该位置保持渐变色占位符
   4. 保存后刷新页面即可，HTML 完全不用动

   key 对应关系：
   hero      → 首页顶部主图
   w1 ~ w10  → 精选作品横向画廊的 10 张（按顺序）
   portrait  → 「关于我」里的肖像照
   ============================================================ */
const PHOTOS = {
    hero:     'photos/DSC_2793.jpg',   // 首页顶部主图
    w1:       'photos/DSC_3239.jpg',   // 精选作品 001
    w2:       'photos/DSC_2820.jpg',   // 精选作品 002
    w3:       'photos/DSC_0207.jpg',   // 精选作品 003
    w4:       'photos/DSC_0896.jpg',   // 精选作品 004
    w5:       'photos/2024-07-04.jpg', // 精选作品 005
    w6:       'photos/DSC_5910.jpg',   // 精选作品 006
    w7:       'photos/DSC_2821.JPG',   // 精选作品 007
    w8:       'photos/DSC_7382.jpg',   // 精选作品 008
    w9:       'photos/DSC_7413.jpg',   // 精选作品 009
    w10:      'photos/DSC_3382.jpg',   // 精选作品 010
    portrait: 'photos/DSC_5165.jpg',   // 关于我肖像
};

/* ============================================================
   ★★★ 抖音作品配置区 —— 每个对象对应一张作品卡片 ★★★

   link  → 抖音作品链接，点击卡片后在新标签页打开
   cover → 作品封面，支持本地路径或图片 URL
   title → 显示在封面下方的作品标题

   示例：
   { link: 'https://www.douyin.com/video/1234567890', cover: 'photos/douyin-01.jpg', title: '山城日落' },

   可以增删对象，页面会按数组顺序自动生成卡片。
   ============================================================ */
const DOUYIN_WORKS = [
    { link: '', cover: 'photos/DSC_7006.jpg', title: '枫叶' },
    { link: '', cover: 'photos/DSC_9971.jpg', title: '登山' },
    { link: '', cover: 'photos/DSC_0612.JPG', title: '日出' },
    { link: '', cover: 'photos/DSC_0384.jpg', title: '东山岛' },
];
/* ============================================================
   ★★★ 系列照片文件夹配置 ★★★

   key     对应 index.html 里的 data-series 属性值
   folder  照片所在文件夹（相对于项目根目录）
   prefix  照片文件名前缀
   ext     照片扩展名
   max     最多自动尝试加载的数量（1~max）

   使用方法：
   1. 在照片文件夹下建子文件夹，例如 photos/series/landscape/
   2. 把该系列的照片放进去，命名为 1.jpg, 2.jpg, 3.jpg…（从 1 开始的编号，最多 20 张）
   3. 刷新页面，点击系列即可在抽屉里看到所有照片
   4. 每个系列文件夹最多放 20 张；后续只需把新照片导入对应文件夹，刷新页面即可自动展示，无需改代码
   ============================================================ */
const SERIES_PHOTOS = {
    landscape:   { folder: 'photos/series/landscape', prefix: '', ext: '.jpg', max: 20 },
    street:      { folder: 'photos/series/street',      prefix: '', ext: '.jpg', max: 20 },
    portrait:    { folder: 'photos/series/portrait',    prefix: '', ext: '.jpg', max: 20 },
    astro:       { folder: 'photos/series/astro',       prefix: '', ext: '.jpg', max: 20 },
    documentary: { folder: 'photos/series/documentary', prefix: '', ext: '.jpg', max: 20 },
    macro:       { folder: 'photos/series/macro',       prefix: '', ext: '.jpg', max: 20 },
};
/* ============================================================ */

(function () {
    'use strict';

    /* ---------------- 图片预加载（进度条真实反映） ---------------- */
    function collectPreloadSrcs() {
        const srcs = new Set();
        Object.values(PHOTOS).forEach((s) => { if (s) srcs.add(s); });
        DOUYIN_WORKS.forEach((w) => { if (w.cover) srcs.add(w.cover); });
        // 系列图片不再预加载，点开系列时再按需加载，避免首屏卡顿
        return Array.from(srcs);
    }

    function preloadAllImages(srcs) {
        return new Promise((resolve) => {
            if (srcs.length === 0) { resolve(); return; }
            let completed = 0;
            const total = srcs.length;
            const update = () => {
                completed++;
                const pct = Math.round((completed / total) * 100);
                const counterEl = document.getElementById('preloader-counter');
                const lineEl = document.getElementById('preloader-line');
                if (counterEl) counterEl.textContent = String(pct).padStart(2, '0');
                if (lineEl) lineEl.style.width = pct + '%';
                if (completed >= total) resolve();
            };
            srcs.forEach((src) => {
                const img = new Image();
                img.onload = update;
                img.onerror = update; // 单张失败不阻塞整体，计为已完成
                img.src = src;
            });
        });
    }

    const preloadSrcs = collectPreloadSrcs();
    const preloadPromise = preloadAllImages(preloadSrcs);

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;

    /* ---------------- 照片填充（配置驱动） ---------------- */
    // 遍历 PHOTOS 配置，给页面上所有 data-photo="key" 的位置填充真实照片
    Object.keys(PHOTOS).forEach((key) => {
        const src = PHOTOS[key];
        if (!src) return;
        document.querySelectorAll(`[data-photo="${key}"]`).forEach((el) => {
            const img = new Image();
            img.alt = key;
            // 已在幕布阶段预加载进缓存，此处不再 lazy，滚动到位直接从缓存渲染
            img.decoding = 'async';

            img.addEventListener('load', () => {
                el.classList.add('has-photo');
                // 通知画廊重新计算布局（照片宽高可能改变总宽度）
                window.dispatchEvent(new CustomEvent('photo-loaded'));
            });

            img.addEventListener('error', () => {
                el.classList.remove('has-photo');
                el.textContent = `图片加载失败：${src}`;
                console.error(`[照片加载失败] ${key}: ${src}`);
            });

            // 先插入页面再加载，避免未挂载的懒加载图片一直不触发 load
            el.replaceChildren(img);
            img.src = src;
        });
    });

    /* ---------------- 抖音作品（链接 / 封面 / 标题） ---------------- */
    function renderDouyinWorks() {
        const grid = document.getElementById('douyin-grid');
        if (!grid) return;

        const fragment = document.createDocumentFragment();
        const placeholderClasses = ['ph-dusk', 'ph-street', 'ph-dawn', 'ph-astro'];

        DOUYIN_WORKS.forEach((work, index) => {
            const link = (work.link || '').trim();
            const coverSrc = (work.cover || '').trim();
            const title = (work.title || '').trim() || `抖音作品 ${index + 1}`;
            const card = document.createElement(link ? 'a' : 'article');
            card.className = 'douyin-card';

            if (link) {
                card.href = link;
                card.target = '_blank';
                card.rel = 'noopener noreferrer';
                card.dataset.cursor = 'link';
                card.setAttribute('aria-label', `在抖音查看：${title}`);
            }

            const cover = document.createElement('div');
            cover.className = `douyin-cover ph ${placeholderClasses[index % placeholderClasses.length]}`;

            const placeholder = document.createElement('span');
            placeholder.className = 'douyin-cover-placeholder';
            placeholder.textContent = '抖音封面';
            cover.appendChild(placeholder);

            if (coverSrc) {
                const img = new Image();
                img.alt = `${title} — 抖音作品封面`;
                // 已在幕布阶段预加载进缓存，此处不再 lazy，滚动到位直接从缓存渲染
                img.decoding = 'async';
                img.referrerPolicy = 'no-referrer';
                img.addEventListener('load', () => {
                    cover.classList.add('has-photo');
                });
                img.addEventListener('error', () => {
                    cover.classList.remove('has-photo');
                    placeholder.textContent = '封面加载失败';
                    cover.replaceChildren(placeholder);
                    console.error(`[抖音封面加载失败] ${index + 1}: ${coverSrc}`);
                });

                // 先插入页面再加载，避免未挂载的懒加载图片一直不触发 load
                cover.replaceChildren(img);
                img.src = coverSrc;
            }

            const info = document.createElement('div');
            info.className = 'douyin-info';

            const heading = document.createElement('h3');
            heading.className = 'douyin-title';
            heading.textContent = title;
            info.appendChild(heading);

            if (link) {
                const arrow = document.createElement('span');
                arrow.className = 'douyin-arrow';
                arrow.setAttribute('aria-hidden', 'true');
                arrow.textContent = '↗';
                info.appendChild(arrow);
            }

            card.append(cover, info);
            fragment.appendChild(card);
        });

        grid.replaceChildren(fragment);
    }

    renderDouyinWorks();

    /* ---------------- 系列照片抽屉 ---------------- */
    const drawer = document.getElementById('series-drawer');
    const drawerBackdrop = document.getElementById('drawer-backdrop');
    const drawerClose = document.getElementById('drawer-close');
    const drawerTitle = document.getElementById('drawer-title');
    const drawerGrid = document.getElementById('drawer-grid');
    const drawerEmpty = document.getElementById('drawer-empty');

    const lightbox = document.getElementById('lightbox');
    const lightboxBackdrop = document.getElementById('lightbox-backdrop');
    const lightboxClose = document.getElementById('lightbox-close');
    const lightboxPrev = document.getElementById('lightbox-prev');
    const lightboxNext = document.getElementById('lightbox-next');
    const lightboxImage = document.getElementById('lightbox-image');
    const lightboxCaption = document.getElementById('lightbox-caption');

    let currentSeriesKey = null;
    let lightboxImages = [];   // 当前系列的图片 src 列表
    let lightboxIndex = 0;     // 当前显示的索引

    function openDrawer(seriesKey, seriesName) {
        const cfg = SERIES_PHOTOS[seriesKey];
        if (!cfg || !drawer) return;

        currentSeriesKey = seriesKey;
        drawerTitle.textContent = seriesName || seriesKey;
        drawerGrid.innerHTML = '';
        drawerEmpty.style.display = 'none';
        drawer.classList.add('active');
        if (drawerBackdrop) drawerBackdrop.classList.add('active');
        document.body.style.overflow = 'hidden';

        loadSeriesPhotos(seriesKey, cfg);
    }

    function closeDrawer() {
        if (!drawer) return;
        drawer.classList.remove('active');
        if (drawerBackdrop) drawerBackdrop.classList.remove('active');
        document.body.style.overflow = '';
        currentSeriesKey = null;
        drawerGrid.innerHTML = '';
        lightboxImages = [];
    }

    function loadSeriesPhotos(seriesKey, cfg) {
        let loaded = 0;
        let consecutiveFails = 0;

        function attempt(i) {
            if (i > cfg.max || consecutiveFails >= 3) {
                if (loaded === 0) {
                    drawerEmpty.style.display = 'block';
                }
                return;
            }

            const fileName = `${cfg.prefix}${i}${cfg.ext}`;
            const src = `${cfg.folder}/${fileName}`;

            const img = new Image();
            img.alt = `${seriesKey} ${i}`;
            img.decoding = 'async';

            const card = document.createElement('div');
            card.className = 'drawer-card';
            const ph = document.createElement('div');
            ph.className = 'ph';
            card.appendChild(ph);
            drawerGrid.appendChild(card);

            img.addEventListener('load', () => {
                loaded++;
                consecutiveFails = 0;
                card.classList.add('has-photo');
                lightboxImages.push(src);
                const index = lightboxImages.length - 1;
                ph.replaceChildren(img);

                // 点击卡片全屏展示（捕获当前索引，避免始终打开最后一张）
                card.addEventListener('click', () => {
                    openLightbox(index);
                });

                attempt(i + 1);
            });

            img.addEventListener('error', () => {
                consecutiveFails++;
                card.remove();
                attempt(i + 1);
            });

            img.src = src;
        }

        attempt(1);
    }

    function openLightbox(index) {
        if (!lightboxImages.length || !lightbox) return;
        lightboxIndex = index;
        const src = lightboxImages[lightboxIndex];
        lightboxImage.innerHTML = `<img src="${src}" alt="全屏展示">`;
        lightboxCaption.textContent = `${lightboxIndex + 1} / ${lightboxImages.length}`;
        lightbox.classList.add('active');
        if (lightboxBackdrop) lightboxBackdrop.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeLightbox() {
        if (!lightbox) return;
        lightbox.classList.remove('active');
        if (lightboxBackdrop) lightboxBackdrop.classList.remove('active');
        document.body.style.overflow = '';
        lightboxImage.innerHTML = '';
    }

    function showLightboxImage(index) {
        const src = lightboxImages[index];
        lightboxImage.innerHTML = `<img src="${src}" alt="全屏展示">`;
        lightboxCaption.textContent = `${index + 1} / ${lightboxImages.length}`;
    }

    // 关闭抽屉：关闭按钮
    drawerClose.addEventListener('click', closeDrawer);

    // 关闭抽屉：点击遮罩层
    drawerBackdrop.addEventListener('click', closeDrawer);

    // 关闭抽屉：Esc 键
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && drawer.classList.contains('active')) {
            closeDrawer();
        }
    });

    // 关闭 lightbox
    lightboxClose.addEventListener('click', closeLightbox);
    lightboxBackdrop.addEventListener('click', closeLightbox);
    lightboxPrev.addEventListener('click', () => {
        lightboxIndex = (lightboxIndex - 1 + lightboxImages.length) % lightboxImages.length;
        showLightboxImage(lightboxIndex);
    });
    lightboxNext.addEventListener('click', () => {
        lightboxIndex = (lightboxIndex + 1) % lightboxImages.length;
        showLightboxImage(lightboxIndex);
    });

    // 打开抽屉：点击系列行
    document.querySelectorAll('.index-row[data-series]').forEach((row) => {
        const nameEl = row.querySelector('.index-name');
        row.addEventListener('click', () => {
            openDrawer(row.getAttribute('data-series'), nameEl ? nameEl.textContent : '');
        });
    });

    // 关闭抽屉：关闭按钮
    drawerClose.addEventListener('click', closeDrawer);

    // 关闭抽屉：点击遮罩层
    drawerBackdrop.addEventListener('click', closeDrawer);

    // 关闭抽屉：Esc 键
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && drawer.classList.contains('active')) {
            closeDrawer();
        }
    });

    /* ---------------- 主题 ---------------- */
    const html = document.documentElement;
    const themeToggle = document.getElementById('theme-toggle');

    function initTheme() {
        const saved = localStorage.getItem('lnan-theme');
        if (saved) {
            html.setAttribute('data-theme', saved);
        } else {
            html.setAttribute('data-theme', 'dark'); // 暗色优先
        }
    }

    themeToggle.addEventListener('click', () => {
        const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        html.setAttribute('data-theme', next);
        localStorage.setItem('lnan-theme', next);
    });

    initTheme();

    /* ---------------- Hero 视差 ---------------- */
    const heroImage = document.querySelector('.hero-image');

    function updateHeroParallax() {
        if (!heroImage || prefersReducedMotion) return;
        const y = window.scrollY;
        if (y < window.innerHeight * 1.2) {
            heroImage.style.transform = `translate3d(0, ${y * 0.25}px, 0)`;
        }
    }

    /* ---------------- 滚动帧调度 ---------------- */
    let ticking = false;
    function onScrollFrame(fn) {
        if (!ticking) {
            requestAnimationFrame(() => {
                fn();
                ticking = false;
            });
            ticking = true;
        }
    }

    /* ---------------- 导航滚动状态 ---------------- */
    const header = document.getElementById('site-header');

    function onHeaderScroll() {
        header.classList.toggle('scrolled', window.scrollY > 40);
    }

    function onScrollEffects() {
        onHeaderScroll();
        updateHeroParallax();
    }

    window.addEventListener('scroll', () => onScrollFrame(onScrollEffects), { passive: true });
    window.addEventListener('resize', () => onScrollFrame(onScrollEffects), { passive: true });
    onScrollEffects();

    /* ---------------- 移动端菜单 ---------------- */
    const menuToggle = document.getElementById('menu-toggle');
    const menuOverlay = document.getElementById('menu-overlay');

    menuToggle.addEventListener('click', () => {
        const open = menuOverlay.classList.toggle('active');
        menuToggle.classList.toggle('active', open);
        document.body.style.overflow = open ? 'hidden' : '';
    });

    menuOverlay.querySelectorAll('.menu-link').forEach((link) => {
        link.addEventListener('click', () => {
            menuOverlay.classList.remove('active');
            menuToggle.classList.remove('active');
            document.body.style.overflow = '';
        });
    });

    /* ---------------- 显示动画（IntersectionObserver） ---------------- */
    const revealEls = document.querySelectorAll('[data-reveal], [data-reveal-title]');
    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('revealed');
                revealObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    revealEls.forEach((el) => revealObserver.observe(el));

    function revealVisible() {
        revealEls.forEach((el) => {
            const r = el.getBoundingClientRect();
            if (r.top < window.innerHeight && r.bottom > 0) {
                el.classList.add('revealed');
            }
        });
    }

    /* ---------------- 横向画廊（惯性平滑拖拽） ---------------- */
    const galleryWrap = document.getElementById('gallery-wrap');
    const galleryTrack = document.getElementById('gallery-track');
    const galleryCounter = document.getElementById('gallery-counter');
    const galleryFill = document.getElementById('gallery-progress-fill');
    const gCards = galleryTrack.querySelectorAll('.g-card');
    const totalCards = gCards.length;

    let galleryShift = 0;        // 当前显示的位移（插值后）
    let galleryTarget = 0;       // 目标位移（拖拽直接改这个）
    let galleryMaxShift = 0;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartTarget = 0;
    let dragMoved = false;
    let rafId = null;

    function layoutGallery() {
        // 重置 transform 获取真实宽度
        const prevTransform = galleryTrack.style.transform;
        galleryTrack.style.transform = 'translate3d(0,0,0)';
        galleryTrack.offsetHeight; // 强制重排
        galleryMaxShift = Math.max(galleryTrack.scrollWidth - galleryWrap.clientWidth, 0);
        galleryTrack.style.transform = prevTransform;
        // 目标位移不超出新范围
        galleryTarget = Math.min(Math.max(galleryTarget, 0), galleryMaxShift);
    }

    // 逐帧插值渲染：当前值向目标值平滑靠近
    function renderLoop() {
        const diff = galleryTarget - galleryShift;
        // 差距很小时直接到位，停止循环
        if (Math.abs(diff) < 0.1) {
            galleryShift = galleryTarget;
            applyGalleryTransform();
            rafId = null;
            return;
        }
        galleryShift += diff * 0.12; // 插值系数：越小越柔，越大越跟手
        applyGalleryTransform();
        rafId = requestAnimationFrame(renderLoop);
    }

    function applyGalleryTransform() {
        galleryTrack.style.transform = `translate3d(${-galleryShift}px, 0, 0)`;
        const pct = galleryMaxShift > 0 ? galleryShift / galleryMaxShift : 0;
        galleryFill.style.width = (pct * 100).toFixed(1) + '%';
        const current = Math.min(Math.floor(pct * totalCards) + 1, totalCards);
        galleryCounter.textContent = String(current).padStart(2, '0') + ' / ' + String(totalCards).padStart(2, '0');
    }

    function startRenderLoop() {
        if (!rafId) rafId = requestAnimationFrame(renderLoop);
    }

    // 拖拽
    galleryWrap.addEventListener('pointerdown', (e) => {
        isDragging = true;
        dragMoved = false;
        dragStartX = e.clientX;
        dragStartTarget = galleryTarget;
        galleryWrap.classList.add('dragging');
        galleryWrap.setPointerCapture(e.pointerId);
        e.preventDefault();
    });

    galleryWrap.addEventListener('pointermove', (e) => {
        if (!isDragging) return;
        const dx = e.clientX - dragStartX;
        if (Math.abs(dx) > 4) dragMoved = true;
        galleryTarget = Math.min(Math.max(dragStartTarget - dx, 0), galleryMaxShift);
        startRenderLoop();
    });

    function endDrag() {
        if (!isDragging) return;
        isDragging = false;
        galleryWrap.classList.remove('dragging');
    }

    galleryWrap.addEventListener('pointerup', endDrag);
    galleryWrap.addEventListener('pointercancel', endDrag);

    // 拖拽后阻止误触点击
    galleryWrap.addEventListener('click', (e) => {
        if (dragMoved) {
            e.preventDefault();
            e.stopPropagation();
            dragMoved = false;
        }
    }, true);

    // 照片加载后重新计算布局
    window.addEventListener('photo-loaded', () => {
        layoutGallery();
        startRenderLoop();
    });
    window.addEventListener('load', layoutGallery);

    layoutGallery();
    applyGalleryTransform();
    window.addEventListener('resize', () => {
        layoutGallery();
        startRenderLoop();
    });

    /* ---------------- 数字滚动 ---------------- */
    const statNums = document.querySelectorAll('.stat-num');
    const statObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            statObserver.unobserve(el);
            const target = parseInt(el.getAttribute('data-count'), 10);
            const suffix = el.getAttribute('data-suffix') || '';
            const format = el.getAttribute('data-format');

            if (prefersReducedMotion) {
                el.textContent = formatStat(target, format) + suffix;
                return;
            }

            const duration = 1400;
            const startTime = performance.now();
            (function step(now) {
                const p = Math.min((now - startTime) / duration, 1);
                const eased = 1 - Math.pow(1 - p, 4);
                el.textContent = formatStat(Math.round(target * eased), format) + suffix;
                if (p < 1) requestAnimationFrame(step);
            })(startTime);
        });
    }, { threshold: 0.5 });

    statNums.forEach((el) => statObserver.observe(el));

    function formatStat(n, format) {
        if (format === 'wan') return (n / 10000) + ' 万';
        return n.toLocaleString();
    }

    /* ---------------- 实时时钟 ---------------- */
    const footerTime = document.getElementById('footer-time');
    const menuTime = document.getElementById('menu-time');

    function updateClock() {
        const now = new Date();
        const hh = String(now.getHours()).padStart(2, '0');
        const mm = String(now.getMinutes()).padStart(2, '0');
        if (footerTime) footerTime.textContent = `XIAMEN · ${hh}:${mm}`;
        if (menuTime) menuTime.textContent = `${hh}:${mm}`;
    }
    updateClock();
    setInterval(updateClock, 30000);

    /* ---------------- 平滑锚点（含导航偏移） ---------------- */
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', function (e) {
            const id = this.getAttribute('href');
            if (id === '#' || id === '#top') {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
                return;
            }
            const target = document.querySelector(id);
            if (target) {
                e.preventDefault();
                const top = target.getBoundingClientRect().top + window.pageYOffset - 60;
                window.scrollTo({ top, behavior: 'smooth' });
            }
        });
    });

    /* ---------------- 预加载（后台预加载，进度条走假进度） ---------------- */
    const preloader = document.getElementById('preloader');
    const counter = document.getElementById('preloader-counter');
    const loadLine = document.getElementById('preloader-line');

    // 后台预加载首屏图片（不阻塞揭幕）
    preloadPromise.catch(() => {});

    let progress = 0;
    const tick = setInterval(() => {
        progress = Math.min(progress + Math.random() * 12, 100);
        counter.textContent = String(Math.floor(progress)).padStart(2, '0');
        loadLine.style.width = progress + '%';
        if (progress >= 100) {
            clearInterval(tick);
            setTimeout(() => {
                preloader.classList.add('done');
                document.body.classList.add('loaded');
                // 幕布收起后触发首屏显示动画
                requestAnimationFrame(revealVisible);
            }, 300);
        }
    }, 90);

})();
