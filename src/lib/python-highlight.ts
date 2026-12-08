const PY_KEYWORDS = new Set(
  "False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield".split(
    " ",
  ),
);
const PY_BUILTINS = new Set(
  "print len range int str float list dict set tuple sum min max abs sorted enumerate zip input round type bool isinstance property classmethod staticmethod super ValueError TypeError KeyError Exception append join split strip lower upper".split(
    " ",
  ),
);

const TOKEN_RE =
  /(#[^\n]*)|((?:[rRbBuUfF]{0,2})(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'))|\b(?:False|None|True|and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield)\b|\b(?:print|len|range|int|str|float|list|dict|set|tuple|sum|min|max|abs|sorted|enumerate|zip|input|round|type|bool|isinstance|property|classmethod|staticmethod|super|ValueError|TypeError|KeyError|Exception|append|join|split|strip|lower|upper)\b|\b\d+(?:\.\d+)?\b|\b[A-Za-z_]\w*(?=\s*\()/g;

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Small Python tokenizer — enough colour without pulling in a highlighter lib. */
export function highlightPython(source: string) {
  let html = "";
  let last = 0;
  for (const match of source.matchAll(TOKEN_RE)) {
    const index = match.index ?? 0;
    if (index > last) html += escapeHtml(source.slice(last, index));

    const text = match[0];
    let cls = "tok-func";
    if (text.startsWith("#")) cls = "tok-comment";
    else if (/^[rRbBuUfF]{0,2}["']/.test(text)) cls = "tok-string";
    else if (PY_KEYWORDS.has(text)) cls = "tok-keyword";
    else if (PY_BUILTINS.has(text)) cls = "tok-builtin";
    else if (/^\d/.test(text)) cls = "tok-number";

    html += `<span class="${cls}">${escapeHtml(text)}</span>`;
    last = index + text.length;
  }
  if (last < source.length) html += escapeHtml(source.slice(last));
  return html || " ";
}

