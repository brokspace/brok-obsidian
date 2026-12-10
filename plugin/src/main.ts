import { homedir } from 'node:os';
import { FileSystemAdapter, Notice, Plugin, TFile } from 'obsidian';
import { BrokError, type Environment, type Hit, probe, search, systemEnvironment } from './brok';
import { setLanguage, t } from './i18n';
import { type Opener, SearchModal } from './modal';
import { cleanLine } from './sanitize';
import { type BrokspaceSettings, DEFAULT_SETTINGS, expandHome, normalizeSettings } from './settings';
import { BrokspaceSettingTab } from './settings-tab';

export default class BrokspacePlugin extends Plugin {
  settings: BrokspaceSettings = { ...DEFAULT_SETTINGS };
  private readonly env: Environment = systemEnvironment(homedir());
  /** Searches in flight, cancelled when the plugin is turned off. */
  private readonly running = new Set<AbortController>();

  async onload(): Promise<void> {
    setLanguage(window.localStorage.getItem('language'));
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
    await this.saveData(this.settings);
  }

  vaultBase(): string {
    const adapter = this.app.vault.adapter;
    return adapter instanceof FileSystemAdapter ? adapter.getBasePath() : '';
  }

  /** The workspace brok runs in: the setting, or the vault folder. */
  workspace(): string {
    const configured = this.settings.workspace.trim();
    return configured.length > 0 ? expandHome(configured, this.env.home) : this.vaultBase();
  }

  /** Runs brok with a signal that is cancelled when the plugin unloads. */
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
    return this.runCancellable((own) => search(this.env, this.settings, this.workspace(), query, own), signal);
  }

  runProbe() {
    return this.runCancellable((own) => probe(this.env, this.settings, this.workspace(), own));
  }

  describe(error: unknown): string {
    if (!(error instanceof BrokError)) return t('error.failed', { detail: cleanLine(String(error), 200) });
    switch (error.failure) {
      case 'workspace':
        return t('error.workspace', { path: cleanLine(error.detail, 200) });
      case 'not-found':
        return t('error.notFound', { path: cleanLine(error.detail, 200) });
      case 'timeout':
        return t('error.timeout', { secs: cleanLine(error.detail, 10) });
      case 'too-large':
        return t('error.tooLarge');
      case 'invalid':
        return t('error.invalid');
      default:
        return t('error.failed', { detail: cleanLine(error.detail, 300) });
    }
  }

  private openSearch(): void {
    if (this.vaultBase() === '') {
      new Notice(t('error.noVault'));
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
