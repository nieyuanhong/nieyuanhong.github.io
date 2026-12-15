# mount ~/world · 互动菜单与彩蛋查阅手册

2026-12-14 · 收尾归档文档，记录个人站首页 MountOS 互动系统的全部挂载点、语言别名、命令、视觉联动与源码落点，方便后续维护与查阅。

---

## 1. 挂载点与视觉联动总表

首页共 **12 个场景挂载点** + **首页最新 4 篇文章软盘**（自动读取 Hugo 最新 4 篇的 `volume` 字段，当前为 `SF-08` / `AR-07` / `WB-06` / `DF-05`）。

| 挂载点 ID | 常用语言别名 | 画面物件 | 卸载 / 交互后的实际变化 |
|---|---|---|---|
| `studio` | — | 工作室墙壁、窗框与木桌 | 卸载后露出完整窗外山水；桌上其余仍挂载的物件进入**错相位轻度失重漂浮**，终端提示独立挂载点不归牛顿管；小猫切到前景无遮挡空位漂浮。 |
| `landscape` | `/mnt/world` | 窗外雪山与湖面（软盘卷） | 点软驱/软盘或 `umount landscape` 弹出软盘，窗外切换为像素网格虚空，工作室保持不动；若房子也已卸载，底层露出极淡的 `~` 虚线基线。 |
| `lua` | `moon` | 夜间窗外弯月与湖面月影 | 独立图层；**夜间模式**下卸载会摘掉天空中的弯月与水面倒影，只剩星空和雪山。 |
| `machine` | — | 复古 CRT 主机与键盘 | 若橘猫正趴在显示器上，卸载会报 `Target busy: cat (PID 9)`；挪走猫后主机消失，终端继续留在桌前贝壳里。 |
| `cat` | — | 橘猫（PID 9） | 占用显示器；可用 `pspsps` 挪位、`cat --sleep` 打盹、点击摸猫唤醒。卸载后不可见且不再占用设备。 |
| `library` | — | 桌面精装书堆与首页文章架 | 卸载后隐藏首页文章列表（归档页与文章直链不受影响），敲 `man` 会提示手册库已卸载。 |
| `coffee` | `java` | 印有 `JAVA` 的搪瓷咖啡杯与热气 | 卸载后报 `OutOfCoffeeError`，触发低咖啡因模式（CRT 变淡、光标与漂浮动画变慢）；重挂提示 `JVM warming up...`。 |
| `lamp` | `ruby` | 直立柱黄铜台灯 + 钻石切割红宝石水晶灯体 | **夜间模式**下卸载会显著压暗房间与桌面亮度，仅保留 CRT 绿屏与窗外月光。 |
| `garden` | `node_modules` / `node` / `npm` | 窗台绿植（花盆印绿色六边形） | 卸载提示 `Freed 4.8 GiB`；在 `df -h` 中显示占用 `4.8 GiB (node_modules)`。 |
| `mouse` | — | 三模鼠标（支持翻转面板） | 点鼠标或敲 `mouse` 打开底部面板，支持切换 `usb` / `bt` / `2.4g` 与插拔 USB 接收器。 |
| `python` | `cable` | 蓝黄双色像素小蛇鼠标线 | 仅在主机、鼠标都在且为有线模式时绘制；卸载会断开有线鼠标并提示 `ModuleNotFoundError: No module named 'cable'`。 |
| `shell` | — | 桌前小像素海螺 | 点击直接呼出 MountOS 终端（主机卸载后仍可用）；单独执行 `umount shell` 会报 `Device busy: you are typing inside this shell.`。 |

---

## 2. 全部支持命令与彩蛋速查

### 基础与挂载命令

