/**
 * The orz-mdhtml browser API (FC-19 §2): what `globalThis.OrzCarrier` holds
 * in the IIFE bundle and what the ESM build exports — `kind`, `version`,
 * `formats`, `assemble`, `extract`, `readDocument`, `mountEditor`,
 * `renderPreview`.
 *
 * KIND-SPECIFIC (md): `mountEditor` wraps the kit's `createEditorShell`
 * (orz-markdown `carrier/editor`, FC-19 §8) with the md renderer, the
 * header's theme and measure in the preview (`followPresentation`), and the
 * md settings (theme, measure) in the toolbar (`attachSettings`, orz-markdown
 * `carrier/app`); `assemble` is the isomorphic assembler of
 * src/assemble.ts — the same function the Node library runs, so Node and the
 * browser write the same bytes (FC-18 law 2).
 */
import { extract as kitExtract, readDocument as kitReadDocument, type DocumentInfo, type Extracted, type HeaderChange, type TwinNaming } from 'orz-markdown/carrier';
import { attachAiMenu, attachSettings, captureEngineSource, followPresentation, type EngineSource, type StandaloneContext } from 'orz-markdown/carrier/app';
import { createEditorShell, renderMarkdownPreviewWithIncludes, type EditorHooks, type EditorShell } from 'orz-markdown/carrier/editor';
import type { PreferenceStore } from 'orz-markdown/carrier/shell';
import { assemble as assembleSync, cdnBundleUrl, FORMATS, type AssembleOptions } from '../assemble.js';
import { upgrade as upgradeSync, type UpgradeOptions, type UpgradeResult } from '../legacy.js';
import { knownDefaultTheme, presentationOf, previewPresentation, articleClass, shellHead } from '../presentation.js';
import { VERSION } from '../version.js';
import { renderMd } from './md/render.js';
import { MD_SETTINGS } from './md/settings.js';

export const kind = 'md' as const;
export const version: string = VERSION;
export const formats: number[] = [...FORMATS];

export type { DocumentInfo, Extracted, HeaderChange, EditorHooks, PreferenceStore, UpgradeOptions, UpgradeResult, TwinNaming };
export type { LinkTarget } from 'orz-markdown/carrier';
/** The targets a text points at (orz-markdown 2.5.0, browser-safe): its include directives and its links — for an app's link check or include resolution. */
export { includeTargets, linkTargets } from 'orz-markdown/carrier';

/**
 * The engine an inline assembly writes when no `engineSource` is given. The
 * IIFE entry sets the bundle's own captured script (`captureEngineSource()`,
 * synchronously at its start); the ESM build captures nothing (an app's own
 * script is not the engine), so it fetches this release's IIFE from jsDelivr.
 */
let engine: Pick<EngineSource, 'inline' | 'get'> = captureEngineSource({ currentScript: null });

/** Use a captured engine source (the IIFE entry). */
export function useEngineSource(e: Pick<EngineSource, 'inline' | 'get'>): void {
  engine = e;
}

/**
 * Assemble the `.md.html` file of a text (FC-19 §2, FC-18 §8): the same bytes
 * as the Node library's `assemble` for the same options. `delivery` defaults to
 * `inline`; an inline file carries `engineSource` — by default this bundle's
 * own text (inline at once; fetched from its URL when loaded by URL or as
 * ESM). `includes` go into `#orz-includes` as given. Rejects what the Node
 * `assemble` throws for.
 */
export function assemble(text: string, options: AssembleOptions = {}): Promise<string> {
  try {
    if ((options.delivery ?? 'inline') === 'inline' && options.engineSource === undefined) {
      const own = engine.inline;
      if (own === null) return engine.get(cdnBundleUrl()).then((src) => assembleSync(text, { ...options, engineSource: src }));
      return Promise.resolve(assembleSync(text, { ...options, engineSource: own }));
    }
    return Promise.resolve(assembleSync(text, options));
  } catch (e) {
    return Promise.reject(e);
  }
}

