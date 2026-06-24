/**
 * Global variables holding state and selectors
 */
// Privileges Carousel Selectors
const privilegeCards = document.querySelectorAll('.carousel-card');
const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');
const carouselContainer = document.getElementById('privileges-carousel');
const track = document.getElementById('card-track');

let cardPositions = [0, 1, 2, 3];
let autoplayInterval = null;

// Touch swipe variables (used for direct quick swipe fallback)
let touchStartX = 0;
let touchEndX = 0;

// Privileges Dragging state variables
let isDragging = false;
let startX = 0;
let dragOffset = 0;
let activeCardElement = null;
let lastMouseDownTime = 0;
let longPressTimeout = null;

// Video Carousel Selectors
const videoCards = document.querySelectorAll('.video-card');
const videoBtnPrev = document.getElementById('video-btn-prev');
const videoBtnNext = document.getElementById('video-btn-next');
const videoTrack = document.getElementById('video-track');

let videoPositions = [0, 1, 2];
let videoIsDragging = false;
let videoStartX = 0;
let videoDragOffset = 0;
let activeVideoCardElement = null;
let videoLastMouseDownTime = 0;
let videoLongPressTimeout = null;

// YouTube Player Instance
let activeYTPlayer = null;
let leadYTPlayer = null;
let leadPlaybackTimer = null;
let hasLeadFormBeenShown = false;
let hasLeadFormCompleted = false;

// Hardcoded Video Chapters Dictionary
const videoChaptersData = {
  'RJTCAL1DRro': [
    { time: 0, label: "Introduction & Overview" },
    { time: 85, label: "The Intros & Initial Setup" },
    { time: 190, label: "HTML & CSS Foundation Basics" },
    { time: 345, label: "JavaScript Core Fundamentals" },
    { time: 500, label: "Frontend Frameworks (React & Vue)" },
    { time: 675, label: "Backend Dev & Database Design" },
    { time: 840, label: "Key Section: Git & Version Control" },
    { time: 990, label: "Key Pointers: Server Hosting & Deployment" },
    { time: 1150, label: "Medium Part of the Video Walkthrough" },
    { time: 1365, label: "Project Conclusion & Best Practices" },
    { time: 1500, label: "The Outro & Summary Credits" }
  ],
  'jj_aUFX8SV8': [
    { time: 0, label: "Introduction to Layout Systems" },
    { time: 45, label: "Flexbox vs Grid Comparison" },
    { time: 135, label: "Flex Container Alignment Properties" },
    { time: 290, label: "Aligning and Justifying Individual Items" },
    { time: 430, label: "Grid Tracks, Rows, and Template Areas" },
    { time: 570, label: "CSS Gap & Grid Spacing Attributes" },
    { time: 705, label: "Responsive Layout Design Techniques" },
    { time: 830, label: "Key Pointers: Nested Grid Configurations" },
    { time: 930, label: "End of the Video Styling Examples" },
    { time: 1005, label: "The Outro & Further Resources" }
  ],
  'xmmxkmVSiq0': [
    { time: 0, label: "Introduction to Modern JS" },
    { time: 70, label: "Variables, Hoisting, and Scope" },
    { time: 180, label: "Arrow Functions & Lexical scoping" },
    { time: 320, label: "Destructuring Arrays & Objects" },
    { time: 465, label: "Asynchronous JavaScript: Promises & Async/Await" },
    { time: 615, label: "Essential Array Methods (Map, Filter, Reduce)" },
    { time: 770, label: "Key Section: DOM Traversal & Manipulation" },
    { time: 910, label: "Key Pointers: Understanding the Event Loop" },
    { time: 1055, label: "Conclusion & Modern Specifications" },
    { time: 1100, label: "The Outro & Summary Wrap-up" }
  ]
};

/**
 * Objective: To switch between Privilege Cards and the Video Hub sections.
 * What it does: Attaches click handlers to navigation tab buttons, activates selected container, and pauses active players when switching.
 * How it is initialized: Triggered inside DOMContentLoaded on page load.
 */
function initTabs() {
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabName = btn.getAttribute('data-tab');

      // Update button active state
      tabButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      // Update tab contents active state
      tabContents.forEach(c => c.classList.remove('active'));
      const targetContent = document.getElementById(`tab-${tabName}-content`);
      if (targetContent) {
        targetContent.classList.add('active');
      }

      // If switching away from Video Hub tab, pause the active player
      if (tabName !== 'video-hub') {
        if (activeYTPlayer && typeof activeYTPlayer.pauseVideo === 'function') {
          activeYTPlayer.pauseVideo();
        }
      }
      // If switching away from Lead Player tab, pause the lead player
      if (tabName !== 'lead-capture') {
        if (leadYTPlayer && typeof leadYTPlayer.pauseVideo === 'function') {
          leadYTPlayer.pauseVideo();
        }
      }
    });
  });
}

/**
 * Objective: To load the standard YouTube Iframe Player API script dynamically.
 * What it does: Creates a script element referencing the YouTube iframe endpoint and appends it to the DOM head.
 * How it is initialized: Run on page load within DOMContentLoaded.
 */
function loadYouTubeAPI() {
  if (window.YT) {
    window.onYouTubeIframeAPIReady();
    return;
  }
  const tag = document.createElement('script');
  tag.src = "https://www.youtube.com/iframe_api";
  const firstScriptTag = document.getElementsByTagName('script')[0];
  firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
}

