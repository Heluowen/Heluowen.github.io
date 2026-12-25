---
layout: post
title: 圣诞周记：两枚开源 PR 双双合入，白银之城涨到 5 星再发 v1.0.8
date: 2026-12-25
---

圣诞节到了，趁着今天 GitHub 绿格子难得停了一天，把 12 月 21 号晚上到今天这四天的动态顺手记下来。

这几天运气和手感都挺好：给开源项目提的两枚 PR 双双合进主线，[SilverPalace-Toolkit](https://github.com/Heluowen/SilverPalace-Toolkit) 收获了第 **5 颗 Star** 并一路发到 `v1.0.8`，平安夜还把云计算课程设计的多容器集群整个搭完交差了。

## 两个开源 PR 全部合入 `lokicorvus/crosspet`

本周最开心的事，是我在 GitHub 上提的头两个开源 PR 都顺利被合并了：

1. **[PR #96](https://github.com/lokicorvus/crosspet/pull/96)（适配 DeepSeek Harness 网页版 `dsh web`）**：12 月 22 日傍晚我补了一笔 `fix(deepseek)`，让点击桌宠唤起 Web 版时优先通过 UIA 切回已打开的浏览器标签页，而不是每次都新建一个对话页；当天晚上就被作者 Loki 合并进了 **`v1.4.5`** 正式版。
2. **[PR #112](https://github.com/lokicorvus/crosspet/pull/112)（卡册图鉴检视体验升级）**：12 月 23 日给卡册图鉴补上了**放大缩放、拖拽平移、纯净看图与左右切卡**，同样顺利合并。

自己平时用着顺手的工具能反过来补进上游社区，被大家一起用到，确实比只在自己仓库里自嗨开心不少。

## 白银之城手账：`v1.0.7`、`v1.0.8` 与一次精准的安全豁免

[SilverPalace-Toolkit](https://github.com/Heluowen/SilverPalace-Toolkit) 这几天稳步涨到了 **★ 5**，后面紧跟着补了几笔很硬核的实机修补：

- **`v1.0.7`（12.21 晚）修复代理误杀 UE5 CEF 沙箱子进程**：`v1.0.6` 上线零 `OpenProcess` 同用户回环校验后，实机发现开启代理时游戏内抽卡历史报 `ERR_CONNECTION_CLOSED`。查下去原来是 Windows WTS 会隐藏 UE5 内置浏览器沙箱子进程（`EpicWebHelper.exe`）和 UAC 提权进程的 `pUserSid`，再加上 `WTS_CURRENT_SESSION` 常量写错、端口比较漏了 `& 0xFFFF` 低 16 位掩码。修正后改用零 `OpenProcess` 的 `CreateToolhelp32Snapshot` 父进程链校验祖先 SID，既放行沙箱子进程又不放松跨会话隔离。
- **`v1.0.8`（12.23 深夜）浅色主题、代理旁路与 6 类诊断结论**：补齐基础 `QLabel` 配色规则，修掉 Windows 系统深色模式下切软件浅色模式表单标签白底白字隐形的 bug；对 `/gacha/redirect` 一次性入口失效改为明确中文引导；代理层新增旁路 `/gacha/get_list` 实时 Bearer 凭据并兼容 Session 0 加速器拉起的游戏/CEF 子进程；加上 `ProxySessionDiagnostics` 脱敏诊断计数器，停止捕获 0 记录时直接给出 6 类定位提示。单测也顺势涨到 **99 passed**。
- **平安夜的 CVE 精准豁免门禁（12.24 早）**：12 月 22 日新披露了 Pillow `<=13.0.0` 的 `PIL.ImageMath` 整数除法漏洞（`CVE-2026-137940` / `GHSA-rr9w-vmjp-9cg9`），而 PyPI 上当时还没有修复版。我没有简单关掉审计，而是在 `pip-audit` 里只对这一条公告加临时 `--ignore-vuln` 豁免，同时在回归测试里加了一条**源码扫描断言**，机器级确保 `src/silver_palace/` 永远不导入或调用 `PIL.ImageMath`——漏洞在项目里直接不可达。

## 平安夜顺手交掉云计算课程设计

12 月 24 日中午把 [cloud-computing-lab](https://github.com/Heluowen/cloud-computing-lab) 的课程设计选题一整个落在了 `webapp/` 目录下：一套完整的 **Docker 多容器 Web 应用集群**（`Flask + MySQL + Redis + Nginx + Loki/Promtail/Grafana`），包含后端健康检查、固定 3 副本、显式网络，以及轮询 / IP 哈希 / 权重三种可实测的负载均衡配置。

紧跟着又把选题一后端的参数校验、Redis 缓存降级、前端 HTML 转义，还有实验三 `app.py` 的 ASCII 手机号校验、快递公司白名单、`secrets` 取件码和 Redis 事务管道全修了一遍，晚上顺手把仓库里冗余的 `webapp/操作步骤.md` 清掉收工。

## 接下来

- 2026 年只剩最后几天了，准备挑个晚上写一份 **2026 年度小结**
- 按路线图启动 `SilverPalace-Toolkit` 的 `v1.1`
- 圣诞快乐，今天早点歇着不写代码啦 🎄
