# Storyglow: Product Requirements

Last updated: 2026-12-05
Status: Draft v0.8. Requirements come from the product description in [.claude/references/storyglow-about-app.md](.claude/references/storyglow-about-app.md). The owner's decisions are under [Decisions](#decisions). Derived requirements (marked *derived*) are Claude's proposals.
Owner: SunilHumanabad

**Tagline:** Every frame holds a story.

## Summary

Storyglow turns printed photo frames into interactive AR memories. A creator adds a YouTube video, personal messages, freely positioned 3D text and optional interactive elements, then generates a QR code for the frame. When someone scans the code and points their phone camera at the frame, the experience opens in the mobile browser, identifies itself from the QR code, and uses the frame as the visual reference for the video and other content.

## Problem

A photograph preserves a moment, but not the story behind it: the voices, the movement, the message someone wanted to pass on. Storyglow makes the printed frame the doorway to that story, without asking creators to deal with AR tooling or viewers to install an app.

## Users

| User | Who they are | What they need |
|---|---|---|
| Creator | Someone making a frame for family, a partner, guests, customers or visitors | Attach a video and personal content to a frame in a few clear steps, with no photo upload or technical setup |
| Viewer | Anyone holding or looking at the frame | Scan, allow the camera, and see the story come alive, with no app install |

Use cases: family memories, weddings and anniversaries, gifts, travel, events, business and retail displays or packaging, education and exhibitions.

## Goals

- Creating a frame experience takes a few clear steps: paste a video link, optionally add text and interactions, generate the QR code.
- Opening it takes a QR scan in the phone's browser, with no app to install.
- Video and content stay visually aligned with the physical frame, where the device and conditions allow.
- The technology supports the memory and never distracts from it.

## Non-goals

