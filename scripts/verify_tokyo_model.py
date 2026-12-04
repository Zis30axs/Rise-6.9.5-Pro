#!/usr/bin/env python3
"""Fail the standard local build if its canonical offline Tokyo GLB is unavailable.

The file is a versioned project source, never fetched from a CDN or CI artifact.
"""
from __future__ import annotations

import json
import struct
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MODEL_RELATIVE = Path("assets/models/unread-city-tokyo-sandbox.glb")
MAX_MODEL_BYTES = 10_000_000


def read_model(source: Path) -> bytes:
    if source.suffix.lower() == ".zip":
        with zipfile.ZipFile(source) as pack:
            info = pack.getinfo(MODEL_RELATIVE.as_posix())
            if info.file_size > MAX_MODEL_BYTES:
                raise ValueError("沙盘资源过大。")
            data = pack.read(info)
    else:
        data = source.read_bytes()

    if len(data) < 20 or len(data) > MAX_MODEL_BYTES or data[:4] != b"glTF":
        raise ValueError("不是有效的东京沙盘 GLB。")
    version, total, length, tag = struct.unpack_from("<IIII", data, 4)
    if version != 2 or total != len(data) or tag != 0x4E4F534A or length > len(data) - 20:
        raise ValueError("GLB 头或 JSON 数据块无效。")
    metadata = json.loads(data[20:20 + length])
    for kind in ("buffers", "images"):
        if any("uri" in entry for entry in metadata.get(kind, [])):
            raise ValueError("沙盘模型不允许携带外部纹理或 buffer 地址。")
    return data


def main() -> int:
    model = ROOT / MODEL_RELATIVE
    if not model.is_file():
        print(
            f"东京沙盘源模型未入库：{MODEL_RELATIVE}。"
            "请将用户提供的原始 GLB 添加到仓库同名路径并提交；"
            "正常 Lite 构建不得依赖临时文件路径或网络下载。",
            file=sys.stderr,
        )
        return 1
    try:
        data = read_model(model)
    except (OSError, ValueError, KeyError) as exc:
        print(f"东京沙盘 GLB 校验失败：{exc}", file=sys.stderr)
        return 1
    print(f"东京沙盘源模型已校验：{MODEL_RELATIVE} ({len(data):,} bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
