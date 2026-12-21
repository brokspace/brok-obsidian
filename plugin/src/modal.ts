import { type App, Modal, Notice, Platform, SuggestModal } from 'obsidian';
import { type Hit, MIN_QUERY, validQuery } from './brok';
import { t } from './i18n';
import { type Place, placeOf } from './paths';
import { cleanLine, snippet } from './sanitize';

/** Runs one search; rejects with a BrokError. The signal cancels a search that is no longer wanted. */
export type Searcher = (query: string, signal: AbortSignal) => Promise<Hit[]>;

export interface Opener {
  workspace(): string;
  vaultBase(): string;
  /** Opens a note of the vault at a line (1 based); false when it is not there. */
  openNote(path: string, line: number): Promise<boolean>;
  describe(error: unknown): string;
}

const DEBOUNCE_MS = 350;

export class SearchModal extends SuggestModal<Hit> {
  private pending: AbortController | null = null;
  private generation = 0;

  constructor(
    app: App,
    private readonly searcher: Searcher,
    private readonly opener: Opener,
  ) {
    super(app);
    this.setPlaceholder(t('modal.placeholder'));
    this.limit = 50;
    this.setInstructions([
      { command: '↵', purpose: t('modal.instructions.open') },
      { command: 'esc', purpose: t('modal.instructions.dismiss') },
    ]);
    this.emptyStateText = t('modal.hint.short', { n: MIN_QUERY });
  }

  async getSuggestions(input: string): Promise<Hit[]> {
    this.pending?.abort();
    const query = validQuery(input);
    if (query === null) {
      this.emptyStateText = t('modal.hint.short', { n: MIN_QUERY });
      return [];
    }
    // brok loads an index for every search: wait until typing pauses.
    const mine = ++this.generation;
    await new Promise((resolve) => window.setTimeout(resolve, DEBOUNCE_MS));
    if (mine !== this.generation) return [];
    const controller = new AbortController();
    this.pending = controller;
    this.emptyStateText = t('modal.hint.searching');
    try {
      const hits = await this.searcher(query, controller.signal);
      this.emptyStateText = t('modal.hint.none');
      return hits;
    } catch (error) {
      if (controller.signal.aborted) return [];
      this.emptyStateText = this.opener.describe(error);
      return [];
    } finally {
      if (this.pending === controller) this.pending = null;
    }
  }

  renderSuggestion(hit: Hit, el: HTMLElement): void {
    const place = this.place(hit);
    const title = hit.symbol.length > 0 ? hit.symbol : (hit.path.split(/[\\/]/).pop() ?? hit.path);
    const head = el.createDiv();
    head.createSpan({ text: cleanLine(title, 120) });
    if (hit.partition.length > 0) head.createSpan({ cls: 'brokspace-hit-tag', text: cleanLine(hit.partition, 40) });
    const where = `${cleanLine(hit.path, 200)}:${hit.startLine}${hit.endLine > hit.startLine ? `-${hit.endLine}` : ''}`;
    el.createDiv({
      cls: 'brokspace-hit-path',
      text: place.kind === 'vault' ? where : `${where} (${t('hit.outside')})`,
    });
    const preview = snippet(hit.content, 2, 160);
    if (preview.length > 0) el.createDiv({ cls: 'brokspace-hit-snippet', text: preview });
  }

  onChooseSuggestion(hit: Hit): void {
    void this.choose(hit);
  }

  /** Opens a vault note, or shows the path of a hit outside the vault. Reports failures with a Notice. */
  async choose(hit: Hit): Promise<void> {
    const place = this.place(hit);
    if (place.kind === 'vault') {
      let opened = false;
      try {
        opened = await this.opener.openNote(place.path, hit.startLine);
      } catch {
        opened = false;
      }
      if (!opened) new Notice(t('notice.gone', { path: cleanLine(place.path, 200) }));
      return;
    }
    new PathModal(this.app, place.absolute).open();
  }

  onClose(): void {
    this.generation++;
    this.pending?.abort();
    this.pending = null;
    super.onClose();
  }

  private place(hit: Hit): Place {
    // brok runs on this computer, so its paths are this system's.
    return placeOf(hit.path, this.opener.workspace(), this.opener.vaultBase(), Platform.isWin ? 'win32' : 'posix', Platform.isWin || Platform.isMacOS);
  }
}

/**
 * Shows the path of a result outside the vault as selected text, so it can be
 * copied by hand.
 */
export class PathModal extends Modal {
  constructor(
    app: App,
    readonly path: string,
  ) {
    super(app);
  }

  onOpen(): void {
    this.titleEl.setText(t('path.title'));
    this.contentEl.createEl('p', { text: t('path.desc') });
    const field = this.contentEl.createEl('input', {
      cls: 'brokspace-path-field',
      attr: { type: 'text', readonly: 'true', 'aria-label': t('path.title') },
    });
    field.value = this.path;
    field.select();
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
