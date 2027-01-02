import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT_DIR = path.resolve(import.meta.dirname, "..");
const OVERRIDE_PATH = path.join(ROOT_DIR, "Leonis.Q.F.js");
const RULES_DIR = path.join(ROOT_DIR, "rules");
const ICONS_DIR = path.join(ROOT_DIR, "icons");
const SELF_ICONS_PREFIX = "https://leonis-q-f.github.io/flclash-rules/icons/";

const ALLOWED_CLASSICAL_TYPES = new Set([
  "DOMAIN",
  "DOMAIN-SUFFIX",
  "DOMAIN-KEYWORD",
  "DOMAIN-REGEX",
  "IP-CIDR",
  "IP-CIDR6",
  "IP-ASN",
  "SRC-IP-CIDR",
  "DST-PORT",
  "SRC-PORT",
  "PROCESS-NAME",
  "PROCESS-PATH",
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
  const raw = fs.readFileSync(filePath, "utf8");
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("#"));
}

function assertDnsConfig(output, providers) {
  const providerNames = new Set(Object.keys(providers));

  assert.equal(output["unified-delay"], true);
  assert.equal(output["tcp-concurrent"], true);
  assert.equal(output["find-process-mode"], "strict");
  assert.deepEqual(output.profile, { "store-selected": true, "store-fake-ip": true });
  assert.deepEqual(output.hosts, { "node.example.local": "10.0.0.2" });
  assert.equal(output.dns["use-hosts"], true);
  assert.equal(output.dns["use-system-hosts"], true);
  assert.equal(output.dns["cache-algorithm"], "arc");
  assert.equal(output.dns.listen, "0.0.0.0:1053");
  assert.equal(output.dns["respect-rules"], false);
  const domesticDoh = ["https://223.6.6.6/dns-query", "https://1.12.12.12/dns-query"];
  assert.equal(output.dns.ipv6, true);
  assert.deepEqual(output.dns["proxy-server-nameserver"], domesticDoh);
  assert.deepEqual(output.dns["direct-nameserver"], domesticDoh);
  const policy = output.dns["nameserver-policy"];
  const remote = (name) => [`https://1.1.1.1/dns-query#${name}`, `https://8.8.8.8/dns-query#${name}`];
  assert.deepEqual(output.dns.nameserver, remote("主代理"));
  for (const field of ["fallback", "fallback-filter", "fallback-lazy-query"]) {
    assert.ok(!(field in output.dns));
  }
  const cn = "rule-set:apple-cn,microsoft-cn,steam-cn,cn-domain";
  for (const key of [cn, "leonis-q-f.github.io", "fastly.jsdelivr.net", "+.argotunnel.com", "+.cftunnel.com",
    "+.steamcontent.com", "+.cm.steampowered.com", "steamcdn-a.akamaihd.net"]) {
    assert.deepEqual(policy[key], domesticDoh);
  }
  const services = {
    ai: "AI 服务", youtube: "YouTube", "netflix-domain": "Netflix", "telegram-domain": "Telegram",
    "google-domain": "Google", github: "GitHub", onedrive: "主代理",
  };
  const keys = Object.keys(policy);
  for (const [name, group] of Object.entries(services)) {
    const key = `rule-set:${name}`;
    assert.deepEqual(policy[key], remote(group));
    assert.ok(keys.indexOf(key) < keys.indexOf(cn));
    assert.ok(output["proxy-groups"].some((item) => item.name === group));
  }
  assert.ok(!("google-play-cn" in providers));
  assert.ok(!("ai-extra" in providers));
  assert.equal(output.tun["strict-route"], true);
  assert.deepEqual(output.tun["dns-hijack"], ["any:53", "tcp://any:53"]);
  assert.equal(output.tun.enable, undefined);
  assert.equal(output.dns["proxy-server-nameserver-policy"]["+.private-entry.invalid"], "tcp://dns.private-entry.invalid:8080");
  assert.equal(output.dns["proxy-server-nameserver-policy"]["+.override-entry.invalid"], "223.5.5.5");
  assert.ok(!("rule-set:stale-cn" in output.dns["proxy-server-nameserver-policy"]));
  assert.ok(output.dns["fake-ip-filter"].includes("*.custom.internal"));
  assert.ok(!output.dns["fake-ip-filter"].includes("rule-set:stale-provider"));
  assert.ok(output.dns["fake-ip-filter"].includes("localhost.ptlogin2.qq.com"));
  assert.ok(output.dns["fake-ip-filter"].includes("+.steamserver.net"));
  assert.ok(output.dns["fake-ip-filter"].includes("+.cm.steampowered.com"));
  assert.ok(output.dns["fake-ip-filter"].includes("+.steamcontent.com"));
  assert.ok(output.dns["fake-ip-filter"].includes("+.argotunnel.com"));
  assert.ok(output.dns["fake-ip-filter"].includes("+.cftunnel.com"));
  assert.ok(!("+.private-entry.invalid" in policy));
  assert.ok(!("rule-set:stale-cn" in output.dns["nameserver-policy"]));
  assert.deepEqual(output.dns["nameserver-policy"]["rule-set:private-domain"], ["system"]);
  assert.equal(output.sniffer["override-destination"], false);
  assert.equal(output.sniffer.sniff.HTTP["override-destination"], false);
  assert.deepEqual(output.sniffer.sniff.HTTP.ports, [80, 8080, 8880]);
  assert.ok(output.sniffer["skip-dst-address"].includes("192.168.0.0/16"));
  assert.ok(!("ads-all" in providers));

  for (const key of Object.keys(output.dns["nameserver-policy"])) {
    if (!key.startsWith("rule-set:")) {
      continue;
    }
    for (const providerName of key.slice("rule-set:".length).split(",")) {
      assert.ok(providerNames.has(providerName), `DNS policy references missing provider: ${providerName}`);
      assert.equal(providers[providerName].behavior, "domain", `DNS policy requires domain behavior: ${providerName}`);
    }
  }
}

