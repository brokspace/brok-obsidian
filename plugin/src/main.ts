import { FileSystemAdapter, Notice, Plugin, TFile, getLanguage, requestUrl } from 'obsidian';
import { BrokError, type Hit, type Http, MIN_BROK_VERSION, type Probe, probe, search } from './brok';
import { setLanguage, t } from './i18n';
import { type Opener, SearchModal } from './modal';
import { cleanLine } from './sanitize';
import { type BrokspaceSettings, DEFAULT_SETTINGS, normalizeSettings } from './settings';
import { BrokspaceSettingTab } from './settings-tab';

/** Obsidian's `requestUrl`: no CORS, no Node modules. */
const obsidianHttp: Http = async (request) => {
  const response = await requestUrl({
    url: request.url,
    method: request.method,
    headers: request.headers,
    body: request.body,
    contentType: request.body === undefined ? undefined : 'application/json',
    throw: false,
  });
  return { status: response.status, text: response.text };
};

export default class BrokspacePlugin extends Plugin {
  settings: BrokspaceSettings = { ...DEFAULT_SETTINGS };
  private readonly http: Http = obsidianHttp;
  /** The workspace the running brok serves, from its last status. */
  private served: Probe | null = null;
  /** Requests in flight, cancelled when the plugin is turned off. */
  private readonly running = new Set<AbortController>();

  async onload(): Promise<void> {
    setLanguage(getLanguage());
    this.settings = normalizeSettings(await this.loadData());
    this.addSettingTab(new BrokspaceSettingTab(this.app, this));
    this.addCommand({
      id: 'search',
      name: t('command.search'),
      callback: () => this.openSearch(),
    });
  }

  onunload(): void {
    for (const controller of this.running) controller.abort();
    this.running.clear();
  }

  async saveSettings(): Promise<void> {
    this.served = null;
    await this.saveData(this.settings);
  }

  vaultBase(): string {
    const adapter = this.app.vault.adapter;
    return adapter instanceof FileSystemAdapter ? adapter.getBasePath() : '';
  }

  /** The workspace of the running brok, once it has answered; the vault until then. */
  workspace(): string {
    return this.served?.workspace ?? this.vaultBase();
  }

  /** Runs a request with a signal that is cancelled when the plugin unloads. */
  async runCancellable<T>(work: (signal: AbortSignal) => Promise<T>, outer?: AbortSignal): Promise<T> {
    const controller = new AbortController();
    const forward = () => controller.abort();
    outer?.addEventListener('abort', forward);
    this.running.add(controller);
    try {
      return await work(controller.signal);
    } finally {
      this.running.delete(controller);
      outer?.removeEventListener('abort', forward);
    }
  }

  runSearch(query: string, signal: AbortSignal): Promise<Hit[]> {
    return this.runCancellable(async (own) => {
      // The workspace is needed to tell vault notes from other files.
      if (this.served === null) this.served = await probe(this.http, this.settings, own);
      return search(this.http, this.settings, query, own);
    }, signal);
  }

  async runProbe(): Promise<Probe> {
    const found = await this.runCancellable((own) => probe(this.http, this.settings, own));
    this.served = found;
    return found;
  }

  describe(error: unknown): string {
    if (!(error instanceof BrokError)) return t('error.failed', { detail: cleanLine(String(error), 200) });
    switch (error.failure) {
      case 'no-token':
        return t('error.noToken');
      case 'down':
        return t('error.down', { port: this.settings.port, version: MIN_BROK_VERSION });
      case 'token':
        return t('error.token');
      case 'too-old':
        return t('error.tooOld', { version: MIN_BROK_VERSION });
      case 'timeout':
        return t('error.timeout', { secs: cleanLine(error.detail, 10) });
      case 'invalid':
        return t('error.invalid', { version: MIN_BROK_VERSION });
      default:
        return t('error.failed', { detail: cleanLine(error.detail, 300) });
    }
  }

  private openSearch(): void {
    if (this.vaultBase() === '') {
      new Notice(t('error.noVault'));
      return;
    }
    if (this.settings.token.trim() === '') {
      new Notice(t('error.noToken'));
      return;
    }
    const opener: Opener = {
      workspace: () => this.workspace(),
      vaultBase: () => this.vaultBase(),
      openNote: (path, line) => this.openNote(path, line),
      describe: (error) => this.describe(error),
    };
    new SearchModal(this.app, (query, signal) => this.runSearch(query, signal), opener).open();
  }

  private async openNote(path: string, line: number): Promise<boolean> {
    const file = this.app.vault.getAbstractFileByPath(path);
    if (!(file instanceof TFile)) return false;
    await this.app.workspace.getLeaf(false).openFile(file, { eState: { line: line - 1 } });
    return true;
  }
}
