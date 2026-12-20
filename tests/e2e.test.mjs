import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT_DIR = path.resolve(import.meta.dirname, "..");
const OVERRIDE_PATH = path.join(ROOT_DIR, "Leonis.Q.F.js");
const REMOTE_SCRIPT_URL = "https://leonis-q-f.github.io/flclash-rules/Leonis.Q.F.js";

function normalizeNewlines(text) {
  return text.replace(/\r\n/g, "\n").trim();
}

function loadMainFunction(source) {
  const sandbox = {};
  vm.runInNewContext(source, sandbox, { filename: "Leonis.Q.F.js" });
  assert.equal(typeof sandbox.main, "function");
  return sandbox.main;
}

async function fetchWithTimeout(url) {
  return fetch(url, {
    signal: AbortSignal.timeout(15000),
    headers: { "User-Agent": "flclash-rules-e2e" },
  });
}

test("DNS-only override preserves routing and uses encrypted DNS", () => {
  const source = fs.readFileSync(OVERRIDE_PATH, "utf8");
  const main = loadMainFunction(source);
  const input = {
    rules: ["MATCH,🔰 选择节点"],
    "proxy-groups": [{ name: "🔰 选择节点", type: "select", proxies: ["节点A"] }],
    dns: {},
  };
  const output = main(JSON.parse(JSON.stringify(input)));

  assert.deepEqual(output.rules, input.rules);
  assert.deepEqual(output["proxy-groups"], input["proxy-groups"]);
  assert.equal(output.dns.enable, true);
  assert.equal(output.dns["enhanced-mode"], "fake-ip");
  assert.equal(output.dns["respect-rules"], false);
  assert.ok(output.dns.nameserver.every((value) => value.startsWith("https://") && value.includes("#🔰 选择节点")));
  assert.ok(output.dns["direct-nameserver"].every((value) => value.startsWith("https://") && value.includes("#🔰 选择节点")));
  assert.ok(output.dns["proxy-server-nameserver"].every((value) => value.startsWith("https://")));
  assert.equal(Object.keys(output.dns["nameserver-policy"]).length, 0);
});

test("remote Leonis.Q.F.js override script matches local repository file", async () => {
  const response = await fetchWithTimeout(REMOTE_SCRIPT_URL);
  assert.equal(response.status, 200, `script returned HTTP ${response.status}: ${REMOTE_SCRIPT_URL}`);
  const remoteText = await response.text();
  const localText = fs.readFileSync(OVERRIDE_PATH, "utf8");
  assert.equal(normalizeNewlines(remoteText), normalizeNewlines(localText), "remote script content is stale");
});
