#!/usr/bin/env python3
"""Build both Lite import cards, one core archive and the optional Live2D wardrobe."""
from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def run(*args: str) -> None:
    subprocess.run(list(args), cwd=ROOT, check=True)


def build(skip_tauri: bool = False) -> None:
    npm = shutil.which("npm.cmd" if sys.platform == "win32" else "npm")
    if not npm:
        raise RuntimeError("无法找到本地 Node/npm")

    run(npm, "run", "build")

    if not skip_tauri:
        dist = ROOT / "dist"
        dist.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(prefix="tokyo-tauri-", suffix=".png", dir=dist, delete=True) as f:
            temporary = Path(f.name)
        run(sys.executable, "scripts/build_tauri_import_card.py",
            "--source", "dist/unread-city-lite.png", "--output", str(temporary))
        # Generated Tauri artifacts are replaced only AFTER successful conversion.
        temporary.replace(dist / "unread-city-lite-tauri.png")
        temporary.with_suffix(".verification.json").replace(dist / "unread-city-lite-tauri.verification.json")
        run(sys.executable, "scripts/verify_lite_release.py")

    print("Lite 角色卡：dist/unread-city-lite.png")
    print("Lite 离线资源 ZIP：dist/unread-city-lite-assets.zip")
    print("可选 Live2D 衣橱：dist/unread-city-live2d.zip")
    if not skip_tauri:
        print("Tauri 导入卡：dist/unread-city-lite-tauri.png")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--skip-tauri", action="store_true",
        help="只构建普通 Lite PNG 与原资源 ZIP")
    args = parser.parse_args()
    try:
        build(args.skip_tauri)
        return 0
    except (OSError, RuntimeError, ValueError, KeyError,
            subprocess.CalledProcessError) as error:
        print("Lite 离线构建失败：" + str(error), file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
