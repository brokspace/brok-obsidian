import { type App, Notice, PluginSettingTab, Setting } from 'obsidian';
import { cleanLine } from './sanitize';
import { t } from './i18n';
import type BrokspacePlugin from './main';
import {
  LIMIT_RANGE,
  type Problem,
  TIMEOUT_RANGE,
  brokPathProblem,
  wholeNumberProblem,
  workspaceProblem,
} from './settings';

export class BrokspaceSettingTab extends PluginSettingTab {
  constructor(
    app: App,
    private readonly plugin: BrokspacePlugin,
  ) {
    super(app, plugin);
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    new Setting(containerEl).setName(t('settings.heading')).setHeading();
    containerEl.createEl('p', { text: t('settings.privacy') });

    this.field('brokPath', 'settings.brokPath', brokPathProblem, 'brok', (value) => {
      this.plugin.settings.brokPath = value.trim();
    });
    this.field('workspace', 'settings.workspace', workspaceProblem, this.plugin.vaultBase(), (value) => {
      this.plugin.settings.workspace = value.trim();
    });
    this.field(
      'limit',
      'settings.limit',
      (value) => wholeNumberProblem(value, LIMIT_RANGE),
      '10',
      (value) => {
        this.plugin.settings.limit = Number(value);
      },
    );
    this.field(
      'timeoutSecs',
      'settings.timeout',
      (value) => wholeNumberProblem(value, TIMEOUT_RANGE),
      '30',
      (value) => {
        this.plugin.settings.timeoutSecs = Number(value);
      },
    );

    new Setting(containerEl)
      .setName(t('settings.check.name'))
      .setDesc(t('settings.check.desc'))
      .addButton((button) =>
        button.setButtonText(t('settings.check.button')).onClick(async () => {
          button.setDisabled(true);
          try {
            const found = await this.plugin.runProbe();
            const path = cleanLine(this.plugin.workspace(), 200);
            new Notice(
              found.initialized
                ? t('settings.check.ok', { version: found.version, path })
                : t('settings.check.notWorkspace', { path }),
            );
          } catch (error) {
            new Notice(this.plugin.describe(error));
          } finally {
            button.setDisabled(false);
          }
        }),
      );
  }

  /** A text field that saves only a valid value and says what is wrong with an invalid one. */
  private field(
    key: 'brokPath' | 'workspace' | 'limit' | 'timeoutSecs',
    name: 'settings.brokPath' | 'settings.workspace' | 'settings.limit' | 'settings.timeout',
    check: (value: string) => Problem | null,
    placeholder: string,
    apply: (value: string) => void,
  ): void {
    let problemEl: HTMLElement | null = null;
    const setting = new Setting(this.containerEl)
      .setName(t(`${name}.name`))
      .setDesc(t(`${name}.desc`))
      .addText((text) =>
        text
          .setPlaceholder(placeholder)
          .setValue(String(this.plugin.settings[key]))
          .onChange(async (value) => {
            const problem = check(value);
            problemEl?.setText(problem ? t(problem.key, problem.vars) : '');
            if (problem) return;
            apply(value);
            await this.plugin.saveSettings();
          }),
      );
    problemEl = setting.descEl.createDiv({ cls: 'brokspace-settings-problem' });
  }
}
