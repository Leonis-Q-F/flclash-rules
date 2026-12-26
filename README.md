# flclash-rules

面向 FlClash（Concord / Mihomo 内核）的自托管轻量级纯 DNS 覆写脚本。

## 目录结构

| 路径 | 用途 |
| :--- | :--- |
| `Leonis.Q.F.js` | FlClash JavaScript 纯 DNS 覆写主脚本（保留订阅原有的策略组与分流规则） |
| `tests/` | 集成测试与线上发布一致性端到端验证 |

## 在 FlClash 中使用

1. 打开 FlClash，进入 **工具 → 进阶配置 → 脚本**，选择 **从 URL 导入** 并填入以下链接：
   - GitHub Pages（推荐，推送后自动发布即时生效）：
     https://leonis-q-f.github.io/flclash-rules/Leonis.Q.F.js
   - GitHub Raw（备用）：
     https://raw.githubusercontent.com/Leonis-Q-F/flclash-rules/main/Leonis.Q.F.js
2. 在 **配置** 页面打开对应订阅的 **覆写** 设置，切换为 **脚本模式** 并选中已导入的脚本。
3. 开启 FlClash 的 **TUN 模式**，取消界面中所有 **DNS 覆写** 勾选项并关闭 **追加系统 DNS**，由脚本统一接管 DNS 配置。

## 脚本设计说明

- **保留订阅分流**：仅覆写 `config.dns`，不修改订阅自带的 `proxies`、`proxy-groups`、`rules` 与 `rule-providers`。
- **国内优先 + 延迟回落**：`nameserver`、`direct-nameserver` 与 `proxy-server-nameserver` 统一采用国内纯 IP DoH（`223.5.5.5`、`223.6.6.6`、`1.12.12.12`），保障国内常规站点、冷门站点与双线 CDN 获得就近国内 IP。
- **海外加密回落与 Concord 兼容**：`fallback` 使用 Cloudflare / Google DoH 并自动绑定订阅中的自动测速或主代理组（优先匹配 `自动测速` / `自动选择` / `主代理` / `选择节点` 等）；启用 `fallback-lazy-query: true` 并显式声明 `fallback-filter`（`geoip: true, geoip-code: CN` 与保留污染段），兼顾 FlClash `v0.9.6`（Concord）与 Mihomo 行为一致。
- **兼容私有入口 DNS 订阅**：自动保留上游 `nameserver-policy`，并将其中的域名项合并继承至 `proxy-server-nameserver-policy`，避免依赖私有入口 DNS 解析节点的订阅出现节点连接失败。
- **IPv6 与 Fake-IP**：保留上游显式声明的 `dns.ipv6` 设置（未声明时默认 `true`）；启用 `enhanced-mode: fake-ip`、`cache-algorithm: arc`、`use-hosts: true` 与 `use-system-hosts: true`，内置常见局域网、NTP、STUN、QQ 本地登录、Apple 系统更新与 Steam 下载直连域名排除项。

## 本地验证

```bash
npm ci
npm run lint
npm test
npm run test:e2e
```