function assertValidSelfHostedIcon(iconUrl, groupName) {
  assert.ok(typeof iconUrl === "string" && iconUrl.startsWith(SELF_ICONS_PREFIX), `invalid icon URL for ${groupName}: ${iconUrl}`);
  const fileName = iconUrl.slice(SELF_ICONS_PREFIX.length);
  const filePath = path.join(ICONS_DIR, fileName);
  assert.ok(fs.existsSync(filePath), `missing icon file for ${groupName}: ${fileName}`);
  const header = fs.readFileSync(filePath).subarray(0, 4);
  assert.equal(header.toString("hex"), "89504e47", `invalid PNG header for ${fileName}`);
}

function assertProxyGroups(groups) {
  const groupNames = new Set(groups.map((group) => group.name));

  assert.ok(!groupNames.has("自动测速"));
  assert.ok(!groupNames.has("故障转移"));
  assert.ok(groupNames.has("QUIC 策略"));
  assert.ok(!groupNames.has("低倍率节点"));
  assert.ok(groupNames.has("落地节点"));
  assert.ok(groupNames.has("前置代理"));
  assert.ok(groupNames.has("Telegram"));
  assert.ok(groupNames.has("GitHub"));

  for (const group of groups) {
    assert.equal(group.type, "select", `unexpected group type for ${group.name}`);
    assertValidSelfHostedIcon(group.icon, group.name);
    assert.ok(Array.isArray(group.proxies) && group.proxies.length > 0, `empty proxies: ${group.name}`);
    assert.ok(!group.proxies.includes("自动测速"), `removed auto group leaked into ${group.name}`);
    assert.ok(!group.proxies.includes("故障转移"), `removed fallback group leaked into ${group.name}`);
    assert.ok(!group.proxies.includes("剩余流量：100GB"), `info node leaked into ${group.name}`);
    assert.ok(!group.proxies.includes("Tailscale 内网"), `tailscale node leaked into ${group.name}`);
    assert.ok(!group.proxies.includes("内部重匹配"), `rematch outbound leaked into ${group.name}`);
  }

  const mainGroup = groups.find((group) => group.name === "主代理");
  const frontGroup = groups.find((group) => group.name === "前置代理");
  const landingGroup = groups.find((group) => group.name === "落地节点");
  const quicGroup = groups.find((group) => group.name === "QUIC 策略");
  const aiGroup = groups.find((group) => group.name === "AI 服务");
  const youtubeGroup = groups.find((group) => group.name === "YouTube");
  const githubGroup = groups.find((group) => group.name === "GitHub");
  const steamGroup = groups.find((group) => group.name === "Steam");

  assert.notEqual(mainGroup.proxies[0], "DIRECT");
  assert.ok(!frontGroup.proxies.includes("🇺🇸 住宅落地 01"));
  assert.deepEqual(landingGroup.proxies, ["🇺🇸 住宅落地 01"]);
  assert.deepEqual(quicGroup.proxies, ["PASS", "REJECT-DROP", "REJECT"]);
  assert.deepEqual(aiGroup.proxies, youtubeGroup.proxies);
  assert.deepEqual(githubGroup.proxies, youtubeGroup.proxies);
  assert.equal(steamGroup.proxies[0], "主代理");
  assert.equal(steamGroup.proxies[1], "DIRECT");
}

