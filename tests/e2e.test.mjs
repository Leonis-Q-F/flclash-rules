import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT_DIR = path.resolve(import.meta.dirname, "..");
const OVERRIDE_PATH = path.join(ROOT_DIR, "Leonis.Q.F.js");
const RULES_DIR = path.join(ROOT_DIR, "rules");
const REMOTE_SCRIPT_URL = process.env.FLCLASH_SCRIPT_URL || "https://leonis-q-f.github.io/flclash-rules/Leonis.Q.F.js";

const LOCAL_CUSTOM_RULE_FILES = {
  "custom-direct": "direct.txt",
  "custom-ai": "ai.txt",
  "custom-proxy": "proxy.txt",
  "custom-reject": "reject.txt",
};

function normalizeNewlines(text) {
  return text.replace(/\r\n/g, "\n").trim();
}

function generateConfig() {
  const source = fs.readFileSync(OVERRIDE_PATH, "utf8");
  const sandbox = {};
  vm.runInNewContext(source, sandbox, { filename: "Leonis.Q.F.js" });
  return sandbox.main({
    proxies: [
      { name: "香港 01" },
      { name: "台湾 01" },
      { name: "日本 01" },
      { name: "新加坡 01" },
      { name: "美国 01" },
      { name: "德国 01" },
      { name: "美国 落地 01", "dialer-proxy": "前置代理" },
    ],
  });
}

async function fetchWithTimeout(url, method) {
  const response = await fetch(url, {
    method,
    signal: AbortSignal.timeout(15000),
    headers: { "User-Agent": "flclash-rules-e2e" },
  });
  return response;
}

test("all remote rule-provider URLs are reachable and return non-empty payloads", async () => {
  const config = generateConfig();
  const entries = Object.entries(config["rule-providers"]);

  await Promise.all(
    entries.map(async ([name, provider]) => {
      const response = await fetchWithTimeout(provider.url, "GET");
      assert.equal(response.status, 200, `${name} returned HTTP ${response.status}: ${provider.url}`);

      const buffer = await response.arrayBuffer();
      assert.ok(buffer.byteLength > 0, `${name} returned empty body: ${provider.url}`);

      if (provider.format === "yaml") {
        const text = new TextDecoder().decode(buffer);
        assert.ok(text.includes("payload:"), `${name} yaml missing payload field`);
      }

      if (provider.format === "text") {
        const text = new TextDecoder().decode(buffer);
        const activeLines = text
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter((line) => line.length > 0 && !line.startsWith("#"));
        assert.ok(activeLines.length > 0, `${name} text ruleset has no active rules`);

        if (name in LOCAL_CUSTOM_RULE_FILES) {
          const localText = fs.readFileSync(path.join(RULES_DIR, LOCAL_CUSTOM_RULE_FILES[name]), "utf8");
          assert.equal(normalizeNewlines(text), normalizeNewlines(localText), `${name} CDN content is stale`);
        }
      }
    })
  );
});

test("all proxy-group icon URLs are reachable valid PNGs", async () => {
  const config = generateConfig();
  const uniqueIcons = Array.from(new Set(config["proxy-groups"].map((group) => group.icon)));

  await Promise.all(
    uniqueIcons.map(async (iconUrl) => {
      const response = await fetchWithTimeout(iconUrl, "GET");
      assert.equal(response.status, 200, `icon returned HTTP ${response.status}: ${iconUrl}`);
      const contentType = response.headers.get("content-type") || "";
      assert.ok(contentType.includes("image/png"), `unexpected content-type for ${iconUrl}: ${contentType}`);
      const bytes = new Uint8Array(await response.arrayBuffer());
      assert.ok(bytes.length > 8, `empty icon body: ${iconUrl}`);
      assert.equal(bytes[0], 0x89, `invalid PNG magic[0]: ${iconUrl}`);
      assert.equal(bytes[1], 0x50, `invalid PNG magic[1]: ${iconUrl}`);
      assert.equal(bytes[2], 0x4e, `invalid PNG magic[2]: ${iconUrl}`);
      assert.equal(bytes[3], 0x47, `invalid PNG magic[3]: ${iconUrl}`);
    })
  );
});

test("remote Leonis.Q.F.js override script matches local repository file", async () => {
  const response = await fetchWithTimeout(REMOTE_SCRIPT_URL, "GET");
  assert.equal(response.status, 200, `script returned HTTP ${response.status}: ${REMOTE_SCRIPT_URL}`);
  const remoteText = await response.text();
  const localText = fs.readFileSync(OVERRIDE_PATH, "utf8");
  assert.equal(normalizeNewlines(remoteText), normalizeNewlines(localText), "remote Leonis.Q.F.js CDN content is stale");
});
