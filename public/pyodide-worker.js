/* SyntaxLab Pyodide worker. Runs entirely in the student's browser. */
/* global importScripts, loadPyodide */

const PYODIDE_VERSION = "0.26.4";

/*
  Several hosts serve the same Pyodide build. Some school networks and regions
  block one CDN but not another, so try each in order instead of failing the
  whole lab on the first request.
*/
const PYODIDE_SOURCES = [
  `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`,
  `https://unpkg.com/pyodide@${PYODIDE_VERSION}/`,
  `https://cdn.jsdelivr.net/npm/pyodide@${PYODIDE_VERSION}/`,
];

let pyodidePromise = null;

async function bootPyodide() {
  const failures = [];

  for (const indexURL of PYODIDE_SOURCES) {
    try {
      if (typeof loadPyodide !== "function") {
        importScripts(`${indexURL}pyodide.js`);
      }
      const pyodide = await loadPyodide({ indexURL });
      return pyodide;
    } catch (error) {
      const message = error && error.message ? error.message : String(error);
      failures.push(`${indexURL} — ${message}`);
    }
  }

  throw new Error(`Could not load the Python runtime from any host.\n${failures.join("\n")}`);
}

function loadPyodideOnce() {
  if (!pyodidePromise) {
    pyodidePromise = bootPyodide().catch((error) => {
      // Allow a retry (new run or explicit retry) to boot from scratch.
      pyodidePromise = null;
      throw error;
    });
  }
  return pyodidePromise;
}

const HARNESS = String.raw`
import json, io, contextlib, traceback

result = {"ok": True, "stdout": "", "error": None, "tests": []}
buf = io.StringIO()
scope = {}
try:
    with contextlib.redirect_stdout(buf):
        exec(__user_code__, scope)
except Exception:
    result["ok"] = False
    result["error"] = traceback.format_exc(limit=3)

try:
    tests = json.loads(__tests_json__)
except Exception:
    tests = []

fn_name = __fn_name__
fn = scope.get(fn_name) if fn_name else None

for test in tests:
    entry = {"passed": False, "got": None, "expected": test.get("expected"), "error": None}
    if not fn_name:
        got = buf.getvalue()
        entry["got"] = got
        entry["passed"] = result["ok"] and got == test.get("expected")
    elif fn is None:
        entry["error"] = "function %s was not defined" % fn_name
    elif not callable(fn):
        entry["error"] = "%s is not callable" % fn_name
    else:
        try:
            with contextlib.redirect_stdout(buf):
                got = fn(*test.get("args", []))
            entry["got"] = got
            entry["passed"] = got == test.get("expected")
        except Exception:
            entry["error"] = traceback.format_exc(limit=2)
    result["tests"].append(entry)

result["stdout"] = buf.getvalue()
json.dumps(result, default=str)
`;

const GRADE_HARNESS = String.raw`
import json, io, contextlib, traceback

result = {"passed": True, "stdout": "", "error": None}
buf = io.StringIO()
ns = {"__name__": "__solution__"}
try:
    with contextlib.redirect_stdout(buf):
        exec(compile(__user_code__, "<solution>", "exec"), ns)
        exec(compile(__test_code__, "<tests>", "exec"), ns)
except Exception:
    result["passed"] = False
    result["error"] = traceback.format_exc(limit=3)

result["stdout"] = buf.getvalue()
json.dumps(result, default=str)
`;

self.onmessage = async (event) => {
  const { id, type, code, testCode, tests, functionName } = event.data || {};

  if (type === "init") {
    try {
      await loadPyodideOnce();
      self.postMessage({ id, type: "ready" });
    } catch (error) {
      self.postMessage({ id, type: "load-error", error: String(error) });
    }
    return;
  }

  if (type === "grade") {
    try {
      const pyodide = await loadPyodideOnce();
      pyodide.globals.set("__user_code__", code || "");
      pyodide.globals.set("__test_code__", testCode || "");
      const raw = await pyodide.runPythonAsync(GRADE_HARNESS);
      self.postMessage({ id, type: "result", result: JSON.parse(raw) });
    } catch (error) {
      self.postMessage({
        id,
        type: "result",
        result: { passed: false, stdout: "", error: String(error) },
      });
    }
    return;
  }

  if (type !== "run") return;

  try {
    const pyodide = await loadPyodideOnce();
    pyodide.globals.set("__user_code__", code || "");
    pyodide.globals.set("__tests_json__", JSON.stringify(tests || []));
    pyodide.globals.set("__fn_name__", functionName || "");
    const raw = await pyodide.runPythonAsync(HARNESS);
    self.postMessage({ id, type: "result", result: JSON.parse(raw) });
  } catch (error) {
    self.postMessage({
      id,
      type: "result",
      result: { ok: false, stdout: "", error: String(error), tests: [] },
    });
  }
};
