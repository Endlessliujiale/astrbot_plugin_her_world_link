# 小世界 · Her World

一个可以住进去的 3D 微缩小镇：樱花街、便利店、咖啡店、书店、公寓、公园、神社，还有一个会自己生活、会打工、会吃饭、会坐秋千的 Q 版猫娘。

这个仓库是 **AstrBot 插件 + 本地 Three.js 小世界** 的开源版，不包含任何个人定制内容（例如私人投影、个人存档、私人昵称）。

![小镇全景](docs/screenshots/town.jpg)

## 截图

| 便利店 | 咖啡店 |
| --- | --- |
| ![便利店](docs/screenshots/konbini.jpg) | ![咖啡店](docs/screenshots/cafe.jpg) |

![她的房间](docs/screenshots/apartment.jpg)

## 有什么

- **一座可以走进去的小镇**：主街、樱花河、铁路道口、公园、神社、车站、图书馆和 13 个室内场景。
- **Q 版猫娘**：待机、走路、坐下、躺下、吃饭、睡觉、打工、撑伞、被摸头时的表情和动作。
- **真实时间**：小镇时间和本机时间 1:1 同步，昼夜光照、天气、雨丝、水洼和气温都会变化。
- **她自己的安排**：早上起床、白天出门、傍晚散步、晚上回家；也可以读取可选的动态生活插件时间线。
- **小金融系统**：钱包、饱食度、背包、打工工资、买饭、投喂、流水记录。
- **菜谱解锁**：一开始只会几道家常菜，靠打工次数和「吃过什么东西」慢慢解锁新菜；冰箱里有食材才能做，做好会放进冰箱或趁热吃掉。
- **镇上有人也有猫**：每家店都有当班店员；14:30 便利店换关东煮时，三花猫会蹲到门口，可以蹲下来喂它，好感、流水和长期记忆都会记一笔。
- **打赏**：聊天里直接说「打赏你 100」就行，不用指令；也可以在小世界页面里点打赏。钱会真的进她的钱包，她会用自己的语气回应。
- **工资不糊涂**：钱包、打工进度和到账提醒读同一份状态，买得起就一定买得成，工资到账会有明确提示。
- **家具交互**：床可以躺下/睡觉，沙发和椅子可以坐，秋千可以坐上去荡，柜台/书架/冰箱/ATM 等可以靠近使用。点击家具或按 `F`。
- **AstrBot 联动**：她能知道自己在哪、在做什么、身边有什么；可以自己走、睡觉、吃饭、打工、用家具；也可以把真实画面送进模型。
- **第一人称视角**：右上角「她的眼睛」，用她的视角看小镇。
- **纯本地**：默认只监听 `127.0.0.1`，不需要联网服务，不上传任何数据。

## 快速开始

### 方式一：作为 AstrBot 插件（推荐）

1. 把整个仓库放进 AstrBot 的插件目录，例如：
   ```text
   C:\Users\<你>\.astrbot\data\plugins\astrbot_plugin_her_world_link\
   ```
2. 重启 AstrBot，或在 Dashboard 里重载插件。
3. 插件默认 `auto_start_world: true`，会自动在后台启动 `server/server.py`。
4. 打开 <http://127.0.0.1:8770/>。

插件设置里可以改：

| 配置 | 说明 |
| --- | --- |
| `world_url` | 小世界地址，默认 `http://127.0.0.1:8770` |
| `auto_start_world` | 插件启动时自动拉起小世界，默认开启 |
| `world_dir` | 包含 `server.py` 的目录；留空则用插件目录下的 `server` |
| `world_python` | 启动服务用的 Python；留空则用 AstrBot 自带 Python |
| `life_state_path` | 可选的 `astrbot_plugin_dynamic_life_state/life_state.json` 路径 |
| `inject_enabled` | 把她的位置/动作注入对话，默认开启 |
| `vision_frames` | 把小镇真实截图送进模型，默认开启 |
| `proactive_reactions` | 你在小世界里摸她/逗她时，让她主动说一句 |
| `user_name` | 她对你的称呼；留空则用消息昵称 |