/**
 * Objective: Globally bind the YouTube ready callback.
 * What it does: Receives notification that API script is active, and mounts the active player on the center center video card.
 * How it is initialized: Automatically invoked by the browser when YouTube iframe script completes execution.
 */
window.onYouTubeIframeAPIReady = function() {
  const activeCard = document.querySelector('.video-card.pos-1');
  if (activeCard) {
    mountActiveVideoPlayer(activeCard);
  }
  // Mount the Lead Video Player
  mountLeadPlayer();
  // Initialize Lead Player Event Listeners
  initLeadPlayer();
};

/**
 * Objective: To initialize the card carousel's initial layout, state, and event listeners.
 * What it does: Binds event listeners for next/prev buttons, touch swipe gestures, mouse hover autoplay controls, card click/drag initialization, and sets the initial position classes on the cards.
 * How it is initialized: Automatically executed when the DOM content has fully loaded via the DOMContentLoaded event listener.
 */
function initCarousel() {
  // Set initial position classes on all cards
  privilegeCards.forEach((card, index) => {
    card.classList.add(`pos-${cardPositions[index]}`);
    
    // Add drag trigger handlers to each card
    card.addEventListener('mousedown', (e) => handleMouseDownStart(card, e));
    card.addEventListener('touchstart', (e) => handleMouseDownStart(card, e), { passive: false });
  });

  // Attach button click events
  btnPrev.addEventListener('click', () => {
    stopAutoplay();
    shiftCarousel('prev');
    startAutoplay();
  });

  btnNext.addEventListener('click', () => {
    stopAutoplay();
    shiftCarousel('next');
    startAutoplay();
  });

  // Attach hover events to pause auto-scrolling
  carouselContainer.addEventListener('mouseenter', stopAutoplay);
  carouselContainer.addEventListener('mouseleave', startAutoplay);

  // Attach fallback mobile swipe events for quick gestures (if not dragging via long-press)
  track.addEventListener('touchstart', (e) => {
    if (!isDragging) {
      touchStartX = e.changedTouches[0].screenX;
    }
  }, { passive: true });

  track.addEventListener('touchend', (e) => {
    if (!isDragging) {
      touchEndX = e.changedTouches[0].screenX;
      handleSwipe();
    }
  }, { passive: true });

  // Start the automatic rotation
  startAutoplay();
}

/**
 * Objective: To handle initial click, double-click, and long-press timers on a card, initiating instant drag tracking.
 * What it does: Checks if the card is active, sets up a long-press timeout, detects double-clicks, puts the card in draggable mode immediately, and binds global move/end event listeners.
 * How it is initialized: Called via mousedown and touchstart listeners on each carousel card.
 */
function handleMouseDownStart(card, e) {
  // Only allow dragging on the active center card (pos-1)
  if (!card.classList.contains('pos-1')) return;

  // Track double click timing
  const now = Date.now();
  const isDoubleClick = (now - lastMouseDownTime < 300);
  lastMouseDownTime = now;

  // Prevent browser default behaviors like text selection or image dragging
  if (e.cancelable) {
    e.preventDefault();
  }

  const clientX = e.touches ? e.touches[0].clientX : e.clientX;

  // Start dragging immediately
  isDragging = true;
  activeCardElement = card;
  startX = clientX;
  dragOffset = 0;
  
  stopAutoplay();

  // Add dragging class immediately so the card moves instantly with mousemove
  card.classList.add('dragging');

  // Trigger lifted visual feedback if held for 200ms
  longPressTimeout = setTimeout(() => {
    card.classList.add('lifted');
  }, 200);

  // Or if it's a double click, lift it immediately
  if (isDoubleClick) {
    card.classList.add('lifted');
  }

  // Add global move and release listeners
  document.addEventListener('mousemove', handleDragMove);
  document.addEventListener('mouseup', handleDragEnd);
  document.addEventListener('touchmove', handleDragMove, { passive: false });
  document.addEventListener('touchend', handleDragEnd);
}

/**
 * Objective: To track horizontal mouse or touch movement and update the card's visual offset.
 * What it does: Computes drag offset, applies inline 3D translation and tilt transform values to the active card, and prevents page scroll/zoom.
 * How it is initialized: Called via mousemove and touchmove event listeners bound to the document during drag mode.
 */
function handleDragMove(e) {
  if (!isDragging || !activeCardElement) return;

  // Prevent mobile browser screen scrolling while dragging a card
  if (e.cancelable) {
    e.preventDefault();
  }

  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  dragOffset = clientX - startX;

  // Limit maximum drag displacement for consistent UI boundaries
  const maxDrag = 350;
  dragOffset = Math.max(-maxDrag, Math.min(maxDrag, dragOffset));

  // Apply real-time 3D translation & rotation styling (overrides default CSS transform)
  const rotateDeg = dragOffset * 0.06; // subtle 3D tilt
  activeCardElement.style.transform = `translateX(${dragOffset}px) translateZ(120px) rotateY(${rotateDeg}deg) scale(1.06)`;
}

/**
 * Objective: To finalize dragging, evaluate shift thresholds, and restore standard carousel behavior.
 * What it does: Removes document move listeners, removes dragging classes, clears inline styling to trigger smooth CSS transitions, shifts carousel if dragged past 100px, and restarts autoplay.
 * How it is initialized: Called via mouseup and touchend event listeners bound to the document when dragging completes.
 */