function assertRules(rules, groups, providers) {
  const groupNames = new Set(groups.map((group) => group.name));
  const providerNames = new Set(Object.keys(providers));
  const builtInTargets = new Set(["DIRECT", "REJECT", "REJECT-DROP", "PASS"]);

  for (const rule of rules) {
    const parts = rule.split(",");
    if (parts[0] === "RULE-SET") {
      assert.ok(providerNames.has(parts[1]), `unregistered rule-set: ${parts[1]}`);
      assert.ok(groupNames.has(parts[2]) || builtInTargets.has(parts[2]), `unknown target: ${parts[2]}`);
    }
  }

  const indexOfRule = (name) => rules.findIndex((rule) => rule.startsWith(`RULE-SET,${name},`));
  const customQuic = rules.findIndex((rule) => rule.endsWith(",QUIC 策略") && rule.includes("custom-ai"));
  const quicIdx = rules.findIndex((rule) => rule.endsWith(",QUIC 策略") && rule.includes("google-domain"));
  assert.ok(indexOfRule("custom-direct") < customQuic && customQuic < indexOfRule("custom-ai"));
  assert.ok(rules[customQuic].includes("custom-proxy"));
  assert.ok(rules.includes("RULE-SET,cn-ip,DIRECT,no-resolve"));
  assert.ok(rules.includes("DOMAIN-SUFFIX,steamcontent.com,DIRECT"));
  assert.ok(rules.indexOf("DOMAIN-SUFFIX,steamcontent.com,DIRECT") < quicIdx);
  const steamUserContentIdx = rules.indexOf("DOMAIN-SUFFIX,steamusercontent.com,Steam");

  assert.ok(quicIdx >= 0, "missing QUIC policy rule");
  assert.equal(indexOfRule("google-play-cn"), -1, "google-play-cn must be removed");
  assert.ok(indexOfRule("custom-direct") < indexOfRule("ads-awavenue"));
  assert.ok(indexOfRule("ads-awavenue") < quicIdx);
  assert.ok(steamUserContentIdx >= 0 && steamUserContentIdx < indexOfRule("steam-cn"));
  assert.ok(quicIdx < indexOfRule("ai"), "QUIC rule must precede overseas services");
  assert.equal(indexOfRule("ai-extra"), -1);
  assert.ok(indexOfRule("ai") < indexOfRule("google-domain"));
  assert.ok(indexOfRule("ai") < indexOfRule("github"));
  assert.ok(indexOfRule("github") < indexOfRule("microsoft"));
  assert.ok(indexOfRule("onedrive") < indexOfRule("microsoft"));
  assert.ok(indexOfRule("ai") < indexOfRule("microsoft"));
  assert.ok(indexOfRule("youtube") < indexOfRule("google-domain"));
  assert.ok(indexOfRule("google-domain") < indexOfRule("cn-domain"), "google-domain must precede cn-domain");
  assert.ok(indexOfRule("onedrive") < indexOfRule("apple-cn"), "overseas services must precede domestic CN rules");
  assert.ok(indexOfRule("cn-domain") < indexOfRule("apple"), "domestic CN rules must precede generic apple/microsoft/steam");
  assert.ok(indexOfRule("telegram-domain") >= 0 && indexOfRule("telegram-domain") < indexOfRule("cn-ip"));
  assert.ok(rules.includes("RULE-SET,telegram-ip,Telegram,no-resolve"));
  assert.ok(indexOfRule("steam") < indexOfRule("cn-ip"));
  assert.equal(rules[rules.length - 1], "MATCH,主代理");
}

