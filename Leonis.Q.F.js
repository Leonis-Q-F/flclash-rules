const CDN_BASE_URL = "https://fastly.jsdelivr.net/gh";
const SELF_REPO_BASE = "https://leonis-q-f.github.io/flclash-rules";
const META_RULES_BASE = `${CDN_BASE_URL}/MetaCubeX/meta-rules-dat@meta/geo`;
const ICON_BASE_URL = `${SELF_REPO_BASE}/icons`;

const HEALTH_CHECK_URL = "https://www.gstatic.com/generate_204";
const HEALTH_CHECK_INTERVAL = 300;
const HEALTH_CHECK_TOLERANCE = 80;
const HEALTH_CHECK_EXPECTED_STATUS = "204";
const CUSTOM_RULE_UPDATE_INTERVAL = 3600;
const PUBLIC_RULE_UPDATE_INTERVAL = 86400;

const EXCLUDE_INFO_PATTERN = /剩余|流量|到期|过期|重置|官网|套餐|邀请|客服|群组|通知|维护|失联/i;
const NON_PROXY_TYPES = new Set(["direct", "reject", "reject-drop", "pass", "compatible", "dns", "tailscale", "rematch"]);

const ICONS = {
  main: `${ICON_BASE_URL}/Proxy.png`,
  auto: `${ICON_BASE_URL}/Auto.png`,
  fallback: `${ICON_BASE_URL}/Available_1.png`,
  frontProxy: `${ICON_BASE_URL}/Area.png`,
  landing: `${ICON_BASE_URL}/Airport.png`,
  ai: `${ICON_BASE_URL}/ChatGPT.png`,
  youtube: `${ICON_BASE_URL}/YouTube.png`,
  netflix: `${ICON_BASE_URL}/Netflix.png`,
  telegram: `${ICON_BASE_URL}/Telegram.png`,
  google: `${ICON_BASE_URL}/Google_Search.png`,
  steam: `${ICON_BASE_URL}/Steam.png`,
  apple: `${ICON_BASE_URL}/Apple_2.png`,
  microsoft: `${ICON_BASE_URL}/Microsoft.png`,
  quic: `${ICON_BASE_URL}/Speedtest.png`,
  adBlock: `${ICON_BASE_URL}/AdBlack.png`,
  otherRegion: `${ICON_BASE_URL}/World_Map.png`,
};

const REGION_DEFINITIONS = [
  { name: "香港节点", icon: `${ICON_BASE_URL}/Hong_Kong.png`, pattern: /香港|🇭🇰|(?:^|[^A-Za-z])HK(?:$|[^A-Za-z])|Hong\s?Kong/i },
  { name: "台湾节点", icon: `${ICON_BASE_URL}/Taiwan.png`, pattern: /台湾|台灣|🇹🇼|(?:^|[^A-Za-z])TW(?:$|[^A-Za-z])|Taiwan/i },
  { name: "日本节点", icon: `${ICON_BASE_URL}/Japan.png`, pattern: /日本|🇯🇵|(?:^|[^A-Za-z])JP(?:$|[^A-Za-z])|Japan|Tokyo|Osaka/i },
  { name: "新加坡节点", icon: `${ICON_BASE_URL}/Singapore.png`, pattern: /新加坡|狮城|獅城|🇸🇬|(?:^|[^A-Za-z])SG(?:$|[^A-Za-z])|Singapore/i },
  { name: "美国节点", icon: `${ICON_BASE_URL}/United_States.png`, pattern: /美国|美國|🇺🇸|(?:^|[^A-Za-z])US(?:$|[^A-Za-z])|United\s?States|America|Los\s?Angeles|San\s?Jose|Seattle/i },
];

