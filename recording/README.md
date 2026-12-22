# 从离线网页录制

从仓库根目录执行。需要 Chrome、FFmpeg、ffprobe 和含 NumPy 的 Python 3 环境。FFmpeg 需支持 libx264 与 AAC。发布用的视频在游戏高清档下以固定时间步逐帧采集，实际操作时的帧率随设备和画质而变。预留几 GB 空间放原始画面、音轨和截图。

## 五章连续走读

```sh
npm ci
npm run package
npm run walk
npm run record
python3 -B recording/package_walk.py
python3 -B recording/verify_walk.py --decode
```

- `journey.cjs` 用实时浏览器时钟走完 24 次停留、21 处原文、自测及重读。局部回归可运行 `node recording/grotto.cjs` 和 `node recording/trace-check.cjs`。
- `walkthrough.cjs` 逐帧记录同一次走读的界面、三维视图、听者位置、对白起止和三次刻痕。最后调用 `mix_walk.py`，按实际触发时间把 10 段人物对白和 Web Audio 场景声混到一起。
- `package_walk.py` 生成五章、40 条原文字幕、`dist/full.mp4`、`dist/cinema.mp4` 和 `dist/text.vtt`。界面版默认关闭字幕轨，纯画面版默认开启。网页上的情境对白与原文字幕分开保留。
- `verify_walk.py` 检查分章、字幕、封装前后视频流及两版音轨。加 `--decode` 完整解码每个流。录制过程中间文件在 `test/`。

[全文时间线](timeline.json)与[原文字幕](wuling-spring.zh.srt)对应 v1.1.0。旧版录制和校验脚本保存在 [v1.0.0](https://github.com/zhr0313/taohuayuan-wuling/tree/v1.0.0/recording) 快照中。

## 寻访桃源人

```sh
bash recording/company-qa.sh
npm run record:people
python3 -B recording/verify_people.py
python3 -B recording/preview_people.py
```

- `company-qa.sh` 串行执行离线包快捷入口、全文、横屏与竖屏模拟、切换人物、街头对话、发音和动作采样等检查。只做人物测试可以运行 `npm run test:people`。验证两版影片需要完整测试记录。
- `record:people` 在游戏中按顺序切换 20 次相遇，关闭界面，保留原镜头、原动作和音轨。输出到 `成品/`。两版都有章节，1080p 版可开关中文字幕，720p 版把角色和对白直接排在画面中。
- `verify_people.py` 将导出片中的声音与每句配音的波形比对，核对下颌曲线、字幕和章节。它检查的是录制后的时间轴，播放设备可能另有延迟。
- `preview_people.py` 从 1080p 人物实录中提取四段 GIF。全篇录制完成后，可追加 `--cinema dist/cinema.mp4` 一并更新桥头、村口、迎客和家宴的四段动图。重新录制后，浏览器、显卡、字体、音频编解码器版本等可能影响导出结果。

[人物时间线](people.json)记录角色编号、场景、起止帧和对白开始帧。[情境字幕](people.zh.srt)是对古文场景的演绎。
