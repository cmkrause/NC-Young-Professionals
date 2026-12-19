# Site Maintenance

## Publish on GitHub Pages

If Pages was previously configured for `/docs`, change the publishing folder to `/(root)` after this reorganization.

1. Open **Settings → Pages** in this repository.
2. Under **Build and deployment**, select **Deploy from a branch**.
3. Choose branch **main** and folder **/(root)**, then click **Save**.
4. Wait for the **pages build and deployment** job in **Actions** to finish. The Pages settings will display the live URL.

Expected address: https://cmkrause.github.io/NC-Young-Professionals/

After setup, commits to `main` automatically update the website. No package installation, build command, or API key is needed.

## Structure and maintenance

- The repository root contains the complete static website. GitHub Pages publishes directly from this folder.
- `guides.json` contains the index, series metadata, publication flags, and permalink aliases.
- `guides/` contains each guide's content and slides.
- `translations.json` contains the Bible translation choices.
- `fonts/` includes bundled fonts and their license files.
- `slides/` contains backgrounds and responsive variants.
- The unlisted file viewer is at `debug/` (also available as `debug.html`). It is public, not an administration or editing interface.

Permalinks retain the form `?week=2026-11-15`; append them to the new site address. Old ChatGPT Sites links continue pointing to the old host. Reading settings are stored per domain, so visitors choose them again on the new host.

All local asset paths are relative, so the same files work under a repository prefix or at a custom domain. Keep new image and background paths relative as well.

This migration copied the current site at source commit `b1008ad59ae16561226e5b6dcb6a7864ff391ac9`. The existing ChatGPT Sites publication was not changed. Existing Sites history remains with its original repository; this repository starts with the migrated snapshot.


## Adding a guide

Add an entry to `guides.json` with a stable `id`, a display `date`, a `title`, a boolean `published`, and the relative `file` path to the guide JSON. Include the `series` key and the `speaker` when known. Use `published: false` to keep it out of the date strip and archive. Unlisted guide files are still publicly accessible.

For a series heading, add `partLabel` (for example, `Chapter 6` or `Part 2`) and `sermonTitle` (the standalone sermon title). The heading uses the series name from the series record, and its badges link to published entries in date order. Keep `title` as the full display title for the archive and browser tab.

Keep the ID stable when correcting a display date. Add optional, unique strings to an entry's `aliases` list to support old or friendlier `?week=` links. Aliases are case-sensitive. The copy-link control shares the canonical ID.

## Adding slides

- Put the guide content and its ordered `slides` in the guide file under `guides/`. An empty or omitted slides list hides the Slide Deck section.
- Set `series` in the guide’s index entry to the shared series key. For a new series, add its image to `slides/` and set that key’s `slideBackground` in the `series` section of `guides.json`. It can be a single path or an array of `{width, src}` entries, all at the same aspect ratio. The viewer selects the smallest width that meets the deck width times the screen pixel density, falling back to the largest file.
- A statement slide has `kind: "statement"`, an accessible `title`, and `parts`. A quote slide uses `kind: "quote"` with the same fields plus `name` and `role`. Each part has `text` and may set `emphasis: true` for bold italics. Include spaces between parts where needed.

- A picture slide uses `kind: "picture"`, `title`, `src` (relative image path or direct HTTPS image URL), and descriptive `alt`. Optional `heading` parts override the displayed title, `credit` displays the artist or attribution, and `sourceUrl` (HTTPS) and `sourceLabel` provide a linked source/license credit. The image is contained without cropping alongside selectable text. External images depend on their host's availability; use a direct image URL, not a webpage URL.

## Bible links

`translations.json` defines the selector's translations, YouVersion IDs, default, and source URLs. In a guide, leave text without links as a string. To link a reference in a question, big idea, or scripture credit, use an array of parts with `text` and an optional `passage` such as `JHN.3.16`. Keep punctuation and spacing in the text parts. For disjoint verses, use separate linked parts. The reader's choice changes link destinations only.

## Red-letter scripture

Each paragraph in `scripture`, or each line within a group in `scriptureGroups`, can be a plain string, a red-letter object such as `{"text":"Jesus’ words","redLetter":true}`, or an array mixing both. For example, `["He said, ", {"text":"“Follow me.”","redLetter":true}]` keeps the narration in the regular color. Include spaces and punctuation in the text itself.

To add a superscript slide reference after text in a question, use a separate part with a one-based `slide` number, such as `{"text":"[slide 5]","slide":5}`. A guide URL ending in `#slide-5` opens the deck at slide 5.


## Reading settings

The sermon and Advent pages use the shared settings components in `site.css` and `reading-settings.js`, with aligned controls on wide screens and stacked controls on narrow screens. The shared dropdowns support keyboard navigation and preserve the existing local-storage preference keys.
The sticky header opens a native modal dialog (bottom sheet on phones). Theme, text size, Bible link translation, and font choices save locally on each device. The sermon guide’s Show slide references switch defaults to off, hiding the superscript slide citation links without removing them or affecting the slide deck, artwork credits, or quote attributions. The preference saves locally with the other settings and applies to all sermon guides on the same browser. Fonts load only when used. Atkinson is the default; bundled OpenDyslexic, Lexend, and Andika files and their OFL licenses are in `fonts`. Sources: https://github.com/antijingoist/opendyslexic and https://github.com/google/fonts/tree/main/ofl (lexend, andika). Lexend uses browser-synthesized italics; the other options provide native italic styles.