/**
 * orz-mdhtml's extension of the FC-19 API (STATUS D-111): upgrade an
 * orz-mdhtml file in the browser — the same function as the Node library's
 * `upgrade`, so a host app needs no server for old files. A 0.x file becomes
 * a text with a header (its source exactly; its `#orz-meta` metadata, title
 * and theme moved into the header; `carrier: md` and a uid — `options.uid`,
 * e.g. from the app's `mintUid`, else a fresh one) and that text's file; a
 * 1.x file is re-assembled with this shell, its text and includes unchanged.
 * `delivery` defaults to `inline` (as the Node library's; the CLI keeps the
 * file's own), whose engine is found as {@link assemble} finds it. Rejects
 * what the Node `upgrade` throws for (not an orz-mdhtml file, another kind, a
 * newer shell without `downgrade: true`).
 *
 * (`extract` of a 0.x file returns only its source, without the metadata it
 * keeps outside it — use this for 0.x files.)
 */
export function upgrade(html: string, options: UpgradeOptions = {}): Promise<UpgradeResult> {
  try {
    if ((options.delivery ?? 'inline') === 'inline' && options.engineSource === undefined) {
      const own = engine.inline;
      if (own === null) return engine.get(cdnBundleUrl()).then((src) => upgradeSync(html, { ...options, engineSource: src }));
      return Promise.resolve(upgradeSync(html, { ...options, engineSource: own }));
    }
    return Promise.resolve(upgradeSync(html, options));
  } catch (e) {
    return Promise.reject(e);
  }
}

/** The text of an assembled file (the kit's `extract`), or null for HTML that is not one. */
export function extract(html: string): Extracted | null {
  return kitExtract(html);
}

/** The header and derived facts of an md text, without rendering (the kit's `readDocument`, kind `md`). */
export function readDocument(text: string): DocumentInfo {
  return kitReadDocument(text, { kind: 'md' });
}

/** Options of {@link renderPreview}. */
export interface RenderPreviewOptions {
  /** An include `includes` lacks → text or null (the app's trust policy): a URL, or a file include's path as written. Unresolved includes render a quiet "Included file not available" note. */
  fetchInclude?(target: string): Promise<string | null>;
  /** Resolved includes (`extract(html).includes`): target as written → text. */
  includes?: Readonly<Record<string, string>>;
  /**
   * `false`: links as written; default `true` (links to text twins point at
   * their `.html` form, the family names: `x.md` → `x.md.html`). A
   * `TwinNaming` (FC-18 §8.2, 2.5.0; e.g. `extract(html).twinLinks`) names
   * them as the host publishes them (`{ md: '{stem}.html' }`: `x.html`).
   */
  twinLinks?: boolean | TwinNaming;
  /**
   * `true`: a whole HTML document (theme, KaTeX and highlight.js stylesheets of
   * the header's theme, the article with its measure) for a sandboxed iframe's
   * `srcdoc` — the engine adds no script, but the document's own raw HTML is
   * kept as written (scripts included): show it only in a sandboxed frame.
   * Default `false`: the article's inner HTML.
   */
  document?: boolean;
}

/**
 * Read-only HTML of a text for an app (thumbnails, read views): the article's
 * inner HTML (or, with `document: true`, a whole HTML document with the
 * header's stylesheets and no engine script). Either way the document's own
 * raw HTML is kept as written — scripts included (orz-markdown M.21:
 * documents come from trusted sources): show it in a sandboxed frame.
 */
export async function renderPreview(text: string, options: RenderPreviewOptions = {}): Promise<string> {
  const inner = await renderMd(text, {
    ...(options.fetchInclude ? { fetchInclude: options.fetchInclude } : {}),
    ...(options.includes ? { includes: options.includes } : {}),
    ...(options.twinLinks !== undefined ? { twinLinks: options.twinLinks } : {}),
  });
  if (!options.document) return inner;
  const p = presentationOf(text);
  const info = readDocument(text);
  const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  return `<!doctype html>\n<html lang="${esc(info.lang)}">\n<head>\n<meta charset="utf-8">\n<title>${esc(info.title)}</title>\n${shellHead(p)}\n</head>\n<body>\n<article class="${articleClass(p.measure)}">${inner}</article>\n</body>\n</html>\n`;
}

// ── mountEditor ─────────────────────────────────────────────────────────────