- A separate photograph upload or image-target selection step for creators. This is a fixed product constraint, not a temporary gap.
- Downloading or re-hosting YouTube videos.
- A native mobile app for viewers.
- Payments. Storyglow is free.
- Viewer accounts. Anyone with the QR code can view an experience.
- Anything listed under [After release](#after-release) in release 1.0.

## Key concepts

| Concept | Meaning |
|---|---|
| Creator account | A creator's login (email and password). Owns the creator's experiences |
| Experience | One creator's composition for one frame: a video, elements and interactions. Draft or published |
| Frame | The physical printed photo frame. It acts as the visual reference for the AR content |
| QR code | Printed on or beside the frame. Opens the experience and identifies which one to load |
| Element | Something placed in the AR scene: the video, a text message, 3D text, a button, a 3D object, a pop-up |
| Interaction | A viewer action on an element (such as a tap) and what it triggers (such as a reveal, an effect or a link) |
| Scene | One arrangement of elements. The core build has one per experience; several scenes per experience (IN-11) come later in the build |

## User flows

**Creator:** sign up or log in → set the frame's size, orientation and QR position → paste a YouTube link → add optional text, 3D text and interactions → arrange elements around the frame → preview and adjust placement, size, orientation, animation and interactions → generate the QR code → download it and print it on, or place it beside, the frame.

**Viewer:** scan the QR code → the experience opens in the mobile browser → allow camera access → point the camera at the frame → Storyglow loads the experience named by the QR code and anchors the content to the frame → tap elements to play, reveal or explore.

## Requirements

Everything below ships in release 1.0. Priority sets the build order: **Must** first (the core), then **Should**, then **Could**.

### QR code and frame AR

| ID | Requirement | Priority |
|---|---|---|
| AR-1 | The creator pastes a YouTube link; Storyglow checks that it is a supported, embeddable video before accepting it | Must |
| AR-2 | Each experience gets a unique QR code that the creator can download in a print-ready format | Must |
| AR-3 | Scanning the QR code opens the experience in the phone's browser, with no app install | Must |
| AR-4 | The scanned QR code identifies which experience, video and content to load | Must |
| AR-5 | The experience detects the physical frame (or the QR code on it) and uses it as the visual reference for placing content | Must |
| AR-6 | The video appears anchored to the frame and stays aligned as the camera or frame moves, where tracking permits | Must |
| AR-7 | The creator flow has no photograph upload and no image-target selection | Must |
| AR-8 | *Derived (M1 spike):* the printed layout gives tracking what it needs, and the QR download explains it: the QR code at a known size and position relative to the photo (from ED-10) with a white quiet zone, and a photo edge that stands out from the frame or mat (a thin keyline where it would not) | Must |
| AR-9 | The video always covers the whole photo; text and interactive elements sit around it, outside the photo. The creator places those elements (ED-1, ED-2) but never sizes the video (owner's requirement) | Must |

### Text and 3D content

| ID | Requirement | Priority |
|---|---|---|
| TX-1 | Personal text: greetings, captions, names, dates, quotes, short notes | Must |
| TX-2 | 3D text with depth, not only flat labels | Must |
| TX-3 | Free placement of text anywhere in the available AR scene, using a clear coordinate system (millimetres on the photo's plane, origin at the photo's top-left corner; content may sit outside the photo, such as 3D text above it) with safe boundaries and alignment guides | Must |
| TX-4 | Basic text styling: font, size, colour, depth, alignment, rotation | Must |
| TX-5 | Advanced text styling: material and visual effects | Should |
| TX-6 | Multiple text elements, each controlled independently | Must |
| TX-7 | Text animations: fade-in, floating, gentle rotation, typing, reveal | Should |

### Interactions

All interactions are optional: a plain video-and-frame experience must remain possible.

| ID | Requirement | Priority |
|---|---|---|
| IN-1 | The creator chooses which interactions are enabled, edits their labels and sets what each one does | Must |
| IN-2 | Play, pause and replay the video | Must |
| IN-3 | Tap to reveal a hidden message, dedication or greeting | Must |
| IN-4 | Animated effects on tap: confetti, sparkles, floating hearts | Should |
| IN-5 | Clickable 3D objects (heart, gift, ring) that trigger an action | Should |
| IN-6 | Photo information pop-up: date, location, names, caption, story | Should |
| IN-7 | Custom call-to-action buttons with creator-defined labels | Should |
| IN-8 | External link buttons to a website or social page | Should |
| IN-9 | Tap to play audio: a voice note, music or greeting | Could |
| IN-10 | Several video moments on one frame, switched by buttons or thumbnails | Could |
| IN-11 | Next and previous controls between scenes | Could |

### Creation and management

| ID | Requirement | Priority |
|---|---|---|
| ED-1 | A scene editor that arranges the video, text and interactive elements in one AR composition | Must |
| ED-2 | Element controls: move, resize, rotate, layer, hide, show, delete | Must |
| ED-3 | Live preview of the experience before publishing, with placement, size, orientation, animation and interaction settings adjustable | Must |
| ED-4 | Save an experience as a draft in the creator's account and return later to edit it | Must |
| ED-5 | Publish an experience. *Derived:* the QR code stays valid when a published experience is edited, so a printed code never needs reprinting | Must |
| ED-6 | Creators sign up, log in and log out with an email and password | Must |
| ED-7 | *Derived:* a creator who forgets their password can reset it by email | Must |
| ED-8 | *Derived:* a creator sees a list of their experiences, to open, edit, publish or re-download a QR code | Must |
| ED-9 | The editor works in desktop and phone browsers, with touch support for moving, resizing and rotating elements | Must |
| ED-10 | The creator sets the frame's size, orientation and QR position (on the print, on the mat or beside the frame) as a quick choice, never a photo upload | Must |

### Viewer experience

| ID | Requirement | Priority |
|---|---|---|
| VW-1 | Explain why the camera is needed before the browser's permission prompt | Must |
| VW-2 | When the device or browser cannot run the full experience, explain why and play the video normally (not anchored to the frame) | Must |
| VW-3 | Text and buttons stay readable on phones and do not block important parts of the video or photo | Must |
| VW-4 | Video and audio start from a user gesture wherever the browser requires one | Must |
| VW-5 | Viewing never needs an account or login | Must |
| VW-6 | Once the QR code has been read, the viewer keeps tracking the photo by its frame and edges, without the QR code: from further away, at an angle, or with the code covered (owner's requirement, from the M1 phone test) | Must |
| VW-7 | *Derived:* when the photo leaves the view, the video keeps playing: it holds its place briefly, then docks on screen, and re-attaches when the photo is found again | Must |
| VW-8 | *Derived:* the QR code must be read once from close up; until then the viewer asks the person to move closer | Must |
| VW-9 | The video starts by itself, with sound, once the photo is found (or when the normal player opens), wherever the browser allows it after the visitor's tap on Start camera or Watch without AR. Where the browser blocks a start with sound (iPhones), the player waits for one tap (owner's requirement) | Must |
| VW-10 | The viewer offers a camera zoom control wherever the phone's browser exposes camera zoom, so the QR code can be read from further away (owner's requirement) | Must |
| VW-11 | The viewer can make the video, text and objects bigger together, from 1× to 3× around the photo's centre, so the video still covers the whole photo (owner's requirement) | Must |
| VW-12 | The player shows no YouTube controls, fullscreen button or annotations; tapping the video plays and pauses it. YouTube may still show the video's title and its logo, which no embed setting removes (owner's requirement) | Must |

## Non-functional requirements

| Area | Requirement |
|---|---|
| Platforms | Viewer: current iOS Safari and Android Chrome. Editor: current desktop browsers plus iOS Safari and Android Chrome. Verified so far (M1): the owner's laptop webcam and the owner's phone. The full device matrix is part of M5 |
| Hosting and cost | Vercel Hobby (free) plan. Every service used (database, email, storage) must fit a free tier |
| Tracking | Tested across phones, frame sizes, print quality and lighting before launch |
| Performance | Time from scan to anchored video: target set after the M1 spike |
| Accessibility | Controls easy to understand and usable on common phones. Proposed target: WCAG 2.2 AA for the editor and viewer UI |
| Privacy | Proposed: the camera feed is processed on the device and never uploaded |
| Security | Passwords are stored only as salted hashes, and login attempts are rate-limited. Proposed: experience links are unguessable, so experiences cannot be found by guessing |
| Content rights | YouTube plays only through permitted embedding, under YouTube's terms. No download or re-hosting |
| Transport | HTTPS everywhere (browsers allow camera access only on secure pages) |