const RULE_PROVIDER_SPECS = [
  { name: "custom-direct", behavior: "classical", format: "text", url: `${SELF_REPO_BASE}/rules/direct.txt`, path: "./ruleset/custom-direct.txt", interval: CUSTOM_RULE_UPDATE_INTERVAL },
  { name: "custom-ai", behavior: "classical", format: "text", url: `${SELF_REPO_BASE}/rules/ai.txt`, path: "./ruleset/custom-ai.txt", interval: CUSTOM_RULE_UPDATE_INTERVAL },
  { name: "custom-proxy", behavior: "classical", format: "text", url: `${SELF_REPO_BASE}/rules/proxy.txt`, path: "./ruleset/custom-proxy.txt", interval: CUSTOM_RULE_UPDATE_INTERVAL },
  { name: "custom-reject", behavior: "classical", format: "text", url: `${SELF_REPO_BASE}/rules/reject.txt`, path: "./ruleset/custom-reject.txt", interval: CUSTOM_RULE_UPDATE_INTERVAL },
  { name: "private-domain", behavior: "domain", format: "mrs", url: `${META_RULES_BASE}/geosite/private.mrs`, path: "./ruleset/private-domain.mrs", interval: PUBLIC_RULE_UPDATE_INTERVAL },
  { name: "private-ip", behavior: "ipcidr", format: "mrs", url: `${META_RULES_BASE}/geoip/private.mrs`, path: "./ruleset/private-ip.mrs", interval: PUBLIC_RULE_UPDATE_INTERVAL },
  { name: "ads-awavenue", behavior: "domain", format: "mrs", url: `${CDN_BASE_URL}/TG-Twilight/AWAvenue-Ads-Rule@main/Filters/AWAvenue-Ads-Rule-Clash.mrs`, path: "./ruleset/ads-awavenue.mrs", interval: PUBLIC_RULE_UPDATE_INTERVAL },
  { name: "ai", behavior: "domain", format: "mrs", url: `${META_RULES_BASE}/geosite/category-ai-!cn.mrs`, path: "./ruleset/ai.mrs", interval: PUBLIC_RULE_UPDATE_INTERVAL },
  { name: "ai-extra", behavior: "classical", format: "yaml", url: `${CDN_BASE_URL}/VPSDance/ai-proxy-rules@main/rules/clash/global.yaml`, path: "./ruleset/ai-extra.yaml", interval: PUBLIC_RULE_UPDATE_INTERVAL },
  { name: "youtube", behavior: "domain", format: "mrs", url: `${META_RULES_BASE}/geosite/youtube.mrs`, path: "./ruleset/youtube.mrs", interval: PUBLIC_RULE_UPDATE_INTERVAL },
  { name: "netflix-domain", behavior: "domain", format: "mrs", url: `${META_RULES_BASE}/geosite/netflix.mrs`, path: "./ruleset/netflix-domain.mrs", interval: PUBLIC_RULE_UPDATE_INTERVAL },
  { name: "netflix-ip", behavior: "ipcidr", format: "mrs", url: `${META_RULES_BASE}/geoip/netflix.mrs`, path: "./ruleset/netflix-ip.mrs", interval: PUBLIC_RULE_UPDATE_INTERVAL },
  { name: "telegram-domain", behavior: "domain", format: "mrs", url: `${META_RULES_BASE}/geosite/telegram.mrs`, path: "./ruleset/telegram-domain.mrs", interval: PUBLIC_RULE_UPDATE_INTERVAL },
  { name: "telegram-ip", behavior: "ipcidr", format: "mrs", url: `${META_RULES_BASE}/geoip/telegram.mrs`, path: "./ruleset/telegram-ip.mrs", interval: PUBLIC_RULE_UPDATE_INTERVAL },
  { name: "google-play-cn", behavior: "domain", format: "mrs", url: `${META_RULES_BASE}/geosite/google-play@cn.mrs`, path: "./ruleset/google-play-cn.mrs", interval: PUBLIC_RULE_UPDATE_INTERVAL },
  { name: "google-domain", behavior: "domain", format: "mrs", url: `${META_RULES_BASE}/geosite/google.mrs`, path: "./ruleset/google-domain.mrs", interval: PUBLIC_RULE_UPDATE_INTERVAL },
  { name: "google-ip", behavior: "ipcidr", format: "mrs", url: `${META_RULES_BASE}/geoip/google.mrs`, path: "./ruleset/google-ip.mrs", interval: PUBLIC_RULE_UPDATE_INTERVAL },
  { name: "apple-cn", behavior: "domain", format: "mrs", url: `${META_RULES_BASE}/geosite/apple@cn.mrs`, path: "./ruleset/apple-cn.mrs", interval: PUBLIC_RULE_UPDATE_INTERVAL },
  { name: "apple", behavior: "domain", format: "mrs", url: `${META_RULES_BASE}/geosite/apple.mrs`, path: "./ruleset/apple.mrs", interval: PUBLIC_RULE_UPDATE_INTERVAL },
  { name: "microsoft-cn", behavior: "domain", format: "mrs", url: `${META_RULES_BASE}/geosite/microsoft@cn.mrs`, path: "./ruleset/microsoft-cn.mrs", interval: PUBLIC_RULE_UPDATE_INTERVAL },
  { name: "microsoft", behavior: "domain", format: "mrs", url: `${META_RULES_BASE}/geosite/microsoft.mrs`, path: "./ruleset/microsoft.mrs", interval: PUBLIC_RULE_UPDATE_INTERVAL },
  { name: "steam-cn", behavior: "domain", format: "mrs", url: `${META_RULES_BASE}/geosite/steam@cn.mrs`, path: "./ruleset/steam-cn.mrs", interval: PUBLIC_RULE_UPDATE_INTERVAL },
  { name: "steam", behavior: "domain", format: "mrs", url: `${META_RULES_BASE}/geosite/steam.mrs`, path: "./ruleset/steam.mrs", interval: PUBLIC_RULE_UPDATE_INTERVAL },
  { name: "cn-domain", behavior: "domain", format: "mrs", url: `${META_RULES_BASE}/geosite/cn.mrs`, path: "./ruleset/cn-domain.mrs", interval: PUBLIC_RULE_UPDATE_INTERVAL },
  { name: "cn-ip", behavior: "ipcidr", format: "mrs", url: `${META_RULES_BASE}/geoip/cn.mrs`, path: "./ruleset/cn-ip.mrs", interval: PUBLIC_RULE_UPDATE_INTERVAL },
];

