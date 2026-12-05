# CLAUDE.md — orz-mdhtml

Guidance for AI agents working in this repository.

> **orz family:** this repo is one member of the orz family — before changing anything another member depends on, read the family docs via [`../CLAUDE.md`](../CLAUDE.md) (contracts, shared rules, release order, and drift ledger in `../docs/`).

## What this is

`orz-mdhtml` is "Markdown that edits itself": a document is its **text twin**
(`x.md`, orz text format 1, FC-18) and its **self-editing file** (`x.md.html`)
is `assemble(text)` — a single page that reads like a themed website and can
be edited and saved in the browser. Built on the orz-markdown carrier kit
([orz-markdown](../orz-markdown) `carrier/*`, **`^2.11.0`**): the standalone
file's whole runtime is the kit's `orz-markdown/carrier/app`; this repo
supplies the md kind behind its `StandaloneKind` seam.

Two npm packages live here, **versioned in lockstep**:
- `orz-mdhtml` — the CLI and the Node library (this package).
- `orz-mdhtml-browser` — the browser engine and editor component (`browser/`):
  `orz-mdhtml.browser.js` (IIFE, `globalThis.OrzCarrier`, FC-19), the ESM build
  `esm/orz-mdhtml.browser.mjs`, `release.json`, hand-written `index.d.ts`,
  `require.cjs` (a `require()` shim that throws), `docs/embedding.md` (copied).

## Commands

```bash
npm run build            # tsc -p tsconfig.build.json (dist/) && npm run bundle
npm run bundle           # build/bundle.ts: browser/orz-mdhtml.browser.js (bundle rule) + esm/ + release.json,
                         #   and the same IIFE + release.json into dist/ (the Node library's engine)
npm test                 # vitest: project "main" (unit, CLI), then "chrome" (real-Chrome files), then "conformance"
npm run test:fast        # project main only (no Chrome); test:changed adds the Chrome files that import what changed
npm run test:release     # the green-run stamp (.release/green.json) that prepublishOnly checks — "Releasing"
npm run release:check    # the family release gate alone (kit range/install/bundle, lockstep, dated entry, clean tree, manifest)
npm run typecheck        # tsc --noEmit over src, tests, scripts, build
npm run gen -- new x.md  # the CLI from source (tsx src/cli.ts …)
npm run examples         # regenerate examples/*.md.html from examples/*.md (after a build; E.1 fails when stale)
npm run clean
```

The CLI (`orz-mdhtml --help`; FC-10, inline by default, `--cdn` for the web):

```bash
orz-mdhtml new [x.md] [--title T] [--theme id] [--measure normal|wide|full] [--lang l] [--html] [--cdn | --inline]
orz-mdhtml assemble x.md [-o out] [--cdn | --inline] [--resolve-includes | --no-includes] [--replaces sha256]   # also: orz-mdhtml x.md
orz-mdhtml extract x.md.html [-o out] [--replaces sha256]   # the exact text twin; 0.x files → upgrade
orz-mdhtml upgrade old.md.html [-o out] [--text t.md | --no-text] [--cdn | --inline]
orz-mdhtml inspect <file> [--json]
orz-mdhtml themes
```

Every command takes `--json` (one object on stdout), `--help`, `--force`;
exit 0 done / 1 refused or failed / 2 usage. Content (title, theme, measure,
lang, metadata) comes only from the text's header — `assemble` has no content
options. Files that could hold other work are not overwritten without
`--force`, which keeps the replaced file as `<file>~` (or `<file>~1`, `~2`…:
a backup is never overwritten; see `src/cli.ts` guards, claims T.7–T.20):
notably `assemble` refuses when the existing `.md.html` holds a different text, and `extract` when `x.md` differs,
whichever file is newer (browser saves, agent edits) — unless what is
replaced is a known state (git HEAD/staged/one of the 20 most recent
commits of the twin, or what the CLI itself last wrote or read for the pair,
recorded by hash in `$XDG_CACHE_HOME/orz-mdhtml/` per pair — `-o` outputs
included, git only for the twin; `src/known-states.ts`, T.11, T.14) or the
caller's `--replaces <sha256>` token (T.12; `src/sha256.ts`, isomorphic).
Suggested commands (`next`, messages) are built from the caller's own
arguments. Every `--json` failure carries a stable `reason` code and,
where useful, `next` (T.13; the codes are listed in `src/cli.ts` `Reason`
and the README). Tests point `XDG_CACHE_HOME` at a temporary folder.
`inspect` reports the sibling twin and a file's structure (I.6, I.7);
`src/includes.ts` (Node only) lists, carries and resolves includes (T.8).