function handleDragEnd() {
  if (!isDragging || !activeCardElement) return;

  // Clear long press timeout
  if (longPressTimeout) {
    clearTimeout(longPressTimeout);
    longPressTimeout = null;
  }

  // Remove document-wide tracking listeners
  document.removeEventListener('mousemove', handleDragMove);
  document.removeEventListener('mouseup', handleDragEnd);
  document.removeEventListener('touchmove', handleDragMove);
  document.removeEventListener('touchend', handleDragEnd);

  // Remove classes and clear inline style so card snaps/transitions smoothly
  activeCardElement.classList.remove('dragging', 'lifted');
  activeCardElement.style.transform = '';

  const threshold = 100; // Drag offset threshold in pixels to register a slide shift
  if (dragOffset > threshold) {
    shiftCarousel('prev'); // Dragged right -> show previous card
  } else if (dragOffset < -threshold) {
    shiftCarousel('next'); // Dragged left -> show next card
  }

  // Reset state variables
  isDragging = false;
  activeCardElement = null;
  dragOffset = 0;

  startAutoplay();
}

/**
 * Objective: To transition the carousel cards forward or backward in an infinite loop.
 * What it does: Adjusts the index mappings in the positions array by shifting them cyclically, removes existing class positions from all cards, and applies the updated position classes.
 * How it is initialized: Called inside the next and prev button click event handlers, swipe gestures, and drag-and-drop end callbacks.
 */
function shiftCarousel(direction) {
  // Calculate new positions cyclically
  if (direction === 'next') {
    cardPositions = cardPositions.map(pos => (pos - 1 + 4) % 4);
  } else if (direction === 'prev') {
    cardPositions = cardPositions.map(pos => (pos + 1) % 4);
  }

  // Apply positions as classes to cards
  privilegeCards.forEach((card, index) => {
    // Remove old classes
    card.classList.remove('pos-0', 'pos-1', 'pos-2', 'pos-3');
    // Add the new class
    card.classList.add(`pos-${cardPositions[index]}`);
  });
}

/**
 * Objective: To enable automatic cyclic scrolling of the privileges carousel.
 * What it does: Schedules a recurring timer that clicks the next button every 5000 milliseconds, allowing hands-free navigation.
 * How it is initialized: Called on window load and restarted whenever the user's mouse leaves the carousel viewport.
 */
function startAutoplay() {
  if (!autoplayInterval) {
    autoplayInterval = setInterval(() => {
      shiftCarousel('next');
    }, 5000);
  }
}

/**
 * Objective: To temporarily halt the automatic scroll function.
 * What it does: Clears the active setInterval timer to prevent shifting while the user is interacting with or dragging a card.
 * How it is initialized: Triggered when the mouse cursor enters the carousel container, or when a manual nav button click or drag occurs.
 */
function stopAutoplay() {
  if (autoplayInterval) {
    clearInterval(autoplayInterval);
    autoplayInterval = null;
  }
}

/**
 * Objective: To check swipe distance on mobile devices and shift the carousel accordingly.
 * What it does: Computes swipe delta from touch start and end positions, triggering next or previous card transitions if the distance exceeds 50 pixels.
 * How it is initialized: Triggered automatically inside the 'touchend' event listener on the card track.
 */
function handleSwipe() {
  const swipeThreshold = 50;
  const deltaX = touchStartX - touchEndX;

  if (Math.abs(deltaX) > swipeThreshold) {
    stopAutoplay();
    if (deltaX > 0) {
      shiftCarousel('next'); // Swiped left
    } else {
      shiftCarousel('prev'); // Swiped right
    }
    startAutoplay();
  }
}


/* ==========================================
   VIDEO CAROUSEL & HUB SYSTEM
   ========================================== */

/**
 * Objective: To configure listeners, positions, and mouse-dragging for the 3D video carousel.
 * What it does: Applies initial visual pos-X layout classes and binds mousedown/touchstart drag events to the slides, alongside next/prev buttons.
 * How it is initialized: Triggered during page initialization.
 */
function initVideoCarousel() {
  // Apply initial position classes
  videoCards.forEach((card, index) => {
    card.classList.add(`pos-${videoPositions[index]}`);

    // Click/Drag event listeners
    card.addEventListener('mousedown', (e) => handleVideoMouseDownStart(card, e));
    card.addEventListener('touchstart', (e) => handleVideoMouseDownStart(card, e), { passive: false });
    
    // Play overlay click action
    const playOverlay = card.querySelector('.play-overlay');
    if (playOverlay) {
      playOverlay.addEventListener('click', (e) => {
        e.stopPropagation(); // stop click bubbling
        // Play only if active card
        if (card.classList.contains('pos-1')) {
          card.classList.add('video-playing');
          if (activeYTPlayer && typeof activeYTPlayer.playVideo === 'function') {
            activeYTPlayer.playVideo();
          }
        }
      });
    }
  });

  // Attach button next/prev clicks
  videoBtnPrev.addEventListener('click', () => {
    shiftVideoCarousel('prev');
  });

  videoBtnNext.addEventListener('click', () => {
    shiftVideoCarousel('next');
  });
}

/**
 * Objective: To initiate instant click-and-drag tracking on active center video cards.
 * What it does: Stores drag coordinate origins, applies CSS class boundaries, and registers mouse/touch move event handlers to document.
 * How it is initialized: Triggered by mousedown/touchstart on the pos-1 video card.
 */