function dedupe(items) {
  return Array.from(new Set(items));
}

function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function extractStringList(value) {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item) => typeof item === "string" && item.length > 0);
}

function extractUpstreamFakeIpFilter(value) {
  // 丢弃上游的 rule-set 引用，避免替换 rule-providers 后出现悬空引用导致内核启动失败
  return extractStringList(value).filter((item) => !item.includes("rule-set:"));
}

function extractUpstreamPolicyEntries(value) {
  if (!isPlainObject(value)) {
    return {};
  }
  const result = {};
  for (const [domain, target] of Object.entries(value)) {
    if (domain.includes("rule-set:")) {
      continue;
    }
    if (typeof target === "string" && target.length > 0) {
      result[domain] = target;
      continue;
    }
    const list = extractStringList(target);
    if (list.length > 0) {
      result[domain] = list;
    }
  }
  return result;
}

function createUrlTestGroup(name, icon, proxies) {
  return {
    name,
    icon,
    type: "url-test",
    url: HEALTH_CHECK_URL,
    interval: HEALTH_CHECK_INTERVAL,
    tolerance: HEALTH_CHECK_TOLERANCE,
    "expected-status": HEALTH_CHECK_EXPECTED_STATUS,
    lazy: true,
    proxies,
  };
}

function createFallbackGroup(name, icon, proxies) {
  return {
    name,
    icon,
    type: "fallback",
    url: HEALTH_CHECK_URL,
    interval: HEALTH_CHECK_INTERVAL,
    "expected-status": HEALTH_CHECK_EXPECTED_STATUS,
    lazy: true,
    proxies,
  };
}

function isRoutableProxy(proxy) {
  if (!proxy || typeof proxy.name !== "string" || proxy.name.length === 0) {
    return false;
  }
  if (typeof proxy.type === "string" && NON_PROXY_TYPES.has(proxy.type.toLowerCase())) {
    return false;
  }
  return true;
}

