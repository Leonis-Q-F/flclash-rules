import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT_DIR = path.resolve(import.meta.dirname, "..");
const OVERRIDE_PATH = path.join(ROOT_DIR, "Leonis.Q.F.js");
const RULES_DIR = path.join(ROOT_DIR, "rules");
const ALLOWED_CLASSICAL_TYPES = new Set([
  "DOMAIN", "DOMAIN-SUFFIX", "DOMAIN-KEYWORD", "DOMAIN-REGEX", "IP-CIDR", "IP-CIDR6",
  "IP-ASN", "SRC-IP-CIDR", "DST-PORT", "SRC-PORT", "PROCESS-NAME", "PROCESS-PATH",
]);
const IP_BASED_TYPES = new Set(["IP-CIDR", "IP-CIDR6", "IP-ASN"]);

function loadMainFunction() {
  const source = fs.readFileSync(OVERRIDE_PATH, "utf8");
  const sandbox = {};
  vm.runInNewContext(source, sandbox, { filename: "Leonis.Q.F.js" });
  assert.equal(typeof sandbox.main, "function");
  return (input) => JSON.parse(JSON.stringify(sandbox.main(input)));
}

function parseRuleLines(filePath) {
  return fs.readFileSync(filePath, "utf8")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("#"));
}

test("rules/*.txt files are non-empty and follow Mihomo classical syntax", () => {
  for (const fileName of ["direct.txt", "ai.txt", "proxy.txt", "reject.txt"]) {
    const lines = parseRuleLines(path.join(RULES_DIR, fileName));
    assert.ok(lines.length > 0, `rule file must not be empty: ${fileName}`);
    for (const line of lines) {
      const [ruleType, value, option] = line.split(",");
      assert.ok(ALLOWED_CLASSICAL_TYPES.has(ruleType), `unsupported rule type: ${line}`);
      assert.ok(value.length > 0, `empty rule value: ${line}`);
      if (IP_BASED_TYPES.has(ruleType)) {
        assert.equal(option, "no-resolve", `IP rule must include no-resolve: ${line}`);
      }
    }
  }
});

test("DNS-only override uses domestic-first DoH with lazy GeoIP fallback and inherits private entry DNS", () => {
  const main = loadMainFunction();
  const input = {
    mode: "Rule",
    rules: ["DOMAIN-SUFFIX,example.com,DIRECT", "MATCH,🔰 选择节点"],
    "proxy-groups": [
      { name: "广告拦截", type: "select", proxies: ["REJECT", "DIRECT"] },
      { name: "🔰 选择节点", type: "select", proxies: ["♻️ 自动选择", "节点A", "DIRECT"] },
      { name: "♻️ 自动选择", type: "url-test", proxies: ["节点A", "节点B"] },
    ],
    dns: {
      enable: false,
      nameserver: ["114.114.114.114"],
      "fake-ip-filter": ["custom.internal"],
      "nameserver-policy": {
        "+.private-entry.invalid": "tcp://dns.private-entry.invalid:8080",
        "rule-set:upstream-cn": ["223.5.5.5"],
      },
      "proxy-server-nameserver-policy": {
        "+.override-entry.invalid": "223.5.5.5",
      },
      listen: "127.0.0.1:1053",
    },
  };
  const output = main(input);

  assert.deepEqual(output.rules, input.rules);
  assert.deepEqual(output["proxy-groups"], input["proxy-groups"]);
  assert.equal(output.dns.enable, true);
  assert.equal(output.dns.ipv6, true);
  assert.equal(output.dns["use-hosts"], true);
  assert.equal(output.dns["use-system-hosts"], true);
  assert.equal(output.dns["cache-algorithm"], "arc");
  assert.equal(output.dns["enhanced-mode"], "fake-ip");
  assert.equal(output.dns["respect-rules"], false);
  assert.equal(output.dns.listen, "127.0.0.1:1053");

  const domesticDoh = [
    "https://223.5.5.5/dns-query",
    "https://223.6.6.6/dns-query",
    "https://1.12.12.12/dns-query",
  ];
  assert.deepEqual(output.dns.nameserver, domesticDoh);
  assert.deepEqual(output.dns["direct-nameserver"], domesticDoh);
  assert.deepEqual(output.dns["proxy-server-nameserver"], domesticDoh);
  assert.deepEqual(output.dns.fallback, [
    "https://1.1.1.1/dns-query#♻️ 自动选择",
    "https://8.8.8.8/dns-query#♻️ 自动选择",
  ]);
  assert.equal(output.dns["fallback-lazy-query"], true);
  assert.deepEqual(output.dns["fallback-filter"], {
    geoip: true,
    "geoip-code": "CN",
    ipcidr: ["240.0.0.0/4", "0.0.0.0/32"],
  });

  assert.equal(
    output.dns["nameserver-policy"]["+.private-entry.invalid"],
    "tcp://dns.private-entry.invalid:8080"
  );
  assert.deepEqual(output.dns["nameserver-policy"]["rule-set:upstream-cn"], ["223.5.5.5"]);
  assert.equal(
    output.dns["proxy-server-nameserver-policy"]["+.private-entry.invalid"],
    "tcp://dns.private-entry.invalid:8080"
  );
  assert.equal(output.dns["proxy-server-nameserver-policy"]["+.override-entry.invalid"], "223.5.5.5");
  assert.ok(!("rule-set:upstream-cn" in output.dns["proxy-server-nameserver-policy"]));

  assert.ok(output.dns["fake-ip-filter"].includes("custom.internal"));
  assert.ok(output.dns["fake-ip-filter"].includes("*.lan"));
  assert.ok(output.dns["fake-ip-filter"].includes("+.steamcontent.com"));
});

test("DNS-only override skips adblock groups when selecting fallback proxy group", () => {
  const main = loadMainFunction();
  const output = main({
    "proxy-groups": [
      { name: "广告拦截", type: "select", proxies: ["REJECT", "DIRECT"] },
      { name: "全球直连", type: "select", proxies: ["DIRECT"] },
      { name: "海外出口", type: "smart", proxies: ["节点A", "节点B"] },
    ],
    dns: {},
  });

  assert.deepEqual(output.dns.fallback, [
    "https://1.1.1.1/dns-query#海外出口",
    "https://8.8.8.8/dns-query#海外出口",
  ]);
  assert.equal(output.dns["proxy-server-nameserver-policy"], undefined);
});

test("DNS-only override preserves an explicit IPv6 subscription setting", () => {
  const main = loadMainFunction();
  const output = main({ dns: { ipv6: false }, rules: ["MATCH,DIRECT"] });
  assert.equal(output.dns.ipv6, false);
  assert.deepEqual(output.rules, ["MATCH,DIRECT"]);
});

test("DNS-only override works without proxy groups", () => {
  const main = loadMainFunction();
  const output = main({ rules: ["MATCH,DIRECT"], dns: {} });
  assert.deepEqual(output.rules, ["MATCH,DIRECT"]);
  assert.deepEqual(output.dns.nameserver, [
    "https://223.5.5.5/dns-query",
    "https://223.6.6.6/dns-query",
    "https://1.12.12.12/dns-query",
  ]);
  assert.deepEqual(output.dns["direct-nameserver"], output.dns.nameserver);
  assert.deepEqual(output.dns.fallback, [
    "https://1.1.1.1/dns-query",
    "https://8.8.8.8/dns-query",
  ]);
});