function handleVideoMouseDownStart(card, e) {
  if (!card.classList.contains('pos-1')) return;

  const now = Date.now();
  const isDoubleClick = (now - videoLastMouseDownTime < 300);
  videoLastMouseDownTime = now;

  if (e.cancelable) {
    e.preventDefault();
  }

  const clientX = e.touches ? e.touches[0].clientX : e.clientX;

  videoIsDragging = true;
  activeVideoCardElement = card;
  videoStartX = clientX;
  videoDragOffset = 0;

  card.classList.add('dragging');

  videoLongPressTimeout = setTimeout(() => {
    card.classList.add('lifted');
  }, 200);

  if (isDoubleClick) {
    card.classList.add('lifted');
  }

  document.addEventListener('mousemove', handleVideoDragMove);
  document.addEventListener('mouseup', handleVideoDragEnd);
  document.addEventListener('touchmove', handleVideoDragMove, { passive: false });
  document.addEventListener('touchend', handleVideoDragEnd);
}

/**
 * Objective: To track cursor movement and apply 3D transform values in real time to the video card.
 * What it does: Computes drag offset and sets inline style transforms on the active card.
 * How it is initialized: Called via mousemove and touchmove event listeners.
 */
function handleVideoDragMove(e) {
  if (!videoIsDragging || !activeVideoCardElement) return;

  if (e.cancelable) {
    e.preventDefault();
  }

  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  videoDragOffset = clientX - videoStartX;

  const maxDrag = 300;
  videoDragOffset = Math.max(-maxDrag, Math.min(maxDrag, videoDragOffset));

  const rotateDeg = videoDragOffset * 0.05;
  activeVideoCardElement.style.transform = `translateX(${videoDragOffset}px) translateZ(120px) rotateY(${rotateDeg}deg) scale(1.06)`;
}

/**
 * Objective: To finalize video card dragging and shift carousel index boundaries.
 * What it does: Evaluates threshold and shifts carousel next/prev or snaps back to center on drag end.
 * How it is initialized: Triggered on mouseup/touchend on the page.
 */
function handleVideoDragEnd() {
  if (!videoIsDragging || !activeVideoCardElement) return;

  if (videoLongPressTimeout) {
    clearTimeout(videoLongPressTimeout);
    videoLongPressTimeout = null;
  }

  document.removeEventListener('mousemove', handleVideoDragMove);
  document.removeEventListener('mouseup', handleVideoDragEnd);
  document.removeEventListener('touchmove', handleVideoDragMove);
  document.removeEventListener('touchend', handleVideoDragEnd);

  activeVideoCardElement.classList.remove('dragging', 'lifted');
  activeVideoCardElement.style.transform = '';

  const threshold = 100;
  if (videoDragOffset > threshold) {
    shiftVideoCarousel('prev');
  } else if (videoDragOffset < -threshold) {
    shiftVideoCarousel('next');
  }

  videoIsDragging = false;
  activeVideoCardElement = null;
  videoDragOffset = 0;
}

/**
 * Objective: To transition the video carousel cards and mount the new center active player.
 * What it does: Computes position mappings (N=3 cards), updates classnames, pauses the previous player, and loads the active player on the new center card.
 * How it is initialized: Called via button clicks or swipe gestures on the video carousel.
 */
function shiftVideoCarousel(direction) {
  // Calculate new positions cyclically (N=3)
  if (direction === 'next') {
    videoPositions = videoPositions.map(pos => (pos - 1 + 3) % 3);
  } else if (direction === 'prev') {
    videoPositions = videoPositions.map(pos => (pos + 1) % 3);
  }

  // Apply positions as classes to cards
  videoCards.forEach((card, index) => {
    card.classList.remove('pos-0', 'pos-1', 'pos-2');
    card.classList.add(`pos-${videoPositions[index]}`);
  });

  // Identify new active card
  const activeCard = document.querySelector('.video-card.pos-1');
  if (activeCard) {
    mountActiveVideoPlayer(activeCard);
  }
}

/**
 * Objective: To load and attach a live YouTube player instance to the active carousel card.
 * What it does: Destroys previous players, restores player containers, and mounts a fresh YT.Player instance on the active card.
 * How it is initialized: Called when a video card shifts to the center active position.
 */
function mountActiveVideoPlayer(card) {
  const videoId = card.getAttribute('data-video-id');
  const container = card.querySelector('.player-container');

  // Terminate previous player instance
  if (activeYTPlayer) {
    try {
      activeYTPlayer.destroy();
    } catch(e) {}
    activeYTPlayer = null;
  }

  // Remove playing states from all video cards
  videoCards.forEach(c => c.classList.remove('video-playing'));

  // Reset player container DOM structure to host new node
  container.innerHTML = '<div id="yt-player-node"></div>';

  // Instantiate active player
  if (window.YT && window.YT.Player) {
    activeYTPlayer = new YT.Player('yt-player-node', {
      height: '100%',
      width: '100%',
      videoId: videoId,
      playerVars: {
        'autoplay': 0,
        'rel': 0,
        'modestbranding': 1,
        'playsinline': 1
      },
      events: {
        'onStateChange': (event) => {
          if (event.data === YT.PlayerState.PLAYING) {
            card.classList.add('video-playing');
          }
        }
      }
    });
  }

  // Load details and chapters list matching this active video ID
  loadChaptersForVideo(videoId);
}

/**
 * Objective: To populate the chapters navigation list for the active video.
 * What it does: Clears existing list elements, queries video metadata, and appends interactive seek buttons with formatted timestamps.
 * How it is initialized: Called automatically inside mountActiveVideoPlayer.
 */