test("rules/*.txt files are non-empty and follow Mihomo classical syntax", () => {
  const expectedFiles = ["direct.txt", "ai.txt", "proxy.txt", "reject.txt"];

  for (const fileName of expectedFiles) {
    const filePath = path.join(RULES_DIR, fileName);
    assert.ok(fs.existsSync(filePath), `missing rule file: ${fileName}`);

    const lines = parseRuleLines(filePath);
    // Mihomo 对空 rule-provider 会抛出 ErrNoPayload，每个文件至少保留一条有效规则
    assert.ok(lines.length > 0, `rule file must not be empty: ${fileName}`);

    for (const line of lines) {
      const parts = line.split(",");
      assert.ok(parts.length >= 2, `invalid rule line in ${fileName}: ${line}`);

      const [ruleType, value, option] = parts;
      assert.ok(ALLOWED_CLASSICAL_TYPES.has(ruleType), `unsupported rule type in ${fileName}: ${ruleType}`);
      assert.ok(value.trim().length > 0, `empty rule value in ${fileName}: ${line}`);

      if (IP_BASED_TYPES.has(ruleType)) {
        // 前置自定义 IP 规则缺失 no-resolve 会导致域名请求提前触发本地 DNS 解析
        assert.equal(option, "no-resolve", `IP rule in ${fileName} must include no-resolve: ${line}`);
      }
    }
  }

  const directLines = parseRuleLines(path.join(RULES_DIR, "direct.txt"));
  for (const requiredRule of [
    "DOMAIN-SUFFIX,argotunnel.com",
    "DOMAIN-SUFFIX,cftunnel.com",
    "IP-CIDR,198.41.192.0/24,no-resolve",
    "IP-CIDR,198.41.200.0/24,no-resolve",
    "IP-CIDR6,2606:4700:a0::/48,no-resolve",
    "IP-CIDR6,2606:4700:a8::/48,no-resolve",
  ]) {
    assert.ok(directLines.includes(requiredRule), `missing Cloudflare Tunnel direct rule: ${requiredRule}`);
  }
});

