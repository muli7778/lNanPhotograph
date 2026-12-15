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
    hero:     'photos/top.jpg',   // 首页顶部主图
    w1:       'photos/1.jpg',   // 精选作品 001
    w2:       'photos/2.jpg',   // 精选作品 002
    w3:       'photos/3.jpg',   // 精选作品 003
    w4:       'photos/4.jpg',   // 精选作品 004
    w5:       'photos/15.jpg', // 精选作品 005
    w6:       'photos/6.jpg',   // 精选作品 006
    w7:       'photos/5.jpg',   // 精选作品 007
    w8:       'photos/7.jpg',   // 精选作品 008
    w9:       'photos/9.jpg',   // 精选作品 009
    w10:      'photos/8.jpg',   // 精选作品 010
    portrait: 'photos/11.jpg',   // 关于我肖像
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
    { link: '', cover: 'photos/12.jpg', title: '枫叶' },
    { link: '', cover: 'photos/13.jpg', title: '登山' },
    { link: '', cover: 'photos/4.jpg', title: '东山岛' },
    { link: '', cover: 'photos/6.jpg', title: '香港' },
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
   2. 把该系列的照片放进去，命名为 1.jpg, 2.jpg, 3.jpg…（从 1 开始的编号，最多 50 张）
   3. 刷新页面，点击系列即可在抽屉里看到所有照片
   4. 每个系列文件夹最多放 50 张；后续只需把新照片导入对应文件夹，刷新页面即可自动展示，无需改代码
   ============================================================ */