## Shared video player

`video-player.js` and `video-player.css` implement a reusable, dependency-free multi-provider video facade for all sermon and seasonal reading pages. Load the shared CSS and deferred script before the relevant page script. Render with `NCVideoPlayer.render({provider, id, youtubeId, title, youtubeLabel, sourceUrl, sourceLabel})` (source options are optional). The facade reserves 16:9 space and loads only a lazy thumbnail at first; a user click creates the provider's iframe with inline playback, fullscreen and autoplay requested. Direct source links remain outside the player. Missing IDs never create an empty video rectangle. Existing sermon JSON and archive thumbnail behavior are unchanged. Update the asset version strings in both HTML entry points when editing shared player files.

Provider defaults to `youtube` so existing sermon files need no migration. For Mux, pass `provider: 'mux'` and a public playback ID as `id`; pass the existing YouTube ID as `youtubeId` to retain its fallback link. The Mux iframe uses Mux's hosted player (with its native caption selector); no stream files or caption files are copied to the repository. Invalid preferred IDs fall back to YouTube if available.

## Seasonal resource banners

`resources.json` (schemaVersion 1) controls the optional links below the sermon site's sticky header. `resources.js` loads this independent index without blocking sermon rendering. Each entry has a stable `id`, `title`, `description`, `url`, `icon`, `published`, and optional inclusive local-date boundaries `visibleFrom`/`visibleUntil` in YYYY-MM-DD format. Set `published: false` to hide an entry immediately on the next load; remove date boundaries for an evergreen resource. Multiple active entries are displayed in JSON order. The `advent-candles` icon accepts four `candles` records with `title`, `start`, and `color`; their start dates match the corresponding seasonal JSON. Other icons use a generic book symbol. The 2026 banner is visible November 27 through December 31 inclusive and its removal does not remove the linked resource or its completion history. Keep asset versions current when changing the script or stylesheet. The Advent pages' existing indexing settings are unchanged.

## Year-specific seasonal resources

Advent 2026 lives at `/advent-2026/` with `advent-2026.json` and resource/season ID `advent-2026`. Use separate folders and IDs for future seasons (e.g. `advent-2027`). The homepage index points at the year-specific URL. No legacy page redirects are maintained.


## Group Mode
The sermon page presents existing `questions` and `extra` entries individually in a native full-viewport dialog. Young Professional Discussion Questions are visible only during the seven Pacific calendar days starting on the sermon date, both in the normal guide and Group Mode. During that window, the Young Professional set takes priority when present, and a selector allows switching to Discussion Questions. Afterward, only Discussion Questions are shown; supplementary questions remain in the source guide JSON. Optional `extraReadings` and `extraFollowUps` remain associated by index. Scripture links use the selected translation and open a new tab; slide references are always hidden in Group Mode, regardless of the reader's slide reference setting in the normal guide. Arrows, touch swipes and keyboard arrows navigate; position and revealed follow-ups are remembered for the current page session. Group Mode is available via a floating button on small/touch screens and an independent button aligned with the Discussion Questions expandable header on desktop. The background defaults to Slide deck background (existing series image, center-cropped with a dark overlay), reverting to the selected appearance when unavailable. Readers can choose Plain background instead; saved choices remain unchanged. Keep screen awake defaults off; when enabled it uses the Screen Wake Lock API only while the mode is visible and releases on exit or when hidden. Both preferences save locally. No guide JSON changes are needed.

Group Mode uses the same fit-to-screen algorithm on all devices. Each question is independently measured along with any visible reading, Scripture links, and follow-ups. A binary search chooses the largest whole-pixel font size that fits within 94% of the question area's height, between a 24px minimum and a responsive maximum of the smaller of 120px, 12% of dialog width, and 8.5% of dialog height (never below 24px). Long content remains scrollable at the minimum. The card widens on large displays, and recalculates on navigation, follow-up changes, available-area resizing and font loading. Follow-up text scales proportionally with the main question, with an 18px minimum.

### Shared visual conventions

The shared interface tokens in `site.css` establish control and icon sizes, corner radii, focus/active states, and dialog spacing. Use `.ui-icon-button` (with an accessible label and optional `data-tooltip`), `.ui-icon`, `.ui-dialog`, `.ui-dialog-heading` and `.ui-dialog-close` for common controls. Native expandable sections use the same CSS chevron. Dialog widths may vary, but the shell and mobile breakpoint are shared. Keep Group Mode's full-screen sizing and seasonal progress colors specific to their respective views. Sermon metadata uses speaker before date, middle-dot separators, and includes the year only for previous years; compact navigation abbreviates month names. `setupTranslationPicker` in `reading-settings.js` shares preference handling across the sermon and Advent pages. Bump affected asset versions in both entry points when editing shared CSS or JavaScript.
