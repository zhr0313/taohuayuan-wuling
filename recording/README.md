# 全篇录制与验证

从仓库根目录执行命令。安装桌面版 Chrome 和带 libx264、AAC 编码器的 FFmpeg，并确认能在命令行调用 ffprobe。完整录制会逐帧渲染，建议为中间视频和声音预留数 GB 空间。

```sh
npm ci
npm run package
npm run walk
npm run record
python3 -B recording/package_walk.py
python3 -B recording/verify_walk.py --decode
```

- `journey.cjs` 在无头 Chrome 中沿引导走完全篇。局部回归可另跑 `node recording/grotto.cjs` 和 `node recording/trace-check.cjs`。
- `walkthrough.cjs` 使用游戏内的采集时钟，同一帧分别保存操作界面和三维画面，并记录环境声与刻痕轨迹。中间文件在 `test/` 下。
- `package_walk.py` 按原始帧位置写入时间轴、五个章节和可切换字幕。默认产生 `dist/full.mp4`、`dist/cinema.mp4` 和 `dist/text.vtt`。
- `verify_walk.py` 核对封装前后的视频流、相同的双声道音轨、字幕全文、章节时刻和帧数。加上 `--decode` 会完整解码。

仓库中的 `timeline.json` 和 `wuling-spring.zh.srt` 对应 v1.0.0 的原片。原始帧流与临时录音可通过上述命令重新生成。若浏览器、字体、显卡或编码器版本改变，像素和视频文件的校验值可能发生变化。
