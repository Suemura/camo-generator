"""3D プレビューのモデルを public/3d/*.glb に生成する。

blender -b --factory-startup --python-exit-code 1 -P tools/3d/build.py -- [cloth backpack helmet jacket]
"""
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from backpack import backpack  # noqa: E402
from jacket import jacket  # noqa: E402
from props import cloth, helmet  # noqa: E402

models = {f.__name__: f for f in (cloth, backpack, helmet, jacket)}
names = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
out = here.parent.parent / "public" / "3d"
for n in names or models:
    models[n](str(out / f"{n}.glb"))