| 命令 | 效果 |
|---|---|
| `ls` / `ls ~/library` | 列出全部挂载点或当前文章库软盘 |
| `mount` | 列出当前已挂载路径（只读模式会标注 `(ro)`） |
| `mount <name>` / `umount <name>` | 装卸任意物件、语言别名或文章卷号（如 `umount java`、`umount SF-08`） |
| `mount -a` / `umount -a` | 全部挂载 / 全部卸载（空世界露出 `~` 基线） |
| `mount ~/world` / `reboot` | 恢复完整初始世界（`Welcome home.`） |
| `umount /` | 彩蛋：`Cannot unmount root. You are standing on it.` |
| `mount /dev/fd0 /mnt/world` | 经典命令，重新挂载窗外山水 |
| `clear` / `help` / `exit` | 清屏 / 帮助 / 退出终端并还原阅读视图（`Esc` 同效） |

### 进程、设备与彩蛋命令

| 命令 | 效果 |
|---|---|
| `lsof` / `ps` | 查看橘猫进程 `PID 9` 当前占用位置 |
| `pspsps` | 叫猫换位置（显示器 → 桌角 → 前景空位 / `~` 基线） |
| `cat` / `cat --sleep` | 逗猫（只读模式下回 `Meow (immutable).`）/ 让猫打盹 |
| `cat /etc/motd` | 输出隐藏欢迎语 |
| `cat coffee` / `node_modules` / `ruby` / `python` / `shell` / `lua` | 各物件专属一句吐槽 |
| `df` / `df -h` | 混搭单位磁盘占用表（`14.8 GiB`、`4.8 GiB`、`350 mL`、`5.2 kg`、`12 W`、`1 moon` 等） |
| `mount -o ro ~/world` / `mount -o rw ~/world` | 切换只读 / 可写挂载；只读状态下拒绝一切装卸、拨开关和赶猫 |
| `man` | 列出隐藏命令清单（卸载 `library` 后报找不到手册） |
| `java` / `python` / `ruby` / `node` / `npm` / `lua` | 与桌面当前挂载状态联动的语言彩蛋（卸载后如 `lua` 返回 `lua: nil`、`java` 报 `OutOfCoffeeError`） |
| `neofetch` / `uname` / `whoami` / `pwd` / `ls -la` / `echo` | 动态系统信息与权限列表（只读模式下 `ls -la` 全显示 `dr--r--r--`） |
| `sudo` / `rm -rf /` / `vim` / `cd` | 常见终端本能输入的彩蛋回复 |
| `mouse` / `mouse usb\|bt\|2.4g` | 翻转三模鼠标面板 / 切换连接模式 |
| `receiver in\|out` | 插拔 2.4G 接收器 |

---

## 3. 状态、语言与交互边界

- **状态保留规则**：站内阅读文章后返回首页，通过 `sessionStorage` 延续当前拆装进度；浏览器刷新即彻底重置为初始世界；不写 Cookie。
- **自动 + 手动中英文切换**：
  - 访问根路径 `/` 由 [alias.html](../layouts/alias.html) 按 `localStorage['lang']` → 浏览器 `navigator.languages` → 英文兜底自动跳转；
  - 点击导航栏 `EN` / `中文` 由 [site.js](../static/site.js) 记住偏好；直接访问 `/zh/...` 或 `/en/...` 链接不劫持跳转。
- **无障碍与降级**：支持键盘 `Tab` 补全与 `↑/↓` 命令历史；手机端点击画面物件与建议按钮可全程零打字操作；遵守 `prefers-reduced-motion`。

---

## 4. 核心源码落点

| 文件 | 职责 |
|---|---|
| [artwork/studio.py](../artwork/studio.py) | 800×232 日夜像素图层程序化绘制脚本（执行 `python artwork/studio.py` 即可重绘全部 12 组日夜 PNG） |
| [layouts/_partials/world.html](../layouts/_partials/world.html) | 首页场景图层、可点热区、MountOS 终端与挂载表模板 |
| [static/world.css](../static/world.css) | 透视坐标、小猫防重叠落脚位、拆房失重漂浮、夜间 Ruby 暗灯、Java 低咖啡因与移动端适配 |
| [static/world.js](../static/world.js) | 命令解析、语言别名、只读模式、`df -h` / `man` / `cat` 彩蛋与状态恢复 |
| [layouts/alias.html](../layouts/alias.html) & [static/site.js](../static/site.js) | 根路径浏览器语言自动分流与手动语言/夜间模式记忆 |
