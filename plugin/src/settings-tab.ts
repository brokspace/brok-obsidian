import { type App, Notice, PluginSettingTab, Setting, type SettingDefinitionItem } from 'obsidian';
import { cleanLine } from './sanitize';
import { t } from './i18n';
import type BrokspacePlugin from './main';
import {
  DEFAULT_PORT,
  LIMIT_RANGE,
  PORT_RANGE,
  type Problem,
  TIMEOUT_RANGE,
  tokenProblem,
  wholeNumberProblem,
} from './settings';

type FieldKey = 'port' | 'token' | 'limit' | 'timeoutSecs';

interface Field {
  key: FieldKey;
  name: 'settings.port' | 'settings.token' | 'settings.limit' | 'settings.timeout';
  check: (value: string) => Problem | null;
  placeholder: () => string;
}

/**
 * The settings tab. Obsidian 1.13 and newer render it from
 * `getSettingDefinitions()`, which also makes the fields findable in the
 * settings search; older versions call `display()`. Both use the same fields.
 */
export class BrokspaceSettingTab extends PluginSettingTab {
  private readonly fields: Field[];

  constructor(
    app: App,
    private readonly plugin: BrokspacePlugin,
  ) {
    super(app, plugin);
    this.fields = [
      {
        key: 'port',
        name: 'settings.port',
        check: (value) => wholeNumberProblem(value, PORT_RANGE),
        placeholder: () => String(DEFAULT_PORT),
      },
      { key: 'token', name: 'settings.token', check: tokenProblem, placeholder: () => '' },
      {
        key: 'limit',
        name: 'settings.limit',
        check: (value) => wholeNumberProblem(value, LIMIT_RANGE),
        placeholder: () => '10',
      },
      {
        key: 'timeoutSecs',
        name: 'settings.timeout',
        check: (value) => wholeNumberProblem(value, TIMEOUT_RANGE),
        placeholder: () => '30',
      },
    ];
  }

  getSettingDefinitions(): SettingDefinitionItem[] {
    return [
      { name: t('settings.privacy.name'), desc: t('settings.privacy'), searchable: false },
      { name: t('settings.setup.name'), desc: t('settings.setup'), searchable: false },
      ...this.fields.map(
        (field): SettingDefinitionItem => ({
          name: t(`${field.name}.name`),
          desc: t(`${field.name}.desc`),
          control: {
            type: 'text',
            key: field.key,
            placeholder: field.placeholder(),
            validate: (value: string) => {
              const problem = field.check(value);
              return problem ? t(problem.key, problem.vars) : undefined;
            },
          },
        }),
      ),
      {
        name: t('settings.check.name'),
        desc: t('settings.check.desc'),
        render: (setting: Setting) => this.addCheckButton(setting),
      },
    ];
  }

  getControlValue(key: string): unknown {
    const field = this.fields.find((candidate) => candidate.key === key);
    return field ? String(this.plugin.settings[field.key]) : undefined;
  }

  async setControlValue(key: string, value: unknown): Promise<void> {
    const field = this.fields.find((candidate) => candidate.key === key);
    if (!field || typeof value !== 'string' || field.check(value)) return;
    this.apply(field.key, value);
    await this.plugin.saveSettings();
  }

  /** For Obsidian older than 1.13, which has no declarative settings. */
  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl('p', { text: t('settings.privacy') });
    containerEl.createEl('p', { text: t('settings.setup') });
    for (const field of this.fields) this.field(field);
    this.addCheckButton(new Setting(containerEl).setName(t('settings.check.name')).setDesc(t('settings.check.desc')));
  }

  private apply(key: FieldKey, value: string): void {
    if (key === 'token') this.plugin.settings.token = value.trim();
    else this.plugin.settings[key] = Number(value);
  }

  private addCheckButton(setting: Setting): void {
    setting.addButton((button) =>
      button.setButtonText(t('settings.check.button')).onClick(async () => {
        button.setDisabled(true);
        try {
          const found = await this.plugin.runProbe();
          const path = cleanLine(found.workspace, 200);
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
  private field(field: Field): void {
    let problemEl: HTMLElement | null = null;
    const setting = new Setting(this.containerEl)
      .setName(t(`${field.name}.name`))
      .setDesc(t(`${field.name}.desc`))
      .addText((text) =>
        text
          .setPlaceholder(field.placeholder())
          .setValue(String(this.plugin.settings[field.key]))
          .onChange(async (value) => {
            const problem = field.check(value);
            problemEl?.setText(problem ? t(problem.key, problem.vars) : '');
            if (problem) return;
            this.apply(field.key, value);
            await this.plugin.saveSettings();
          }),
      );
    problemEl = setting.descEl.createDiv({ cls: 'brokspace-settings-problem' });
  }
}
