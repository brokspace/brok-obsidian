// Small message catalog: English and Brazilian Portuguese. The language comes
// from Obsidian's `getLanguage()` (1.8.7 and newer, the plugin's minAppVersion).

const en = {
  'command.search': 'Search',
  'modal.placeholder': 'Search code, decisions and notes with Brokspace',
  'modal.instructions.open': 'to open',
  'modal.instructions.dismiss': 'to close',
  'modal.hint.short': 'Type at least {n} characters.',
  'modal.hint.searching': 'Searching...',
  'modal.hint.none': 'No results.',
  'hit.outside': 'outside this vault: Enter shows the path',
  'path.title': 'Outside this vault',
  'path.desc': 'This result is not a note of this vault. Its path is selected below: copy it to open the file elsewhere.',
  'notice.gone': 'This note is not in the vault any more: {path}',
  'error.noToken':
    'Brokspace needs the token of your brok workspace: run `brok daemon token` there and paste it in the Brokspace settings.',
  'error.down':
    'brok does not answer on 127.0.0.1:{port}. In your workspace run `brok config set runtime.http.enabled true`, then `brok start` (brok {version} or newer).',
  'error.token': 'brok refused the token. Run `brok daemon token` in your workspace and paste it in the Brokspace settings.',
  'error.tooOld': 'This brok has no HTTP endpoint. Update brok to {version} or newer.',
  'error.timeout': 'brok did not answer within {secs} seconds.',
  'error.invalid': 'brok did not answer with the expected JSON. Is it {version} or newer?',
  'error.failed': 'brok failed: {detail}',
  'error.noVault': 'This vault is not on a local folder, so Brokspace cannot open results here.',
  'settings.privacy':
    'Searches go to the brok running on this computer, at 127.0.0.1 only. The plugin starts no program and sends nothing anywhere else.',
  'settings.privacy.name': 'Privacy',
  'settings.setup.name': 'Setup',
  'settings.setup':
    'In your Brokspace workspace: `brok config set runtime.http.enabled true`, `brok start` (or `brok restart`), then `brok daemon token`. Paste the token below.',
  'settings.port.name': 'Port',
  'settings.port.desc': 'The port of brok on 127.0.0.1 (`runtime.http.port`, 7710 unless you changed it).',
  'settings.token.name': 'Token',
  'settings.token.desc': 'What `brok daemon token` prints in your workspace. It is kept in this vault\'s plugin data.',
  'settings.limit.name': 'Results',
  'settings.limit.desc': 'How many results to ask for (1 to 50).',
  'settings.timeout.name': 'Time limit (seconds)',
  'settings.timeout.desc': 'How long to wait for brok (5 to 300).',
  'settings.check.name': 'Check the setup',
  'settings.check.desc': 'Asks the running brok for its status and reports what it found.',
  'settings.check.button': 'Check',
  'settings.check.ok': 'brok {version} is ready in {path}.',
  'settings.check.notWorkspace': 'brok runs, but {path} is not a Brokspace workspace. Run `brok init` there.',
  'problem.token': 'A token is the long hexadecimal text `brok daemon token` prints.',
  'problem.number': 'Enter a whole number between {min} and {max}.',
} as const;

export type MessageKey = keyof typeof en;

const ptBR: Record<MessageKey, string> = {
  'command.search': 'Buscar',
  'modal.placeholder': 'Busque código, decisões e notas com o Brokspace',
  'modal.instructions.open': 'para abrir',
  'modal.instructions.dismiss': 'para fechar',
  'modal.hint.short': 'Digite pelo menos {n} caracteres.',
  'modal.hint.searching': 'Buscando...',
  'modal.hint.none': 'Nenhum resultado.',
  'hit.outside': 'fora deste cofre: Enter mostra o caminho',
  'path.title': 'Fora deste cofre',
  'path.desc': 'Este resultado não é uma nota deste cofre. O caminho está selecionado abaixo: copie-o para abrir o arquivo em outro lugar.',
  'notice.gone': 'Esta nota não está mais no cofre: {path}',
  'error.noToken':
    'O Brokspace precisa do token do seu workspace do brok: execute `brok daemon token` lá e cole nas configurações do Brokspace.',
  'error.down':
    'O brok não responde em 127.0.0.1:{port}. No seu workspace execute `brok config set runtime.http.enabled true` e depois `brok start` (brok {version} ou mais recente).',
  'error.token': 'O brok recusou o token. Execute `brok daemon token` no seu workspace e cole nas configurações do Brokspace.',
  'error.tooOld': 'Este brok não tem o endpoint HTTP. Atualize o brok para {version} ou mais recente.',
  'error.timeout': 'O brok não respondeu em {secs} segundos.',
  'error.invalid': 'O brok não respondeu com o JSON esperado. Ele é {version} ou mais recente?',
  'error.failed': 'O brok falhou: {detail}',
  'error.noVault': 'Este cofre não está em uma pasta local, então o Brokspace não consegue abrir resultados aqui.',
  'settings.privacy':
    'As buscas vão para o brok em execução neste computador, apenas em 127.0.0.1. O plugin não executa nenhum programa e não envia nada para outro lugar.',
  'settings.privacy.name': 'Privacidade',
  'settings.setup.name': 'Configuração',
  'settings.setup':
    'No seu workspace do Brokspace: `brok config set runtime.http.enabled true`, `brok start` (ou `brok restart`) e depois `brok daemon token`. Cole o token abaixo.',
  'settings.port.name': 'Porta',
  'settings.port.desc': 'A porta do brok em 127.0.0.1 (`runtime.http.port`, 7710 se você não mudou).',
  'settings.token.name': 'Token',
  'settings.token.desc': 'O que `brok daemon token` imprime no seu workspace. Fica guardado nos dados do plugin deste cofre.',
  'settings.limit.name': 'Resultados',
  'settings.limit.desc': 'Quantos resultados pedir (1 a 50).',
  'settings.timeout.name': 'Tempo limite (segundos)',
  'settings.timeout.desc': 'Quanto esperar pelo brok (5 a 300).',
  'settings.check.name': 'Verificar a configuração',
  'settings.check.desc': 'Pergunta o status ao brok em execução e informa o que encontrou.',
  'settings.check.button': 'Verificar',
  'settings.check.ok': 'brok {version} pronto em {path}.',
  'settings.check.notWorkspace': 'O brok funciona, mas {path} não é um workspace do Brokspace. Execute `brok init` lá.',
  'problem.token': 'O token é o texto hexadecimal longo que `brok daemon token` imprime.',
  'problem.number': 'Informe um número inteiro entre {min} e {max}.',
};

const catalogs: Record<string, Record<MessageKey, string>> = { en, 'pt-BR': ptBR };

/** `pt`, `pt-BR` and `pt_BR` give Portuguese; anything else English. */
export function pickLocale(language: string | null | undefined): 'en' | 'pt-BR' {
  return typeof language === 'string' && /^pt([-_]|$)/i.test(language) ? 'pt-BR' : 'en';
}

export function translate(
  locale: string,
  key: MessageKey,
  vars: Record<string, string | number> = {},
): string {
  const catalog = catalogs[locale] ?? en;
  return catalog[key].replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in vars ? String(vars[name]) : whole,
  );
}

export const catalogKeys = Object.keys(en) as MessageKey[];
export const portugueseKeys = Object.keys(ptBR);

let current = 'en';

/** The language Obsidian is shown in, read once when the plugin loads. */
export function setLanguage(language: string | null | undefined): void {
  current = pickLocale(language);
}

export function t(key: MessageKey, vars?: Record<string, string | number>): string {
  return translate(current, key, vars);
}