function classifyProxies(proxies) {
  if (!Array.isArray(proxies) || proxies.length === 0) {
    return { baseNames: [], landingNames: [] };
  }

  const routableProxies = proxies.filter(isRoutableProxy);
  const filteredProxies = routableProxies.filter((proxy) => !EXCLUDE_INFO_PATTERN.test(proxy.name));
  const activeProxies = filteredProxies.length > 0 ? filteredProxies : routableProxies;

  const landingNames = [];
  const standardNames = [];

  for (const proxy of activeProxies) {
    const isLanding = typeof proxy["dialer-proxy"] === "string" && proxy["dialer-proxy"].length > 0;
    if (isLanding) {
      landingNames.push(proxy.name);
      continue;
    }
    standardNames.push(proxy.name);
  }

  const baseNames = standardNames.length > 0 ? standardNames : activeProxies.map((proxy) => proxy.name);
  return { baseNames, landingNames };
}

function buildRegionGroups(proxyNames, definitions) {
  const assigned = new Set();
  const groups = [];

  for (const def of definitions) {
    const matched = proxyNames.filter((name) => !assigned.has(name) && def.pattern.test(name));
    if (matched.length === 0) {
      continue;
    }
    matched.forEach((name) => assigned.add(name));
    // 单个节点的地区无需定时测速探测，直接生成 select 组减少后台开销
    if (matched.length === 1) {
      groups.push({ name: def.name, icon: def.icon, type: "select", proxies: matched });
      continue;
    }
    groups.push(createUrlTestGroup(def.name, def.icon, matched));
  }

  const remaining = proxyNames.filter((name) => !assigned.has(name));
  if (remaining.length > 0) {
    groups.push({
      name: "其他地区",
      icon: ICONS.otherRegion,
      type: "select",
      proxies: remaining,
    });
  }

  return { groups, regionNames: groups.map((group) => group.name) };
}

function buildProviderFallbackGroups() {
  return [
    { name: "主代理", icon: ICONS.main, type: "select", proxies: ["自动测速", "故障转移", "DIRECT"], "include-all": true },
    { name: "自动测速", icon: ICONS.auto, type: "url-test", url: HEALTH_CHECK_URL, interval: HEALTH_CHECK_INTERVAL, tolerance: HEALTH_CHECK_TOLERANCE, "expected-status": HEALTH_CHECK_EXPECTED_STATUS, lazy: true, "include-all": true },
    { name: "故障转移", icon: ICONS.fallback, type: "fallback", url: HEALTH_CHECK_URL, interval: HEALTH_CHECK_INTERVAL, "expected-status": HEALTH_CHECK_EXPECTED_STATUS, lazy: true, "include-all": true },
    { name: "AI 服务", icon: ICONS.ai, type: "select", proxies: ["主代理", "自动测速", "故障转移"], "include-all": true },
    { name: "YouTube", icon: ICONS.youtube, type: "select", proxies: ["主代理", "自动测速", "故障转移"], "include-all": true },
    { name: "Netflix", icon: ICONS.netflix, type: "select", proxies: ["主代理", "自动测速", "故障转移"], "include-all": true },
    { name: "Telegram", icon: ICONS.telegram, type: "select", proxies: ["主代理", "自动测速", "故障转移"], "include-all": true },
    { name: "Google", icon: ICONS.google, type: "select", proxies: ["主代理", "自动测速", "故障转移"], "include-all": true },
    { name: "Steam", icon: ICONS.steam, type: "select", proxies: ["主代理", "DIRECT", "自动测速", "故障转移"], "include-all": true },
    { name: "Apple", icon: ICONS.apple, type: "select", proxies: ["DIRECT", "主代理"], "include-all": true },
    { name: "Microsoft", icon: ICONS.microsoft, type: "select", proxies: ["DIRECT", "主代理"], "include-all": true },
    { name: "QUIC 策略", icon: ICONS.quic, type: "select", proxies: ["PASS", "REJECT-DROP", "REJECT"] },
    { name: "广告拦截", icon: ICONS.adBlock, type: "select", proxies: ["REJECT", "REJECT-DROP", "DIRECT", "主代理"] },
  ];
}