function loadChaptersForVideo(videoId) {
  const chapters = videoChaptersData[videoId] || [];
  const listEl = document.getElementById('chapters-list-el');
  const titleEl = document.getElementById('active-video-title');

  // Set header text matching active selection
  let titleText = "Video Guide";
  if (videoId === 'RJTCAL1DRro') titleText = "Web Development Roadmap";
  else if (videoId === 'jj_aUFX8SV8') titleText = "Flexbox & Grid Layout CSS Guide";
  else if (videoId === 'xmmxkmVSiq0') titleText = "Modern JavaScript Deep Dive";
  titleEl.textContent = titleText;

  // Clear list contents
  listEl.innerHTML = '';

  // Render chapters
  chapters.forEach((chapter, index) => {
    const item = document.createElement('div');
    item.className = 'chapter-item';
    if (index === 0) item.classList.add('active-chapter');

    // Formatted timestamp text
    const timeStr = formatTime(chapter.time);

    item.innerHTML = `
      <span class="chapter-timestamp">${timeStr}</span>
      <span class="chapter-title-el">${chapter.label}</span>
      <svg class="chapter-play-arrow" viewBox="0 0 24 24" fill="currentColor">
        <polygon points="5 3 19 12 5 21 5 3"></polygon>
      </svg>
    `;

    // Click handler to seek active video
    item.addEventListener('click', () => {
      // Highlight selection
      document.querySelectorAll('.chapter-item').forEach(c => c.classList.remove('active-chapter'));
      item.classList.add('active-chapter');

      // Seek player
      if (activeYTPlayer && typeof activeYTPlayer.seekTo === 'function') {
        // Force hide thumbnail placeholder
        const activeCard = document.querySelector('.video-card.pos-1');
        if (activeCard) activeCard.classList.add('video-playing');

        activeYTPlayer.seekTo(chapter.time, true);
        activeYTPlayer.playVideo();
      }
    });

    listEl.appendChild(item);
  });
}

/**
 * Objective: Helper utility to convert duration seconds into a human-readable string representation.
 * What it does: Performs math division and concatenates hours, minutes, and seconds.
 * How it is initialized: Invoked by chapter list item renderers.
 */
function formatTime(seconds) {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  
  let ret = "";
  if (hrs > 0) {
    ret += hrs + ":" + (mins < 10 ? "0" : "");
  }
  ret += mins + ":" + (secs < 10 ? "0" : "");
  ret += secs;
  return ret;
}


/* ==========================================
   AI CHAPTER GENERATOR LOGIC
   ========================================== */

/**
 * Objective: Configure form submit handler for automated chapter extraction.
 * What it does: Validates inputs, executes scanning lasers progress loops, generates lists, and outputs copyable codes.
 * How it is initialized: Executed on document ready.
 */
function initChapterGenerator() {
  const btnGenerate = document.getElementById('btn-generate-chapters');
  const inputUrl = document.getElementById('youtube-url-input');
  
  const scannerWrapper = document.getElementById('scanner-wrapper');
  const scannerFill = document.getElementById('scanner-fill-el');
  const scannerLog = document.getElementById('scanner-log-text');
  
  const resultsWrapper = document.getElementById('generator-results-wrapper');
  const generatedList = document.getElementById('generated-list-el');
  const generatedCode = document.getElementById('generated-code-el');
  const btnCopy = document.getElementById('btn-copy-code');

  btnGenerate.addEventListener('click', () => {
    const url = inputUrl.value.trim();
    if (!url) {
      alert("Please enter a valid YouTube URL to parse.");
      return;
    }

    // Extract ID or fallback
    const videoId = getYouTubeId(url) || 'dQw4w9WgXcQ';

    // Reset results visibility and start scanning animation
    resultsWrapper.style.display = 'none';
    scannerWrapper.style.display = 'block';
    scannerFill.style.width = '0%';
    scannerLog.textContent = 'Contacting YouTube Data Stream API...';

    // Stage 1: Connect
    setTimeout(() => {
      scannerFill.style.width = '25%';
      scannerLog.textContent = 'Extracting video duration and metadata...';
    }, 850);

    // Stage 2: Waveforms
    setTimeout(() => {
      scannerFill.style.width = '60%';
      scannerLog.textContent = 'Analyzing audio transcripts and key phrases...';
    }, 1700);

    // Stage 3: Visual transitions
    setTimeout(() => {
      scannerFill.style.width = '85%';
      scannerLog.textContent = 'Analyzing video scene cuts & visual overlays...';
    }, 2450);

    // Stage 4: Structure results
    setTimeout(() => {
      scannerFill.style.width = '100%';
      scannerLog.textContent = 'Structuring chapters and timestamps...';
      
      // Complete! Render outcomes
      setTimeout(() => {
        scannerWrapper.style.display = 'none';
        renderGeneratedChapters(videoId, generatedList, generatedCode);
        resultsWrapper.style.display = 'block';
      }, 500);
      
    }, 3200);

  });

  // Copy code click handler
  btnCopy.addEventListener('click', () => {
    const codeText = generatedCode.textContent;
    navigator.clipboard.writeText(codeText).then(() => {
      btnCopy.textContent = "Copied!";
      btnCopy.classList.add('copied');
      setTimeout(() => {
        btnCopy.textContent = "Copy HTML Snippet";
        btnCopy.classList.remove('copied');
      }, 2000);
    });
  });
}

