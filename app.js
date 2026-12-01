(function () {
  'use strict';

  const cfg = window.VENERA_CONFIG;
  if (!cfg) return;

  /* ---------------- Utilities ---------------- */
  let toastTimer = null;
  function showToast(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('is-visible');
    }, 2400);
  }

  async function copyText(text, successMsg) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const input = document.createElement('textarea');
        input.value = text;
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      showToast(successMsg || '已复制到剪贴板');
    } catch (err) {
      showToast('复制失败，请手动长按复制');
    }
  }

  /* ---------------- Theme Toggle ---------------- */
  const themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try {
        localStorage.setItem('venera-theme', next);
      } catch (e) {}
      showToast(next === 'dark' ? '已切换至深色模式' : '已切换至浅色模式');
    });
  }

  /* ---------------- Navbar Scroll & Mobile Drawer ---------------- */
  const navbar = document.getElementById('navbar');
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');

  function onScroll() {
    if (navbar) {
      navbar.classList.toggle('is-scrolled', window.scrollY > 12);
    }
    if (window.scrollY < 180) {
      navLinks.forEach((l) => l.classList.remove('is-active'));
    }
  }
  const sections = document.querySelectorAll('main section[id]');
  const navLinks = document.querySelectorAll('.nav-link');
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (mobileMenuBtn && mobileDrawer) {
    mobileMenuBtn.addEventListener('click', () => {
      const isHidden = mobileDrawer.hasAttribute('hidden');
      if (isHidden) {
        mobileDrawer.removeAttribute('hidden');
        mobileMenuBtn.setAttribute('aria-expanded', 'true');
      } else {
        mobileDrawer.setAttribute('hidden', '');
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
      }
    });

    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileDrawer.setAttribute('hidden', '');
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------------- Active Nav Highlight ---------------- */
  if ('IntersectionObserver' in window && sections.length && navLinks.length) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        if (window.scrollY < 180) return;
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('id');
            navLinks.forEach((l) => {
              l.classList.toggle('is-active', l.getAttribute('href') === `#${id}`);
            });
          }
        });
      },
      { rootMargin: '-40% 0px -50% 0px' }
    );
    sections.forEach((sec) => navObserver.observe(sec));
  }

  /* ---------------- Hero Phone Interactive Tabs ---------------- */
  const heroTitles = {
    explore: '探索',
    favorites: '收藏',
    settings: '设置',
  };
  const heroScreenTitle = document.getElementById('heroScreenTitle');
  const heroTabs = document.querySelectorAll('[data-hero-tab]');
  const heroViews = document.querySelectorAll('[data-hero-view]');

  heroTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-hero-tab');
      heroTabs.forEach((t) => {
        const active = t === btn;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      heroViews.forEach((v) => {
        v.classList.toggle('is-active', v.getAttribute('data-hero-view') === key);
      });
      if (heroScreenTitle && heroTitles[key]) {
        heroScreenTitle.textContent = heroTitles[key];
      }
    });
  });

  /* ---------------- Showcase Tabs & Reader Mode ---------------- */
  const showcaseTabs = document.querySelectorAll('[data-showcase]');
  const stagePanels = document.querySelectorAll('[data-stage]');

  showcaseTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-showcase');
      showcaseTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      stagePanels.forEach((p) => {
        p.classList.toggle('is-active', p.getAttribute('data-stage') === target);
      });
    });
  });

  const readerCanvas = document.getElementById('readerCanvas');
  const readerModePills = document.querySelectorAll('[data-reader-mode]');
  readerModePills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const mode = pill.getAttribute('data-reader-mode');
      readerModePills.forEach((p) => p.classList.toggle('is-active', p === pill));
      if (readerCanvas) {
        readerCanvas.setAttribute('data-mode', mode);
      }
    });
  });

  /* ---------------- Download Center (Android Auto-ABI & iOS) ---------------- */
  const androidChannelsEl = document.getElementById('androidChannels');
  const androidDescEl = document.getElementById('androidChannelDesc');
  const androidFileEl = document.getElementById('androidChannelFile');
  const androidDownloadBtn = document.getElementById('androidDownloadBtn');
  const androidArchTextEl = document.getElementById('androidArchText');
  const androidArchNoticeEl = document.getElementById('androidArchNotice');

  let recommendedAbi = 'arm64-v8a';
  let activeChannel = cfg.android.channels[0];
  let userPickedChannel = false;
  let latestAssetsMap = null;
  let latestReleasePromise = null;

  const RELEASE_CACHE_KEY = `venera-latest-release-assets-v1:${cfg.android.latestReleaseApi}`;
  const RELEASE_CACHE_TTL_MS = 5 * 60 * 1000;

  function loadCachedAssets() {
    try {
      const raw = sessionStorage.getItem(RELEASE_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.expiresAt > Date.now() && parsed.assets) {
        return parsed.assets;
      }
    } catch (e) {}
    return null;
  }

  function saveCachedAssets(assets) {
    try {
      sessionStorage.setItem(
        RELEASE_CACHE_KEY,
        JSON.stringify({ expiresAt: Date.now() + RELEASE_CACHE_TTL_MS, assets })
      );
    } catch (e) {}
  }

  function fetchLatestReleaseAssets() {
    if (latestAssetsMap) return Promise.resolve(latestAssetsMap);
    const cached = loadCachedAssets();
    if (cached) {
      latestAssetsMap = cached;
      return Promise.resolve(cached);
    }
    if (latestReleasePromise) return latestReleasePromise;

    latestReleasePromise = fetch(cfg.android.latestReleaseApi, {
      headers: { Accept: 'application/json' },
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((release) => {
        const map = {};
        const tagName = release && release.tag_name ? String(release.tag_name) : '';
        if (release && Array.isArray(release.assets)) {
          release.assets.forEach((asset) => {
            if (!asset || !asset.name) return;
            const key = String(asset.name).toLowerCase();
            if (asset.browser_download_url) {
              map[key] = String(asset.browser_download_url);
            }
          });
        }
        if (tagName) {
          const base = cfg.android.releasesFallbackUrl.replace(/\/+$/, '');
          cfg.android.channels.forEach((ch) => {
            const key = ch.fileName.toLowerCase();
            if (!map[key]) {
              map[key] = `${base}/download/${encodeURIComponent(tagName)}/${encodeURIComponent(ch.fileName)}`;
            }
          });
        }
        if (Object.keys(map).length > 0) {
          latestAssetsMap = map;
          saveCachedAssets(map);
          updateAndroidDownloadLink();
        }
        return latestAssetsMap;
      })
      .catch(() => null)
      .finally(() => {
        latestReleasePromise = null;
      });

    return latestReleasePromise;
  }

  function getResolvedDownloadUrl(channel) {
    if (!channel) return cfg.android.releasesFallbackUrl;
    if (latestAssetsMap) {
      const exact = latestAssetsMap[channel.fileName.toLowerCase()];
      if (exact) return exact;
    }
    return cfg.android.releasesFallbackUrl;
  }

  function updateAndroidDownloadLink() {
    if (!androidDownloadBtn || !activeChannel) return;
    androidDownloadBtn.href = getResolvedDownloadUrl(activeChannel);
    androidDownloadBtn.textContent = `下载 ${activeChannel.label} 最新版`;
  }

  function selectAndroidChannel(channelId, isManual) {
    const found = cfg.android.channels.find((c) => c.id === channelId) || cfg.android.channels[0];
    if (!found) return;
    activeChannel = found;
    if (isManual) userPickedChannel = true;

    if (androidChannelsEl) {
      androidChannelsEl.querySelectorAll('[data-android-ch]').forEach((b) => {
        const active = b.getAttribute('data-android-ch') === found.id;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
    }
    if (androidDescEl) androidDescEl.textContent = found.desc;
    if (androidFileEl) androidFileEl.textContent = found.fileName;
    updateAndroidDownloadLink();
  }

  if (androidDownloadBtn) {
    androidDownloadBtn.addEventListener('click', (e) => {
      if (!activeChannel) return;
      // Already resolved to direct APK URL -> let native <a> click proceed
      if (latestAssetsMap && latestAssetsMap[activeChannel.fileName.toLowerCase()]) {
        return;
      }
      // Otherwise resolve latest release first, then navigate to APK download
      e.preventDefault();
      showToast('正在获取最新安装包…');
      fetchLatestReleaseAssets().then(() => {
        const targetUrl = getResolvedDownloadUrl(activeChannel);
        androidDownloadBtn.href = targetUrl;
        window.location.href = targetUrl;
      });
    });
  }

  // Prefetch latest release assets in background
  fetchLatestReleaseAssets();

  function renderAndroidTabs(matchedAbi, exactMatch) {
    if (!androidChannelsEl) return;
    recommendedAbi = matchedAbi || 'arm64-v8a';

    androidChannelsEl.innerHTML = cfg.android.channels
      .map((c) => {
        const isRec = c.id === recommendedAbi;
        const badgeText = isRec ? (exactMatch ? '已自动匹配' : '推荐') : c.badge;
        return `
          <button type="button" class="channel-tab ${isRec ? 'is-recommended' : ''}" data-android-ch="${c.id}" role="tab" aria-selected="false">
            <strong>${c.label}</strong>
            <span>${badgeText}</span>
          </button>
        `;
      })
      .join('');

    androidChannelsEl.querySelectorAll('[data-android-ch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectAndroidChannel(btn.getAttribute('data-android-ch'), true);
      });
    });
  }

  function detectAndroidAbiSync() {
    const rawUa = (navigator.userAgent || '').toLowerCase();
    const rawPlatform = (navigator.platform || '').toLowerCase();
    const combined = `${rawUa} ${rawPlatform}`;
    const isAndroid = /android/.test(rawUa);

    if (!isAndroid) {
      return {
        isAndroid: false,
        abi: 'arm64-v8a',
        exact: false,
        notice: '当前为非 Android 设备浏览，已默认推荐 ARM64-v8a（主流安卓手机首选）',
      };
    }

    if (/x86_64|x86-64|x64|amd64|x86/.test(combined)) {
      return {
        isAndroid: true,
        abi: 'universal',
        exact: true,
        notice: '已识别为 x86 设备，已为您自动选中全架构通用版 APK',
      };
    }
    if (/arm64|aarch64|armv8/.test(combined)) {
      return {
        isAndroid: true,
        abi: 'arm64-v8a',
        exact: true,
        notice: '已自动识别您的设备架构为 ARM64-v8a，已为您选中最佳安装包',
      };
    }
    if (/armeabi|armv7|arm;/.test(combined)) {
      return {
        isAndroid: true,
        abi: 'armeabi-v7a',
        exact: true,
        notice: '已自动识别您的设备架构为 ARMv7a，已为您选中适配安装包',
      };
    }

    return {
      isAndroid: true,
      abi: 'arm64-v8a',
      exact: false,
      notice: '已检测到 Android 设备，默认推荐 ARM64-v8a（若无法安装请切换通用版）',
    };
  }

  async function detectAndroidAbi() {
    const syncResult = detectAndroidAbiSync();
    if (!syncResult.isAndroid) return syncResult;

    if (navigator.userAgentData && typeof navigator.userAgentData.getHighEntropyValues === 'function') {
      try {
        const hints = await navigator.userAgentData.getHighEntropyValues([
          'architecture',
          'bitness',
          'platform',
        ]);
        const arch = (hints.architecture || '').toLowerCase();
        const bitness = String(hints.bitness || '');

        if (arch === 'arm' && bitness === '64') {
          return {
            isAndroid: true,
            abi: 'arm64-v8a',
            exact: true,
            notice: '已自动识别您的设备架构为 ARM64-v8a，已为您选中最佳安装包',
          };
        }
        if (arch === 'arm' && bitness === '32') {
          return {
            isAndroid: true,
            abi: 'armeabi-v7a',
            exact: true,
            notice: '已自动识别您的设备架构为 ARMv7a，已为您选中适配安装包',
          };
        }
        if (arch === 'x86') {
          return {
            isAndroid: true,
            abi: 'universal',
            exact: true,
            notice: '已识别为 x86 设备，已为您自动选中全架构通用版 APK',
          };
        }
      } catch (e) {}
    }

    return syncResult;
  }

  function applyAndroidDetection(result) {
    renderAndroidTabs(result.abi, result.exact);
    if (!userPickedChannel) {
      selectAndroidChannel(result.abi, false);
    }
    if (androidArchTextEl) {
      androidArchTextEl.textContent = result.notice;
    }
    if (androidArchNoticeEl) {
      androidArchNoticeEl.classList.toggle('is-matched', result.exact);
    }
  }

  // Immediate sync detection + async Client Hints refinement
  applyAndroidDetection(detectAndroidAbiSync());
  detectAndroidAbi().then((refined) => {
    if (!userPickedChannel) {
      applyAndroidDetection(refined);
    }
  });

  // iOS Coming Soon Status Binding
  if (cfg.ios) {
    const iosStatusBadge = document.getElementById('iosStatusBadge');
    const iosMetaLine = document.getElementById('iosMetaLine');
    const iosNoticeTitle = document.getElementById('iosNoticeTitle');
    const iosNoticeDesc = document.getElementById('iosNoticeDesc');
    const iosDisabledBtn = document.getElementById('iosDisabledBtn');
    if (iosStatusBadge && cfg.ios.statusBadge) iosStatusBadge.textContent = cfg.ios.statusBadge;
    if (iosMetaLine && cfg.ios.metaLine) iosMetaLine.textContent = cfg.ios.metaLine;
    if (iosNoticeTitle && cfg.ios.noticeTitle) iosNoticeTitle.textContent = cfg.ios.noticeTitle;
    if (iosNoticeDesc && cfg.ios.noticeDesc) iosNoticeDesc.textContent = cfg.ios.noticeDesc;
    if (iosDisabledBtn && cfg.ios.buttonText) iosDisabledBtn.textContent = cfg.ios.buttonText;
  }

  // Highlight platform card on Hero CTA click or UA detection
  const androidCard = document.getElementById('androidCard');
  const iosCard = document.getElementById('iosCard');
  const androidDetected = document.getElementById('androidDetected');
  const iosDetected = document.getElementById('iosDetected');

  function highlightPlatform(platform) {
    if (androidCard) androidCard.classList.toggle('is-highlighted', platform === 'android');
    if (iosCard) iosCard.classList.toggle('is-highlighted', platform === 'ios');
  }

  const ua = navigator.userAgent || '';
  if (/Android/i.test(ua)) {
    if (androidDetected) androidDetected.hidden = false;
    highlightPlatform('android');
  } else if (/iPhone|iPad|iPod/i.test(ua)) {
    if (iosDetected) iosDetected.hidden = false;
    highlightPlatform('ios');
  }

  document.querySelectorAll('[data-focus-platform]').forEach((el) => {
    el.addEventListener('click', () => {
      const target = el.getAttribute('data-focus-platform');
      highlightPlatform(target);
      if (target === 'ios' && cfg.ios && cfg.ios.released === false) {
        showToast('iOS 客户端暂未发布，敬请期待');
      }
    });
  });

  /* ---------------- FAQ Render & Accordion ---------------- */
  const faqListEl = document.getElementById('faqList');
  if (faqListEl && Array.isArray(cfg.faqs)) {
    faqListEl.innerHTML = cfg.faqs
      .map(
        (item, idx) => `
          <div class="faq-item ${idx === 0 ? 'is-open' : ''}">
            <button type="button" class="faq-trigger" aria-expanded="${idx === 0}">
              <span>${item.q}</span>
              <svg class="faq-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="6 9 12 15 18 9"></polyline>
              </svg>
            </button>
            <div class="faq-panel">
              <div class="faq-answer"><p>${item.a}</p></div>
            </div>
          </div>
        `
      )
      .join('');

    faqListEl.querySelectorAll('.faq-trigger').forEach((btn) => {
      btn.addEventListener('click', () => {
        const parent = btn.closest('.faq-item');
        if (!parent) return;
        const isOpen = parent.classList.contains('is-open');
        parent.classList.toggle('is-open', !isOpen);
        btn.setAttribute('aria-expanded', String(!isOpen));
      });
    });
  }

  /* ---------------- Scroll Reveal ---------------- */
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.02, rootMargin: '0px 0px 40px 0px' }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }
})();
