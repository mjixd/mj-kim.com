# mj-kim.com

Portfolio site for Minjung Kim. Single-file static site (index.html) hosted on GitHub Pages.

사용자가 `/올려줘`라고 요청하면 승인한 변경을 이 포트폴리오 사이트에 적용하고 검증 후 배포한다.

- `index.html`: the app and router (`/work/<slug>`, `/about`). Existing hash links still resolve.
- `assets/decks/`: full case-study slide images (Figma exports and supplied planning images)
- `CNAME`: custom domain for GitHub Pages
- `og.png`, `favicon*.png`, `apple-touch-icon.png`: share card and icons

Figma detail visuals and decks are displayed at 16:9. The 62 site deck images were refreshed from the current Figma frames on 2026-10-07, including footer alignment, middle-dot separators, and white-at-50% text on dark footers. Render sizes vary from 960×540 to 1920×1080; original editable frames remain in Figma.
Meta's Planning section uses the supplied `ML3.png` and `ML6.png` originals (8000×4500), cycling in that order every three seconds. Both also appear after EN 40 in the full Meta deck.
`EN · NN` images come from [Interview Deck · AI Strategy](https://www.figma.com/design/XsDIEcceMNRpfouwbhCh6I/2026?node-id=2192-715).
`WEB 42–44` (Domino mentorship) and `WEB 77–84` (LINE) supplement that selection from the English frames in [Interview Deck 25.12.15](https://www.figma.com/design/XsDIEcceMNRpfouwbhCh6I/2026?node-id=1660-4743).
Keep the exported Figma frame names as filenames; `CASES` and `DECKS` in `index.html` own their placement and order.
Update `DECK_REVISION` when refreshing exports so visitors receive the latest images immediately.
EN · 31 was refreshed separately from Figma node `2259:773` at 3840×2160 on 2026-10-07.
Original Figma page numbers are covered only in the web presentation; exported PNGs remain unchanged.
The light theme uses `--surface-light` as its default background, one step lighter than `--surface`.

`assets/videos/` contains muted H.264 copies of the original Figma recordings:

- `domino-account.mp4`: `EN · 33`, from `RPReplay_Final1706341379 2.mov`.
- `domino-filter.mp4`: `WEB 44`, from `asset_filter.mov`.

`SLIDE_VIDEOS` keeps their placement aligned to the 1920×1080 Figma frames. Videos loop while visible in a detail page; the original slide stays underneath as a fallback.

Domino's founding strategy and account-centric work share the `domino-mvp` case, using the original account cover. The image below “Problem areas to solve” cycles through EN 22–25 every three seconds while visible, with previous/next and pause controls. Each incoming image is decoded before a 420ms crossfade over the current slide; reduced motion uses an immediate decoded swap. `hello-w-play/tests/domino-carousel.cjs` checks delayed loading, transitions, navigation, and playback lifecycle. The hero is followed by the frame 2073 zoom composition, and EN 28 appears separately in “Build alignment through research.” Reduced-motion visitors can start the slideshow manually. EN 21 opens the full-story preview sequence. Old `domino-mydata` links redirect to the merged case.

Domino’s Background follows the zoom composition with 100px of additional top spacing. `domino-background.js` and `.css` present the landscape iPhone exported from [Figma frame 2074](https://www.figma.com/design/XsDIEcceMNRpfouwbhCh6I/2026?node-id=2457-7816), replacing the former EN 19 slide. The chart video plays inside the original hardware; mobile uses a 960px copy in `assets/domino/background/`. Offscreen, hidden, and disposed videos release their source, while reduced motion shows the original poster. Playback has no controls. Theme-specific Figma exports match the light/dark page background, and the landscape device stays enlarged on desktop with 24px of surrounding shadow clearance; mobile fits the entire export with 12px clearance and page gutters. Motivation and MVP copy form two columns, stacking at 820px. `hello-w-play/tests/domino-background.cjs` checks layout and playback lifecycle in Chromium and WebKit.

Full case studies are available on request. Each project shows three deck previews; the third uses the actual slide under a rightward fade and a remaining-slide count. Slide images and request links open a prefilled email to `mkim181@sva.edu`. Legacy `#/work/<slug>/deck/<index>` routes return to the public project page. This is a presentation strategy, not access control: exported assets remain public.

Meta’s Workflow integration section presents four solutions as a sticky scroll story on desktop, with a 25:75 description/screen split. Native forward/back scrolling selects each scene; buttons jump directly to its reading interval. At widths of 820px or less, a conventional title accordion opens or closes descriptions and selects the matching image without pinning or scroll-driven changes. Resizing switches between these behaviors. The 420ms opacity/scale transition settles without blur. Reduced motion, short viewports, and oversized content retain a conventional accordion. Route changes remove the scroll listeners. `META_SOLUTIONS` owns the descriptions and corresponding `assets/meta/solution-*.png` panels. These 2× panels are exported from the four editable [Figma accordion states](https://www.figma.com/design/XsDIEcceMNRpfouwbhCh6I/2026?node-id=2314-428), each with its own mesh gradient. Run `hello-w-play/tests/meta-scroll.cjs` with the project’s Playwright environment to check scrolling, controls, mobile layout, resize, reentry, and motion fallbacks.

Remote-work adoption challenge combines the Manager Landing context with four square cards, replacing the EN 40 body thumbnail. Each card has a straight, equally sized browser preview and editable title and description below it. PDF pages 2, 10, 4, and 17 inform the screen previews; the reviewed context excludes pages 1, 5, 6, and 18. Each card retains Under NDA and the Meta email-request link. The PDF and unblurred page renders are not published. Cards use two columns on desktop and one on mobile, with four distinct soft mesh gradients. The screenshots fade into their backgrounds above the editable copy. Meta’s homepage cover uses the supplied `assets/covers/cover_meta.png` unchanged. The detail hero uses four mobile screens in a 16:9 image (`assets/meta/hero-four-screens.png`). Play/pause controls use icons with accessible labels.

- Domino EN · 19 uses the refreshed 2× Figma export and a muted, looping H.264 chart video, cropped to the Figma video bounds. The exported app icon stays above the video. Playback pauses outside the viewport.
- Quality at scale uses frame 2072, titled “Design critique → Clearer filter UX”; the former WEB 43 asset is preserved.
- Whole story preview selections: Domino EN · 21 / 32 / 34 (D7 retention); Meta EN · 42 / 43 / 46 (D7 retention). These slides are not repeated in the public body or hero.

The four `assets/meta/context-*.png` previews were produced with the built-in image generator. Prompt: extract only the corresponding browser UI; show one front-facing, unrotated screen on a pale ice-blue/lilac background; bake in strong blur so names, faces, numbers and text are unreadable; no caption inside the image. The final topics are workspace, team signal, H2 scheduling, and the next phase. Final image paths: `assets/meta/context-workspace.png`, `assets/meta/context-team-signal.png`, `assets/meta/context-schedule.png`, and `assets/meta/context-next-phase.png`. The scheduling prompt extracts only the PDF page 4 table with its weekly columns, green workload bars, and blue highlighted month, then blurs all text.

## SVA thesis: hello,w

The `hello-w` case follows the five professional cases and is linked from About → Education. Its purpose is to show research-led problem framing, assumptions, interaction design, and learning from qualitative evaluation. It is explicitly an individual 2020 MFA research prototype; it makes no shipped-product, retention, or career-impact claim. The scope band says “Research scope” rather than “Impact.”

Sources: Minjung Kim's final `MinjungKim_Thesis_2020.pdf` (49 pages) and `MJKim_Thesis_ProcessBook.pdf` (45 spreads). Page numbers below refer to PDF order, not printed folios.

| Public content | Source |
| --- | --- |
| 16 primary interview participants | Written thesis 17; process book 15. This is a participant count, not a count of interview sessions. |
| Confidence, interest, role models, stereotypes | Process book 18; synthesis includes literature and primary research. |
| Assumptions and AR-to-mentoring hypothesis | Process book 19, 22, 24–27. |
| Original AR, mentor, and question/answer screens | Process book 32–35. |
| Qualitative feedback and iteration priorities | Process book 39–40; written thesis 41–44. |
| Prototype limits and need for longer-term validation | Process book 41–42; written thesis 45–47. |

The documents disagree on usability sample totals (written page 39: 14, with a 2+8 breakdown; process spread 37: 10; a separate testing description mentions 6). The public summary does not aggregate or repeat those conflicting totals. The proposed next study in the final section is a forward-looking recommendation, not a completed study.

Both complete documents are archived below the existing [Interview Deck · AI Strategy](https://www.figma.com/design/XsDIEcceMNRpfouwbhCh6I/2026?node-id=2346-404): process section `2346:404`, written section `2346:405`. PDF pages were converted to SVG, with original vector geometry and embedded raster images retained. Glyphs are outlined paths, not editable Figma text. Adjacent glyph paths were combined to keep the imported file manageable without changing appearance. Original page/spread sizes and ordering are preserved.

Selected SVG compositions and three research PNGs in `assets/thesis/` are public. The cover/hero and experience compositions embed losslessly encoded source screens. The former editorial research cards have been replaced by three 16:9 compositions of the original Figma-imported process-book spreads 16, 17, and 18: interviews and records, participant quotations, and research findings. These preserve the original vector source excerpts rather than substituting invented visuals. Figma composition frames: `2379:404`, `2379:1171`, and `2379:1500`. Three original vector spreads (20 competitive landscape, 25 journey, 39 testing synthesis) are fitted within 16:9 previews without stretching or cropping. Neither complete PDF nor the full set of page SVGs is published. Every preview opens the contextual email request; the +43 count includes the partially visible third spread. The original screenshots remain prototype artifacts, including their example profile content.

Portfolio copy must not use the em dash (U+2014). Use natural sentences, commas, or colons; use a vertical bar between the page title and name in browser and social titles. This applies to covers, descriptions, body copy, alt text, and email request copy.

Meta context previews preserve their source proportions in a 16:9 window and crop the bottom. Top and side insets are equal at 8%; Under NDA follows the body copy at 12px (8px on the smallest screens). Narrow mobile cards grow with their text. Workflow integration uses only the interactive accordion; its former static EN 44 body image is omitted. The solution accordion divides the available column width 25:75 and stacks on mobile.

## Playable hello,w exploration

`hello-w-play/` is a standalone HTML/CSS/JavaScript experience linked from the thesis hypothesis section. Open `hello-w-play/index.html` locally or serve the repository and visit `/hello-w-play/`. It needs no build step, external runtime service, or account. The original purple ball and white block concept comes from process-book spread 33. Three new challenges explore movement, building a missing bridge, and executing a sequence. This is a 2026 interpretation, not evidence of outcomes from the 2020 study.

`game.js` owns pure movement rules; `app.js` owns UI, cancellable sequence playback, camera lifetime, and local mentoring previews. Arrow keys/WASD and touch controls are equivalent. Run starts the queued program from the beginning; Stop freezes it, while reset and challenge changes discard pending steps.

Camera mode requires an explicit action and a secure browser context. It overlays the puzzle on a live video backdrop, without plane detection, spatial anchoring, recording, or upload. Denied/unavailable camera access leaves the virtual game usable. Closing the camera, backgrounding, or leaving the page stops its tracks. Mentoring is an editable local question preview with an approved fictional AI mentor portrait; it sends nothing.

The entry screen places original procedural 3D models over a real interior photograph. Mechanical, civil, and software engineering select the movement, bridge, and sequence challenges respectively, with field-specific mentoring questions. Visitors explicitly start the game and can change their field; returning cancels any running sequence and pending or active camera session. Drag horizontally, use arrow keys, or use the rotation buttons to inspect the model. Models render only on interaction/resize, with no idle motion. If WebGL is unavailable, field selection and the full game remain usable.

`models.js` constructs the scooter, bridge, and logic board from primitives using locally vendored Three.js 0.186.1 (MIT; `vendor/THREE-LICENSE.txt`). Source: https://registry.npmjs.org/three/-/three-0.186.1.tgz. `assets/space.jpg` is Dimmis Vart’s real interior photo, https://unsplash.com/photos/a0X9tAAxzaA, used under the Unsplash License. It is a supplied photographic backdrop, not a scan of the visitor’s room. No spatial AR anchoring is claimed. The photography-first entry uses the provided DESIGN-apple.md as a visual reference while retaining hello,w’s purple identity.

The hello,w detail page embeds the playable demonstration at `hello-w-play/?embed=1`, entering the game directly without requesting camera access. The standalone page retains engineering-field selection. The embed height follows its contents using messages checked against the iframe origin and source. Demonstration copy distinguishes the current browser reconstruction from the original study and from spatial AR tracking. The research-scope band uses the four source-backed research themes instead of a year/prototype stat.

`block-scene.js` renders white stacked blocks and a glossy purple ball on a dark background, with an SVG fallback when WebGL is unavailable. Direction controls and a round Jump control mirror the thesis reference. Jump lands two cells along the last attempted direction only when the landing is walkable; failed landings leave state unchanged. Space jumps when the game surface has focus. Sequence mode queues jumps as commands. The visible bridge gap has an accessible button positioned using the 3D camera projection.

After home-page scrolling, the sticky header alternates Minjung Kim with the hero’s current role noun on one line. Each label holds for two seconds and changes with a 380ms blur/fade morph. Role entry samples the hero’s committed second word. Reduced motion switches immediately; returning to the top, leaving home, or hiding the tab resets to the name and cancels the header animation. The header remains clear of Work/About on mobile. Hero morph callbacks check their owning page before continuing after navigation.
The header uses the same side gutters as the main content, respecting device safe areas. The main manifesto sentence uses the full content width so it stays on one line on wide screens and wraps naturally on mobile.

## LINE: Siri for LINE

The existing `#/work/line` route presents Siri for LINE. AI Speaker, Group Call and its usage metric are excluded.

Six `LINE Siri 01–06` slides in [Interview Deck · AI Strategy](https://www.figma.com/design/XsDIEcceMNRpfouwbhCh6I/2026?node-id=2397-410) reuse the 1920×1080 template, Domino Sans typography, dark visual field, lower caption columns, and footer. Nodes: `2397:410`, `2397:482`, `2397:534`, `2397:650`, `2548:17438`, `2548:17487`. Website PNG exports are 1920×1080. Slide typography remains editable; the original UI screens are preserved as image assets.

The final design source is the `siri apps` section `2523:58941`. The hero includes ten native 750×1334 screens in `assets/line/siri-final-*.png`: listening (`2523:58958`), request/sent (`2523:58959`, `2523:58961`), sky review (`2523:58937`), alternate conversation/list (`2523:58962–58963`), short/long messages (`2523:58966`, `2523:58968`), and themes B/C (`2523:58946`, `2523:58949`). The source section and hero scroll geometry are unchanged. All six slides use the original black iPhone 7 photo from the voice demonstration; original UI images remain separate layers.

Slide 05 pairs the original cherry-blossom chat from `0619_WWDC16/@@DesignFinal/psd/a_04_defaults_chatroom.psd` with a new Siri card adaptation. Its seasonal background is cropped from the PSD’s `Layer 1093`; the card’s text remains editable in Figma. Slide 06 preserves the original sky-themed `original_line04`, `original_line02`, and `original_line01` screenshots (`2523:58937`, `2523:58939`, `2523:58940`) for review, sent, and canceled states.

The homepage cover renders the Siri waveform. Immediately before Supported Domains, the voice demonstration keeps the status bar fixed, types the spoken request, then eases the LINE review card upward. Its 12-second loop has an accessible icon-only pause control. Animation stops offscreen and in hidden tabs; reduced motion shows the complete review. Route changes dispose of the waveform and animation listeners.

The separated `siri-layer-*.png` assets come from `0619_WWDC16/@@DesignFinal/0603/000_siri_message_normal.psd` in the original 2016 Siri design archive: `Background`, `Top Bar`, `LINE msg/theme applied`, and its `+txt` response/edit layers. The request is typed as DOM text using the original text layer’s wording, line breaks, 40px source size, and SF UI Display/system font family. Screenshots are not crossfaded in this demonstration.

The participation account comes from Minjung Kim. Public historical context is grounded in [Apple’s June 13, 2016 iOS 10 announcement](https://www.apple.com/newsroom/2016/06/apple-previews-ios-10-biggest-ios-release-ever/) and the supplied [WWDC keynote reference](https://www.youtube.com/watch?v=n5jXg_NNiCA). The public WeChat demonstration is distinct from Minjung’s original LINE design work.

## Samsung mobile transition

The Fold wallpaper uses the Tokenproof digital-twin building with its two widget columns, aspect-filled and cropped to the display rather than stretched. App backgrounds use 80% fills and 20px backdrop blur; text and cards stay opaque. The hero composite preserves the original 4× UI raster and registered hardware motion. The Tokenproof shell uses neutral surfaces and borderless pill controls, independently of its validation sample. `header-surface.js` samples the underlying DOM surface and transitions header contrast in 180ms without changing the selected page theme.

The Samsung detail page opens with its original introduction under “B2B AI Agent & Mobile AI Office,” followed by a visual-only reversible unfolding story without a duplicate hero slide. “From monitoring to on-site control” and its description follow the unfolding area in ordinary document flow. `samsung-story.js` maps native scroll position to one paused hardware video, then enlarges a transparent crop of that exact final frame. The two-window SmartThings Pro UI is composited onto the moving display throughout unfolding, with separate perspective mappings for its left and right panels; the original bezel, hinge and camera remain visible. After the delivery section, a second scroll story blends the aligned two-window and three-window masters. A single progress value owns each scene's transition; reversing scroll restores its earlier state.

Mobile widths through 820px, viewports shorter than 700px, and reduced-motion preferences show the two-window hero without loading video, followed by both workspace layouts in ordinary document flow. Leaving the nearby section, hiding the document, or changing route releases the media source. A failed video retains the two-window interface. Scene cleanup removes all listeners on route exit.

Source inspection on 2026-10-17: the [Samsung Galaxy Z Fold8 page](https://www.samsung.com/sec/smartphones/galaxy-z-fold8/) uses MP4 and a GLB viewer; no numbered PNG sequence was found in the inspected feature markup/scripts. The inspected display PNGs are 579×460 and 361×470. A design-intro video is 1924×1020. The selected hinge/unfold clip is **1396×860, 4.37 seconds, 227,153 bytes**, stored unchanged in `assets/samsung/unfold.mp4`, from `https://images.samsung.com/sec/smartphones/galaxy-z-fold8/videos/galaxy-z-fold8-features-colors-seamless-unfolding.mp4`. This is credited hardware presentation imagery, not a claim that Minjung designed Galaxy Z Fold8.

`assets/samsung/EN-15-ai-office.png` is a 2× export of original AI Office node `2258:1004` in [Interview Deck · AI Strategy](https://www.figma.com/design/XsDIEcceMNRpfouwbhCh6I/2026?node-id=2258-1004). Three editable storyboard frames, `2471:1642`, `2471:1650`, and `2471:1658`, sit at the bottom of that page. The hardware images are raster stills; copy is editable text and the final interface is a clone of the source node. These are keyframe storyboards, not a Figma video timeline.

The web scenes use the hardware and interface assets directly, not the storyboard slides. `fold-start.png` comes from `2471:1648`; `fold-two.png` from the editable `Galazy Z Fold8 unfolded 2` master `2491:16942`; `fold-three.png` from the original three-window master `2467:13564`. The unfolded hardware source frame `2494:16942` contains an instance of the two-window master. The original hardware reference is retained hidden in Figma. The adaptive workspace is a portfolio layout exploration using the supplied product screens, not a claim that this foldable layout shipped.

Run `make test-samsung-story` against the local server for Chromium/WebKit scroll, reverse, interruption, responsive, error, and resource-lifetime checks.

The derived `assets/samsung/unfold-workspace.mp4` retains the original 1396×860 / 30 fps / 131-frame timeline. Its UI comes from the camera-free workspace node `2491:16951` inside the two-window master. The original video remains unchanged. The endpoint `unfold-workspace-end.png` is the final frame cropped to x375/y18/646×452 with a transparent exterior; the browser registers that crop to the contained video geometry before scaling it up, avoiding a different-hardware crossfade. Two/three-window master exports use a matching 974×747 rounded mask so the exported canvas corners disappear against either theme.

The workplace context links to Samsung’s [official Google Play listing](https://play.google.com/store/apps/details?id=com.samsung.space.pnpt.stpm&hl=en). It describes the product’s published capabilities and administrator-granted access, separately from the portfolio’s adaptive layout exploration. The composite extends the display mask by two pixels inside the dark bezel and replaces the exported workspace’s canvas-colored rounded corners with its screen foundation, preventing wallpaper/canvas fringes at the four edges.

The voice section pairs a clean-sky chat with the sky-themed Siri UI in two original white iPhone mockups. The chat uses the original `bg_007.png` sky as `chat-sky-background.png`; its petals use `cherry-petals-small.json` at 40% size, pale pink, and 0.35 playback speed. The right-hand animation retains its original artwork and 0.65 speed. `assets/line/cherry-petals.json` is derived from [cherry flowers by Syed Asim Ali Shah](https://lottiefiles.com/free-animation/cherry-flowers-p7WIofua7Q): the `OBJECTS` branch layer and `image_0` were removed; all flower compositions, petal artwork, and motion keyframes remain. The derivative uses the Lottie Simple License in `cherry-petals.LICENSE.txt`; vendored lottie-web 5.12.2 retains its MIT license. Playback pauses offscreen, in hidden tabs, on user request, and for reduced motion. Route cleanup destroys both players. The separate Spring web section is merged into this experience; the downloadable slide remains in the deck.

## Direct links and GA4

GitHub Pages serves a noindex entry document in each project directory and in `about/`. Each replaces itself with the legacy hash link, preserving the query and original referrer when storage is available. The main app normalizes the address before sending one page view. Add a matching entry when publishing a new slug. Keep GA4 automatic history page views off. Noindex limits search discovery and does not restrict direct access.

In GA4 Events, filter by hostname `mj-kim.com` and break down `project_card_pass`, `project_card_view` and `project_card_click` by Content group (position and slug, e.g. `2 · domino-mvp`). The page's project_id stays home. Card views require one continuous second with a focused visible tab and at least half of the card or viewport height visible, whichever is smaller. A pass requires the same visibility threshold followed by a scroll below it in under one second. Losing focus or changing pages cancels the timer without counting a pass. Each card can record one pass before its first sustained view and one sustained view per home visit. A visitor who returns to the card can contribute to both counts, so do not sum them as unique reach. Clicks can occur before a view qualifies. Compare users separately from event counts.

`video_play` measures visible playback once per source per page, including autoplay. `video_link_click` only means an external video link was clicked. `prototype_open` tracks full-window links and `prototype_interaction` the first pointer or keyboard interaction per embedded prototype load. `contact_click` records mail links and copy attempts. It cannot confirm an email was sent. Active time and scroll depth remain separate.
