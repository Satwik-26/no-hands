// Runs inside Python. Runs the learner's code, compares it with ours, and records each step for the step-through view.
export const RUNNER = String.raw`
import sys, ast, io, json, random, math, contextlib, re

FILE = '<you>'
MAX_STEPS = 200_000
MAX_SHOWN = 300

class TooLong(BaseException):
    pass

def show(v, limit=90):
    t = type(v)
    if t.__module__ == 'practice' and t.__repr__ is object.__repr__:
        s = t.__name__ + '(' + ', '.join(f'{k}={show(x, 30)}' for k, x in vars(v).items()) + ')'
    else:
        try:
            s = '{' + ', '.join(map(repr, sorted(v))) + '}' if t is set and v else repr(v)
        except Exception:
            s = '<' + t.__name__ + '>'
        s = re.sub(r'<practice\.(\w+) object at 0x[0-9a-f]+>', r'<\1>', s)
    s = re.sub(r'\d+\.\d{8,}(e-?\d+)?', lambda m: f'{float(m[0]):.6g}', s) # 0.30000000000000004 is noise here
    return s if len(s) <= limit else s[:limit - 3] + '...'

def hidden_names(tree):
    # names that only live inside a comprehension aren't variables of the function
    inside, outside = set(), set()
    for x in ast.walk(tree):
        if isinstance(x, ast.comprehension):
            inside |= {y.id for y in ast.walk(x.target) if isinstance(y, ast.Name)}
    marks = {id(y) for x in ast.walk(tree) if isinstance(x, ast.comprehension) for y in ast.walk(x.target)}
    for x in ast.walk(tree):
        if isinstance(x, ast.arg):
            outside.add(x.arg)
        elif isinstance(x, ast.Name) and isinstance(x.ctx, ast.Store) and id(x) not in marks:
            outside.add(x.id)
    return inside - outside

def variables(frame, hide):
    out = {}
    for k, v in frame.f_locals.items():
        if k in hide or k == '_' or k.startswith(('.', '__')) or callable(v) or type(v).__name__ == 'module':
            continue
        if type(v).__module__ == 'practice' and k == 'self':
            for a, b in vars(v).items():
                out['self.' + a] = show(b)
        else:
            out[k] = show(v)
    return out

class Tracer:
    def __init__(self):
        self.n, self.steps, self.keep, self.err, self.depth, self.hide = 0, [], False, None, 0, set()

    def __call__(self, frame, event, arg):
        if frame.f_code.co_filename != FILE:
            return None
        hidden = frame.f_code.co_name.startswith('<')
        if event == 'line':
            self.n += 1
            if self.n > MAX_STEPS:
                raise TooLong()
        if hidden:
            return self
        if event == 'call':
            self.depth += 1
        elif event == 'exception':
            self.err = frame
        elif event == 'line':
            self.err = None
        if self.keep and len(self.steps) < MAX_SHOWN and (event == 'line' or event == 'return'):
            s = {'line': frame.f_lineno, 'fn': frame.f_code.co_name, 'depth': self.depth, 'vars': variables(frame, self.hide)}
            if event == 'return':
                s['error' if self.err is frame else 'back'] = show(arg)
            if not (self.steps and self.steps[-1] == s):
                self.steps.append(s)
        if event == 'return':
            self.depth -= 1
        return self

def explain(e):
    kind = type(e).__name__
    if isinstance(e, TooLong):
        return 'It was still going after 200,000 steps. That usually means a loop that never ends.', None
    if isinstance(e, SyntaxError):
        n, m = e.lineno, e.msg or ''
        if e.filename != FILE:
            return m, None
        if m == "expected ':'":
            return f'Line {n} needs a : at the end.', n
        if m.startswith('expected an indented block'):
            return f'Line {n} should be pushed in by 4 spaces, because the line above it ends in a colon.', n
        if m == 'unexpected indent':
            return f'Line {n} is pushed in too far.', n
        if m.startswith('unindent does not match'):
            return f'Line {n} doesn’t line up with any line above it.', n
        if m.endswith('was never closed'):
            return f'The {m[1]} on line {n} was never closed.', n
        return f'Line {n}: {m}.', n
    n, tb = None, e.__traceback__
    while tb:
        if tb.tb_frame.f_code.co_filename == FILE:
            n = tb.tb_lineno
        tb = tb.tb_next
    at = f'Line {n}' if n else 'The call'
    if isinstance(e, UnboundLocalError) or isinstance(e, NameError):
        if not n:
            return f'There’s nothing called {e.name}. Keep the first line as it was.', n
        name = getattr(e, 'name', None) or (re.findall(r"'(\w+)'", str(e)) or ['a name'])[0]
        m = f'{at} uses {name} before it has a value. Check the spelling.'
    elif isinstance(e, KeyError):
        m = f'{at} looks up {show(e.args[0]) if e.args else "a key"}, which isn’t in the dictionary.'
    elif isinstance(e, IndexError):
        m = f'{at} asks for a position that isn’t there.'
    elif isinstance(e, ZeroDivisionError):
        m = f'{at} divides by zero.'
    elif isinstance(e, RecursionError):
        m = f'{at} calls itself and never stops.'
    else:
        m = f'{at}: {e}.' if str(e) else f'{at} stopped.'
    return f'{m} ({kind})', n

def no_input(*_):
    raise RuntimeError('input() isn’t needed. The values arrive as the names in the brackets')

def call(code, use, keep=False):
    out, tr, r = io.StringIO(), Tracer(), {}
    ns = {'__name__': 'practice', 'input': no_input}
    old = sys.gettrace()
    try:
        prog = compile(code, FILE, 'exec')
        tr.hide = hidden_names(ast.parse(code))
        tree = ast.parse(use)
        last = ast.Expression(tree.body.pop().value)
        with contextlib.redirect_stdout(out):
            sys.settrace(tr)
            try:
                exec(prog, ns)
                tr.keep, tr.depth = keep, 0
                exec(compile(tree, '<call>', 'exec'), ns)
                r['value'] = eval(compile(last, '<call>', 'eval'), ns)
            finally:
                sys.settrace(old)
    except KeyboardInterrupt:
        raise
    except BaseException as e:
        r['error'], r['line'] = explain(e)
    r['out'], r['steps'] = out.getvalue()[:2000], tr.steps
    return r

def same(a, b):
    if isinstance(a, bool) or isinstance(b, bool):
        return a is b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        return math.isclose(a, b, rel_tol=1e-9, abs_tol=1e-9)
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys() == b.keys() and all(same(a[k], b[k]) for k in a)
    if type(a) is not type(b):
        return False
    if isinstance(a, (list, tuple)):
        return len(a) == len(b) and all(map(same, a, b))
    return a == b

KIND = {'list': 'a list', 'tuple': 'a tuple', 'dict': 'a dictionary', 'set': 'a set', 'str': 'text', 'int': 'a number', 'float': 'a number', 'bool': 'True or False', 'NoneType': 'nothing'}
def kind(v):
    return KIND.get(type(v).__name__, type(v).__name__)

def why(got, want, out):
    if got is None and want is not None:
        if out.strip() in (str(want), repr(want)):
            return 'You printed the answer. Use return, so the code that called it gets the value.'
        return 'It gave back None. Python does that when it reaches the end without a return.'
    if kind(got) != kind(want):
        return f'You gave back {kind(got)}. The answer should be {kind(want)}.'
    if isinstance(got, (list, tuple)) and len(got) == len(want) and sorted(map(repr, got)) == sorted(map(repr, want)):
        return 'Right items, wrong order.'
    if isinstance(got, (list, tuple, dict)) and len(got) != len(want):
        return f'You gave back {len(got)} item{"" if len(got) == 1 else "s"}. The answer has {len(want)}.'
    if isinstance(got, float) and isinstance(want, (int, float)) and abs(got - want) < 0.06:
        return 'Very close. Don’t round unless the question says so.' if round(got, 2) == got else 'Very close, but not exact.'
    return 'It runs, but the answer is off.'

def calls(task, seed, n):
    return [eval(task['gen'], {'r': random.Random(seed * 100 + i)}) for i in range(n)]

def check(code, task, seed, hidden=12):
    # the examples you can see, then calls you can't
    if not code.strip():
        return {'ok': False, 'broke': True, 'msg': 'Nothing to run yet.'}
    rows, first, eg = [], None, task['eg']
    for i, use in enumerate(eg + calls(task, seed, hidden)):
        g, w = call(code, use), call(task['answer'], use)
        if 'error' in w:
            raise RuntimeError(f"our answer failed on {use}: {w['error']}")
        ok = 'error' not in g and same(g['value'], w['value'])
        if i < len(eg) or not ok:
            rows.append({'call': use, 'got': 'It stopped' if 'error' in g else show(g['value']), 'want': show(w['value']), 'ok': ok})
        if not ok and first is None:
            first = {'ok': False, 'broke': 'error' in g, 'use': use, 'out': g['out'], 'line': g.get('line'),
                     'msg': g['error'] if 'error' in g else why(g['value'], w['value'], g['out'])}
            if g.get('error', '').startswith('It was still going') or g.get('error') and g.get('line') is None:
                break
        if not ok and i >= len(eg) - 1:
            break
        if first and i >= len(eg) - 1:
            break
    if first and first['use'] not in eg:
        first['msg'] = 'The examples pass, but a new one doesn’t. ' + first['msg']
    return {**(first or {'ok': True, 'use': eg[0]}), 'rows': rows}

def trace(code, use):
    r = call(code, use, True)
    return {'steps': r['steps'], 'error': r.get('error'), 'value': show(r['value']) if 'value' in r else None}

def handle(op, args):
    return json.dumps({'check': check, 'trace': trace}[op](**json.loads(args)))
`;