Tests live in `tests/` and are bound to the claims in `notes/CLAIMS.md`
(`tests/claims.test.ts` fails on an unbound or unknown claim id).
`tests/global-setup.ts` runs `tsc -p tsconfig.build.json` and stages the
engine into `dist/` first (the CLI tests spawn `dist/cli.js`). The
`conformance` project (`tests/conformance.test.ts`, ~2 min of Chrome) runs
orz-markdown's carrier harness against the real carrier after the others; it
must stay conformant (50 checks with kit 2.5.0, no `allowSkips`, target
`twinLinks: true`), and files of the published previous release
(devDependency `orz-mdhtml-browser-previous`, pinned exactly; bump it to the
last published version after each release) must update to this one
(`C.update.from-previous`, in the same run since 1.1.0: claim H.3). Real-Chrome tests skip
without an installed Chrome (playwright-core, channel `chrome`) — such a run
verifies nothing "real". Still **verify generated files in a real browser**
(Save in place needs Chromium); `build/serve.cjs` is a dependency-free
static server for that.

**1.0.0** (prepared on branch `rebuild/1.0`; plan in `../docs/REBUILD.md`
§3a): the rebuild on the orz-markdown 2.2.0 carrier kit (`carrier/app`) —
base, isomorphic assembler, browser engine, standalone startup, CLI and Node
library (the 0.9 runtime is deleted), conformance harness, docs and examples,
closed loop. **1.0.1**: rebuilt on the published `orz-markdown ^2.3.0` (a
real install, no symlink) for the kit's preview-bridge security fix and the
screen `light-playful-1` notebook (the kit's baseline grid, run by
`enhanceDocument`'s default `grid` and the preview frame; claim R.16).
**1.5.0**: on `orz-markdown ^2.11.0` — the editor's host theme options (`defaultTheme`, `themePicker`, FC-19 §3) and the Plain theme (`light-plain-1`). **1.4.0**: on `orz-markdown ^2.10.0` — the course navigation bar (`assemble(text, { siteNav })`, FC-18 §8.2) and the reader copy's own save-status words (D-154). **1.3.0**: on `orz-markdown ^2.9.0` — reader copies (`assemble` passes `readerCopy`, FC-18 §8.2) and the editor's host words (`setWords`, FC-19). **1.2.0**: on `orz-markdown ^2.7.1` — the editor shell's reader fixes (D-129…D-135). **1.1.0**: on `orz-markdown ^2.5.0` — the twin-link naming `twinLinks`
through `assemble`/`extract`, `renderPreview`, `mountEditor`, the read view
and the CLI's `assemble` over a file (claims A.11, T.31, X.6), the kit's
`includeTargets`/`linkTargets` re-exported, `themeSwatch` theme dots, the
browser `upgrade` (D-111), CLI backlog repairs (CHANGELOG).

## Architecture

- **Isomorphic core** (no Node built-ins, no clock, no randomness except
  `mintUid`; claim A.8): `src/assemble.ts` (`assemble`, `shellParts`,
  `newDocument`, re-exported kit `extract`/`readDocument`), `src/sha256.ts`
  (the `--replaces` hash),
  `src/presentation.ts` (header `theme`/`measure` → head links, article
  class, preview presentation), `src/inspect.ts`, `src/legacy.ts`
  (`readLegacy`, `upgrade` of 0.x files), `src/themes.ts` (re-exports the
  kit's theme list, `orz-markdown/themes`), `src/version.ts` (generated by
  `scripts/sync-version.ts`).
- **Node only**: `src/known-states.ts` (the twin's earlier states: git, the
  CLI's pair records; T.11); `src/engine.ts` finds and verifies the engine an inline file
  carries (`dist/orz-mdhtml.browser.js` + `dist/release.json`, version and
  SHA-384 checked); `src/lib.ts` is the package's main export (`assemble` /
  `upgrade` default to that engine); `src/cli.ts` is the `orz-mdhtml` bin.
- **Browser engine** `src/browser/` (md only; claim L.1):
  - `index.ts` — the IIFE entry: `captureEngineSource(undefined, { bundle:
    BUNDLE_FILE })` first (only this carrier's bundle: the inline file's
    `#orz-engine`, for inline assemblies), then the kit's
    `startCarrier(MD_KIND)` (sets `globalThis.OrzCarrier`, boots an assembled
    file: read view, chrome, edit mode, saves, host, quiet update, the
    `beforeunload` warning, the `OrzCarrier.standalone` handle).
  - `esm.ts` — the ES module build (no global, no boot; inline assembly
    fetches this release's IIFE from jsDelivr).
  - `carrier.ts` — the FC-19 API: `assemble` (the isomorphic one),
    `extract`, `readDocument`, `renderPreview`, `mountEditor` (the kit's editor
    shell + `renderMarkdownPreviewWithIncludes` + `attachSettings` +
    `followPresentation`; `attachAiMenu` only for an app's own `hooks.ai` —
    the kit's app adds the host's AI menu to editors of a file).
  - `md/kind.ts` (`MD_KIND`: the `StandaloneKind`), `md/read-view.ts` (the
    document rendered in the page, `enhanceDocument`), `md/render.ts`,
    `md/settings.ts` (theme, measure).
- `build/bundle.ts` — esbuild → the IIFE/ESM, the bundle rule, `release.json`;
  `buildBrowser({ version })` builds in memory (tests, the conformance `next`).
  orz-markdown's dependencies resolve from its real path (a linked checkout
  works); KaTeX is pinned to the one orz-markdown resolves (one KaTeX, W.2).
- `examples/` — `metadata.md` (inline) and `web-page.md` (cdn) with their
  files (E.1: never stale; `npm run examples`); `examples/webapp/` +
  `docs/embedding.md` — the app embedding path (X.*).
- `orz-mdhtml-skills/SKILL.md` — the agent skill; `PROTOCOL.md` — a pointer to
  orz-markdown `spec/host-protocols.md` plus the md deltas.
- Legacy 0.x fixtures (for `upgrade`/`inspect` tests) live in
  `tests/fixtures/legacy/`.

## Conventions & gotchas

- **The text is the document; never serialize the live DOM.** Every save,
  update, "New document" and "Save as new copy" writes `assemble(text)`.
  Content (title, theme, measure, lang, metadata) comes only from the text's
  header — no CLI or API option sets content.
- **Node and the browser write the same bytes** (FC-18 law 2): the Node
  library inlines exactly the bundle `npm run bundle` staged in `dist/`; a
  stale engine is refused ("run `npm run bundle`"), never inlined.
- **The browser bundle embeds orz-markdown.** To pick up parser/runtime changes,
  bump the `orz-markdown` dep, `npm install`, then `npm run build` and
  `npm run examples`. (To try an unpublished orz-markdown, link
  `node_modules/orz-markdown` to `../../orz-markdown`; `build/bundle.ts`
  resolves its dependencies from the real path. Never release from a link.)
  npm 10 fails to install vitest here: use `npx npm@11 install`.
- **`dist/`, `browser/orz-mdhtml.browser.js`, `browser/esm/` and
  `browser/release.json` are gitignored** build artifacts; `browser/package.json`,
  `browser/index.d.ts` and `browser/README.md` are tracked.
- **Bundle rule** (orz-markdown spec/shell-runtime.md §6): the browser bundle
  holds no `<script`/`</script` and no CR — `build/bundle.ts` rewrites `<` as
  `\x3C`, checks, then computes the SHA-384 for `release.json`. Never ship a
  bundle that skipped it (the quiet update refuses it).
- **Kit gaps** are worked around locally behind a `KIT GAP` comment and
  reported, never patched in orz-markdown from here. None is open (the last
  one, no include record → an empty one, was fixed in the kit:
  `orz-markdown@14cc3bc`, claim L.2).
- An assembled file loads its theme, KaTeX and highlight.js stylesheets from
  CDNs (an inline file carries the engine, not the styles); they are written
  `media="not all"` and the read view switches them on, so a hanging CDN never
  blocks the page (R.11; no inline handlers). `#orz-doc` holds one constant
  fallback line until the engine renders. Reading and
  editing work in all modern browsers, **Save in place only in Chromium**
  (File System Access; elsewhere Save downloads).
- The browser bundles are pure ASCII (`charset: 'ascii'` + `asciiOnly`);
  `browser/scripts/check-release.mjs` is the browser package's
  `prepublishOnly` (release.json must match the files); the build copies
  `docs/embedding.md` into `browser/docs/` (gitignored) for the package.

## Releasing (two packages, same version)

The family release pipeline (Phase 4): `scripts/release-check.ts` (the gate)
and `scripts/test-release.ts` (the green-run stamp and the test tiers) are
the family's shared tooling — **identical in every orz package**, canonical
in the family root's `scripts/release-tooling/` (change it there, then
`node --experimental-strip-types scripts/tooling-sync.ts --write` in the
family root; never edit the copy here alone). This package's facts are in
`release.config.json` (kit floor `kit.required`, bundles, manifest check,
fast lane).

