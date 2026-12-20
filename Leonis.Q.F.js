const BOOTSTRAP_NAMESERVERS = ["223.5.5.5", "119.29.29.29", "223.6.6.6"];
const SECURE_NAMESERVERS = [
  "https://1.1.1.1/dns-query",
  "https://8.8.8.8/dns-query",
];
const DIRECT_SECURE_NAMESERVERS = [
  "https://223.5.5.5/dns-query",
  "https://223.6.6.6/dns-query",
  "https://1.12.12.12/dns-query",
];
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
];

function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function uniqueStrings(values) {
  return Array.from(new Set(values.filter((value) => typeof value === "string" && value.length > 0)));
}

function findProxyGroup(config) {
  const groups = Array.isArray(config["proxy-groups"]) ? config["proxy-groups"] : [];
  const preferredNames = ["主代理", "🔰 选择节点", "选择节点", "Proxy", "PROXY"];
  for (const name of preferredNames) {
    const group = groups.find((item) => item && item.name === name);
    if (group) {
      return group.name;
    }
  }
  const selectableGroup = groups.find((group) =>
    group &&
    typeof group.name === "string" &&
    ["select", "url-test", "fallback", "load-balance"].includes(group.type)
  );
  return selectableGroup ? selectableGroup.name : "";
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

  return {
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
    "respect-rules": false,
    "default-nameserver": BOOTSTRAP_NAMESERVERS,
    "proxy-server-nameserver": DIRECT_SECURE_NAMESERVERS,
    nameserver: withProxyGroup(SECURE_NAMESERVERS, proxyGroup),
    "direct-nameserver": withProxyGroup(SECURE_NAMESERVERS, proxyGroup),
    "nameserver-policy": {},
  };
}

function main(config) {
  if (!isPlainObject(config)) {
    return config;
  }
  config.dns = buildDnsConfig(config);
  return config;
}