function buildProxyGroups(classified, hasProxyProviders) {
  if (classified.baseNames.length === 0 && hasProxyProviders) {
    return buildProviderFallbackGroups();
  }

  const { baseNames, landingNames } = classified;
  const { groups: regionGroups, regionNames } = buildRegionGroups(baseNames, REGION_DEFINITIONS);

  const extraGroups = [];
  const extraGroupNames = [];

  if (landingNames.length > 0) {
    extraGroups.push({
      name: "前置代理",
      icon: ICONS.frontProxy,
      type: "select",
      proxies: dedupe(["自动测速", "故障转移", ...regionNames, ...baseNames, "DIRECT"]),
    });
    extraGroups.push({
      name: "落地节点",
      icon: ICONS.landing,
      type: "select",
      proxies: landingNames,
    });
    extraGroupNames.push("落地节点");
  }

  const allSelectableNodes = dedupe([...baseNames, ...landingNames]);
  const proxyFirstCandidates = dedupe(["主代理", "自动测速", "故障转移", ...extraGroupNames, ...regionNames, ...allSelectableNodes]);
  const steamCandidates = dedupe(["主代理", "DIRECT", "自动测速", "故障转移", ...extraGroupNames, ...regionNames, ...allSelectableNodes]);
  const directFirstCandidates = dedupe(["DIRECT", "主代理", ...extraGroupNames, ...regionNames]);

  const coreGroups = [
    {
      name: "主代理",
      icon: ICONS.main,
      type: "select",
      proxies: dedupe(["自动测速", "故障转移", ...extraGroupNames, ...regionNames, ...allSelectableNodes, "DIRECT"]),
    },
    createUrlTestGroup("自动测速", ICONS.auto, baseNames),
    createFallbackGroup("故障转移", ICONS.fallback, baseNames),
  ];

  const serviceGroups = [
    { name: "AI 服务", icon: ICONS.ai, type: "select", proxies: proxyFirstCandidates },
    { name: "YouTube", icon: ICONS.youtube, type: "select", proxies: proxyFirstCandidates },
    { name: "Netflix", icon: ICONS.netflix, type: "select", proxies: proxyFirstCandidates },
    { name: "Telegram", icon: ICONS.telegram, type: "select", proxies: proxyFirstCandidates },
    { name: "Google", icon: ICONS.google, type: "select", proxies: proxyFirstCandidates },
    { name: "Steam", icon: ICONS.steam, type: "select", proxies: steamCandidates },
    { name: "Apple", icon: ICONS.apple, type: "select", proxies: directFirstCandidates },
    { name: "Microsoft", icon: ICONS.microsoft, type: "select", proxies: directFirstCandidates },
    { name: "QUIC 策略", icon: ICONS.quic, type: "select", proxies: ["PASS", "REJECT-DROP", "REJECT"] },
    { name: "广告拦截", icon: ICONS.adBlock, type: "select", proxies: ["REJECT", "REJECT-DROP", "DIRECT", "主代理"] },
  ];

  return [...coreGroups, ...serviceGroups, ...extraGroups, ...regionGroups];
}

function buildRuleProviders(specs) {
  const providers = {};
  for (const spec of specs) {
    providers[spec.name] = {
      type: "http",
      behavior: spec.behavior,
      format: spec.format,
      url: spec.url,
      path: spec.path,
      interval: spec.interval,
    };
  }
  return providers;
}

