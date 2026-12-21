# 桃花源记 · 武陵春

**AI+教育探索 6.3 astra**

沿着清晨的山溪划船，留意第一片漂过来的桃花。穿过山洞、进村赴宴，回程时在树干上刻下自己的记号。等你再次逆流而上，还能认出原来的路吗？

[下载离线体验包](https://github.com/zhr0313/taohuayuan-wuling/releases/download/v1.0.0/wuling-spring-offline.zip) · [全篇实机走读](https://github.com/zhr0313/taohuayuan-wuling/releases/download/v1.0.0/wuling-spring-walkthrough-1080p.mp4) · [全篇纯画面](https://github.com/zhr0313/taohuayuan-wuling/releases/download/v1.0.0/wuling-spring-cinematic-1080p.mp4) · [全部附件和校验值](https://github.com/zhr0313/taohuayuan-wuling/releases/tag/v1.0.0)

![穿过狭窄的山洞，白鹭掠过桃树，村舍与远山渐次展开](previews/valley-reveal.gif)

| 忽逢桃花林 | 桥上相逢 |
| :---: | :---: |
| ![小舟转过山弯，两岸桃花迎面而来](previews/peach-bend.gif) | ![走近木桥，与村民迎面相逢](previews/bridge-meeting.gif) |

| 村老作揖 | 处处志之 |
| :---: | :---: |
| ![村老抬手作揖，迎接远客](previews/village-welcome.gif) | ![离村时，在树干上刻下一条小鱼](previews/tree-mark.gif) |

<details>
<summary>再看四幕　鸡犬相闻 · 村中家宴 · 寻向所志 · 雾中迷路</summary>

| 鸡犬相闻 | 村中家宴 |
| :---: | :---: |
| ![村里的鸡犬在屋舍旁活动](previews/village-life.gif) | ![随村人入席，看桌上的酒食](previews/family-table.gif) |

| 寻向所志 | 遂迷，不复得路 |
| :---: | :---: |
| ![沿溪折返，找到树上熟悉的鱼形刻痕](previews/find-mark.gif) | ![水雾笼罩归途，再也找不到来时的路](previews/lost-in-mist.gif) |

</details>

## 亲自走一遍

解压离线体验包，用支持 WebGL 2 的桌面 Chrome 或 Edge 打开 **桃花源记·武陵春.html**。主网页内嵌了场景和声音，断网也能玩。包中另外十个小网页可以从山弯、洞口、木桥或渡口等位置进入，请和主网页放在一起。

- 点击下方金色按钮，跟着渔人读完五章、21 段原文。点击场景里的景物，可以回到对应原句。
- 用 **W A S D** 行走或划船，鼠标拖动环顾，**R** 回到当前原句，**E** 打招呼，**C** 近看人物，**H** 收起文字。
- 在「章节」中调整画质，打开右上角「山音」听溪声、鸡鸣犬吠和雨声。更多玩法见[体验说明](体验说明.txt)。

## 两份全篇实录

两份视频记录同一次走读，均为 03:46、1920 × 1080、30 fps。实机版保留原文、交互和人物对白，纯画面版保留三维场景。两版均含游戏环境声、章节和可切换的中文字幕，没有旁白。录制使用固定时间步，播放帧率不代表设备实时帧率。

| 起点 | 章节 | 可以留意的细节 |
| --- | --- | --- |
| 00:00 | 缘溪遇林 | 雾中来花，船过山弯 |
| 00:26 | 舍船入洞 | 初极狭，才通人 |
| 00:46 | 桃源人家 | 木桥、田间村民与鸡犬 |
| 01:20 | 避秦旧事 | 村老相邀，席间问讯 |
| 02:22 | 再寻无路 | 亲手留记、逆流折返与最后的渡口 |

[原文字幕](recording/wuling-spring.zh.srt) · [逐段时间线](recording/timeline.json) · [录制与验证](recording/README.md)

## 从源码构建

需要 Node.js 22 或 24、npm 和 Python 3.9 以上版本，命令行中应能调用 `python3`。在仓库根目录运行以下命令。

```sh
npm ci
npm run package
```

打开生成的 `成品/桃花源记·武陵春.html`，或将同目录的离线体验 ZIP 复制到其他电脑。只生成单页时运行 `npm run build`。构建已包含所需网格、纹理和声音，无需安装 Blender。

运行 `npm test` 可核对发布版网页的 SHA-256 和录制时间线，并复验离线包与字幕。改动场景或代码后，网页校验值会随之改变。需要实际走完全篇时，在本机安装 Chrome，构建后运行 `npm run walk`。

| 路径 | 内容 |
| --- | --- |
| [src](src/) | Three.js 场景、角色动画、学习交互、路径、着色器和界面 |
| [assets](assets/) | 场景网格、人物数据、纹理、环境声和第三方许可 |
| [tools](tools/) | 村舍及山洞 Blender 工程，角色、动作和声音处理脚本 |
| [recording](recording/) | 走读脚本、实录时间线、字幕和场景测试 |

花瓣、人物身份、刻痕和雨中渡口等细节是对原文的情境演绎。原文没有说明为何再次寻路会迷失。第三方数据、声音及组件来源见[素材与署名](素材与署名.txt)。
