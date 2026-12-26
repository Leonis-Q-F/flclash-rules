const BOOTSTRAP_NAMESERVERS = ["223.5.5.5", "119.29.29.29", "223.6.6.6"];
const DOMESTIC_DOH = [
  "https://223.5.5.5/dns-query",
  "https://223.6.6.6/dns-query",
  "https://1.12.12.12/dns-query",
];
const REMOTE_DOH = [
  "https://1.1.1.1/dns-query",
  "https://8.8.8.8/dns-query",
];

const PREFERRED_PROXY_GROUPS = [
  "自动测速",
  "自动选择",
  "♻️ 自动选择",
  "主代理",
  "🔰 选择节点",
  "节点选择",
  "选择节点",
  "Proxy",
  "PROXY",
];
const SELECTABLE_GROUP_TYPES = new Set(["select", "url-test", "smart", "fallback", "load-balance"]);
const EXCLUDED_FALLBACK_GROUP_PATTERN = /广告|拦截|直连|国内|QUIC|DIRECT|REJECT|GLOBAL/i;

const DEFAULT_FAKE_IP_FILTER = [
  "*.lan",
  "*.local",
  "*.localdomain",
  "*.localhost",
  "*.example",
  "*.invalid",
  "*.test",
  "*.home.arpa",
  "time.*.com",
  "time.*.gov",
  "time.*.edu.cn",
  "time.*.apple.com",
  "ntp.*.com",
  "+.pool.ntp.org",
  "time1.cloud.tencent.com",
  "stun.*.*",
  "stun.*.*.*",
  "+.stun.*.*",
  "+.stun.*.*.*",
  "+.msftconnecttest.com",
  "+.msftncsi.com",
  "localhost.ptlogin2.qq.com",
  "localhost.sec.qq.com",
  "swscan.apple.com",
  "mesu.apple.com",
  "+.steamserver.net",
  "+.cm.steampowered.com",
  "+.steamcontent.com",
  "steamcdn-a.akamaihd.net",
];

function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function uniqueStrings(values) {
  return Array.from(new Set(values.filter((value) => typeof value === "string" && value.length > 0)));
}

function extractPolicyEntries(value, excludeSetMatchers) {
  if (!isPlainObject(value)) {
    return {};
  }
  const result = {};
  for (const [key, target] of Object.entries(value)) {
    if (excludeSetMatchers && (key.includes("rule-set:") || key.includes("geosite:"))) {
      continue;
    }
    if (typeof target === "string" && target.length > 0) {
      result[key] = target;
      continue;
    }
    if (Array.isArray(target)) {
      const list = uniqueStrings(target);
      if (list.length > 0) {
        result[key] = list;
      }
    }
  }
  return result;
}

function findProxyGroup(config) {
  const groups = Array.isArray(config["proxy-groups"]) ? config["proxy-groups"] : [];
  for (const name of PREFERRED_PROXY_GROUPS) {
    const group = groups.find((item) => item && item.name === name);
    if (group) {
      return group.name;
    }
  }
  const candidate = groups.find(
    (group) =>
      group &&
      typeof group.name === "string" &&
      SELECTABLE_GROUP_TYPES.has(group.type) &&
      !EXCLUDED_FALLBACK_GROUP_PATTERN.test(group.name)
  );
  if (candidate) {
    return candidate.name;
  }
  const anySelectable = groups.find(
    (group) => group && typeof group.name === "string" && SELECTABLE_GROUP_TYPES.has(group.type)
  );
  return anySelectable ? anySelectable.name : "";
}

function withProxyGroup(nameservers, proxyGroup) {
  if (!proxyGroup) {
    return nameservers;
  }
  return nameservers.map((nameserver) => `${nameserver}#${proxyGroup}`);
}

function buildDnsConfig(config) {
  const upstream = isPlainObject(config.dns) ? config.dns : {};
  const proxyGroup = findProxyGroup(config);
  const upstreamFakeIpFilter = Array.isArray(upstream["fake-ip-filter"])
    ? upstream["fake-ip-filter"]
    : [];

  const upstreamNameserverPolicy = extractPolicyEntries(upstream["nameserver-policy"], false);
  const upstreamHostPolicy = extractPolicyEntries(upstream["nameserver-policy"], true);
  const upstreamProxyServerPolicy = extractPolicyEntries(upstream["proxy-server-nameserver-policy"], true);

  // Mihomo 与 Concord 在配置了 proxy-server-nameserver 时只查询 proxy-server-nameserver-policy，
  // 将上游域名型 nameserver-policy 合并继承以兼容使用私有入口 DNS 解析节点的订阅
  const proxyServerPolicy = {
    ...upstreamHostPolicy,
    ...upstreamProxyServerPolicy,
  };

  const dnsConfig = {
    ...upstream,
    enable: true,
    ipv6: typeof upstream.ipv6 === "boolean" ? upstream.ipv6 : true,
    "use-hosts": true,
    "use-system-hosts": true,
    "cache-algorithm": "arc",
    "enhanced-mode": "fake-ip",
    "fake-ip-range": "198.18.0.1/16",
    "fake-ip-filter-mode": "blacklist",
    "fake-ip-filter": uniqueStrings([...DEFAULT_FAKE_IP_FILTER, ...upstreamFakeIpFilter]),
    // 关闭全局 respect-rules，仅在海外 fallback 显式绑定代理组，避免代理节点解析与冷启动死锁
    "respect-rules": false,
    "default-nameserver": BOOTSTRAP_NAMESERVERS,
    "proxy-server-nameserver": DOMESTIC_DOH,
    "direct-nameserver": DOMESTIC_DOH,
    // 默认走国内加密 DoH，避免国内冷门站点与双线 CDN 被海外 DNS 误判为海外 IP
    nameserver: DOMESTIC_DOH,
    fallback: withProxyGroup(REMOTE_DOH, proxyGroup),
    // 仅当国内解析返回非 CN 或污染地址时再请求海外 fallback，避免国内访问产生多余海外查询
    "fallback-lazy-query": true,
    // Concord（FlClash v0.9.6）省略 fallback-filter 时默认 geoip: false，需显式声明
    "fallback-filter": {
      geoip: true,
      "geoip-code": "CN",
      ipcidr: ["240.0.0.0/4", "0.0.0.0/32"],
    },
    "nameserver-policy": upstreamNameserverPolicy,
  };

  if (Object.keys(proxyServerPolicy).length > 0) {
    dnsConfig["proxy-server-nameserver-policy"] = proxyServerPolicy;
  }

  return dnsConfig;
}

function main(config) {
  if (!isPlainObject(config)) {
    return config;
  }
  config.dns = buildDnsConfig(config);
  return config;
}
