/* =========================================================
   Dukes & Hidden Hearts — Audio Story Player & Library App
   ========================================================= */
(() => {
  const STORAGE_PROGRESS = "dhh_progress_v1";
  const STORAGE_FAVS = "dhh_favorites_v1";
  const STORAGE_PREFS = "dhh_prefs_v1";

  const SPEEDS = [0.75, 1.0, 1.15, 1.25, 1.5, 2.0];
  const REMOTE_AUDIO_BASE =
    "https://github.com/dukeshiddenhearts/dukeshiddenhearts.github.io/releases/download/audio-v1/";

  function resolveAudioUrl(story) {
    if (!story?.audioUrl) return "";
    const host = window.location.hostname;
    const isLocal = host === "localhost" || host === "127.0.0.1" || host === "";
    if (isLocal) return story.audioUrl;
    const filename = story.audioUrl.split("/").pop();
    return `${REMOTE_AUDIO_BASE}${filename}`;
  }

  const state = {
    channel: null,
    stories: [],
    activeTrope: "All Stories",
    searchQuery: "",
    sortBy: "newest",
    currentStory: null,
    modalStory: null,
    progress: loadJSON(STORAGE_PROGRESS, {}),
    favorites: new Set(loadJSON(STORAGE_FAVS, [])),
    prefs: loadJSON(STORAGE_PREFS, {
      speed: 1.0,
      volume: 1.0,
      readerTheme: "dark",
      readerFontSize: 1.08,
      lastStoryId: null,
    }),
    scriptCache: new Map(),
    sleepTimer: {
      mode: null, // null | 'minutes' | 'end'
      endTimestamp: null,
      intervalId: null,
      fading: false,
    },
    lastSaveSecond: 0,
  };

  // DOM refs
  const els = {
    searchInput: document.getElementById("search-input"),
    sortSelect: document.getElementById("sort-select"),
    filterBar: document.getElementById("filter-bar"),
    storyGrid: document.getElementById("story-grid"),
    emptyState: document.getElementById("empty-state"),
    resetFiltersBtn: document.getElementById("reset-filters-btn"),
    continueSection: document.getElementById("continue-section"),
    continueRail: document.getElementById("continue-rail"),
    navContinue: document.getElementById("nav-continue"),

    heroBackdrop: document.getElementById("hero-backdrop"),
    heroTitle: document.getElementById("hero-title"),
    heroMeta: document.getElementById("hero-meta"),
    heroSynopsis: document.getElementById("hero-synopsis"),
    heroThumb: document.getElementById("hero-thumb"),
    heroDuration: document.getElementById("hero-duration"),
    heroPlayBtn: document.getElementById("hero-play-btn"),
    heroReadBtn: document.getElementById("hero-read-btn"),
    heroYtBtn: document.getElementById("hero-yt-btn"),
    heroCoverTrigger: document.getElementById("hero-cover-trigger"),
    statCount: document.getElementById("stat-count"),
    statHours: document.getElementById("stat-hours"),
    aboutBio: document.getElementById("about-bio"),

    // Modal
    modal: document.getElementById("story-modal"),
    modalCloseBtn: document.getElementById("modal-close-btn"),
    modalScroll: document.getElementById("modal-scroll"),
    modalEpBadge: document.getElementById("modal-ep-badge"),
    modalWordMeta: document.getElementById("modal-word-meta"),
    modalThumb: document.getElementById("modal-thumb"),
    modalTropes: document.getElementById("modal-tropes"),
    modalTitle: document.getElementById("modal-title"),
    modalSynopsis: document.getElementById("modal-synopsis"),
    modalPlayBtn: document.getElementById("modal-play-btn"),
    modalPlayLabel: document.getElementById("modal-play-label"),
    modalEmbedYtBtn: document.getElementById("modal-embed-yt-btn"),
    modalYtLink: document.getElementById("modal-yt-link"),
    modalFavBtn: document.getElementById("modal-fav-btn"),
    modalFavIcon: document.getElementById("modal-fav-icon"),
    modalFavText: document.getElementById("modal-fav-text"),
    ytEmbedWrap: document.getElementById("yt-embed-wrap"),
    ytEmbedContainer: document.getElementById("yt-embed-container"),
    readerBody: document.getElementById("reader-body"),
    fontDec: document.getElementById("font-dec"),
    fontInc: document.getElementById("font-inc"),

    // Audio Player
    playerBar: document.getElementById("audio-player"),
    audio: document.getElementById("audio-el"),
    playerOpenStory: document.getElementById("player-open-story"),
    playerThumb: document.getElementById("player-thumb"),
    playerTitle: document.getElementById("player-title"),
    playerSub: document.getElementById("player-sub"),
    btnBack15: document.getElementById("btn-back-15"),
    btnFwd15: document.getElementById("btn-fwd-15"),
    btnPlayPause: document.getElementById("btn-play-pause"),
    iconPlay: document.getElementById("icon-play"),
    iconPause: document.getElementById("icon-pause"),
    seekBar: document.getElementById("seek-bar"),
    timeCurrent: document.getElementById("time-current"),
    timeTotal: document.getElementById("time-total"),
    btnSpeed: document.getElementById("btn-speed"),
    btnSleep: document.getElementById("btn-sleep"),
    sleepLabel: document.getElementById("sleep-label"),
    sleepMenu: document.getElementById("sleep-menu"),
    btnPlayerRead: document.getElementById("btn-player-read"),
    btnPlayerYt: document.getElementById("btn-player-yt"),
    volumeBar: document.getElementById("volume-bar"),

    toast: document.getElementById("toast"),
  };

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      // ignore storage quota errors
    }
  }

  let toastTimer = null;
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.add("hidden"), 2600);
  }

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "0:00";
    const total = Math.floor(sec);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // ---------------- Init ----------------
  async function init() {
    try {
      const res = await fetch("data/stories.json");
      const data = await res.json();
      state.channel = data.channel;
      state.stories = data.stories || [];
    } catch (err) {
      els.heroTitle.textContent = "Unable to load story catalog.";
      els.heroSynopsis.textContent = "Please serve this folder over HTTP (e.g., python -m http.server) so the browser can load stories.json.";
      console.error(err);
      return;
    }

    if (state.channel?.bio) {
      els.aboutBio.textContent = state.channel.bio;
    }

    // Update stats
    const totalSec = state.stories.reduce((acc, s) => acc + (s.durationSeconds || 0), 0);
    els.statCount.textContent = String(state.stories.length);
    els.statHours.textContent = `${Math.max(1, Math.round(totalSec / 3600))}+ hrs`;

    renderHero();
    renderFilters();
    renderContinueListening();
    renderGrid();
    applyReaderPrefs();
    bindEvents();

    // Restore last played story (paused) into player bar if available
    if (state.prefs.lastStoryId) {
      const prev = state.stories.find((s) => s.id === state.prefs.lastStoryId);
      if (prev) loadStoryIntoPlayer(prev, false);
    }
  }

  // ---------------- Hero ----------------
  function renderHero() {
    const featured = state.stories.find((s) => s.featured) || state.stories[0];
    if (!featured) return;

    els.heroBackdrop.style.backgroundImage = `url('${featured.thumbUrl}')`;
    els.heroTitle.textContent = featured.title;
    els.heroSynopsis.textContent = featured.synopsis;
    els.heroThumb.src = featured.thumbUrl;
    els.heroThumb.alt = featured.title;
    els.heroDuration.textContent = featured.durationLabel;

    els.heroMeta.innerHTML = [
      `<span class="badge badge-gold">Episode ${featured.episode}</span>`,
      `<span class="badge badge-crimson">${featured.durationLabel}</span>`,
      ...featured.tropes.map((t) => `<span class="trope-chip">${escapeHTML(t)}</span>`),
    ].join("");

    els.heroPlayBtn.onclick = () => playOrToggleStory(featured);
    els.heroCoverTrigger.onclick = () => playOrToggleStory(featured);
    els.heroCoverTrigger.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        playOrToggleStory(featured);
      }
    };
    els.heroReadBtn.onclick = () => openStoryModal(featured);
    if (featured.youtubeUrl) {
      els.heroYtBtn.href = featured.youtubeUrl;
      els.heroYtBtn.classList.remove("hidden");
    } else {
      els.heroYtBtn.classList.add("hidden");
    }
  }

  // ---------------- Filters ----------------
  function renderFilters() {
    const tropeSet = new Set();
    state.stories.forEach((s) => (s.tropes || []).forEach((t) => tropeSet.add(t)));
    const pills = ["All Stories", ...Array.from(tropeSet), "Saved ♥"];

    els.filterBar.innerHTML = pills
      .map(
        (label) =>
          `<button type="button" class="filter-pill ${state.activeTrope === label ? "active" : ""}" data-trope="${escapeHTML(label)}">${escapeHTML(label)}</button>`
      )
      .join("");

    els.filterBar.querySelectorAll(".filter-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeTrope = btn.dataset.trope;
        renderFilters();
        renderGrid();
      });
    });
  }

  // ---------------- Continue Listening ----------------
  function renderContinueListening() {
    const inProgress = state.stories
      .map((s) => ({ story: s, prog: state.progress[s.id] }))
      .filter(({ story, prog }) => prog && prog.time > 15 && prog.time < (story.durationSeconds || 3600) - 30)
      .sort((a, b) => (b.prog.updatedAt || 0) - (a.prog.updatedAt || 0))
      .slice(0, 4);

    if (inProgress.length === 0) {
      els.continueSection.classList.add("hidden");
      els.navContinue.classList.add("hidden");
      return;
    }

    els.continueSection.classList.remove("hidden");
    els.navContinue.classList.remove("hidden");

    els.continueRail.innerHTML = inProgress
      .map(({ story, prog }) => {
        const pct = Math.min(100, Math.round((prog.time / (story.durationSeconds || 1)) * 100));
        const left = formatTime(Math.max(0, (story.durationSeconds || 0) - prog.time));
        return `
          <div class="continue-card" data-id="${story.id}">
            <img src="${story.thumbUrl}" alt="${escapeHTML(story.title)}" class="continue-thumb" loading="lazy" />
            <div class="continue-body">
              <h3 class="continue-title">${escapeHTML(story.title)}</h3>
              <div class="continue-meta">${left} left &middot; ${pct}%</div>
              <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
            </div>
          </div>
        `;
      })
      .join("");

    els.continueRail.querySelectorAll(".continue-card").forEach((card) => {
      card.addEventListener("click", () => {
        const story = state.stories.find((s) => s.id === card.dataset.id);
        if (story) playOrToggleStory(story);
      });
    });
  }

  // ---------------- Library Grid ----------------
  function getFilteredStories() {
    const q = state.searchQuery.trim().toLowerCase();
    let list = state.stories.filter((s) => {
      if (state.activeTrope === "Saved ♥") {
        if (!state.favorites.has(s.id)) return false;
      } else if (state.activeTrope !== "All Stories") {
        if (!(s.tropes || []).includes(state.activeTrope)) return false;
      }
      if (q) {
        const hay = `${s.title} ${s.synopsis} ${(s.tropes || []).join(" ")} episode ${s.episode}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (state.sortBy === "oldest") {
      list = [...list].sort((a, b) => a.episode - b.episode);
    } else if (state.sortBy === "longest") {
      list = [...list].sort((a, b) => (b.durationSeconds || 0) - (a.durationSeconds || 0));
    } else {
      list = [...list].sort((a, b) => b.episode - a.episode);
    }
    return list;
  }

  function renderGrid() {
    const list = getFilteredStories();
    if (list.length === 0) {
      els.storyGrid.innerHTML = "";
      els.emptyState.classList.remove("hidden");
      return;
    }
    els.emptyState.classList.add("hidden");

    els.storyGrid.innerHTML = list
      .map((s) => {
        const isCurrent = state.currentStory?.id === s.id;
        const isPlaying = isCurrent && !els.audio.paused;
        const saved = state.favorites.has(s.id);
        const prog = state.progress[s.id];
        const pct = prog && s.durationSeconds ? Math.min(100, Math.round((prog.time / s.durationSeconds) * 100)) : 0;
        const epLabel = s.status === "early_access" ? `Ep. ${s.episode} • Early Access` : `Ep. ${s.episode}`;

        return `
          <article class="story-card ${isCurrent ? "is-playing" : ""}" data-id="${s.id}">
            <div class="card-media" data-action="play">
              <img src="${s.thumbUrl}" alt="${escapeHTML(s.title)}" loading="lazy" />
              <div class="card-media-overlay">
                <div class="card-play-badge">
                  ${
                    isPlaying
                      ? '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>'
                      : '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v14l11-7-11-7z"/></svg>'
                  }
                </div>
              </div>
              <span class="card-ep-tag">${epLabel}</span>
              <button type="button" class="card-fav-btn ${saved ? "saved" : ""}" data-action="fav" aria-label="Save story">${saved ? "♥" : "♡"}</button>
              <span class="card-duration">${s.durationLabel}</span>
              ${pct > 1 ? `<div class="card-progress"><div style="width:${pct}%"></div></div>` : ""}
            </div>
            <div class="card-body">
              <div class="trope-row">
                ${(s.tropes || []).slice(0, 2).map((t) => `<span class="trope-chip">${escapeHTML(t)}</span>`).join("")}
              </div>
              <h3 class="card-title" data-action="read">${escapeHTML(s.title)}</h3>
              <p class="card-synopsis">${escapeHTML(s.synopsis)}</p>
              <div class="card-footer">
                <button type="button" class="card-btn card-btn-play" data-action="play">
                  ${isPlaying ? "Pause" : pct > 2 ? "Resume" : "Listen"}
                </button>
                <button type="button" class="card-btn" data-action="read">Read Along</button>
                ${
                  s.youtubeUrl
                    ? `<a href="${s.youtubeUrl}" target="_blank" rel="noopener noreferrer" class="card-btn card-btn-yt" title="Watch on YouTube">YouTube &nearr;</a>`
                    : ""
                }
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    els.storyGrid.querySelectorAll(".story-card").forEach((card) => {
      const story = state.stories.find((s) => s.id === card.dataset.id);
      if (!story) return;

      card.querySelectorAll('[data-action="play"]').forEach((el) => {
        el.addEventListener("click", (e) => {
          if (e.target.closest('[data-action="fav"]')) return;
          playOrToggleStory(story);
        });
      });

      card.querySelectorAll('[data-action="read"]').forEach((el) => {
        el.addEventListener("click", () => openStoryModal(story));
      });

      const favBtn = card.querySelector('[data-action="fav"]');
      if (favBtn) {
        favBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          toggleFavorite(story.id);
        });
      }
    });
  }

  function toggleFavorite(storyId) {
    if (state.favorites.has(storyId)) {
      state.favorites.delete(storyId);
      showToast("Removed from Saved stories");
    } else {
      state.favorites.add(storyId);
      showToast("Saved to your library ♥");
    }
    saveJSON(STORAGE_FAVS, Array.from(state.favorites));
    renderGrid();
    if (state.modalStory?.id === storyId) syncModalFav();
  }

  // ---------------- Modal & Read-Along ----------------
  async function openStoryModal(story) {
    state.modalStory = story;
    els.modalEpBadge.textContent = story.status === "early_access" ? `Episode ${story.episode} • Early Access` : `Episode ${story.episode}`;
    const readMins = story.wordCount ? Math.round(story.wordCount / 220) : 0;
    els.modalWordMeta.textContent = story.wordCount
      ? `${story.wordCount.toLocaleString()} words • ~${readMins} min read • ${story.durationLabel} audio`
      : `${story.durationLabel} audio`;

    els.modalThumb.src = story.thumbUrl;
    els.modalThumb.alt = story.title;
    els.modalTitle.textContent = story.title;
    els.modalSynopsis.textContent = story.synopsis;
    els.modalTropes.innerHTML = (story.tropes || [])
      .map((t) => `<span class="trope-chip">${escapeHTML(t)}</span>`)
      .join("");

    // Reset YouTube embed
    els.ytEmbedWrap.classList.add("hidden");
    els.ytEmbedContainer.innerHTML = "";

    if (story.youtubeUrl && story.youtubeId) {
      els.modalYtLink.href = story.youtubeUrl;
      els.modalYtLink.classList.remove("hidden");
      els.modalEmbedYtBtn.classList.remove("hidden");
    } else {
      els.modalYtLink.classList.add("hidden");
      els.modalEmbedYtBtn.classList.add("hidden");
    }

    syncModalPlayBtn();
    syncModalFav();

    els.modal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    els.modalScroll.scrollTop = 0;

    // Load manuscript
    els.readerBody.innerHTML = '<p class="reader-loading">Opening manuscript...</p>';
    if (!story.scriptUrl) {
      els.readerBody.innerHTML = '<p class="reader-loading">Manuscript not available for this episode yet.</p>';
      return;
    }

    try {
      let scriptData = state.scriptCache.get(story.id);
      if (!scriptData) {
        const res = await fetch(story.scriptUrl);
        scriptData = await res.json();
        state.scriptCache.set(story.id, scriptData);
      }
      if (state.modalStory?.id !== story.id) return;
      els.readerBody.innerHTML = (scriptData.paragraphs || [])
        .map((p) => `<p>${escapeHTML(p)}</p>`)
        .join("");
    } catch {
      els.readerBody.innerHTML = '<p class="reader-loading">Could not load manuscript text.</p>';
    }
  }

  function closeStoryModal() {
    els.modal.classList.add("hidden");
    document.body.style.overflow = "";
    els.ytEmbedContainer.innerHTML = "";
    els.ytEmbedWrap.classList.add("hidden");
  }

  function syncModalPlayBtn() {
    if (!state.modalStory) return;
    const isPlaying = state.currentStory?.id === state.modalStory.id && !els.audio.paused;
    els.modalPlayLabel.textContent = isPlaying ? "Pause Audio" : "Listen Audio";
  }

  function syncModalFav() {
    if (!state.modalStory) return;
    const saved = state.favorites.has(state.modalStory.id);
    els.modalFavIcon.textContent = saved ? "♥" : "♡";
    els.modalFavText.textContent = saved ? "Saved" : "Save";
  }

  function applyReaderPrefs() {
    els.readerBody.classList.remove("theme-dark", "theme-sepia", "theme-light");
    els.readerBody.classList.add(`theme-${state.prefs.readerTheme}`);
    els.readerBody.style.fontSize = `${state.prefs.readerFontSize}rem`;
    document.querySelectorAll(".theme-pill").forEach((pill) => {
      pill.classList.toggle("active", pill.dataset.theme === state.prefs.readerTheme);
    });
  }

  // ---------------- Audio Player ----------------
  function loadStoryIntoPlayer(story, autoPlay = true) {
    state.currentStory = story;
    state.prefs.lastStoryId = story.id;
    saveJSON(STORAGE_PREFS, state.prefs);

    els.playerBar.classList.remove("hidden");
    els.playerThumb.src = story.thumbUrl;
    els.playerTitle.textContent = story.title;
    els.playerSub.textContent = `Episode ${story.episode} • Dukes & Hidden Hearts`;

    if (story.youtubeUrl) {
      els.btnPlayerYt.href = story.youtubeUrl;
      els.btnPlayerYt.classList.remove("hidden");
    } else {
      els.btnPlayerYt.classList.add("hidden");
    }

    const savedPos = state.progress[story.id]?.time || 0;
    const resumeAt = savedPos > 10 && savedPos < (story.durationSeconds || 3600) - 20 ? savedPos : 0;

    if (els.audio.getAttribute("data-story-id") !== story.id) {
      els.audio.src = resolveAudioUrl(story);
      els.audio.setAttribute("data-story-id", story.id);
      els.audio.playbackRate = state.prefs.speed || 1.0;
      els.audio.volume = state.prefs.volume ?? 1.0;
      els.volumeBar.value = String(els.audio.volume);
      els.btnSpeed.textContent = `${els.audio.playbackRate}×`;

      const onMeta = () => {
        els.timeTotal.textContent = formatTime(els.audio.duration || story.durationSeconds);
        if (resumeAt > 0) {
          els.audio.currentTime = resumeAt;
          showToast(`Resumed at ${formatTime(resumeAt)}`);
        }
        els.audio.removeEventListener("loadedmetadata", onMeta);
      };
      els.audio.addEventListener("loadedmetadata", onMeta);
    }

    updateMediaSession(story);

    if (autoPlay) {
      els.audio.play().catch((e) => console.warn("Playback blocked:", e));
    }
    syncPlayUI();
  }

  function playOrToggleStory(story) {
    if (state.currentStory?.id === story.id) {
      if (els.audio.paused) {
        els.audio.play().catch(() => {});
      } else {
        els.audio.pause();
      }
      return;
    }
    loadStoryIntoPlayer(story, true);
  }

  function syncPlayUI() {
    const playing = !els.audio.paused;
    els.iconPlay.classList.toggle("hidden", playing);
    els.iconPause.classList.toggle("hidden", !playing);
    renderGrid();
    syncModalPlayBtn();
  }

  function updateMediaSession(story) {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: story.title,
      artist: "Dukes & Hidden Hearts",
      album: `Episode ${story.episode}`,
      artwork: [{ src: story.thumbUrl, sizes: "1280x720", type: "image/jpeg" }],
    });
    navigator.mediaSession.setActionHandler("play", () => els.audio.play());
    navigator.mediaSession.setActionHandler("pause", () => els.audio.pause());
    navigator.mediaSession.setActionHandler("seekbackward", () => seekBy(-15));
    navigator.mediaSession.setActionHandler("seekforward", () => seekBy(15));
  }

  function seekBy(delta) {
    if (!els.audio.duration) return;
    els.audio.currentTime = Math.max(0, Math.min(els.audio.duration, els.audio.currentTime + delta));
  }

  function saveCurrentProgress(force = false) {
    if (!state.currentStory || !els.audio.duration) return;
    const nowSec = Math.floor(els.audio.currentTime);
    if (!force && Math.abs(nowSec - state.lastSaveSecond) < 5) return;
    state.lastSaveSecond = nowSec;
    state.progress[state.currentStory.id] = {
      time: els.audio.currentTime,
      updatedAt: Date.now(),
    };
    saveJSON(STORAGE_PROGRESS, state.progress);
  }

  // ---------------- Sleep Timer ----------------
  function clearSleepTimer(silent = false) {
    clearInterval(state.sleepTimer.intervalId);
    state.sleepTimer = { mode: null, endTimestamp: null, intervalId: null, fading: false };
    els.btnSleep.classList.remove("active");
    els.sleepLabel.textContent = "Sleep";
    if (!silent) showToast("Sleep timer off");
  }

  function setSleepTimer(val) {
    clearSleepTimer(true);
    if (val === "0") {
      showToast("Sleep timer off");
      return;
    }
    if (val === "end") {
      state.sleepTimer.mode = "end";
      els.btnSleep.classList.add("active");
      els.sleepLabel.textContent = "End";
      showToast("Will pause at the end of this story");
      return;
    }
    const mins = Number(val);
    state.sleepTimer.mode = "minutes";
    state.sleepTimer.endTimestamp = Date.now() + mins * 60 * 1000;
    els.btnSleep.classList.add("active");
    showToast(`Sleep timer set for ${mins} minutes`);

    const tick = () => {
      const remMs = state.sleepTimer.endTimestamp - Date.now();
      if (remMs <= 0) {
        els.audio.pause();
        els.audio.volume = state.prefs.volume ?? 1.0;
        clearSleepTimer(true);
        showToast("Sleep timer finished — goodnight");
        return;
      }
      // Gentle 8-second fade-out before pausing
      if (remMs <= 8000 && !els.audio.paused) {
        const baseVol = state.prefs.volume ?? 1.0;
        els.audio.volume = Math.max(0.02, baseVol * (remMs / 8000));
      }
      const remSec = Math.ceil(remMs / 1000);
      const m = Math.floor(remSec / 60);
      const s = remSec % 60;
      els.sleepLabel.textContent = `${m}:${String(s).padStart(2, "0")}`;
    };

    tick();
    state.sleepTimer.intervalId = setInterval(tick, 1000);
  }

  // ---------------- Event Bindings ----------------
  function bindEvents() {
    // Search & sort
    els.searchInput.addEventListener("input", () => {
      state.searchQuery = els.searchInput.value;
      renderGrid();
    });

    els.sortSelect.addEventListener("change", () => {
      state.sortBy = els.sortSelect.value;
      renderGrid();
    });

    els.resetFiltersBtn.addEventListener("click", () => {
      state.activeTrope = "All Stories";
      state.searchQuery = "";
      els.searchInput.value = "";
      renderFilters();
      renderGrid();
    });

    // Modal controls
    els.modalCloseBtn.addEventListener("click", closeStoryModal);
    els.modal.addEventListener("click", (e) => {
      if (e.target === els.modal) closeStoryModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !els.modal.classList.contains("hidden")) {
        closeStoryModal();
      }
    });

    els.modalPlayBtn.addEventListener("click", () => {
      if (state.modalStory) playOrToggleStory(state.modalStory);
    });

    els.modalFavBtn.addEventListener("click", () => {
      if (state.modalStory) toggleFavorite(state.modalStory.id);
    });

    els.modalEmbedYtBtn.addEventListener("click", () => {
      if (!state.modalStory?.youtubeId) return;
      const isHidden = els.ytEmbedWrap.classList.contains("hidden");
      if (isHidden) {
        // Pause MP3 if user opens YouTube video
        if (!els.audio.paused) els.audio.pause();
        els.ytEmbedContainer.innerHTML = `<iframe src="https://www.youtube.com/embed/${state.modalStory.youtubeId}?autoplay=1&rel=0" title="${escapeHTML(state.modalStory.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
        els.ytEmbedWrap.classList.remove("hidden");
      } else {
        els.ytEmbedContainer.innerHTML = "";
        els.ytEmbedWrap.classList.add("hidden");
      }
    });

    // Reader theme & font size
    document.querySelectorAll(".theme-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        state.prefs.readerTheme = pill.dataset.theme;
        saveJSON(STORAGE_PREFS, state.prefs);
        applyReaderPrefs();
      });
    });

    els.fontDec.addEventListener("click", () => {
      state.prefs.readerFontSize = Math.max(0.9, +(state.prefs.readerFontSize - 0.08).toFixed(2));
      saveJSON(STORAGE_PREFS, state.prefs);
      applyReaderPrefs();
    });

    els.fontInc.addEventListener("click", () => {
      state.prefs.readerFontSize = Math.min(1.48, +(state.prefs.readerFontSize + 0.08).toFixed(2));
      saveJSON(STORAGE_PREFS, state.prefs);
      applyReaderPrefs();
    });

    // Audio player controls
    els.btnPlayPause.addEventListener("click", () => {
      if (!state.currentStory) return;
      if (els.audio.paused) els.audio.play().catch(() => {});
      else els.audio.pause();
    });

    els.btnBack15.addEventListener("click", () => seekBy(-15));
    els.btnFwd15.addEventListener("click", () => seekBy(15));

    els.playerOpenStory.addEventListener("click", () => {
      if (state.currentStory) openStoryModal(state.currentStory);
    });
    els.btnPlayerRead.addEventListener("click", () => {
      if (state.currentStory) openStoryModal(state.currentStory);
    });

    els.audio.addEventListener("play", syncPlayUI);
    els.audio.addEventListener("pause", () => {
      saveCurrentProgress(true);
      syncPlayUI();
      renderContinueListening();
    });

    els.audio.addEventListener("timeupdate", () => {
      const dur = els.audio.duration || state.currentStory?.durationSeconds || 0;
      const cur = els.audio.currentTime || 0;
      els.timeCurrent.textContent = formatTime(cur);
      els.timeTotal.textContent = formatTime(dur);
      if (dur > 0) {
        els.seekBar.value = String((cur / dur) * 100);
      }
      saveCurrentProgress(false);
    });

    els.audio.addEventListener("ended", () => {
      saveCurrentProgress(true);
      if (state.sleepTimer.mode === "end") {
        clearSleepTimer(true);
        showToast("Story finished — goodnight");
      }
      syncPlayUI();
      renderContinueListening();
    });

    els.seekBar.addEventListener("input", () => {
      const dur = els.audio.duration;
      if (!dur) return;
      els.audio.currentTime = (Number(els.seekBar.value) / 100) * dur;
    });

    // Playback speed cycle
    els.btnSpeed.addEventListener("click", () => {
      const idx = SPEEDS.indexOf(state.prefs.speed);
      const next = SPEEDS[(idx + 1) % SPEEDS.length];
      state.prefs.speed = next;
      els.audio.playbackRate = next;
      els.btnSpeed.textContent = `${next}×`;
      saveJSON(STORAGE_PREFS, state.prefs);
      showToast(`Playback speed: ${next}×`);
    });

    // Volume
    els.volumeBar.addEventListener("input", () => {
      const v = Number(els.volumeBar.value);
      els.audio.volume = v;
      state.prefs.volume = v;
      saveJSON(STORAGE_PREFS, state.prefs);
    });

    // Sleep timer menu
    els.btnSleep.addEventListener("click", (e) => {
      e.stopPropagation();
      els.sleepMenu.classList.toggle("hidden");
    });

    els.sleepMenu.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        setSleepTimer(btn.dataset.minutes);
        els.sleepMenu.classList.add("hidden");
      });
    });

    document.addEventListener("click", (e) => {
      if (!els.sleepMenu.contains(e.target) && e.target !== els.btnSleep) {
        els.sleepMenu.classList.add("hidden");
      }
    });
  }

  init();
})();