const SERIES_PHOTOS = {
    landscape:   { folder: 'photos/series/landscape', prefix: '', ext: '.jpg', max: 50 },
    street:      { folder: 'photos/series/street',      prefix: '', ext: '.jpg', max: 50 },
    portrait:    { folder: 'photos/series/portrait',    prefix: '', ext: '.jpg', max: 50 },
    astro:       { folder: 'photos/series/astro',       prefix: '', ext: '.jpg', max: 50 },
    documentary: { folder: 'photos/series/documentary', prefix: '', ext: '.jpg', max: 50 },
    macro:       { folder: 'photos/series/macro',       prefix: '', ext: '.jpg', max: 50 },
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
                el.classList.remove('is-loading');
                el.classList.add('has-photo');
                // 通知画廊重新计算布局（照片宽高可能改变总宽度）
                window.dispatchEvent(new CustomEvent('photo-loaded'));
            });

            img.addEventListener('error', () => {
                el.classList.remove('is-loading');
                el.classList.remove('has-photo');
                el.textContent = `图片加载失败：${src}`;
                console.error(`[照片加载失败] ${key}: ${src}`);
            });

            // 先插入页面再加载，避免未挂载的懒加载图片一直不触发 load
            el.classList.add('is-loading');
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
                    cover.classList.remove('is-loading');
                    cover.classList.add('has-photo');
                });
                img.addEventListener('error', () => {
                    cover.classList.remove('is-loading');
                    cover.classList.remove('has-photo');
                    placeholder.textContent = '封面加载失败';
                    cover.replaceChildren(placeholder);
                    console.error(`[抖音封面加载失败] ${index + 1}: ${coverSrc}`);
                });

                // 先插入页面再加载，避免未挂载的懒加载图片一直不触发 load
                cover.classList.add('is-loading');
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
    const lightboxSeries = document.getElementById('lightbox-series');
    const lightboxProgress = document.getElementById('lightbox-progress');
    const lightboxRotate = document.getElementById('lightbox-rotate');

    let currentSeriesKey = null;
    let lightboxImages = [];   // 当前系列的图片 src 列表
    let lightboxIndex = 0;     // 当前显示的索引
    let lightboxRotated = false; // 大图预览期间的旋转状态，关闭后重置
    let lightboxZoomAnim = null;
    let lightboxClosing = false;
    let lightboxCloseTimer = null;
    let lightboxImageToken = 0;
    let drawerLayoutKey = '';
    let drawerResizeTimer = null;
    let seriesLoadToken = 0;   // 每次打开/关闭系列递增，用来中止上一批未完成的加载

    function getDrawerColumnCount() {
        if (window.matchMedia('(min-width: 1200px)').matches) return 4;
        if (window.matchMedia('(min-width: 769px)').matches) return 3;
        return 2;
    }

    function buildDrawerColumns() {
        const count = getDrawerColumnCount();
        drawerGrid.replaceChildren();
        const cols = [];
        for (let i = 0; i < count; i++) {
            const col = document.createElement('div');
            col.className = 'drawer-col';
            drawerGrid.appendChild(col);
            cols.push(col);
        }
        drawerLayoutKey = `${count}:${Math.round(drawerGrid.clientWidth)}`;
        return cols;
    }

    // 放入当前最短的一列，避免 CSS 多列布局留下的空白
    function shortestDrawerColumn(cols) {
        return cols.reduce((a, b) => (b.offsetHeight < a.offsetHeight ? b : a));
    }

    function appendDrawerCard(card) {
        let cols = Array.from(drawerGrid.children);
        if (!cols.length || !cols[0].classList.contains('drawer-col')) {
            cols = buildDrawerColumns();
        }
        shortestDrawerColumn(cols).appendChild(card);
    }

    function relayoutDrawer() {
        const cards = Array.from(drawerGrid.querySelectorAll('.drawer-card'));
        const cols = buildDrawerColumns();
        cards.forEach((card) => shortestDrawerColumn(cols).appendChild(card));
    }

    window.addEventListener('resize', () => {
        if (!drawer.classList.contains('active')) return;
        const key = `${getDrawerColumnCount()}:${Math.round(drawerGrid.clientWidth)}`;
        if (key === drawerLayoutKey) return;
        clearTimeout(drawerResizeTimer);
        drawerResizeTimer = setTimeout(relayoutDrawer, 150);
    });

    function openDrawer(seriesKey, seriesName) {
        const cfg = SERIES_PHOTOS[seriesKey];
        if (!cfg || !drawer) return;

        currentSeriesKey = seriesKey;
        drawerTitle.textContent = seriesName || seriesKey;
        drawerEmpty.style.display = 'none';
        drawer.classList.add('active');
        if (drawerBackdrop) drawerBackdrop.classList.add('active');
        document.body.style.overflow = 'hidden';

        lightboxImages = [];
        const loadToken = ++seriesLoadToken;
        buildDrawerColumns();
        loadSeriesPhotos(seriesKey, cfg, loadToken);
    }

    function closeDrawer() {
        if (!drawer) return;
        seriesLoadToken++;
        drawer.classList.remove('active');
        if (drawerBackdrop) drawerBackdrop.classList.remove('active');
        document.body.style.overflow = '';
        currentSeriesKey = null;
        drawerGrid.replaceChildren();
        lightboxImages = [];
    }

    function loadSeriesPhotos(seriesKey, cfg, loadToken) {
        let loaded = 0;
        let consecutiveFails = 0;

        function attempt(i) {
            if (loadToken !== seriesLoadToken) return;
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
            card.className = 'drawer-card is-loading';
            const ph = document.createElement('div');
            ph.className = 'ph';
            card.appendChild(ph);

            // 先不插入骨架卡片：等图片确认存在并开始加载后再显示，
            // 避免探测不存在的下一张时闪出一个黑框
            let cardShown = false;
            const showCard = () => {
                if (cardShown || loadToken !== seriesLoadToken) return;
                cardShown = true;
                appendDrawerCard(card);
            };
            const skeletonTimer = setTimeout(showCard, 160);

            img.addEventListener('load', () => {
                clearTimeout(skeletonTimer);
                if (loadToken !== seriesLoadToken) return;
                loaded++;
                consecutiveFails = 0;
                card.classList.remove('is-loading');
                card.classList.add('has-photo');
                lightboxImages.push(src);
                const index = lightboxImages.length - 1;
                ph.replaceChildren(img);
                if (!cardShown) {
                    cardShown = true;
                    appendDrawerCard(card);
                }

                // 点击卡片全屏展示（捕获当前索引，避免始终打开最后一张）
                card.addEventListener('click', () => {
                    openLightbox(index, card);
                });

                attempt(i + 1);
            });

            img.addEventListener('error', () => {
                clearTimeout(skeletonTimer);
                if (loadToken !== seriesLoadToken) return;
                consecutiveFails++;
                card.classList.remove('is-loading');
                if (cardShown) card.remove();
                attempt(i + 1);
            });

            img.src = src;
        }

        attempt(1);
    }

    function buildLightboxProgress() {
        if (!lightboxProgress) return;
        lightboxProgress.replaceChildren();
        lightboxImages.forEach(() => {
            const dash = document.createElement('span');
            dash.setAttribute('aria-hidden', 'true');
            lightboxProgress.appendChild(dash);
        });
    }

    function updateLightboxProgress() {
        if (!lightboxProgress) return;
        Array.from(lightboxProgress.children).forEach((dash, i) => {
            dash.classList.toggle('active', i === lightboxIndex);
        });
    }

    function syncLightboxRotation(img) {
        lightboxImage.classList.toggle('is-rotated', lightboxRotated);
        if (!lightboxRotate) return;
        lightboxRotate.setAttribute('aria-pressed', String(lightboxRotated));
        lightboxRotate.setAttribute('aria-label', lightboxRotated ? '恢复方向' : '横屏查看');
        if (img && img.naturalWidth) {
            lightboxImage.style.setProperty('--ar', (img.naturalWidth / img.naturalHeight).toFixed(4));
            lightboxRotate.classList.toggle('is-available', lightboxRotated || img.naturalWidth > img.naturalHeight);
        }
    }

    function renderLightboxImage(src, seriesName) {
        if (lightboxRotate) {
            lightboxRotate.classList.toggle('is-available', lightboxRotated);
        }
        lightboxImage.innerHTML = `<img src="${src}" alt="${seriesName} 第 ${lightboxIndex + 1} 张">`;
        const img = lightboxImage.querySelector('img');
        syncLightboxRotation(img);
        const updateRotateButton = () => {
            if (!lightboxRotate || !lightboxImage.contains(img) || !img.naturalWidth) return;
            lightboxImage.style.setProperty('--ar', (img.naturalWidth / img.naturalHeight).toFixed(4));
            lightboxRotate.classList.toggle('is-available', lightboxRotated || img.naturalWidth > img.naturalHeight);
        };
        if (img.complete && img.naturalWidth) {
            updateRotateButton();
        } else {
            img.addEventListener('load', updateRotateButton, { once: true });
        }
        const pad = (n) => String(n).padStart(2, '0');
        lightboxCaption.textContent = `${pad(lightboxIndex + 1)} / ${pad(lightboxImages.length)}`;
        updateLightboxProgress();
    }

    function playLightboxPush(direction, oldInfo) {
        if (lightboxZoomAnim) {
            lightboxZoomAnim.cancel();
            lightboxZoomAnim = null;
        }
        lightboxImage.style.visibility = '';
        lightboxImage.style.transform = '';
        if (!oldInfo || !oldInfo.w || !oldInfo.h) return;

        const wrapper = document.createElement('div');
        wrapper.className = 'lightbox-push-old';
        const clone = document.createElement('img');
        clone.src = oldInfo.src;
        clone.alt = oldInfo.alt || '';
        clone.style.width = `${oldInfo.w}px`;
        clone.style.height = `${oldInfo.h}px`;
        clone.style.boxShadow = oldInfo.shadow || 'none';
        if (oldInfo.transform && oldInfo.transform !== 'none') {
            clone.style.transform = oldInfo.transform;
        }
        wrapper.appendChild(clone);
        lightbox.appendChild(wrapper);

        const distance = window.innerWidth;
        const startNew = `translateX(${direction * distance}px)`;
        const endOld = `translateX(${-direction * distance}px)`;
        lightboxImage.style.transform = startNew;

        const newAnim = lightboxImage.animate(
            [
                { transform: startNew },
                { transform: 'translateX(0)' },
            ],
            {
                duration: 600,
                easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
                fill: 'both',
            }
        );
        const oldAnim = wrapper.animate(
            [
                { transform: 'translateX(0)' },
                { transform: endOld },
            ],
            {
                duration: 600,
                easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
                fill: 'both',
            }
        );

        lightboxZoomAnim = newAnim;
        let finished = false;
        const cleanup = () => {
            if (finished) return;
            finished = true;
            wrapper.remove();
            newAnim.cancel();
            oldAnim.cancel();
            lightboxImage.style.transform = '';
            if (lightboxZoomAnim === newAnim) lightboxZoomAnim = null;
        };
        Promise.all([newAnim.finished, oldAnim.finished]).then(cleanup).catch(cleanup);
        setTimeout(cleanup, 1200);
    }

    function showLightboxImage(index, direction = 0) {
        if (!lightboxImages.length) return;
        lightboxIndex = (index + lightboxImages.length) % lightboxImages.length;
        const src = lightboxImages[lightboxIndex];
        const seriesName = lightboxSeries ? lightboxSeries.textContent : '';
        const token = ++lightboxImageToken;

        if (!direction || !lightbox.classList.contains('active')) {
            renderLightboxImage(src, seriesName);
            return;
        }

        // 先把下一张完全解码，再替换并滑动，避免切换瞬间闪空
        const preload = new Image();
        preload.src = src;
        const commit = () => {
            if (token !== lightboxImageToken) return;
            const oldImg = lightboxImage.querySelector('img');
            const oldInfo = oldImg ? {
                src: oldImg.currentSrc || oldImg.src,
                alt: oldImg.alt,
                w: oldImg.offsetWidth,
                h: oldImg.offsetHeight,
                transform: getComputedStyle(oldImg).transform,
                shadow: getComputedStyle(oldImg).boxShadow,
            } : null;
            renderLightboxImage(src, seriesName);
            playLightboxPush(direction, oldInfo);
        };
        const decodeThenCommit = () => {
            if (preload.decode) {
                preload.decode().then(commit).catch(commit);
            } else {
                commit();
            }
        };
        if (preload.complete && preload.naturalWidth) {
            decodeThenCommit();
        } else {
            preload.addEventListener('load', decodeThenCommit, { once: true });
            preload.addEventListener('error', commit, { once: true });
        }
    }

    function openLightbox(index, sourceCard) {
        if (!lightboxImages.length || !lightbox) return;
        lightboxClosing = false;
        lightboxRotated = false;
        if (lightboxSeries) lightboxSeries.textContent = drawerTitle.textContent || '';
        buildLightboxProgress();
        showLightboxImage(index);
        lightbox.classList.add('active');
        if (lightboxBackdrop) lightboxBackdrop.classList.add('active');
        document.body.style.overflow = 'hidden';

        const img = lightboxImage.querySelector('img');
        const thumb = sourceCard ? sourceCard.querySelector('img') : null;
        const canFlip = !!(img && thumb);

        if (lightboxZoomAnim) {
            lightboxZoomAnim.cancel();
            lightboxZoomAnim = null;
        }
        lightboxImage.style.transform = '';
        if (canFlip) lightboxImage.style.visibility = 'hidden';

        const runZoom = () => {
            if (!img || !thumb || !lightboxImage.contains(img)) {
                lightboxImage.style.visibility = '';
                return;
            }
            const first = thumb.getBoundingClientRect();
            const last = img.getBoundingClientRect();
            if (!first.width || !last.width) {
                lightboxImage.style.visibility = '';
                return;
            }
            const dx = (first.left + first.width / 2) - (last.left + last.width / 2);
            const dy = (first.top + first.height / 2) - (last.top + last.height / 2);
            const sx = first.width / last.width;
            const sy = first.height / last.height;
            const startTransform = `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`;

            if (canFlip) {
                lightboxImage.style.transform = startTransform;
                lightboxImage.style.visibility = '';
            }

            const anim = lightboxImage.animate(
                [
                    { transform: startTransform },
                    { transform: 'translate(0, 0) scale(1, 1)' },
                ],
                {
                    duration: 520,
                    easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
                    fill: 'both',
                }
            );
            lightboxZoomAnim = anim;
            const openSafety = setTimeout(() => {
                if (lightboxZoomAnim === anim) {
                    lightboxZoomAnim.cancel();
                    lightboxZoomAnim = null;
                    lightboxImage.style.transform = '';
                }
            }, 900);
            anim.finished.then(() => {
                clearTimeout(openSafety);
                if (lightboxZoomAnim === anim) {
                    lightboxZoomAnim.cancel();
                    lightboxZoomAnim = null;
                    lightboxImage.style.transform = '';
                }
            }).catch(() => clearTimeout(openSafety));
        };

        if (img && img.complete && img.naturalWidth) {
            requestAnimationFrame(() => requestAnimationFrame(runZoom));
        } else if (img) {
            img.addEventListener('load', () => {
                requestAnimationFrame(() => requestAnimationFrame(runZoom));
            }, { once: true });
        }
    }

    function findLightboxThumb() {
        const current = lightboxImage.querySelector('img');
        const src = current ? current.getAttribute('src') : lightboxImages[lightboxIndex];
        if (!src || !drawerGrid) return null;
        const absolute = new URL(src, document.baseURI).href;
        const cards = drawerGrid.querySelectorAll('.drawer-card');
        for (const card of cards) {
            const img = card.querySelector('img');
            if (img && (img.getAttribute('src') === src || img.src === absolute)) return img;
        }
        return null;
    }

    function finishCloseLightbox() {
        if (!lightbox) return;
        if (lightboxCloseTimer) {
            clearTimeout(lightboxCloseTimer);
            lightboxCloseTimer = null;
        }
        if (lightboxZoomAnim) {
            lightboxZoomAnim.cancel();
            lightboxZoomAnim = null;
        }
        lightboxImage.style.transform = '';
        lightboxImage.style.visibility = '';
        lightbox.classList.remove('is-closing');
        lightbox.classList.remove('active');
        if (lightboxBackdrop) {
            lightboxBackdrop.classList.remove('is-closing');
            lightboxBackdrop.classList.remove('active');
        }
        document.body.style.overflow = drawer.classList.contains('active') ? 'hidden' : '';
        lightboxImage.innerHTML = '';
        lightboxIndex = 0;
        lightboxClosing = false;
    }

    function closeLightbox() {
        if (!lightbox || !lightbox.classList.contains('active') || lightboxClosing) return;
        lightboxClosing = true;
        lightboxImageToken++;
        lightbox.querySelectorAll('.lightbox-push-old').forEach((el) => el.remove());
        lightbox.classList.add('is-closing');
        if (lightboxBackdrop) lightboxBackdrop.classList.add('is-closing');
        lightboxCloseTimer = setTimeout(finishCloseLightbox, 700);

        lightboxRotated = false;
        lightboxImage.classList.remove('is-rotated');
        if (lightboxRotate) {
            lightboxRotate.classList.remove('is-available');
            lightboxRotate.setAttribute('aria-pressed', 'false');
            lightboxRotate.setAttribute('aria-label', '横屏查看');
        }

        const thumb = findLightboxThumb();
        if (!thumb) {
            finishCloseLightbox();
            return;
        }

        const startMatrix = getComputedStyle(lightboxImage).transform;
        if (lightboxZoomAnim) {
            lightboxZoomAnim.cancel();
            lightboxZoomAnim = null;
        }
        // 清除打开动画留下的内联变换，按大图真实布局计算缩回目标
        lightboxImage.style.transform = '';

        const target = thumb.getBoundingClientRect();
        const layoutW = lightboxImage.offsetWidth;
        const layoutH = lightboxImage.offsetHeight;
        if (!layoutW || !layoutH || !target.width) {
            finishCloseLightbox();
            return;
        }

        // 大图在 lightbox 中始终居中，用视口中心作为未变换时的布局中心
        const viewportW = document.documentElement.clientWidth;
        const viewportH = document.documentElement.clientHeight;
        const dx = (target.left + target.width / 2) - viewportW / 2;
        const dy = (target.top + target.height / 2) - viewportH / 2;
        const sx = target.width / layoutW;
        const sy = target.height / layoutH;
        const startTransform = startMatrix && startMatrix !== 'none'
            ? startMatrix
            : 'translate(0, 0) scale(1, 1)';
        const endTransform = `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`;

        lightboxImage.style.transform = startTransform;
        const anim = lightboxImage.animate(
            [
                { transform: startTransform },
                { transform: endTransform },
            ],
            {
                duration: 380,
                easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
                fill: 'both',
            }
        );
        lightboxZoomAnim = anim;
        anim.finished.then(() => {
            if (lightboxZoomAnim === anim) finishCloseLightbox();
        }).catch(() => {});
    }

    function nextLightboxImage() {
        if (lightboxImages.length) showLightboxImage(lightboxIndex + 1, 1);
    }

    function prevLightboxImage() {
        if (lightboxImages.length) showLightboxImage(lightboxIndex - 1, -1);
    }

    // 关闭抽屉：关闭按钮
    drawerClose.addEventListener('click', closeDrawer);

    // 关闭抽屉：点击遮罩层
    drawerBackdrop.addEventListener('click', closeDrawer);

    // 键盘：Esc 关闭，左右方向键切换大图
    window.addEventListener('keydown', (e) => {
        if (lightbox.classList.contains('active')) {
            if (e.key === 'Escape') { closeLightbox(); return; }
            if (e.key === 'ArrowLeft') { prevLightboxImage(); return; }
            if (e.key === 'ArrowRight') { nextLightboxImage(); return; }
            return;
        }
        if (e.key === 'Escape' && drawer.classList.contains('active')) {
            closeDrawer();
        }
    });

    // 关闭 lightbox
    lightboxClose.addEventListener('click', closeLightbox);
    lightboxBackdrop.addEventListener('click', closeLightbox);
    lightboxPrev.addEventListener('click', prevLightboxImage);
    lightboxNext.addEventListener('click', nextLightboxImage);

    // 手机端横图旋转，尽量铺满屏幕
    if (lightboxRotate) {
        lightboxRotate.addEventListener('click', () => {
            if (!lightboxRotate.classList.contains('is-available')) return;
            lightboxRotated = !lightboxRotated;
            syncLightboxRotation(lightboxImage.querySelector('img'));
        });
    }

    // 点击图片外的空白区域关闭
    lightbox.addEventListener('click', (e) => {
        if (e.target === lightbox) closeLightbox();
    });

    // 移动端左右滑动切换
    let lightboxTouchX = 0;
    let lightboxTouchY = 0;
    lightbox.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) return;
        lightboxTouchX = e.touches[0].clientX;
        lightboxTouchY = e.touches[0].clientY;
    }, { passive: true });
    lightbox.addEventListener('touchend', (e) => {
        if (!lightbox.classList.contains('active') || !e.changedTouches.length) return;
        const dx = e.changedTouches[0].clientX - lightboxTouchX;
        const dy = e.changedTouches[0].clientY - lightboxTouchY;
        const rotated = lightboxImage.classList.contains('is-rotated');

        // 始终支持左右滑；旋转后同时兼容横握手机时的上下滑
        const horizontal = Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4;
        const vertical = rotated && Math.abs(dy) > 45 && Math.abs(dy) > Math.abs(dx) * 1.4;

        if (horizontal) {
            if (dx < 0) nextLightboxImage(); else prevLightboxImage();
        } else if (vertical) {
            if (dy < 0) nextLightboxImage(); else prevLightboxImage();
        }
    }, { passive: true });

    // 打开抽屉：点击系列行
    document.querySelectorAll('.index-row[data-series]').forEach((row) => {
        const nameEl = row.querySelector('.index-name');
        row.addEventListener('click', () => {
            openDrawer(row.getAttribute('data-series'), nameEl ? nameEl.textContent : '');
        });
    });

    /* ---------------- 主题 ---------------- */
    const html = document.documentElement;
    const themeToggle = document.getElementById('theme-toggle');
    let themeBusy = false;

    function initTheme() {
        const saved = localStorage.getItem('lnan-theme');
        if (saved) {
            html.setAttribute('data-theme', saved);
        } else {
            html.setAttribute('data-theme', 'dark'); // 暗色优先
        }
    }

    function applyTheme(theme) {
        html.setAttribute('data-theme', theme);
        localStorage.setItem('lnan-theme', theme);
    }

    function switchTheme(next) {
        if (themeBusy || html.classList.contains('theme-fading')) return;
        themeBusy = true;

        const fallback = () => {
            html.classList.add('theme-fading');
            void html.offsetWidth;
            applyTheme(next);
            setTimeout(() => {
                html.classList.remove('theme-fading');
                themeBusy = false;
            }, 650);
        };

        if (typeof document.startViewTransition !== 'function') {
            fallback();
            return;
        }

        const rect = themeToggle.getBoundingClientRect();
        html.style.setProperty('--theme-x', `${rect.left + rect.width / 2}px`);
        html.style.setProperty('--theme-y', `${rect.top + rect.height / 2}px`);
        html.classList.add('theme-switching');

        let applied = false;
        const apply = () => {
            if (applied) return;
            applied = true;
            applyTheme(next);
        };

        let safety = null;
        const cleanup = () => {
            if (safety) clearTimeout(safety);
            apply();
            html.classList.remove('theme-switching');
            themeBusy = false;
        };

        try {
            const transition = document.startViewTransition(apply);
            transition.finished.then(cleanup, cleanup);
        } catch (error) {
            html.classList.remove('theme-switching');
            fallback();
            return;
        }

        safety = setTimeout(cleanup, 5000);
    }

    themeToggle.addEventListener('click', () => {
        const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        switchTheme(next);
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
    const mobileGallery = window.matchMedia('(max-width: 768px)');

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

    // 拖拽（手机端交给原生横向滚动）
    galleryWrap.addEventListener('pointerdown', (e) => {
        if (mobileGallery.matches) return;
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

    // 手机端：跟随原生滚动更新进度与计数
    function syncMobileGallery() {
        if (!mobileGallery.matches) return;
        const max = galleryWrap.scrollWidth - galleryWrap.clientWidth;
        galleryMaxShift = max;
        const pct = max > 0 ? galleryWrap.scrollLeft / max : 0;
        galleryFill.style.width = (pct * 100).toFixed(1) + '%';
        const current = Math.min(Math.floor(pct * totalCards) + 1, totalCards);
        galleryCounter.textContent = String(current).padStart(2, '0') + ' / ' + String(totalCards).padStart(2, '0');
    }

    galleryWrap.addEventListener('scroll', syncMobileGallery, { passive: true });

    // 照片加载后重新计算布局
    window.addEventListener('photo-loaded', () => {
        layoutGallery();
        startRenderLoop();
        syncMobileGallery();
    });
    window.addEventListener('load', () => {
        layoutGallery();
        syncMobileGallery();
    });

    layoutGallery();
    applyGalleryTransform();
    syncMobileGallery();
    window.addEventListener('resize', () => {
        layoutGallery();
        startRenderLoop();
        syncMobileGallery();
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
    const anchorOffset = () => (window.matchMedia('(max-width: 768px)').matches ? 76 : 60);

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
                const top = target.getBoundingClientRect().top + window.pageYOffset - anchorOffset();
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