function buildRules() {
  return [
    "RULE-SET,custom-direct,DIRECT",
    "RULE-SET,custom-ai,AI 服务",
    "RULE-SET,custom-proxy,主代理",
    "RULE-SET,custom-reject,广告拦截",

    "RULE-SET,private-domain,DIRECT",
    "RULE-SET,private-ip,DIRECT,no-resolve",
    "IP-CIDR,224.0.0.0/4,DIRECT,no-resolve",
    "IP-CIDR,255.255.255.255/32,DIRECT,no-resolve",

    // 仅保留低误杀的 AWAvenue 广告规则，避免大体积通用广告库误拦截国内网站资源与登录跳转
    "RULE-SET,ads-awavenue,广告拦截",

    // steam@cn 包含 steamusercontent.com，前置至 Steam 组避免社区图片与创意工坊在国内直连时受阻
    "DOMAIN-SUFFIX,steamusercontent.com,Steam",
    "DOMAIN,steamcdn-a.akamaihd.net,DIRECT",
    "DOMAIN-SUFFIX,cm.steampowered.com,DIRECT",

    // 国内直连二进制规则集置于 QUIC 规则与 classical 规则之前，避免国内流量扫描长列表并保留国内原生 HTTP/3
    "RULE-SET,google-play-cn,DIRECT",
    "RULE-SET,apple-cn,DIRECT",
    "RULE-SET,microsoft-cn,DIRECT",
    "RULE-SET,steam-cn,DIRECT",
    "RULE-SET,cn-domain,DIRECT",

    // 仅针对出境与海外代理链路控制 UDP 443（QUIC），默认 PASS 放行，遇代理 UDP 限速或丢包时可切为 REJECT-DROP 回落 TCP
    "AND,((NETWORK,UDP),(DST-PORT,443)),QUIC 策略",

    // Gemini 属于 Google 域名子集，Copilot 属于 Microsoft 域名子集，AI 与 YouTube 必须先于 Google 与 Microsoft 匹配
    "RULE-SET,ai,AI 服务",
    "RULE-SET,ai-extra,AI 服务",
    "RULE-SET,youtube,YouTube",
    "RULE-SET,netflix-domain,Netflix",
    "RULE-SET,netflix-ip,Netflix,no-resolve",

    "RULE-SET,telegram-domain,Telegram",
    "RULE-SET,telegram-ip,Telegram,no-resolve",

    "RULE-SET,google-domain,Google",
    "RULE-SET,google-ip,Google,no-resolve",

    "RULE-SET,apple,Apple",
    "RULE-SET,microsoft,Microsoft",
    "RULE-SET,steam,Steam",

    // 前置 IP 规则附加 no-resolve 避免提前触发 DNS 解析；末尾 cn-ip 需要解析未命中域名规则的流量以判断归属地
    "RULE-SET,cn-ip,DIRECT",

    "MATCH,主代理",
  ];
}