### 方式二：单独运行

需要 Python 3.10+，服务端只使用标准库。

```powershell
cd her-world-open
python server/server.py
```

然后打开 <http://127.0.0.1:8770/>。

可选环境变量：

```powershell
$env:HER_WORLD_PORT = "8770"          # 换端口
$env:HER_WORLD_LIFE_STATE = "C:\...\life_state.json"  # 可选，动态生活时间线
$env:HER_WORLD_DATA_ROOT = "C:\Users\<你>\.astrbot\data\plugin_data"  # 可选，AstrBot 数据根目录
```

## 操作

- **拖动鼠标**：环绕观察；**滚轮**：拉近拉远
- **点击地面**：让她走过去；**双击空白处**：镜头回到她身边
- **点击她 / T**：打开对话
- **点击店门 / E**：进入或离开建筑
- **点击家具 / F**：坐下、躺下、睡觉、荡秋千、使用柜台等
- 右上角：她的眼睛 / 现实时间 / 画质 / 说明
- 左上角：时间、位置、心情、天气、钱包、饱食度

床的交互是循环的：`躺下 → 睡觉 → 叫醒 → 起身`。秋千会实时前后摆，腿也会跟着晃。

## 聊天里能做什么

命令：

```text
/小世界            她现在的状态
/看她看见的        发一张她此刻看到的小镇画面
/去 咖啡店         让她自己走过去
/钱包              看她的余额和最近流水
/打工              去便利店打一份零工
/买 饭团           给她买吃的
/喂她 饭团         投喂
```

她也可以自己调用这些工具：

`her_world_look`、`her_world_go`、`her_world_see`、`her_world_use_furniture`、`her_world_sleep`、`her_world_wake`、`her_world_wallet`、`her_world_work`、`her_world_buy_food`、`her_world_eat`。

## 目录结构

```text
astrbot_plugin_her_world_link/
├─ main.py                  AstrBot 插件入口
├─ metadata.yaml
├─ _conf_schema.json
├─ world_client.py          HTTP 客户端
├─ pages/her_world/         AstrBot 插件页面
├─ server/
│  ├─ server.py             本地 HTTP 服务（默认 8770）
│  ├─ town_sim.py           常驻世界模拟：时间、天气、经济、家具、日程
│  ├─ bridge/               可选的数据适配器（humanoid_core / dynamic_life_state）
│  └─ world/
│     ├─ town.html          小镇页面
│     ├─ diorama.html       海边微缩
│     ├─ index.html         旧版互动页
│     ├─ js/                Three.js 场景、角色、家具、天气
│     └─ assets/
└─ docs/screenshots/        实机截图
```

## 接口

服务端默认只监听本机：

- `GET /state`：她的大脑状态
- `GET /town/perception`：第一人称感知
- `POST /town/perception`：页面回报画面/位置
- `GET /town/economy`：钱包、饱食度、背包、流水
- `POST /town/economy`：买饭、投喂、打工等
- `GET /town/frame/meta`、`GET /town/frame`：最新真实画面
- `POST /town/frame`：页面上传截图
- `POST /town/command`：去某地、摆姿势、睡觉、起床
- `POST /command`：兼容旧接口，也支持 `furniture` 动作

## 隐私

- 所有数据都在本机，默认不联网、不上传。
- 开源版不包含个人存档、个人截图、个人昵称和私人投影。
- `livingmemory` 与 `astrbot_plugin_dynamic_life_state` 都是可选联动；没装也不会影响小镇运行。
- 截图来自本地测试世界，只用于展示界面。

## 致谢与许可

- 3D 渲染：[Three.js 0.160.0](https://threejs.org/)（MIT）
- 聊天与插件框架：[AstrBot](https://github.com/AstrBotDevs/AstrBot)
- 小镇、角色、家具、天气和经济系统均为本项目原创代码。

MIT License，见 [LICENSE](LICENSE)。

这是一个虚拟角色项目，不包含任何真实人物。请在自己负责的环境里使用。
