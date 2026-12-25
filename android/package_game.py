"""Pack game assets deterministically, or verify them in the signed APK."""

import sys
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED, ZIP_STORED


def assets(root):
    for item in sorted(root.rglob("*")):
        rel = item.relative_to(root)
        if item.is_symlink() or any(part.startswith(".") for part in rel.parts):
            raise ValueError(f"Unexpected asset path {rel}")
        if item.is_file():
            yield "assets/game/" + rel.as_posix(), item


def pack(apk, files, dex):
    with ZipFile(apk, "a") as out:
        for path in sorted(dex.glob("classes*.dex")):
            out.writestr(ZipInfo(path.name), path.read_bytes(), ZIP_STORED)
        for name, path in files.items():
            # Store media for efficient reads and preserve exact image bytes.
            method = (
                ZIP_STORED
                if path.suffix in {".jpg", ".png", ".wav", ".woff2"}
                else ZIP_DEFLATED
            )
            out.writestr(ZipInfo(name), path.read_bytes(), method)


def verify(apk, files):
    with ZipFile(apk) as package:
        names = package.namelist()
        if package.testzip() is not None or len(names) != len(set(names)):
            raise ValueError("Damaged or duplicate APK entries")
        if {n for n in names if n.startswith("assets/")} != set(files):
            raise ValueError("Unexpected or missing assets")
        for name, path in files.items():
            if package.read(name) != path.read_bytes():
                raise ValueError(f"Mismatched bytes in {name}")
        if not package.read("classes.dex").startswith(b"dex\n"):
            raise ValueError("No Dalvik bytecode")
        print(f"Verified DEX and all {len(files)} original game files in signed APK.")


if __name__ == "__main__":
    action, apk_path, root_path, *extra = sys.argv[1:]
    game = dict(assets(Path(root_path)))
    if "assets/game/index.html" not in game:
        raise ValueError("Missing game entry point")
    if action == "pack":
        pack(apk_path, game, Path(extra[0]))
    elif action == "verify":
        verify(apk_path, game)
    else:
        raise ValueError(action)