1. orz-markdown is installed from the registry (`^2.11.0`; never a link). For a later kit, `npx npm@11 install orz-markdown@^X.Y.Z` (the gate refuses a range below `kit.required`, a link, a non-registry lockfile entry, an older install, or a bundle that embeds another kit). After a release, bump the devDependency `orz-mdhtml-browser-previous` to it (H.3).
2. Bump **both** `package.json` and `browser/package.json` to the same
   version; date the CHANGELOG entry (`## [x.y.z] — YYYY-MM-DD`, no
   "unreleased"). `npm run build`, `npm run examples`, commit, push `main`.
3. **`npm run test:release`** on that commit (clean tree; the stamp records the duration): it
   builds (the build must leave the tree clean), runs the full suite once,
   re-runs a failing file alone (up to 2 tries, each recorded; only its
   failed tests, `vitest -t`, unless a hook or the file itself failed — then
   the whole file — a timing file that fails under the full load and
   passes alone is fine), and when
   all is green writes `.release/green.json` (git-ignored: commit, tree,
   Node and Chrome versions, per-file counts, re-runs, kit version, bundle
   hashes). A file red in every try is a real failure: no stamp.
4. Publish: `cd browser && npm publish` **first** (so `--cdn` URLs
   resolve), then `npm publish` in the root. Both `prepublishOnly`s take
   seconds: the browser's is `check-release.mjs` + the gate + the stamp
   check; the root's is `npm run build` + the gate (`--after-build`: a dirty
   tree then means the build is not deterministic) + the stamp check
   (commit = HEAD, clean tree, the built bundles = the stamped hashes). They
   never re-run the suite; any new commit needs a new `npm run test:release`.
   Check both first with `npm run prepublishOnly` (root) and
   `cd browser && npm run prepublishOnly`.
