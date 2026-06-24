# PrimePerks - Interactive Privileges & Video Hub Dashboard

A premium, highly responsive frontend web dashboard featuring an interactive privileges card slider, a 3D video chapter hub, an AI-powered YouTube chapter and seek-code generator, and an automated interactive lead capture video player.

This codebase is built using **HTML5**, **Vanilla CSS3**, and **Vanilla Javascript** matching a modern rust/orange theme, featuring frosted-glass (glassmorphism) overlays, 3D perspective carousels, fluid micro-interactions, and direct integrations with the **YouTube Iframe Player API**.

---

## Project Structure & Architecture

The application is structured into a lightweight, high-performance static site:
- **[index.html](file:///c:/Users/karti/OneDrive/Desktop/resume_project/assignment/index.html)**: Defines the semantic layout structure, housing the tab navigation header and container nodes for all three features.
- **[style.css](file:///c:/Users/karti/OneDrive/Desktop/resume_project/assignment/style.css)**: Implements the global design system (typography, harmonious rust color palette, radial background textures, card layout tokens) and handles layout positioning, transitions, animations, and media queries for responsiveness.
- **[script.js](file:///c:/Users/karti/OneDrive/Desktop/resume_project/assignment/script.js)**: Runs all user interaction logic, coordinates the tab system, handles 3D card/video drag-and-swipe mathematics, manages YouTube players, tracks cumulative playback times, and validates lead forms.

---

## Detailed Task Breakdown

### Task 1: 3D Privileges Cover Flow Carousel

#### 1. What it is Designed For
This component is designed to present credit card partner privileges and vouchers (MakeMyTrip, BookMyShow, Goibibo, Ixigo) in a visually stunning, immersive bank-card format that encourages user interaction through natural gestures (clicking, dragging, and swiping).

#### 2. What was the Task
- Create a carousel showcasing the privileges.
- Focus attention on **only one card at a time** in the center.
- Support mouse-dragging and touch-dragging on the active card.
- Allow users to long-press or double-click to "lift" the card into a draggable state.
- Transition cards cyclically on a swipe threshold of 100px or snap them back to the center.
- Ensure the old FAQ section is completely removed to focus on privileges.

#### 3. What We Have Designed
We designed a 3D cover flow viewport with perspective depth. The active card is shifted forward in 3D space (`translateZ(120px)`) and scaled up, while inactive cards sit faded in the background on the left and right (`pos-0` and `pos-2`). An elegant repeating grid pattern overlay is applied to each card, mimicking premium physical bank card security patterns.

#### 4. What We Have Learned
- **3D Space Rendering**: Manipulating CSS perspective values (`perspective: 1200px`) and `transform-style: preserve-3d` is essential to prevent flat transitions and create realistic physical rotations.
- **Gesture Synchronization**: Balancing manual drag offsets with dynamic CSS transitions requires removing transition times during mousemove and restoring them on mouseup (using a `.dragging` helper class) to avoid lag.
- **Timer Conflicts**: Pausing and resuming autoplay loops (`setInterval`) during drag interactions is necessary to prevent cards from jumping mid-gesture.

#### 5. Features Used
- **Autoplay Rotation**: Moves cards forward every 5 seconds, pausing automatically when the user hovers over the container.
- **Visual Elevation States**: Pressing down on the active card for >200ms (long-press) or double-clicking adds a `.lifted` class, scaling the card up with a glowing orange outline and card shadow.
- **Snapping Mathematics**: Measures drag distance on release. If the drag offset exceeds `100px`, the carousel shifts cyclically; otherwise, it snaps back smoothly to the center.

#### 6. Things Used (APIs, Styles, Structures)
- **HTML Grid & Flexbox**: For inner-card alignments.
- **Pointer Events**: Unified mouse (`mousedown`, `mousemove`, `mouseup`) and touch (`touchstart`, `touchmove`, `touchend`) event listeners.
- **CSS Custom Properties**: Dynamic variables like `--card-width` and `--card-height` scaled dynamically using `min()`.

#### 7. Unique Things Necessary for Execution
- **Transform Override Fix**: Removed inline `!important` flags from the `.lifted` class to allow Javascript calculations to dynamically manipulate `translateX()` and `rotateY()` during active drags.
- **Touch Action Decoupling**: Set `e.preventDefault()` inside active dragging handlers but verified `e.cancelable` to avoid throwing browser console warnings on mobile swipe events.

#### 8. Execution Details & UX Polish
When a card is dragged, it tilts dynamically in the direction of the drag (e.g. `rotateY(dragOffset * 0.06)`). Moving the mouse right tilts the card right; moving it left tilts it left. On release, CSS transitions take over to snap the card into its target position with zero visual stutter.

---

### Task 2: Video Chapter Hub & AI Chapter Generator

#### 1. What it is Designed For
This hub acts as a visual repository for educational videos. It allows users to watch active videos inside the carousel layout and navigate directly to key concepts using interactive video chapters, reducing search time for lengthy videos.

#### 2. What was the Task
- Embed three specific YouTube video guides in a carousel.
- Whichever video is active in the center, load a live video player.
- Display a dynamic chapters list below. Clicking a chapter item seeks to and plays that specific section in the video.
- Build an AI-style generator system below. If a user pastes any YouTube URL, run a visual progress scan and output a copyable HTML/JS seek code snippet.

#### 3. What We Have Designed
We extended the 3D cover flow carousel mechanics to widescreen 16:9 cards. 
- The center active card dynamically mounts the live **YouTube Player API** frame.
- The side cards show high-resolution static video thumbnail previews with semi-transparent play overlays.
- Below, a stylized active chapter navigation card renders the corresponding timeline markers.
- At the bottom, a generator card encloses the URL analyzer, visual streaming laser scanner, editable results grid, and code preview terminal.

#### 4. What We Have Learned
- **Iframe Recycling**: Creating and destroying YouTube players dynamically using the API (`player.destroy()`) prevents multiple active iframe threads, audio overlapping, and memory leaks.
- **Simulated Visual Cues**: Simulating complex processing steps (e.g. metadata extraction, scene analysis) through progress-bar status logs provides reassuring feedback to users during asynchronous actions.

#### 5. Features Used
- **Interactive Time Seeking**: Clicking chapter nodes seeks the player using `player.seekTo(seconds, true)`.
- **Laser Progress Tracker**: A scanning animation using CSS animations and a moving linear-gradient line sweeps vertically across the progress panel during chapter generation.
- **Code Export & Clipboard API**: Formulates a complete standalone HTML block containing seek buttons and player controls, copying it to the clipboard on a single button click.

#### 6. Things Used (APIs, Styles, Structures)
- **YouTube Iframe Player API**: `YT.Player` lifecycle bindings (`onStateChange`, `getCurrentTime`, `seekTo`, `destroy`).
- **Clipboard API**: `navigator.clipboard.writeText()` for instant code exporting.
- **Code Block Rendering**: Standardized `<pre><code>` container blocks styled with a dark developer-theme background and syntax highlights.

#### 7. Unique Things Necessary for Execution
- **Dynamic Player Mounting Node**: Instantiated a fresh placeholder div (`<div id="yt-player-node">`) every time a new video shifts to the center before invoking the `new YT.Player()` constructor, resolving YouTube's target container replacement behaviors.
- **Real-time Code Rebuilding**: Bound change listeners (`input` events) to the generated title and timestamp text fields so that editing generated chapters immediately rebuilds the exportable HTML snippet.

#### 8. Execution Details & UX Polish
Moving cards in the Video Hub carousel pauses any active playback on the previously centered card. Clicking a chapter automatically triggers the card's active styling state, fades out the thumbnail wrapper, and commands the YouTube iframe to seek and play.

---

### Task 3: Interactive Lead Capture Player

#### 1. What it is Designed For
This component serves as an interactive lead-generation funnel. It captures high-intent audience contacts by displaying a lead registration form during high-engagement playback marks without interrupting the user experience permanently.

#### 2. What was the Task
- Embed a specific YouTube video (`RJTCAL1DRro`).
- Once a user has played and watched the video for **exactly 6 cumulative seconds**, automatically pause playback.
- Show a frosted-glass overlay registration form (Full Name, Email, Contact Number) with a close button.
- If form validation errors occur, highlight the specific fields in red and display clear alerts, keeping valid entries intact.
- Upon successful registration, display a green checkmark success feedback overlay with a 3-second countdown, then resume playback.
- Ensure the form is fully responsive on mobile viewports and doesn't get cut off.

#### 3. What We Have Designed
We created an interactive lead capture panel:
- **Left Column**: The video player nested inside a responsive aspect-ratio container. The glassmorphic frosted overlay modal covers the video container completely when active.
- **Right Column**: A sidebar listing the complete timeline chapters of the video, allowing users to browse sections at any point.
- **Form UI**: Form fields are styled with semi-transparent input fills (`rgba(255,255,255,0.08)`) and high-contrast error alerts.
- **Success Overlay**: Features a custom SVG checkmark animation. When triggered, the form disappears, the checkmark draws itself inside a green success circle, and a countdown timer ticks from 3 down to 0 before the overlay fades out.

#### 4. What We Have Learned
- **Aspect Ratio Clipping**: Restricting overlay forms strictly to 16:9 boxes causes layout clipping on mobile screens. Toggling heights dynamically using CSS transitions resolves this restriction gracefully.
- **Form State Retention**: Resetting input fields during form validation errors frustrates users. Instead, retaining values and only targeting invalid fields with error boundaries (adding `.input-error` class) drastically increases completion rates.
- **Avoid Repeated Triggers**: Storing flag variables (`hasLeadFormCompleted`) prevents lead modals from popping up repeatedly, ensuring a non-intrusive viewer experience.

#### 5. Features Used
- **Auto-Pause & Resume**: Automatically pauses video playback on trigger, and resumes video playback on close or countdown completion.
- **Timer Polling Interval**: Runs a background 200ms thread to monitor current playback timestamps using `getCurrentTime()` without lagging the frame.
- **Success Circle SVG Animation**: Draws a checkmark using CSS `stroke-dashoffset` keyframes for premium feedback.

#### 6. Things Used (APIs, Styles, Structures)
- **CSS Backdrop Filter**: `backdrop-filter: blur(16px)` to create a premium frosted-glass design.
- **Regular Expressions**: Used pattern validations for email address formats and 10-digit mobile numbers.
- **HTML5 Novalidate**: Disabled browser default validation popups to render matching custom-styled inline alerts.

#### 7. Unique Things Necessary for Execution
- **Mobile Wrapper Height Expansion**: When the form overlay is visible, the container's aspect ratio switches to auto and height expands to `400px` on mobile/tablet viewports. This gives the form inputs and error messages enough room to lay out cleanly without overlapping.
- **Top Crop Prevention**: Added `margin: auto` to `.lead-form-body` and `.lead-success-body` in tandem with `overflow-y: auto` on the parent overlay. This centers the form when space is abundant, and allows scrolling from the very top down if height becomes restricted (e.g. landscape viewports), preventing the header and close buttons from being cropped off-screen.

#### 8. Execution Details & UX Polish
A bottom status badge updates progress in real time (e.g. "Form timer: trigger in 4s of play..."), changing to a green success badge once completed. If a user inputs invalid data, only the specific incorrect field glows red, and clicking the close button instantly resumes playback without forcing form resubmission.

---

## Technical Features at a Glance

| Feature | Technologies & APIs | UX Interactions | Key Layout Properties |
| :--- | :--- | :--- | :--- |
| **Tabbed Dashboard** | HTML5, Vanilla JS | Fades active tabs, pauses background videos | Grid layout, CSS visibility transitions |
| **Privileges Slider** | JS Drag Events, Touch APIs | 3D rotations, long-press/double-click lift, snap-back | `preserve-3d`, `translateZ`, `rotateY` |
| **Video Chapter Hub** | YouTube Player API | Click-to-seek, center-card live mounting | Responsive 16:9 carousel track |
| **AI Generator** | Clipboard API, Regex | Simulated stream scanners, copy snippet alerts | Pre-formatted terminal codes |
| **Lead Capture Player** | YT Player API, Regex | Auto-pause on 6s, input validation, countdown resume | Glassmorphic overlays, auto-expand height |