test("subscription with private entry DNS, landing nodes, and non-proxy outbounds produces complete architecture", () => {
  const main = loadMainFunction();
  const input = {
    hosts: { "node.example.local": "10.0.0.2" },
    dns: {
      listen: "0.0.0.0:1053",
      "fake-ip-filter": ["*.custom.internal", "rule-set:stale-provider"],
      "nameserver-policy": {
        "+.private-entry.invalid": "tcp://dns.private-entry.invalid:8080",
        "rule-set:stale-cn": ["223.5.5.5"],
        "rule-set:private-domain": ["8.8.8.8"],
      },
      "proxy-server-nameserver-policy": {
        "+.override-entry.invalid": "223.5.5.5",
      },
    },
    proxies: [
      { name: "剩余流量：100GB", type: "ss" },
      { name: "套餐到期：2027-01-01", type: "ss" },
      { name: "Tailscale 内网", type: "tailscale" },
      { name: "内部重匹配", type: "rematch" },
      { name: "🇭🇰 香港 01", type: "ss" },
      { name: "🇭🇰 香港 02", type: "ss" },
      { name: "🇹🇼 台湾 01", type: "ss" },
      { name: "🇯🇵 日本 Tokyo 01", type: "ss" },
      { name: "🇯🇵 日本 Osaka 02", type: "ss" },
      { name: "🇸🇬 新加坡 SG01", type: "ss" },
      { name: "🇺🇸 US-01", type: "ss" },
      { name: "🇩🇪 德国 01", type: "ss" },
      { name: "🇺🇸 住宅落地 01", type: "ss", "dialer-proxy": "前置代理" },
    ],
  };

  const output = main(input);
  assertDnsConfig(output, output["rule-providers"]);
  assertProxyGroups(output["proxy-groups"]);
  assertRules(output.rules, output["proxy-groups"], output["rule-providers"]);
});

test("plain subscription without landing nodes omits optional groups, empty policy, and preserves explicit ipv6", () => {
  const main = loadMainFunction();
  const output = main({
    dns: { ipv6: false },
    proxies: [{ name: "🇭🇰 香港 01", type: "ss" }, { name: "🇺🇸 US-01", type: "ss" }],
  });
  const groupNames = new Set(output["proxy-groups"].map((group) => group.name));
  assert.ok(!groupNames.has("落地节点"));
  assert.ok(!groupNames.has("前置代理"));
  assert.equal(output.dns.ipv6, false);
  assert.equal(output.dns["proxy-server-nameserver-policy"], undefined);
});

test("proxy-providers subscription generates include-all select groups with icons", () => {
  const main = loadMainFunction();
  const output = main({
    "proxy-providers": {
      primary: { type: "http", url: "https://example.invalid/sub" },
    },
  });

  assert.equal(output["proxy-groups"].length, 12);
  for (const group of output["proxy-groups"]) {
    assert.equal(group.type, "select");
    assertValidSelfHostedIcon(group.icon, group.name);
    const hasExplicitProxies = Array.isArray(group.proxies) && group.proxies.length > 0;
    assert.ok(hasExplicitProxies || group["include-all"] === true, `empty node source: ${group.name}`);
  }
  const mainGroup = output["proxy-groups"].find((group) => group.name === "主代理");
  assert.equal(mainGroup["include-all"], true);
  assert.equal(mainGroup.proxies, undefined);
});

test("empty subscription returns original config unchanged", () => {
  const main = loadMainFunction();
  const input = { mode: "rule" };
  const output = main(input);
  assert.deepEqual(output, { mode: "rule" });
});

test("landing-only subscriptions keep the front group independent", () => {
  const main = loadMainFunction();
  const output = main({ proxies: [{ name: "US 落地", type: "ss", "dialer-proxy": "前置代理" }] });
  const groups = new Map(output["proxy-groups"].map((g) => [g.name, g.proxies]));
  assert.deepEqual(groups.get("前置代理"), ["DIRECT"]);
  assert.deepEqual(groups.get("落地节点"), ["US 落地"]);
  assert.equal(groups.get("主代理")[0], "落地节点");
  assert.ok(!groups.has("美国节点"));
});

test("custom TUN settings survive and subscription DNS policies apply only to node lookups", () => {
  const main = loadMainFunction();
  const tun = { enable: false, stack: "mixed", "strict-route": false, "dns-hijack": ["127.0.0.1:53"] };
  const policy = { "+.com": "system", "rule-set:stale": "8.8.8.8" };
  const output = main({ tun, dns: { "nameserver-policy": policy }, proxies: [{ name: "HK", type: "ss" }] });
  assert.deepEqual(output.tun, tun);
  assert.ok(!("+.com" in output.dns["nameserver-policy"]));
  assert.deepEqual(output.dns["proxy-server-nameserver-policy"], { "+.com": "system" });
});
