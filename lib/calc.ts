/**
 * Calculator engine — pure functions, no UI, no eval().
 *
 * Expressions use ASCII operators internally: + - * / ( ) % and decimals.
 * `%` is a postfix "divide by 100" (so 50% = 0.5 and 200*15% = 30), the
 * way a maths student reads it. Normal precedence applies (2+3*4 = 14).
 */

type Token = { t: 'num'; v: number } | { t: 'op'; v: '+' | '-' | '*' | '/' } | { t: 'lp' } | { t: 'rp' } | { t: 'pct' };

function tokenize(input: string): Token[] | null {
  const tokens: Token[] = [];
  let i = 0;
  while (i < input.length) {
    const c = input[i];
    if (c >= '0' && c <= '9' || c === '.') {
      let j = i;
      while (j < input.length && ((input[j] >= '0' && input[j] <= '9') || input[j] === '.')) j++;
      const text = input.slice(i, j);
      if ((text.match(/\./g) ?? []).length > 1 || text === '.') return null;
      tokens.push({ t: 'num', v: Number(text) });
      i = j;
    } else if (c === '+' || c === '-' || c === '*' || c === '/') {
      tokens.push({ t: 'op', v: c });
      i++;
    } else if (c === '(') {
      tokens.push({ t: 'lp' });
      i++;
    } else if (c === ')') {
      tokens.push({ t: 'rp' });
      i++;
    } else if (c === '%') {
      tokens.push({ t: 'pct' });
      i++;
    } else {
      return null;
    }
  }
  return tokens;
}

/** Evaluates an expression. Returns null when it is incomplete, invalid, or divides by zero. */
export function evaluate(input: string): number | null {
  const tokens = tokenize(input);
  if (!tokens || tokens.length === 0) return null;
  let pos = 0;
  let failed = false;

  const peek = () => tokens[pos];
  const fail = (): number => {
    failed = true;
    return NaN;
  };

  // expr := term (('+'|'-') term)*
  function parseExpr(): number {
    let value = parseTerm();
    while (!failed) {
      const tk = peek();
      if (tk && tk.t === 'op' && (tk.v === '+' || tk.v === '-')) {
        pos++;
        const rhs = parseTerm();
        value = tk.v === '+' ? value + rhs : value - rhs;
      } else break;
    }
    return value;
  }

  // term := unary (('*'|'/') unary | implicit multiplication "2(3)")*
  function parseTerm(): number {
    let value = parseUnary();
    while (!failed) {
      const tk = peek();
      if (tk && tk.t === 'op' && (tk.v === '*' || tk.v === '/')) {
        pos++;
        const rhs = parseUnary();
        if (tk.v === '/' && rhs === 0) return fail();
        value = tk.v === '*' ? value * rhs : value / rhs;
      } else if (tk && tk.t === 'lp') {
        value = value * parseUnary();
      } else break;
    }
    return value;
  }

  // unary := ('-'|'+') unary | postfix
  function parseUnary(): number {
    const tk = peek();
    if (tk && tk.t === 'op' && (tk.v === '-' || tk.v === '+')) {
      pos++;
      const v = parseUnary();
      return tk.v === '-' ? -v : v;
    }
    return parsePostfix();
  }

  // postfix := primary '%'*
  function parsePostfix(): number {
    let value = parsePrimary();
    while (!failed && peek()?.t === 'pct') {
      pos++;
      value = value / 100;
    }
    return value;
  }

  // primary := number | '(' expr ')'
  function parsePrimary(): number {
    const tk = peek();
    if (!tk) return fail();
    if (tk.t === 'num') {
      pos++;
      return tk.v;
    }
    if (tk.t === 'lp') {
      pos++;
      const v = parseExpr();
      if (failed) return NaN;
      if (peek()?.t !== 'rp') return fail();
      pos++;
      return v;
    }
    return fail();
  }

  const result = parseExpr();
  if (failed || pos !== tokens.length || !Number.isFinite(result)) return null;
  return result;
}

