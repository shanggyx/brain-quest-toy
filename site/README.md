# 脑力大冒险独立站

本目录提供独立站的开发和测试源码。Windows 离线启动器与 ZIP 不包含服务器，直接玩请看[离线版](../README.md)。本机站点默认只监听回环地址，仓库不包含用户数据、管理员密码、运行日志或数据库备份。

## Windows 首次启动

1. 准备 JDK 21 和 Maven 3.8+。设置 JAVA_HOME，将 mvn.cmd 加入 PATH，或将两个发行版分别解压到本目录下的 `.local/jdk-21*` 和 `.local/apache-maven-*`。把 PostgreSQL 17 Windows 发行版解压为 `.local/pgsql`，保留 bin、lib、share。启动器会初始化独立数据库，无需另装系统服务。
2. 两个默认判题节点需要 Windows 10 或更高、Node.js 24、Python 3 及 Playwright 的 Chromium。进入 site 执行以下命令。只试账号、存档和普通练习时，可跳过前两条命令，改用 `.\local.ps1 -Build -Nodes 0`。

```powershell
npm install --no-save --package-lock=false playwright@1.61.1
npx playwright install chromium
.\local.ps1 -Build
```

3. 等待 Ready，打开[本地试玩站](http://127.0.0.1:18088/)。之后可用 **start.cmd** 启动，**stop.cmd** 停止。关闭网页不会停止进程。首次运行需要下载 Java 构建依赖。

使用非默认安装位置时可设置 QUEST_MAVEN、QUEST_PYTHON、PW_MODULE、CHROMIUM_PATH，分别指向 mvn.cmd、python.exe、Playwright 模块目录和兼容的浏览器可执行文件。也可把这些键及对应的绝对路径写入 `.local/tools.json`。环境变量优先，该文件不提交到仓库。

## 试玩路径

1. 以游客身份进入首页，可以直接玩。单独打开项目根目录 index.html 仍是离线版，不带账号菜单。
2. 点右上角注册，输入用户名、密码和昵称。勾选「开启云存档」后，游戏会同步当前档的草稿、错题、战绩、技能及进度。选项默认关闭。浏览器端会保留本机副本，退出账号不会清除副本。请避免在公用电脑输入私密信息。
3. 开始闯关，中途回首页，等状态显示「已同步」。在另一浏览器或隐私窗口用同一个网址、账号和档位登录，点「继续上一局」。本机的 127.0.0.1 地址不能供另一部手机直接访问。并发冲突会让玩家选择要保留的版本。
4. 结算后打开「排行榜」。按北京时间周一开始的周统计，取一个账号跨六档的最佳成绩，同分取较短作答时间。测试库和试玩库互相独立。
5. 点个人头像管理昵称、头像、同步、邮箱与登录设备。测试验证码写在 site/.local/mailbox-18088 下最新的 JSON 文件，10 分钟内有效。仅本地演示，未接 SMTP。重置密码会撤销该账号的会话。
6. 管理员用户名为 admin。首次初始化的随机密码仅存于 site/.local/admin-password。通过普通登录窗口登录后点「管理」。修改该文件不会重置数据库里已有的管理员密码。不要公开密码、开发邮箱或备份文件。

## ACM 排位与资料审核

- 登录后点首页「ACM 排位」，选择 A 到 F 中的一题。排位与练习草稿分开，排位草稿只保存在当前账号、档位和浏览器。普通练习、自测、闯关都走本地评测，只有「提交复判」向评测队列发送当前版本的源码。开启云存档后，普通练习草稿和闯关存档仍按用户设置单独同步。
- 排位每周一北京时间 00:00 重新计分。首版固定六题，三档各两题，首次通过每题分别得 100、150、200 分。每周更换其中三组隐藏数据。只统计服务端通过的记录，其他成绩仍在娱乐周榜。退出页面后可在「最近提交」查结果。
- 个人资料里可上传头像、恢复预设。昵称与自定义头像先审后展示。首次审核期间公开榜使用临时名和预设头像，更新审核期间沿用原有审核通过的内容。管理员从「管理 → 审核昵称和头像」进入，逐项核对用户名、昵称、图片，可拒绝并说明原因。用户被封禁后不再提供公开头像和排名。
- [排位、压测与审核报告](./RANKED-REPORT.md) 列出实测口径、审核能力及公开部署前需要补的环节。

## 本机运维

在 site 目录使用 PowerShell，常用命令如下。

```powershell
.\local.ps1
.\backup.ps1 -Force
.\restore-test.ps1 -Force
.\verify.ps1
.\local.ps1 -Stop
.\local.ps1 -Build
```

- 默认主库 quest 与验收库 quest_test 共用 PostgreSQL 17 的 127.0.0.1:55440。Java 应用分别使用两个低权限数据库角色，建表和备份由本机启动脚本另行处理。每次启动自动创建缺失的表。修改数据库结构前请先备份，已有表的迁移应写成可重复执行的 SQL。
- 主站 18088，验收 18089。verify.ps1 会创建测试账号、写入验收数据，最后停止验收实例。请勿将测试地址指向生产环境。验收使用 Node 24、Playwright 及 Chromium。脚本优先读取 PW_MODULE 和 CHROMIUM_PATH，未指定时使用项目依赖。
- 服务日志在 .local/site-18088-*.log、.local/error-18088-*.log 和 .local/node-18088-*，定时备份日志在 .local/backup-18088.log 和 .local/backup-error-18088.log。启动时做一次备份检查，进程存活期间每小时检查，上一份完整备份未满 24 小时则跳过。备份不会自动清除，试玩库保存在 .local/backups 下，验收库单独保存在 .local/test-backups 下。定期做异机加密副本并检查磁盘空间。
- restore-test.ps1 用另一个临时数据库恢复并核对主要表行数，完成后只删除该次创建的验证库。它不会把旧数据覆盖回试玩库。
- 代码、资源、日志分开管理。Java 和页面清单、运行资源变化后需重启，Java 重新构建请先关停两个使用该 JAR 的站点，再加 -Build。浏览器的游戏脚本按需从 ../game 加载，公开运行资源在 ../runtime 下，二者需保持目录结构。可选的 std-pch.js 缺失时会使用普通编译。
- 如需将打包的 Spring Boot 应用部署到另一环境，工作目录为 site，配置 DB_URL、DB_USER、PGPASSWORD、SITE_ORIGIN、JWT_SECRET（至少 32 随机字节的 Base64）以及可选的初始 ADMIN_PASSWORD。先由迁移账号依次执行 src/main/resources/schema.sql 和 ranked.sql，授予应用账号所需的表读写及序列使用权限，并设置 SPRING_SQL_INIT_MODE=never。独立部署还需配置 HTTPS 反向代理、可靠的真实客户端限流、备份及邮件服务。

最新优化与隔离效果见[判题性能复测](./JUDGE-PERFORMANCE.md)。这个报告采用相同的六波新源码负载，另列重复提交。

## 判题节点

默认用本机的两个 Node 进程，每进程一个执行槽位。需要 Node.js 24、Playwright 和兼容的 Chromium，按上文安装或配置相应路径。要求 Chromium 沙箱可用。Windows 启动器还需要 Python 3（仅标准库）。可以用 QUEST_PYTHON 指定 python.exe。每个节点在单独的 Windows Job 中运行，默认限制 1536 MiB 提交内存和 32 个进程。脚本在 .local 下生成每个库独立的 judge 密钥，切勿把这个目录映射到网站或提交到仓库。

```powershell
.\local.ps1 -Nodes 2
# 只启动 API 时用 -Nodes 0，随后通过以下命令补上节点
.\local.ps1 -NodesOnly -Nodes 2
# 限制整套服务并压测，在独立的 18090、55441 端口运行
.\benchmark.ps1 -Python python.exe -Waves '2,4,6,8,24,6'
```

- 跑压测前先构建正常的站点 JAR。Python 需包含 pywin32。压测脚本用独立数据库、模拟账号和 2 个节点，向 18090 发请求，结束后停止该套服务。用 .local/bench.json 查看每份任务和分位数，用 .local/limit.json 查看 Windows 作业统计。
- Windows 下单独的节点从 site 目录执行 `python guarded-node.py node.exe worker.cjs node-3 18088`，设置 QUEST_JUDGE_KEY 与 API 一致。每个节点用不同的名字。在独立主机上还要设置 QUEST_JUDGE_ORIGIN 为内部 HTTPS 地址，部署同一版本 game 和 runtime。只在私网受控入口开放 /internal/judge/*，公网代理应明确拒绝这些路由。当前默认绑定回环地址，未配置远程网络。
- 复测缓存命中可在一轮常规压测后执行 `.\benchmark.ps1 -Waves '6,6,6' -Repeat -OutputFile repeat.json`。同一账号的编译缓存留在单个节点的内存里，新启动的节点会重新预热。软件仅缓存编译结果，判题始终重新执行。
- 领取时数据库锁定单行并跳过其他节点持有的行。若节点掉线，30 秒租约到期可由其余节点重领。没有在线节点时拒收新任务。每账号最多同时 3 份、每分钟 6 份，全站未完成上限 100 份。近期任务没有结果时先查看节点日志和队列，避免不断重投。

## 接口和代码入口

- src/main/java/quest/Application.java 配置页面入口、静态资源、Spring Security 和请求保护。
- Accounts.java 实现账号、JWT、刷新凭据轮换和设备撤销。Recovery.java 实现本地验证邮件与密码找回。QuestApi.java 处理存档乐观并发、周榜和后台管理。
- public/site.js 负责站点启动和内存令牌。public/portal.js 与 portal.css 提供账号和管理界面。public/cloud.js 负责浏览器与数据库同步，public/sw.js 仅缓存带内容校验的公开运行文件。
- 详细验收见 [本地验收报告](./REPORT.md)。
