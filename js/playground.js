(() => {
  "use strict";

  const editor = document.getElementById("playground-code");
  const runButton = document.getElementById("playground-run");
  const output = document.getElementById("playground-output");
  if (!editor || !runButton || !output) return;

  let activeWorker = null;
  let activeWorkerUrl = null;
  let timeoutId = null;
  let runId = 0;
  let hasOutput = false;

  const appendOutput = (text) => {
    if (!hasOutput) {
      output.textContent = "";
      hasOutput = true;
    }
    output.textContent += (output.textContent ? "\n" : "") + text;
  };

  const stopWorker = () => {
    if (timeoutId !== null) {
      window.clearTimeout(timeoutId);
      timeoutId = null;
    }
    if (activeWorker) {
      activeWorker.terminate();
      activeWorker = null;
    }
    if (activeWorkerUrl) {
      URL.revokeObjectURL(activeWorkerUrl);
      activeWorkerUrl = null;
    }
    runButton.disabled = false;
    runButton.textContent = "RUN";
  };

  const workerSource = `
    "use strict";

    const blockedNetwork = () => {
      throw new Error("Network access is disabled in this playground.");
    };

    for (const key of [
      "fetch", "XMLHttpRequest", "WebSocket", "EventSource",
      "Worker", "SharedWorker", "importScripts", "indexedDB", "caches"
    ]) {
      try {
        Object.defineProperty(self, key, {
          value: undefined,
          writable: false,
          configurable: false
        });
      } catch (_) {
        try { self[key] = undefined; } catch (_) {}
      }
    }

    const stringify = (value) => {
      if (typeof value === "string") return value;
      if (value instanceof Error) return value.name + ": " + value.message;
      try {
        const result = JSON.stringify(value, null, 2);
        return result === undefined ? String(value) : result;
      } catch (_) {
        return String(value);
      }
    };

    self.addEventListener("message", async (event) => {
      const message = event.data || {};
      if (message.type !== "run") return;

      const send = (type, payload = {}) => {
        self.postMessage({ type, runId: message.runId, ...payload });
      };

      const log = (level, values) => {
        send("log", { level, text: values.map(stringify).join(" ") });
      };

      const sandboxConsole = {
        log: (...values) => log("log", values),
        info: (...values) => log("info", values),
        debug: (...values) => log("debug", values),
        warn: (...values) => log("warn", values),
        error: (...values) => log("error", values),
        table: (value) => log("table", [value]),
        clear: () => send("clear"),
        assert: (condition, ...values) => {
          if (!condition) log("assert", values.length ? values : ["Assertion failed"]);
        }
      };

      try {
        const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
        const execute = new AsyncFunction(
          "console", "fetch", "XMLHttpRequest", "WebSocket", "EventSource",
          "Worker", "SharedWorker", "importScripts", "indexedDB", "caches",
          '"use strict";\\n' + String(message.code || "")
        );

        const result = await execute(
          sandboxConsole,
          blockedNetwork, undefined, undefined, undefined,
          undefined, undefined, undefined, undefined, undefined
        );

        if (result !== undefined) {
          send("log", { level: "return", text: stringify(result) });
        }
        send("done");
      } catch (error) {
        send("error", {
          text: error && error.name
            ? error.name + ": " + error.message
            : String(error)
        });
        send("done");
      }
    });
  `;

  const run = () => {
    stopWorker();
    runId += 1;
    const currentRun = runId;
    hasOutput = false;
    output.textContent = "Running…";
    runButton.disabled = true;
    runButton.textContent = "RUNNING";

    if (typeof Worker === "undefined" || typeof Blob === "undefined") {
      appendOutput("This browser does not support the JavaScript playground.");
      stopWorker();
      return;
    }

    try {
      const blob = new Blob([workerSource], { type: "text/javascript" });
      activeWorkerUrl = URL.createObjectURL(blob);
      activeWorker = new Worker(activeWorkerUrl);

      activeWorker.addEventListener("message", (event) => {
        const message = event.data || {};
        if (message.runId !== currentRun) return;

        if (message.type === "clear") {
          output.textContent = "";
          hasOutput = true;
          return;
        }
        if (message.type === "log") {
          appendOutput("[" + String(message.level || "log").toUpperCase() + "] " + message.text);
          return;
        }
        if (message.type === "error") {
          appendOutput("[ERROR] " + message.text);
          return;
        }
        if (message.type === "done") {
          if (!hasOutput) appendOutput("Execution completed. Nothing was logged.");
          stopWorker();
        }
      });

      activeWorker.addEventListener("error", (event) => {
        event.preventDefault();
        appendOutput("[ERROR] " + (event.message || "The worker could not run this code."));
        stopWorker();
      });

      activeWorker.postMessage({
        type: "run",
        runId: currentRun,
        code: editor.value
      });

      timeoutId = window.setTimeout(() => {
        if (currentRun !== runId) return;
        appendOutput("[STOPPED] Execution exceeded 5 seconds and was stopped.");
        stopWorker();
      }, 5000);
    } catch (error) {
      appendOutput("[ERROR] " + (error && error.message ? error.message : String(error)));
      stopWorker();
    }
  };

  runButton.addEventListener("click", run);
  editor.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      run();
    }
  });
  window.addEventListener("pagehide", stopWorker);
})();