/** FC-19 §3 `EditorOptions` (the kit's `KindEditorOptions`, kind `md`). */
export interface EditorOptions {
  /** The document (FC-18), exact. */
  text: string;
  /** Always `md` for this carrier (accepted for FC-19 compatibility). */
  kind?: 'md';
  readOnly?: boolean;
  mode?: 'split' | 'editor' | 'preview';
  /** `full` (labels), `compact` (icons), `none` (no toolbar: the app drives the API). */
  chrome?: 'full' | 'compact' | 'none';
  hooks?: EditorHooks;
  /** Reader preferences (FC-18 §6); default: localStorage, namespaced by the header uid. */
  preferences?: PreferenceStore;
  /**
   * FC-19 §3 `nonce` (FC-19 §8.4 CSP recipe): a CSP nonce stamped on the
   * preview frame's scripts and styles and on CodeMirror's script and
   * style elements. Needed under a nonce-based `script-src`.
   */
  nonce?: string;
  /**
   * FC-19 §3 `includes` (orz-markdown 2.2.0): resolved includes the app hands
   * the renderer (target as written → text), like an assembled file's
   * `#orz-includes`; the preview reads an include here first, then asks
   * `hooks.fetchInclude` (a URL, or a file include's path as written). Without
   * `hooks.save` they also go into the file a save writes.
   */
  includes?: Record<string, string>;
  /**
   * FC-19 §3 `fileName` (orz-markdown 2.2.0): the suggested name of this
   * editor's saves when it has no `hooks.save` (the picker's name and the
   * download's), e.g. `notes.md.html`. Default `document.md.html`. An editor
   * mounted on an assembled file saves under the file's own name.
   */
  fileName?: string;
  /**
   * FC-19 §3 `twinLinks` (orz-markdown 2.5.0): the host's twin-link naming
   * (FC-18 §8.2, e.g. `{ md: '{stem}.html' }`): the preview names links to
   * text twins so (unless `hooks.resolveLink`, which gets the source href),
   * and a save without `hooks.save` writes it into the file. An editor
   * mounted on an assembled file uses the file's own naming.
   */
  twinLinks?: TwinNaming;
  /** FC-19 §3 `foldHeader` (orz-markdown 2.7.0): the document header shown as one folded "Document settings" line in the source view; default true, `false` shows it as text. */
  foldHeader?: boolean;
  /**
   * FC-19 §3 `defaultTheme` (orz-markdown 2.11.0): the preview's theme when the
   * document's header names none (no header, or `theme` absent or empty) — one
   * of `THEMES`; an unknown or empty id is ignored (the default theme). Never
   * written into the text; a theme the header names always wins. The theme
   * picker marks it for such a text. No run-time setter: mount again to change it.
   */
  defaultTheme?: string;
  /** FC-19 §3 `themePicker` (orz-markdown 2.11.0): `false` hides the toolbar's Theme setting (default true). The text never changes. */
  themePicker?: boolean;
}

/**
 * The Editor of FC-19 §4 (the kit's editor shell, which implements it) —
 * among others `ready` (the engine is final) and `refreshPreview({ includes })`
 * (a new include record for the preview; an app whose includes changed). */
export type Editor = EditorShell;

/**
 * Mount the md editor (FC-19 §3–4) in `element`: the kit's editor shell with
 * the md preview renderer (`renderMarkdownPreviewWithIncludes`), the header's
 * theme and measure in the preview (they follow header edits), the md
 * settings in its toolbar (spec/carrier-app.md §3.2) and the twin-link naming
 * (the file's, else `options.twinLinks`) in its preview and saves.
 *
 * With `hooks.save` the app owns persistence (FC-19 §8.5 app host). Without it
 * the standalone save runs: on an assembled file (`ctx`, given by the kit's
 * app) through the file's own saver, host connection, delivery and includes;
 * elsewhere an inline assembly through the File System Access picker or a
 * download.
 */
