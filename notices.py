from pathlib import Path as P
import re
def attribution():
 credits='''桃花源记 · 武陵春
陶渊明《桃花源记》　第一人称三维阅读体验

文中的“问所从来”“咸来问讯”等由人物动作和情境对白演绎。服饰、人物身份、房屋陈设、溪畔浣衣、童子追犬和出洞时的白鹭属于场景设计。三处树上刻痕、两条岔道、乱石、浅滩及雨中渡口均为理解原文所作的想象。原文没有交代记号的形状、数目、是否寻回、迷路原因或天气。全文与精读中保留原句。村落与人物均为实时三维，远山天际线及部分植被使用图像纹理。

人物与动作
村老使用本作原创参考图，经 TripoSG 重建后重新修整面部和衣袍，制作嘴唇、口腔、骨骼和表情。对白为情境改编，村老与渔人的声音使用 Qwen3-TTS VoiceDesign 在本地合成。口型结合 Qwen3 ForcedAligner 字音时间轴、音量与人工发音标记驱动。没有录音输入。
https://github.com/VAST-AI-Research/TripoSG
https://github.com/QwenLM/Qwen3-TTS
https://huggingface.co/Qwen/Qwen3-ForcedAligner-0.6B

其余十八人各有一张为本作设计的 AI 生成参考肖像。TripoSG 分别重建头部与头饰。面部用 MediaPipe 识别特征点，贴合到 MakeHuman / MPFB 的 CC0 网格和变形目标，再制作发丝、眼球、唇齿和表情。身体沿用本作的分关节动作、衣料和道具系统。情境对白由 Qwen3-TTS VoiceDesign 本地合成，经逐字对齐和校正后驱动口型。目录头像取自游戏实景。
https://github.com/google-ai-edge/mediapipe
https://github.com/makehumancommunity/mpfb2

其他村民的皮肤纹理使用 MakeHuman Community 的 CC0 skin packs。
MargaretToigo · Light Skin Male Bronze
http://www.makehumancommunity.org/node/1136
OnlyTheGhosts · Old Eurasian Male
http://www.makehumancommunity.org/node/1581
OnlyTheGhosts · Young Eurasian Female
http://www.makehumancommunity.org/node/1578
OnlyTheGhosts · Old Eurasian Female
http://www.makehumancommunity.org/node/1580

行走、负重和交谈动作从 CMU Motion Capture Database 的采样提取，片段为 02_01、07_01、123_08、18_08、19_08。根据本作的人体比例、地形和道具调整。
https://mocap.cs.cmu.edu/
The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

环境纹理
Poly Haven · CC0
https://polyhaven.com/license
'''
 credits+='\n'.join(re.findall(r'https://polyhaven.com/a/[a-zA-Z0-9_]+',P('assets/polyhaven.txt').read_text()))
 credits+='''

环境声
下列录音来自 Wikimedia Commons，已作截取、均衡、循环与空间混音。脚步声根据路面材质叠加木板共振，滴水声为合成音效。

alys · Medium rooster crowing （PDSounds 539，公有领域）
https://commons.wikimedia.org/wiki/File:Medium_rooster_crowing.ogg
alys · Hens leaving coop （PDSounds 541，公有领域）
https://commons.wikimedia.org/wiki/File:Hens_leaving_coop.ogg
Edo.pt2 · Ladrido perro （CC0 1.0）
https://commons.wikimedia.org/wiki/File:Ladrido_perro.ogg
https://creativecommons.org/publicdomain/zero/1.0/
stephan · Birdsong mild sunny day / Shallow small river with stony riverbed （PDSounds 104 / 99，公有领域）
https://commons.wikimedia.org/wiki/File:Birdsong_mild_sunny_day.ogg
https://commons.wikimedia.org/wiki/File:Shallow_small_river_with_stony_riverbed.ogg
ezwa · Rain (1) （PDSounds，公有领域）
https://commons.wikimedia.org/wiki/File:Rain_%281%29.ogg
tball74 · Forest track / Forest track 3 （PDSounds 399 / 401，公有领域）
https://commons.wikimedia.org/wiki/File:Forest_track.ogg
https://commons.wikimedia.org/wiki/File:Forest_track_3.ogg'''
 for title,path in [('Three.js 与 GLTFLoader','assets/THREE-LICENSE.txt'),('fflate 0.6.9','assets/FFLATE-0.6.9-LICENSE.txt')]:
  credits+='\n\n'+title+'\n'+P(path).read_text().strip()
 return credits+'\n'
if __name__=='__main__':P('素材与署名.txt').write_text(attribution())
