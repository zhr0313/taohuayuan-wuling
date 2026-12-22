# 寻访桃源人 · 角色制作

[返回走读](../../README.md)　[人物数据](../../assets/company/)　[村老骨骼与表情](../../assets/elder/shanweng.glb)　[表演时间线](../../recording/people.json)

## 从游戏中的动作找到源码

「垂髫男童」问鱼有多大时，两手会跟着问句拉开。「垂髫女童」说到送花时，会把枝条举到眼前。「浣衣人」与「女主人」是同一个人，溪边和席间各有一句对白。

| 想改的部分 | 在哪里找 |
| --- | --- |
| 谁在说话，如何切到近景 | [game.js](../../src/game.js) 和 [closeup.js](../../src/closeup.js) |
| 台词、字音、神情和手势 | [对白轨](../../assets/company/dialogue.json)、[音频时钟](../../src/elder-voice.js)、[动作](../../src/utterance.js) |
| 眼神、面部、头发 | [fixation.js](../../src/fixation.js)、[expression.js](../../src/expression.js)、[portrait.js](../../src/portrait.js)、[combing.js](../../src/combing.js) |
| 肩、肘、腕、步态和布料 | [actor.js](../../src/actor.js)、[stride.js](../../src/stride.js)、[cloth.js](../../src/cloth.js) |
| 村老的行走、落座、对白 | [elder-rig.js](../../src/elder-rig.js) 和 [十段声音](../../assets/elder/) |

村老的独立 GLB 有 26 个关节和 16 组形态键，游戏在运行时安排走路、注视和手势。其余 18 人用各自的原创肖像作图像条件，经 TripoSG 重建头部与头饰。再把面部配准到 MPFB 网格，保留眼睑、唇缝和喉部的形变空间。身体采用游戏里的关节、衣料与道具系统。每个人的头部重建来自单视图，侧面和背面有推断和补形。

| 编号 | 角色 | 编号 | 角色 | 编号 | 角色 |
| --- | --- | --- | --- | --- | --- |
| 01 | 纺妇 | 07 | 西卫 | 13 | 采桑人 |
| 02 | 村中青年 | 08 | 刘子骥 | 14 | 樵夫 |
| 03 | 浣衣人、女主人 | 09 | 寻路人 | 15 | 田间农人 |
| 04 | 邻翁 | 10 | 随从 | 16 | 摘花人 |
| 05 | 太守 | 11 | 垂髫男童 | 17 | 过桥的菜农 |
| 06 | 东卫 | 12 | 垂髫女童 | 18 | 白发阿婆 |

## 可选的模型与声音输入包

从根目录直接执行 `npm ci` 和 `npm run package` 就能重建游戏。只有编辑头形、发饰或口型时才需要[角色制作输入包](https://github.com/zhr0313/taohuayuan-wuling/releases/download/v1.1.0/wuling-spring-people-inputs.zip)。在本目录解压，得到 `art/company` 和 `work/company` 两个目录。包内有选用的 18 张 AI 原创参考肖像、参考点、TripoSG 精简表面、清理后的发壳、头巾配色、19 段合成对白和逐字对齐数据。模型权重与原始推理缓存不随包分发。

在 `tools/people` 内运行下列命令。网格制作需要 C++17 编译器，在 macOS 上分别使用 Python 3.11 和 Python 3.12。网格与口型各用独立环境，避免 NumPy 版本冲突。输出保存在 `work/rendered`，不会修改正在使用的角色。

```bash
python3.11 -m venv work/fit
work/fit/bin/python -m pip install -r requirements-fit.txt
work/fit/bin/python -B ensemble/crown.py 9
work/fit/bin/python -B ensemble/clearance.py

python3.12 -m venv work/audio
work/audio/bin/python -m pip install -r requirements-audio.txt
work/audio/bin/python -B ensemble/mix.py
```

- 将 `9` 换为 `{1..18}` 可在 Bash 中重做全部角色。`register.py` 将参考点和重建体配准到可驱动的人脸。`material.py` 烘焙中性肤色，`crown.py` 生成发壳、配饰和发丝的贴合数据。02 与 17 号的头巾保留已选用的顶点配色。指定 `REPAINT=1` 可用当前染色参数重算。
- `mix.py` 需要 FFmpeg 和 libmp3lame，按 `actual/sync.json` 的选段、停顿及人工校正时间合成运行素材。`viseme.py` 每秒写入 60 组下颌、分唇、圆唇、展唇、闭合、提唇、收唇和强度。`v3` 和 `v23` 分别对应家宴与浣衣。换词时要同步核对字序、时长和手势。
- 确认效果后，把角色的 `.shape`、`.crown`、`.json`、`.jpg` 和 `-hair.jpg` 成套复制到根目录 `assets/company/`。更新对白时一并复制 MP3 与 `dialogue.json`。执行 `npm run build` 后用 `node recording/company-cameos.cjs` 更新头像，最后执行 `npm run package`。

## 从图像重新推理

更换输入肖像时，使用独立工作副本，保留已有的源数据。处理过的网格已在输入包中，按上面的步骤调整发饰和表情时可省略推理。

- `tools/fetch.py sg` 按固定版本取得 TripoSG 代码和权重。`tools/requirements-apple.txt` 记录了推理环境。示例命令为 `python3 tools/sg.py --device mps --steps 50 --resolution 512 company/p09`，种子 42、CFG 7、2,048 个潜变量。改图后使用干净的潜变量缓存。
- `ensemble/scan.py 9` 生成配准表面。`ensemble/measure.py` 无参数时重取所有参考点，带 `9` 时更新该重建表面。特征识别使用单独的 MediaPipe 0.10.21 环境。测量表按顺序更新。
- `tools/get_voice.py` 与 `tools/get_voice.py --align` 分别取回 Qwen3-TTS VoiceDesign 和 ForcedAligner。`ensemble/voices.py` 中的 `speak` 和 `align` 对应合成和对齐。原制作环境为 Apple Silicon 和 mlx-audio 0.6.12。改动语音后，逐句试听和复核配音时间轴。
