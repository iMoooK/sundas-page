// Small dependency-free syntax highlighter shared by Astro rendering and the
// browser. It only adds spans; concatenated textContent always equals the input.
const esc = value => String(value)
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

const span = (type, text) => `<span class="tok tok-${type}">${esc(text)}</span>`;

const sticky = (source, flags = 'y') => new RegExp(source, flags);

const JSON_TOKEN = /("(?:\\.|[^"\\])*")(?=\s*:)|("(?:\\.|[^"\\])*")|(-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)|\b(true|false|null)\b|([{}\[\],:])/g;

export function highlightJson(code) {
  let out = '';
  let last = 0;
  for (const match of code.matchAll(JSON_TOKEN)) {
    const index = match.index ?? 0;
    out += esc(code.slice(last, index));
    if (match[1]) out += span('key', match[1]);
    else if (match[2]) out += span('string', match[2]);
    else if (match[3]) out += span('number', match[3]);
    else if (match[4]) out += span('keyword', match[4]);
    else if (match[5]) out += span('punct', match[5]);
    last = index + match[0].length;
  }
  return out + esc(code.slice(last));
}

const PYTHON = [
  [null, sticky('\\s+')],
  ['comment', sticky('#[^\\n]*')],
  ['string', sticky('"""[\\s\\S]*?"""|\'\'\'[\\s\\S]*?\'\'\'')],
  ['string', sticky('"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\'')],
  ['keyword', sticky('\\b(?:import|from|as|if|else|elif|for|while|in|not|and|or|def|return|class|with|try|except|finally|raise|pass|True|False|None|async|await|lambda|break|continue|is|global|nonlocal|yield)\\b')],
  ['fn', sticky('\\b(?:print|len|open|str|int|float|list|dict|set|tuple|range|enumerate|zip|load|loads|dumps|exit|format)(?=\\s*\\()')],
  ['fn', sticky('\\b[A-Za-z_]\\w*(?=\\s*\\()')],
  ['number', sticky('\\b(?:0x[\\da-fA-F]+|\\d+(?:\\.\\d+)?)\\b')],
  ['punct', sticky('==|!=|<=|>=|\\*\\*|//|->|[+\\-*/%=<>!&|^~:.,;]|[()[\\]{}]')],
  ['plain', sticky('\\b[A-Za-z_]\\w*\\b')],
];

const JAVASCRIPT = [
  [null, sticky('\\s+')],
  ['comment', sticky('//[^\\n]*|/\\*[\\s\\S]*?\\*/')],
  ['string', sticky('`(?:\\\\[\\s\\S]|[^`\\\\])*`')],
  ['string', sticky('"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\'')],
  ['keyword', sticky('\\b(?:import|from|export|default|const|let|var|if|else|for|while|of|in|new|return|class|try|catch|finally|throw|await|async|function|true|false|null|undefined|typeof|instanceof|continue|break|switch|case|do|this)\\b')],
  ['fn', sticky('\\b(?:console|process|JSON|Object|Array|Number|String|Boolean|Math|Date|Promise|URL|Error|setTimeout|fetch|require)\\b(?=\\s*[.(])')],
  ['fn', sticky('\\b[A-Za-z_$][\\w$]*(?=\\s*\\()')],
  ['number', sticky('\\b(?:0x[\\da-fA-F]+|\\d+(?:\\.\\d+)?)\\b')],
  ['punct', sticky('=>|===|!==|==|!=|<=|>=|\\?\\?|\\?\\.|[+\\-*/%=<>!&|^~?:.,;]|[()[\\]{}]')],
  ['plain', sticky('[A-Za-z_$][\\w$]*')],
];

const SHELL = [
  [null, sticky('\\s+')],
  ['string', sticky('"\\$(?:\\([^)]*\\)|[^"\\\\])*"|"(?:\\\\.|[^"\\\\\\n])*"')],
  ['string', sticky("'(?:[^'])*'")],
  ['comment', sticky('#[^\\n]*')],
  ['variable', sticky('\\$\\{[^}]*\\}|\\$[A-Za-z_][A-Za-z0-9_]*')],
  ['keyword', sticky('\\b(?:curl|node|python3|python|sh|npm|npx|git|export|cd|mkdir|set|printf|echo|cat|if|then|fi|exit|for|do|done|return)\\b')],
  ['flag', sticky('--?[A-Za-z][\\w-]*')],
  ['number', sticky('\\b\\d+(?:\\.\\d+)?\\b')],
  ['punct', sticky('[|&;<>(){}[\\]=:,.]')],
  ['plain', sticky('[A-Za-z0-9_./:@%+~-]+')],
];

const HTTP = [
  [null, sticky('\\s+')],
  ['keyword', sticky('\\b(?:GET|POST|PUT|PATCH|DELETE|HTTP/1\\.[01]|HTTP/2)\\b')],
  ['header', sticky('\\b(?:Authorization|Content-Type|Idempotency-Key|Accept|Retry-After)\\b(?=:)')],
  ['string', sticky('"(?:\\\\.|[^"\\\\\\n])*"')],
  ['number', sticky('\\b\\d{3}\\b|\\b\\d+(?:\\.\\d+)?\\b')],
  ['punct', sticky('[:{},\\[\\]]')],
  ['plain', sticky('[A-Za-z_][\\w-]*')],
];

const RULES = { python: PYTHON, javascript: JAVASCRIPT, shell: SHELL, http: HTTP };
const ALIASES = {
  py: 'python', python: 'python', python3: 'python',
  js: 'javascript', javascript: 'javascript', node: 'javascript', mjs: 'javascript',
  sh: 'shell', shell: 'shell', curl: 'shell', bash: 'shell', jsonc: 'json', json: 'json', http: 'http',
};

function scan(code, rules) {
  let out = '';
  let index = 0;
  while (index < code.length) {
    let matched = false;
    for (const [type, regex] of rules) {
      regex.lastIndex = index;
      const match = regex.exec(code);
      if (match && match[0].length) {
        out += type ? span(type, match[0]) : esc(match[0]);
        index += match[0].length;
        matched = true;
        break;
      }
    }
    if (!matched) {
      out += esc(code[index]);
      index++;
    }
  }
  return out;
}

export function highlightLine(line, language = 'json') {
  return highlightCode(line, language);
}

export function normalizeLanguage(language) {
  return ALIASES[String(language || '').toLowerCase()] || 'plain';
}

export function inferLanguage(label = '', code = '') {
  const value = String(label).toLowerCase();
  if (/\.py\b|python|recover\.py/.test(value)) return 'python';
  if (/\.mjs\b|\.js\b|node\.js|recover\.mjs|poll\.mjs/.test(value)) return 'javascript';
  if (/curl|\.sh\b|终端|shell|命令/.test(value)) return 'shell';
  if (/http/.test(value)) return 'http';
  if (/json|参数|响应|完成|记录|示例/.test(value) || /^\s*[{[]/.test(code)) return 'json';
  return 'plain';
}

export function highlightCode(code, language = 'plain') {
  const lang = normalizeLanguage(language);
  if (lang === 'json') return highlightJson(code);
  if (RULES[lang]) return scan(code, RULES[lang]);
  return esc(code);
}