/**
 * Objective: Parse unique 11-character video ID from varied YouTube URLs.
 * What it does: Applies regular expression match groups to strip domain paths.
 * How it is initialized: Triggered inside the generation submit listener.
 */
function getYouTubeId(url) {
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
}

/**
 * Objective: Formulate logical mock chapter markers and output code.
 * What it does: Renders form input rows showing editable chapters and prints the integration code block.
 * How it is initialized: Triggered after scanner progress completes.
 */
function renderGeneratedChapters(videoId, listContainer, codeContainer) {
  // Define 6 realistic mock chapters utilizing requested labels
  const mockChapters = [
    { time: "00:00", seconds: 0, label: "Introduction & Hook" },
    { time: "01:25", seconds: 85, label: "The Intros & Core Concept" },
    { time: "03:40", seconds: 220, label: "Key Section: Main Analysis" },
    { time: "06:15", seconds: 375, label: "Medium Part of the Video Demo" },
    { time: "08:50", seconds: 530, label: "Key Pointers & Critical Takeaways" },
    { time: "11:20", seconds: 680, label: "Conclusion & End of the Video" },
    { time: "12:05", seconds: 725, label: "The Outro & Subscribe Details" }
  ];

  listContainer.innerHTML = '';

  // Render input rows
  mockChapters.forEach((chapter, index) => {
    const row = document.createElement('div');
    row.className = 'generated-chapter-item';

    row.innerHTML = `
      <input type="text" class="generated-time-input" value="${chapter.time}" data-seconds="${chapter.seconds}">
      <input type="text" class="generated-title-input" value="${chapter.label}">
    `;

    // Listen to changes to rebuild code output in real-time
    row.querySelectorAll('input').forEach(input => {
      input.addEventListener('input', () => {
        updateGeneratedCode(videoId, listContainer, codeContainer);
      });
    });

    listContainer.appendChild(row);
  });

  // Build initial code output
  updateGeneratedCode(videoId, listContainer, codeContainer);
}

/**
 * Objective: Build a copyable, functional HTML block for iframe seeking.
 * What it does: Iterates current input fields to construct inline JS click controls and iframe code.
 * How it is initialized: Called on initial render and on subsequent changes to input fields.
 */
function updateGeneratedCode(videoId, listContainer, codeContainer) {
  const rows = listContainer.querySelectorAll('.generated-chapter-item');
  let chapterButtonsHtml = '';

  rows.forEach(row => {
    const timeVal = row.querySelector('.generated-time-input').value;
    const titleVal = row.querySelector('.generated-title-input').value;

    // Convert MM:SS into total seconds
    const timeParts = timeVal.split(':');
    let totalSeconds = 0;
    if (timeParts.length === 2) {
      totalSeconds = (parseInt(timeParts[0], 10) * 60) + parseInt(timeParts[1], 10);
    } else if (timeParts.length === 3) {
      totalSeconds = (parseInt(timeParts[0], 10) * 3600) + (parseInt(timeParts[1], 10) * 60) + parseInt(timeParts[2], 10);
    }

    chapterButtonsHtml += `    <button class="chapter-seek-btn" onclick="seekTo(${totalSeconds})">${timeVal} - ${titleVal}</button>\n`;
  });

  const fullCode = `<!-- YouTube Embed with Interactive Seeking Chapters -->
<div class="custom-video-hub">
  <div class="video-wrapper">
    <iframe id="yt-player-iframe" width="560" height="315" 
      src="https://www.youtube.com/embed/${videoId}?enablejsapi=1" 
      frameborder="0" allow="autoplay; encrypted-media" allowfullscreen>
    </iframe>
  </div>
  
  <div class="custom-chapters-menu">
${chapterButtonsHtml}  </div>
</div>

<script>
  let playerIframe = document.getElementById('yt-player-iframe');
  
  function seekTo(seconds) {
    // Send seek message to YouTube Player API
    playerIframe.contentWindow.postMessage(
      JSON.stringify({
        event: 'command',
        func: 'seekTo',
        args: [seconds, true]
      }), 
      '*'
    );
    // Send play message
    playerIframe.contentWindow.postMessage(
      JSON.stringify({
        event: 'command',
        func: 'playVideo',
        args: []
      }), 
      '*'
    );
  }
</script>`;

  codeContainer.textContent = fullCode;
}

/* ==========================================
   INTERACTIVE LEAD PLAYER LOGIC (TASK 3)
   ========================================== */

/**
 * Objective: To mount the live YouTube Player instance for the Lead Video.
 * What it does: Resets DOM structures in the container and instantiates the YT.Player targeting the roadmap video.
 * How it is initialized: Triggered inside window.onYouTubeIframeAPIReady when YouTube API script is active.
 */
function mountLeadPlayer() {
  const container = document.getElementById('player-container-lead');
  if (!container) return;

  // Reset player container node
  container.innerHTML = '<div id="yt-player-lead-node"></div>';

  if (window.YT && window.YT.Player) {
    leadYTPlayer = new YT.Player('yt-player-lead-node', {
      height: '100%',
      width: '100%',
      videoId: 'RJTCAL1DRro',
      playerVars: {
        'autoplay': 0,
        'rel': 0,
        'modestbranding': 1,
        'playsinline': 1
      },
      events: {
        'onStateChange': onLeadPlayerStateChange
      }
    });
  }
}