/** Shows a result without floating-point noise (0.1+0.2 → 0.3) and without absurd exponents. */
export function formatResult(value: number): string {
  if (!Number.isFinite(value)) return 'Error';
  const rounded = Number(value.toPrecision(12));
  const abs = Math.abs(rounded);
  // Whole numbers up to 15 digits are shown in full; only truly huge or tiny
  // values switch to scientific notation (keeping 10 significant digits).
  if (abs !== 0 && (abs >= 1e15 || abs < 1e-7)) {
    return rounded.toExponential(9).replace(/\.?0+e/, 'e');
  }
  return String(rounded);
}

/** Display form of an internal expression: * → ×, / → ÷, - → −. */
export function prettyExpression(expr: string): string {
  return expr.replace(/\*/g, '×').replace(/\//g, '÷').replace(/-/g, '−');
}

export type CalcState = { expr: string; result: string | null };
export type CalcKey = string; // '0'-'9' | '.' | '+' | '-' | '*' | '/' | '(' | ')' | '%' | 'C' | 'DEL' | '='

const isDigit = (c: string | undefined) => !!c && c >= '0' && c <= '9';
const isOp = (c: string | undefined) => c === '+' || c === '-' || c === '*' || c === '/';
const closesValue = (c: string | undefined) => isDigit(c) || c === ')' || c === '%';

/** Applies one key press and returns the new state. Keeps the expression well-formed as it is typed. */
export function pressKey(state: CalcState, key: CalcKey): CalcState {
  let { expr } = state;
  const finished = state.result !== null; // last action was "="

  if (key === 'C') return { expr: '', result: null };

  if (key === 'DEL') {
    return { expr: expr.slice(0, -1), result: null };
  }

  if (key === '=') {
    if (expr === '') return state;
    // Close any brackets the student left open.
    const open = (expr.match(/\(/g) ?? []).length - (expr.match(/\)/g) ?? []).length;
    const full = expr + ')'.repeat(Math.max(0, open));
    const value = evaluate(full);
    return { expr: full, result: value === null ? 'Error' : formatResult(value) };
  }

  // After "=", typing a number starts afresh; an operator continues from the answer.
  if (finished) {
    const answer = state.result!;
    if (answer === 'Error') {
      expr = '';
    } else if (isOp(key) || key === '%') {
      expr = answer;
    } else {
      expr = '';
    }
  }
  const last = expr[expr.length - 1];

  if (isDigit(key)) {
    const run = expr.match(/\d*\.?\d*$/)?.[0] ?? '';
    if (run === '0') return { expr: expr.slice(0, -1) + key, result: null }; // no leading zeros
    return { expr: (closesValue(last) && !isDigit(last) ? expr + '*' : expr) + key, result: null };
  }

  if (key === '.') {
    const run = expr.match(/\d*\.?\d*$/)?.[0] ?? '';
    if (run.includes('.')) return { expr, result: null };
    if (run === '') return { expr: (closesValue(last) ? expr + '*' : expr) + '0.', result: null };
    return { expr: expr + '.', result: null };
  }

  if (isOp(key)) {
    if (expr === '' || last === '(') return key === '-' ? { expr: expr + '-', result: null } : { expr, result: null };
    if (isOp(last)) {
      // Replace the previous operator (but keep "5*-3" style negatives out: simple is better).
      const base = expr.slice(0, -1);
      return base === '' || base.endsWith('(') ? { expr, result: null } : { expr: base + key, result: null };
    }
    if (last === '.') return { expr, result: null };
    return { expr: expr + key, result: null };
  }

  if (key === '(') {
    return { expr: (closesValue(last) ? expr + '*' : expr) + '(', result: null };
  }

  if (key === ')') {
    const open = (expr.match(/\(/g) ?? []).length - (expr.match(/\)/g) ?? []).length;
    if (open > 0 && closesValue(last)) return { expr: expr + ')', result: null };
    return { expr, result: null };
  }

  if (key === '%') {
    if (closesValue(last)) return { expr: expr + '%', result: null };
    return { expr, result: null };
  }

  return state;
}
