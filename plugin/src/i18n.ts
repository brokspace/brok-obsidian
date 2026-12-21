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
  'error.workspace': 'The Brokspace workspace folder does not exist: {path}',
  'error.notFound': 'Cannot run brok ("{path}"). Install brok, or set its full path in the Brokspace settings.',
  'error.timeout': 'brok did not answer within {secs} seconds.',
  'error.tooLarge': 'brok answered with more data than the plugin accepts.',
  'error.invalid': 'brok did not answer with the expected JSON. Is it up to date?',
  'error.failed': 'brok failed: {detail}',
  'error.noVault': 'This vault is not on a local folder, so Brokspace cannot open results here.',
  'settings.privacy':
    'Searches run the brok program on this computer. The plugin makes no network request and sends nothing anywhere else.',
  'settings.privacy.name': 'Privacy',
  'settings.brokPath.name': 'brok program',
  'settings.brokPath.desc':
    'The command name ("brok") or the full path of the executable. Use the full path if Obsidian does not find brok.',
  'settings.workspace.name': 'Brokspace workspace',
  'settings.workspace.desc':
    'The folder where `brok init` was run (it has .brokspace or brok.yml). Leave empty to use the vault folder.',
  'settings.limit.name': 'Results',
  'settings.limit.desc': 'How many results to ask for (1 to 50).',
  'settings.timeout.name': 'Time limit (seconds)',
  'settings.timeout.desc': 'How long to wait for brok (5 to 300).',
  'settings.check.name': 'Check the setup',
  'settings.check.desc': 'Runs brok in the workspace and reports what it found.',
  'settings.check.button': 'Check',
  'settings.check.ok': 'brok {version} is ready in {path}.',
  'settings.check.notWorkspace': 'brok runs, but {path} is not a Brokspace workspace. Run `brok init` there.',
  'problem.brokPathEmpty': 'Enter the brok command or its full path.',
  'problem.brokPathChars': 'The path has characters that cannot be part of a file name.',
  'problem.brokPathRelative': 'A path with folders must be absolute (a relative one would run a file from the workspace).',
  'problem.workspaceRelative': 'The workspace must be an absolute path (or start with ~).',
  'problem.workspaceChars': 'The path has characters that cannot be part of a folder name.',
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
  'error.workspace': 'A pasta do workspace do Brokspace não existe: {path}',
  'error.notFound':
    'Não consegui executar o brok ("{path}"). Instale o brok ou informe o caminho completo nas configurações do Brokspace.',
  'error.timeout': 'O brok não respondeu em {secs} segundos.',
  'error.tooLarge': 'O brok respondeu com mais dados do que o plugin aceita.',
  'error.invalid': 'O brok não respondeu com o JSON esperado. Ele está atualizado?',
  'error.failed': 'O brok falhou: {detail}',
  'error.noVault': 'Este cofre não está em uma pasta local, então o Brokspace não consegue abrir resultados aqui.',
  'settings.privacy':
    'As buscas executam o programa brok neste computador. O plugin não faz nenhuma requisição de rede e não envia nada para outro lugar.',
  'settings.privacy.name': 'Privacidade',
  'settings.brokPath.name': 'Programa brok',
  'settings.brokPath.desc':
    'O nome do comando ("brok") ou o caminho completo do executável. Use o caminho completo se o Obsidian não encontrar o brok.',
  'settings.workspace.name': 'Workspace do Brokspace',
  'settings.workspace.desc':
    'A pasta onde `brok init` foi executado (tem .brokspace ou brok.yml). Deixe vazio para usar a pasta do cofre.',
  'settings.limit.name': 'Resultados',
  'settings.limit.desc': 'Quantos resultados pedir (1 a 50).',
  'settings.timeout.name': 'Tempo limite (segundos)',
  'settings.timeout.desc': 'Quanto esperar pelo brok (5 a 300).',
  'settings.check.name': 'Verificar a configuração',
  'settings.check.desc': 'Executa o brok no workspace e informa o que encontrou.',
  'settings.check.button': 'Verificar',
  'settings.check.ok': 'brok {version} pronto em {path}.',
  'settings.check.notWorkspace': 'O brok funciona, mas {path} não é um workspace do Brokspace. Execute `brok init` lá.',
  'problem.brokPathEmpty': 'Informe o comando brok ou o caminho completo.',
  'problem.brokPathChars': 'O caminho tem caracteres que não podem fazer parte de um nome de arquivo.',
  'problem.brokPathRelative':
    'Um caminho com pastas deve ser absoluto (um relativo executaria um arquivo do workspace).',
  'problem.workspaceRelative': 'O workspace deve ser um caminho absoluto (ou começar com ~).',
  'problem.workspaceChars': 'O caminho tem caracteres que não podem fazer parte de um nome de pasta.',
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
