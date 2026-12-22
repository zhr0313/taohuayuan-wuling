# 场景和人物制作

这里保留了可编辑的[村舍](武陵春·村舍.blend)和[连山与山洞](武陵春·连山.blend)两个 Blender 5.1 工程。整个村落还包含运行时生成的植被、角色、河流和光照，最终场景请通过仓库根目录的网页查看。

常规网页构建直接使用 `assets/` 和 `src/` 中的成品数据。以下脚本供重新制作素材时选用，从仓库根目录执行。它们会更新对应的资源文件，建议在独立的工作副本里操作。

- **山洞与村舍**　运行 `blender --background --factory-startup --python tools/karst.py` 生成山洞与通行边界。将脚本换成 `tools/courts.py` 可依据已有地形生成村舍。
- **动作**　安装 NumPy，分别运行 `python3 tools/motion.py` 和 `python3 tools/acting.py`，从本目录的 CMU 动作片段生成步态与对话动作。
- **人物肖像与对白**　参阅[寻访桃源人](people/README.md)，可从已重建的网格和录音片段重新制作头部、发饰、表情和口型。
- **人物基础网格**　安装 NumPy，并将环境变量 `MPFB_DATA` 指向 [MPFB2 制作时使用的版本](https://github.com/makehumancommunity/mpfb2/tree/232321450cb8f1090efb30dd70465c6749dc94d6) 中的 `src/mpfb/data` 目录。执行 `python3 tools/rebuild_people.py`，依次构建基础网格、手势、角色脸型、表情、皮肤厚度、接缝和手部碰撞数据。
- **声音**　安装 NumPy 和 FFmpeg，执行 `python3 tools/field_sound.py` 从本目录的环境录音切片、混音并生成 17 段 MP3。
- **纹理和地形**　`pack_assets.py` 保留了原始打包方法，另需 Pillow、NumPy 和制作期输入。该脚本从 `inputs/` 读取 `Peach.glb`、`vista.png`、`skins01_cc0.zip` 和 `skins/`。仓库保留了转换后的地形和纹理，未重复收录这些上游原始文件。

素材来源、作者和许可见[素材与署名](../素材与署名.txt)。