/**
 * Objective: To bind static HTML listeners, seek functions, and submit handlers for the Lead Player tab.
 * What it does: Loads roadmap chapters, configures form overlays, play overlay button clicks, close button events, and submit validations.
 * How it is initialized: Triggered on page load in window.onYouTubeIframeAPIReady callback.
 */
function initLeadPlayer() {
  // Load chapters for the lead video
  loadLeadPlayerChapters('RJTCAL1DRro');

  // Play overlay click action
  const playOverlayBtn = document.getElementById('lead-play-overlay-btn');
  if (playOverlayBtn) {
    playOverlayBtn.addEventListener('click', () => {
      const thumbWrap = document.getElementById('lead-thumb-wrap');
      if (thumbWrap) thumbWrap.classList.add('hidden');

      if (leadYTPlayer && typeof leadYTPlayer.playVideo === 'function') {
        leadYTPlayer.playVideo();
      }
    });
  }

  // Close cross button
  const btnClose = document.getElementById('btn-close-lead-form');
  if (btnClose) {
    btnClose.addEventListener('click', () => {
      dismissLeadForm();
    });
  }

  // Form submit handler
  const leadForm = document.getElementById('embed-lead-form');
  if (leadForm) {
    leadForm.addEventListener('submit', (e) => {
      e.preventDefault();
      submitLeadForm();
    });
  }
}

/**
 * Objective: Track state variations in the Lead Video Player.
 * What it does: Starts tracking accumulated watch seconds when playing, pauses timer on pause, and hides preview overlay cards.
 * How it is initialized: Run automatically via YT.Player state callbacks.
 */
function onLeadPlayerStateChange(event) {
  const thumbWrap = document.getElementById('lead-thumb-wrap');
  if (thumbWrap) thumbWrap.classList.add('hidden');

  if (event.data === YT.PlayerState.PLAYING) {
    startLeadPlaybackTimer();
  } else {
    stopLeadPlaybackTimer();
  }
}

/**
 * Objective: Periodically check playback current time to trigger the lead form.
 * What it does: Starts a 200ms interval polling player current time, updates status badge progress, and triggers form at 6 seconds.
 * How it is initialized: Run automatically when the player state switches to PLAYING.
 */
function startLeadPlaybackTimer() {
  if (leadPlaybackTimer || hasLeadFormCompleted) return;

  leadPlaybackTimer = setInterval(() => {
    if (leadYTPlayer && typeof leadYTPlayer.getCurrentTime === 'function') {
      const currentTime = leadYTPlayer.getCurrentTime();
      const badge = document.getElementById('form-timer-status-badge');

      if (!hasLeadFormBeenShown && !hasLeadFormCompleted) {
        if (currentTime < 6) {
          const rem = Math.ceil(6 - currentTime);
          badge.textContent = `Form timer: trigger in ${rem}s of play...`;
          badge.className = "timer-badge badge-active";
        } else {
          // Trigger form!
          badge.textContent = "Playback reached 6s! Pausing and showing form.";
          badge.className = "timer-badge badge-done";
          triggerLeadForm();
        }
      } else if (hasLeadFormCompleted) {
        badge.textContent = "Lead Registration Completed.";
        badge.className = "timer-badge badge-done";
        stopLeadPlaybackTimer();
      } else {
        badge.textContent = "Form dismissed. Playback resumed.";
        badge.className = "timer-badge badge-done";
        stopLeadPlaybackTimer();
      }
    }
  }, 200);
}

/**
 * Objective: To suspend playback tracking checks.
 * What it does: Clears the active setInterval timer handle.
 * How it is initialized: Triggered when player state pauses or form completes.
 */
function stopLeadPlaybackTimer() {
  if (leadPlaybackTimer) {
    clearInterval(leadPlaybackTimer);
    leadPlaybackTimer = null;
  }
}

/**
 * Objective: Show the Lead form overlay and pause playback.
 * What it does: Halts the video player, pauses timers, and displays the glassmorphic modal form.
 * How it is initialized: Triggered inside the timer polling thread when video playback exceeds 6 seconds.
 */
function triggerLeadForm() {
  stopLeadPlaybackTimer();

  // Pause playback automatically
  if (leadYTPlayer && typeof leadYTPlayer.pauseVideo === 'function') {
    leadYTPlayer.pauseVideo();
  }

  // Display form modal
  const formOverlay = document.getElementById('lead-popup-form');
  if (formOverlay) {
    formOverlay.style.display = 'flex';
  }

  // Expand player container height on mobile/tablet viewports to fit form
  const wrapper = document.getElementById('lead-video-wrapper');
  if (wrapper) {
    wrapper.classList.add('form-active');
  }

  hasLeadFormBeenShown = true;

  const badge = document.getElementById('form-timer-status-badge');
  badge.textContent = "Active registration form. Please complete details.";
  badge.className = "timer-badge badge-active";
}

/**
 * Objective: Hide the modal overlay and resume playback.
 * What it does: Closes the form popup panel and starts video playback.
 * How it is initialized: Triggered when user clicks the corner close cross button.
 */
function dismissLeadForm() {
  const formOverlay = document.getElementById('lead-popup-form');
  if (formOverlay) {
    formOverlay.style.display = 'none';
  }

  // Restore normal player height/aspect ratio
  const wrapper = document.getElementById('lead-video-wrapper');
  if (wrapper) {
    wrapper.classList.remove('form-active');
  }

  // Resume video playback
  if (leadYTPlayer && typeof leadYTPlayer.playVideo === 'function') {
    leadYTPlayer.playVideo();
  }

  const badge = document.getElementById('form-timer-status-badge');
  badge.textContent = "Form dismissed. Resuming video.";
  badge.className = "timer-badge badge-done";
}