## Constraints and risks

1. **Tracking without a photo upload** (resolved in M1, [ADR 0004](.claude/architecture/adr/0004-track-photo-by-qr-and-printed-edges.md)): the QR code identifies the experience and locates the photo once; the photo's printed edges then track it. Remaining limits: the QR code must be read from close up, and a photo lost from view far away can only be re-found near where it was.
2. **YouTube in AR** (resolved in M1, [ADR 0005](.claude/architecture/adr/0005-ar-libraries-and-video-anchoring.md)): the player itself is moved with a CSS 3D transform and stays on the photo on the owner's phone. Still to check: YouTube's player policies (minimum size, elements over the player).
3. **Some videos block embedding,** and browsers restrict autoplay and sound. AR-1 and VW-4 cover this.
4. **Browser support varies** for camera access, WebAR, 3D rendering, motion tracking and autoplay. Some in-app browsers (opened from social apps) may block the camera.
5. **The editor has no photo to show.** Creators place content around a stand-in frame drawn from the size, orientation and QR position they choose (ED-10).
6. **Vercel Hobby limits.** Vercel's free plan is for personal, non-commercial use and has usage limits. Storyglow being free fits it today. Any future revenue, ads or heavy traffic means moving to a paid plan.
7. **QR codes are permanent.** Every printed code points at one domain forever. The codes use `storyglow-zeta.vercel.app`, so printed frames depend on Vercel and on this project for good. Renaming or deleting the Vercel project, or leaving Vercel, breaks every frame already printed.

## Success metrics

Not agreed yet. Candidates:

| Metric | Why it matters |
|---|---|
| Share of QR scans that reach an anchored, playing video | The core promise works |
| Time from scan to anchored video | Viewers do not give up |
| Time for a first-time creator to publish | "Simple to create" holds |
| Tracking hold rate during a viewing | "Reliable tracking" holds |

## Releases

One release, **1.0**, once every requirement in this document is built and tested. There is no staged MVP.

### After release

Possible extensions from the product description, not part of release 1.0: multiple AR scenes per frame; image galleries and video playlists; voice-recorded messages and narration; 3D models, stickers and themed decorations; templates for weddings, birthdays, anniversaries and business promotions; view analytics with privacy safeguards; password-protected or private experiences; multi-language content.

## Decisions

Answered by the owner on 2026-12-04. Rows marked *default* took Claude's recommendation because the owner raised no objection; revisit them freely.

| Question | Decision | Requirements |
|---|---|---|
| Frame setup | The creator picks frame size, orientation and QR position as a quick choice (*default*) | ED-10 |
| Returning to a draft | Creator accounts with email and password login | ED-4, ED-6–ED-8 |
| Who can view | Anyone with the QR code; no viewer login | VW-5 |
| Fallback | Explain the problem and play the video normally (*default*) | VW-2 |
| Videos per experience | One by default; several video moments (IN-10) are built last, in release 1.0 | IN-10 |
| Editor device | Both desktop and phone browsers | ED-9 |
| Business model | Free | Non-goals |
| Hosting | Vercel, Hobby (free) plan | Non-functional requirements |
| QR domain | `storyglow-zeta.vercel.app`, Vercel's free address for this project | Constraint 7 |
| Release | One release (1.0) once everything is built | Releases |

## Open questions

None.

## Change log

| Date | Change |
|---|---|
| 2026-12-04 | File created |
| 2026-12-04 | v0.1 drafted from the product description: requirements, proposed MVP priorities, risks, open questions |
| 2026-12-05 | v0.8: VW-11, size control for the video, text and objects; VW-12, no YouTube controls (owner's requirements) |
| 2026-12-05 | v0.7: AR-9, the video covers the whole photo with elements around it; VW-10, camera zoom (owner's requirements). Drag-and-drop placement stays in the M3 editor (ED-1, ED-2, ED-9) |
| 2026-12-05 | v0.6: VW-9, the video starts by itself with sound where the browser allows it (owner's requirement) |
| 2026-12-04 | v0.5: M1 spike results: VW-6 (track after the scan, owner's requirement), VW-7, VW-8; print rules (AR-8) and the coordinate system (TX-3); risks 1 and 2 resolved |
| 2026-12-04 | v0.4: QR domain set to `storyglow-zeta.vercel.app` |
| 2026-12-04 | v0.3: one release (1.0) instead of a staged MVP; QR codes on a free `vercel.app` address |
| 2026-12-04 | v0.2: owner's decisions recorded. Creator accounts moved into MVP (ED-6–ED-8); editor on desktop and phone (ED-9); frame setup (ED-10); no viewer login (VW-5); video fallback (VW-2); free product hosted on Vercel Hobby |
