# flclash-rules

面向 FlClash（Concord / Mihomo 内核）的自托管分流覆写脚本与个人云同步规则集。

## 目录结构

| 路径 | 用途 | 更新周期 |
| :--- | :--- | :--- |
| `Leonis.Q.F.js` | FlClash JavaScript 覆写主脚本 | 修改策略组或规则结构时重新导入 |
| `rules/direct.txt` | 个人强制直连规则 | FlClash 每 1 小时自动拉取 |
| `rules/ai.txt` | 个人 AI 服务补充规则 | FlClash 每 1 小时自动拉取 |
| `rules/proxy.txt` | 个人强制代理规则 | FlClash 每 1 小时自动拉取 |
| `rules/reject.txt` | 个人手动广告拦截规则 | FlClash 每 1 小时自动拉取 |
| `icons/*.png` | 自托管策略组图标（随 GitHub Pages 发布） | 与脚本同步托管，无第三方图标 CDN 依赖 |
| `tests/` | 集成测试与远程链接端到端验证 | 每次推送由 GitHub Actions 自动执行 |

## 在 FlClash 中使用

1. 打开 FlClash，进入 **工具 → 进阶配置 → 脚本**，选择 **从 URL 导入** 并填入以下链接（二选一）：
   - GitHub Pages（推荐，推送后自动发布即时生效，无分支缓存延迟）：
     `https://leonis-q-f.github.io/flclash-rules/Leonis.Q.F.js`
   - GitHub Raw（备用，约有 5 分钟分支缓存）：
     `https://raw.githubusercontent.com/Leonis-Q-F/flclash-rules/main/Leonis.Q.F.js`
2. 在 **配置** 页面打开对应订阅的 **覆写** 设置，切换为 **脚本模式** 并选中已导入的脚本。
3. 在 FlClash 设置中开启 **TUN 模式**，取消界面中所有 **DNS 覆写** 勾选项并关闭 **追加系统 DNS**，使脚本中的 DNS 策略完整生效。

## 策略组说明

- 所有策略组（含 `主代理`、各业务分流组与各地区组）均采用纯手动 `select` 模式，不执行后台自动测速与自动切换，保持出口 IP 固定不变。
- 当订阅包含带 `dialer-proxy` 的链式代理节点时，自动生成 `落地节点` 与 `前置代理` 组并避免链式循环；自动隔离 `tailscale`、`rematch` 等非常规出站类型。
- 广告拦截仅保留低误杀的 `AWAvenue-Ads-Rule` 与个人 `rules/reject.txt`（移除高误杀通用广告库），可在面板一键切换为 `DIRECT`。
- `QUIC 策略` 位于国内直连规则之后、海外业务规则之前，默认设为 `PASS` 放行不干扰国内与常规海外 HTTP/3；若遇到代理线路 UDP 限速或丢包，可在面板中一键切换为 `REJECT-DROP` 回落至 TCP。
- DNS 采用轻量国内优先架构：`nameserver`、`direct-nameserver` 与 `proxy-server-nameserver` 默认走国内纯 IP DoH，未收录的国内冷门站、双线 CDN 与微信子域可直接获得国内就近 IP；已知海外业务通过 `nameserver-policy` 直连 `#主代理` 远程 DoH，其余海外域名在 `fallback-lazy-query: true` 与显式 `fallback-filter`（`geoip: true, geoip-code: CN`）下回落至 `#主代理` 远程 DoH；保留上游 `ipv6` 设置与私有 `proxy-server-nameserver-policy` 继承，启用 `cache-algorithm: arc`、`use-hosts: true`、`use-system-hosts: true` 与 `profile` 状态持久化。
- 嗅探全局关闭 `override-destination: false`，仅用于识别域名辅助分流，避免改写微信、网银等国内 HTTPDNS 客户端选定的直连 IP。
- `GitHub` 策略组挂载 `geosite/github.mrs`（默认走 `主代理`），连同 `onedrive` 置于 `ai` 之后、`microsoft` 之前，确保 Copilot 归属 `AI 服务`，同时防止 GitHub 与 OneDrive 落入默认直连的 `Microsoft` 分组。
- `Telegram` 策略组同时挂载域名规则集（`telegram-domain`）与纯 IP 规则集（`telegram-ip,no-resolve`），覆盖网页、客户端与 MTProto 直连 IP 流量。
- `Steam` 策略组默认走 `主代理`、次位为 `DIRECT`；下载 CDN 与 CM 接入域名（`steam-cn`、`cm.steampowered.com`、`steamcdn-a.akamaihd.net`、`steamcontent.com`）固定直连、跳过 Fake-IP 并走国内 DoH 解析，结账或处理网页验证码时可将 `Steam` 组临时切换至 `DIRECT`。

## 多设备规则云同步

FlClash 导入远程 JS 脚本后会以静态本地副本保存，不自动更新脚本本体；通过 `rule-providers` 挂载的 `rules/*.txt` 则由 Mihomo 内核按定时周期自动拉取。

日常新增或调整分流域名时，直接在 GitHub 网页或本地仓库编辑对应文件并推送至 `main` 分支：

- 强制直连或放行误拦截域名：编辑 `rules/direct.txt`
- 补充 AI 服务域名：编辑 `rules/ai.txt`
- 强制走主代理的域名：编辑 `rules/proxy.txt`
- 补充广告拦截域名：编辑 `rules/reject.txt`

推送至 `main` 后，GitHub Actions 会自动执行 ESLint 静态检查与集成测试，通过后自动发布至 GitHub Pages 并执行线上文件内容一致性校验，各设备 FlClash 会在下次规则更新周期内自动同步最新规则。

### 规则编写约定

- 每行一条 Mihomo `classical` 格式规则，例如 `DOMAIN,example.com` 或 `DOMAIN-SUFFIX,example.com`。
- 写入 `IP-CIDR`、`IP-CIDR6` 或 `IP-ASN` 时必须附加 `,no-resolve`。
- Mihomo 要求每个远程规则集文件至少包含一条有效规则，因此空文件默认保留一条 RFC 2606 保留域名占位（`*.invalid`）；添加个人规则后可删除占位行。

## 本地验证

```bash
npm ci
npm run lint
npm test
npm run test:e2e
```