export function mountEditor(element: HTMLElement, options: EditorOptions, standalone?: StandaloneContext): Editor {
  if (!element || typeof element !== 'object') throw new TypeError('orz-mdhtml: mountEditor needs an element');
  if (!options || typeof options.text !== 'string') throw new TypeError('orz-mdhtml: options.text must be a string');
  const appHooks: EditorHooks = options.hooks ?? {};
  const isApp = typeof appHooks.save === 'function';
  const ctx = isApp ? undefined : standalone;

  // the AI hook: the app's, or the file's host (the kit's app then adds the AI menu itself)
  const ai = appHooks.ai ?? ctx?.ai;
  const fetchInclude = appHooks.fetchInclude ?? ctx?.fetchInclude;
  const hooks: EditorHooks = { ...appHooks, ...(ai ? { ai } : {}), ...(fetchInclude ? { fetchInclude } : {}) };
  const preferences = options.preferences ?? ctx?.preferences;
  // FC-19 §3 defaultTheme (orz-markdown 2.11.0): only one of THEMES; an unknown id is ignored (the carrier's default)
  const defaultTheme = knownDefaultTheme(options.defaultTheme);
  // the header's theme wins; without one, the default theme (followPresentation passes the shell's, the same id)
  const present = (text: string) => previewPresentation(presentationOf(text, defaultTheme));
  // the twin-link naming (FC-18 §8.2): the file's, else the app's
  const twinLinks = ctx ? ctx.twinLinks : options.twinLinks;

  const shell = createEditorShell(element as never, {
    text: options.text,
    render: renderMarkdownPreviewWithIncludes,
    kind: 'md',
    formats: [...FORMATS],
    ...(options.mode ? { mode: options.mode } : {}),
    ...(options.readOnly ? { readOnly: true } : {}),
    ...(options.chrome ? { chrome: options.chrome } : {}),
    ...(preferences ? { preferences } : {}),
    ...(options.nonce ? { nonce: options.nonce } : {}),
    // FC-19 §3 foldHeader (orz-markdown 2.7.0): only `false` changes the shell's default (folded)
    ...(options.foldHeader === false ? { foldHeader: false } : {}),
    // FC-19 §3 defaultTheme / themePicker (orz-markdown 2.11.0): the shell keeps them for attachSettings
    ...(defaultTheme ? { defaultTheme } : {}),
    ...(options.themePicker === false ? { themePicker: false } : {}),
    ...(ctx?.adapter ? { adapter: ctx.adapter } : {}),
    ...(twinLinks ? { twinLinks } : {}),
    hooks,
    ...(isApp ? {
      ...(options.includes ? { includes: options.includes } : {}),
      ...(typeof options.fileName === 'string' && options.fileName !== '' ? { fileName: options.fileName } : {}),
    } : ctx ? {
      assemble: ctx.assemble,
      fileName: ctx.fileName,
      saver: ctx.saver,
      ...(ctx.host ? { host: ctx.host } : {}),
      ...(ctx.includes ? { includes: ctx.includes } : {}),
      ...(ctx.openedHtml ? { openedHtml: ctx.openedHtml } : {}),
      standalone: ctx.standalone,
    } : {
      // no hooks.save and no file: an inline file of the text (with the app's includes), through the picker or a download
      assemble: (t: string, o?: { includes?: Record<string, string>; twinLinks?: TwinNaming }) => assemble(t, { ...(o?.includes ? { includes: o.includes } : {}), ...(o?.twinLinks ? { twinLinks: o.twinLinks } : {}) }),
      ...(options.includes ? { includes: options.includes } : {}),
      ...(typeof options.fileName === 'string' && options.fileName !== '' ? { fileName: options.fileName } : {}),
    }),
    preview: present(options.text),
  });

  // the carrier's tools in the toolbar (FC-19 §1: the same tools for every host)
  const iconOnly = options.chrome === 'compact';
  const settings = attachSettings(shell, MD_SETTINGS, { iconOnly });
  // an app's own AI hook gets the AI menu here — also in an editor mounted on a file, unless the
  // file's host offers AI (then the kit's app adds the host's menu to this editor itself)
  const appAi = appHooks.ai;
  const aiMenu = appAi && !ctx?.ai ? attachAiMenu(shell, { operations: () => (Array.isArray(appAi.operations) ? appAi.operations : []), iconOnly }) : null;
  // the preview follows the header's theme and measure
  const unfollow = followPresentation(shell, present);

  const destroy = shell.destroy.bind(shell);
  shell.destroy = () => {
    unfollow();
    settings.destroy();
    aiMenu?.destroy();
    destroy();
  };
  return shell;
}

/** Re-exported for apps: the header edit the pickers apply (FC-18 §9). */
export { editHeader } from 'orz-markdown/carrier';