function buildDnsConfig(upstreamDns) {
  const upstream = isPlainObject(upstreamDns) ? upstreamDns : {};
  const bootstrapIps = ["223.5.5.5", "119.29.29.29", "223.6.6.6"];
  const domesticDoh = [
    "https://223.5.5.5/dns-query",
    "https://223.6.6.6/dns-query",
    "https://1.12.12.12/dns-query",
  ];
  // 绑定至自动测速组，避免主代理手动切高延迟节点或 DIRECT 影响海外 DNS 解析延迟与可用性
  const remoteDoh = [
    "https://1.1.1.1/dns-query#自动测速",
    "https://8.8.8.8/dns-query#自动测速",
  ];

  const baseFakeIpFilter = [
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
    "*.*.*.srv.nintendo.net",
    "*.*.stun.playstation.net",
    "xbox.*.*.microsoft.com",
    "*.*.xboxlive.com",
    "+.steamserver.net",
    "+.cm.steampowered.com",
    "+.steamcontent.com",
    "steamcdn-a.akamaihd.net",
    "rule-set:private-domain",
  ];

  const upstreamNameserverPolicy = extractUpstreamPolicyEntries(upstream["nameserver-policy"]);
  const upstreamProxyServerPolicy = extractUpstreamPolicyEntries(upstream["proxy-server-nameserver-policy"]);

  // Mihomo 在 proxy-server-nameserver 非空时只查询 proxy-server-nameserver-policy 而忽略 nameserver-policy，
  // 合并继承两处上游策略以兼容使用私有入口 DNS 解析节点的订阅
  const proxyServerPolicy = {
    ...upstreamNameserverPolicy,
    ...upstreamProxyServerPolicy,
  };

  const basePolicy = {
    "rule-set:private-domain": ["system"],
    "leonis-q-f.github.io": bootstrapIps,
    "fastly.jsdelivr.net": bootstrapIps,
    // 国内规则集置于海外业务之前，保证 cn 与 ai/google 交集域名走国内 DoH；已知海外业务直走远程 DoH 免一次国内查询
    "rule-set:google-play-cn,cn-domain": domesticDoh,
    "rule-set:ai,youtube,netflix-domain,telegram-domain,google-domain": remoteDoh,
  };

  const dnsConfig = {
    enable: true,
    ipv6: typeof upstream.ipv6 === "boolean" ? upstream.ipv6 : true,
    "use-hosts": true,
    "use-system-hosts": true,
    "cache-algorithm": "arc",
    "enhanced-mode": "fake-ip",
    "fake-ip-range": "198.18.0.1/16",
    "fake-ip-filter-mode": "blacklist",
    "fake-ip-filter": dedupe([...baseFakeIpFilter, ...extractUpstreamFakeIpFilter(upstream["fake-ip-filter"])]),
    // 关闭全局 respect-rules，仅在海外 fallback 显式指定 #自动测速，避免节点域名解析与冷启动死锁
    "respect-rules": false,
    "default-nameserver": bootstrapIps,
    "proxy-server-nameserver": domesticDoh,
    "direct-nameserver": domesticDoh,
    // 默认国内优先，避免未收录进 cn-domain 的国内冷门站、双线 CDN 与微信子域被海外 DNS 误判为海外 IP
    nameserver: domesticDoh,
    fallback: remoteDoh,
    // 仅当国内解析返回非 CN 或污染地址时才查询海外 fallback，避免国内访问产生多余海外查询
    "fallback-lazy-query": true,
    // Concord（FlClash v0.9.6）省略 fallback-filter 时默认 geoip: false，必须显式声明
    "fallback-filter": {
      geoip: true,
      "geoip-code": "CN",
      ipcidr: ["240.0.0.0/4", "0.0.0.0/32"],
    },
    "nameserver-policy": {
      ...upstreamNameserverPolicy,
      ...basePolicy,
    },
  };

  if (Object.keys(proxyServerPolicy).length > 0) {
    dnsConfig["proxy-server-nameserver-policy"] = proxyServerPolicy;
  }

  if (typeof upstream.listen === "string" && upstream.listen.length > 0) {
    dnsConfig.listen = upstream.listen;
  }

  return dnsConfig;
}

function buildSnifferConfig() {
  return {
    enable: true,
    "force-dns-mapping": true,
    "parse-pure-ip": true,
    // 全局关闭 override-destination 避免改写微信、网银等国内 HTTPDNS 与直连 IP 客户端选定的目标地址
    "override-destination": false,
    sniff: {
      HTTP: { ports: [80, 8080, 8880], "override-destination": false },
      TLS: { ports: [443, 8443] },
      QUIC: { ports: [443, 8443] },
    },
    "skip-domain": ["Mijia Cloud", "+.push.apple.com"],
    "skip-dst-address": ["10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16", "100.64.0.0/10", "127.0.0.0/8"],
  };
}

function main(config) {
  const classified = classifyProxies(config.proxies);
  const hasProxyProviders = Boolean(
    config["proxy-providers"] && Object.keys(config["proxy-providers"]).length > 0
  );

  if (classified.baseNames.length === 0 && !hasProxyProviders) {
    return config;
  }

  config["unified-delay"] = true;
  config["tcp-concurrent"] = true;
  config["find-process-mode"] = "strict";
  config.profile = {
    "store-selected": true,
    "store-fake-ip": true,
  };
  config["proxy-groups"] = buildProxyGroups(classified, hasProxyProviders);
  config["rule-providers"] = buildRuleProviders(RULE_PROVIDER_SPECS);
  config.rules = buildRules();
  config.dns = buildDnsConfig(config.dns);
  config.sniffer = buildSnifferConfig();

  return config;
}