/**
 * Objective: Perform field input validations, keep input data on errors, show checks on success, and resume playback.
 * What it does: Resets error displays, verifies name/email/phone regex, displays specific error highlights, shows success modal, and schedules playback resume in 3s.
 * How it is initialized: Called via the lead form submission event listener.
 */
function submitLeadForm() {
  const fullnameInput = document.getElementById('lead-fullname');
  const emailInput = document.getElementById('lead-email');
  const phoneInput = document.getElementById('lead-phone');

  const errorFullname = document.getElementById('error-lead-fullname');
  const errorEmail = document.getElementById('error-lead-email');
  const errorPhone = document.getElementById('error-lead-phone');

  // Reset visual error states
  fullnameInput.classList.remove('input-error');
  emailInput.classList.remove('input-error');
  phoneInput.classList.remove('input-error');

  errorFullname.textContent = '';
  errorEmail.textContent = '';
  errorPhone.textContent = '';

  let hasErrors = false;

  // Validate Name (Length >= 3)
  const nameVal = fullnameInput.value.trim();
  if (nameVal.length < 3) {
    fullnameInput.classList.add('input-error');
    errorFullname.textContent = "Please enter your full name (minimum 3 characters).";
    hasErrors = true;
  }

  // Validate Email
  const emailVal = emailInput.value.trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(emailVal)) {
    emailInput.classList.add('input-error');
    errorEmail.textContent = "Please enter a valid email address.";
    hasErrors = true;
  }

  // Validate Phone (10 digits numeric)
  const phoneVal = phoneInput.value.trim();
  const phoneRegex = /^\d{10}$/;
  if (!phoneRegex.test(phoneVal)) {
    phoneInput.classList.add('input-error');
    errorPhone.textContent = "Please enter a valid 10-digit mobile number.";
    hasErrors = true;
  }

  // Halt if errors occur (leaves other valid inputs intact as user requested)
  if (hasErrors) return;

  // Mark completion to prevent reappearing
  hasLeadFormCompleted = true;

  // Hide the close button
  document.getElementById('btn-close-lead-form').style.display = 'none';

  // Switch display blocks to Success check
  document.getElementById('lead-form-content-wrap').style.display = 'none';
  document.getElementById('lead-success-content-wrap').style.display = 'flex';

  // Run countdown to resume video
  let countdownSec = 3;
  const countdownEl = document.getElementById('success-countdown-el');
  const badge = document.getElementById('form-timer-status-badge');
  badge.textContent = "Registered successfully!";
  badge.className = "timer-badge badge-done";

  const countdownInterval = setInterval(() => {
    countdownSec--;
    countdownEl.textContent = countdownSec;
    if (countdownSec <= 0) {
      clearInterval(countdownInterval);

      // Hide overlay
      document.getElementById('lead-popup-form').style.display = 'none';

      // Restore normal player height/aspect ratio
      const wrapper = document.getElementById('lead-video-wrapper');
      if (wrapper) {
        wrapper.classList.remove('form-active');
      }

      // Resume video playback
      if (leadYTPlayer && typeof leadYTPlayer.playVideo === 'function') {
        leadYTPlayer.playVideo();
      }

      badge.textContent = "Vouchers unlocked! Enjoy the video.";
    }
  }, 1000);
}

/**
 * Objective: To load and attach seeks to the Lead Player sidebar list.
 * What it does: Clears elements and appends chapter items, linking seek actions to leadYTPlayer.
 * How it is initialized: Triggered inside initLeadPlayer.
 */
function loadLeadPlayerChapters(videoId) {
  const chapters = videoChaptersData[videoId] || [];
  const listEl = document.getElementById('lead-chapters-list-el');
  if (!listEl) return;

  listEl.innerHTML = '';

  chapters.forEach((chapter, index) => {
    const item = document.createElement('div');
    item.className = 'chapter-item';
    if (index === 0) item.classList.add('active-chapter');

    const timeStr = formatTime(chapter.time);

    item.innerHTML = `
      <span class="chapter-timestamp">${timeStr}</span>
      <span class="chapter-title-el">${chapter.label}</span>
      <svg class="chapter-play-arrow" viewBox="0 0 24 24" fill="currentColor">
        <polygon points="5 3 19 12 5 21 5 3"></polygon>
      </svg>
    `;

    item.addEventListener('click', () => {
      // Highlight selection
      listEl.querySelectorAll('.chapter-item').forEach(c => c.classList.remove('active-chapter'));
      item.classList.add('active-chapter');

      // Hide thumbnail
      const thumbWrap = document.getElementById('lead-thumb-wrap');
      if (thumbWrap) thumbWrap.classList.add('hidden');

      // Seek Lead Player
      if (leadYTPlayer && typeof leadYTPlayer.seekTo === 'function') {
        leadYTPlayer.seekTo(chapter.time, true);
        leadYTPlayer.playVideo();
      }
    });

    listEl.appendChild(item);
  });
}


// Initialize all page behaviors
document.addEventListener('DOMContentLoaded', () => {
  initTabs();
  initCarousel();
  initVideoCarousel();
  initChapterGenerator();
  loadYouTubeAPI();
});