5. Token: a granular token with **bypass-2FA** in a file **outside the
   repo** — `~/.orz-npmrc` (`chmod 600`), then `export
   NPM_CONFIG_USERCONFIG="$HOME/.orz-npmrc"` in that terminal; delete it
   right after publishing; never commit a token. A `.npmrc` inside the repo
   makes the tree dirty, so the gate refuses. The owner's runbook: family
   `docs/publish.html`.
6. **Network note**: IPv6 is unreliable on this machine — prefix npm/git
   network commands with
   `NODE_OPTIONS="--dns-result-order=ipv4first --no-network-family-autoselection"`.
7. Then regenerate the website starter (orz-markdown `docs/starters/`), sync
   the plugin skill mirror with the release, and update the family docs.

Test tiers while working: `npm run test:fast` (project `main`, no Chrome),
`npm run test:changed [-- --base <ref>]` (the fast lane plus the Chrome and
conformance files whose imports reach a file changed against `origin/main`;
`-- --list` shows the selection; changes under `src/browser/`, `build/` or the
package/test config select them all), `npm test` (everything, no stamp),
`npm run test:release` (the stamp).

## After each major revision

**Check coherency and update the README and the agent skill.** When you change
the CLI options, the in-file UI/runtime, delivery defaults, or the release flow,
make sure `README.md` and `orz-mdhtml-skills/SKILL.md` still match reality (and
that the orz-markdown dependency note is current). Stale docs/skill are bugs.

## Release

- Before each publishing, always check coherency and consistency, update docs and agent skills, update the example/sample/testing dual extension name files to current version.
