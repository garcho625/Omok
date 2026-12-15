"""Create both Windows-friendly distributions from a built checkout."""
from pathlib import Path
import zipfile

root = Path(__file__).resolve().parents[1]
docs = ["README.md", "AUGMENTS.md", "CHANGELOG.md"]
offline = ["hansu-omok.html", *docs]
server = offline + [
    "index.html", "template.html", "game.js", "app.js", "style.css",
    "package.json", "package-lock.json", "build.mjs", "server.mjs",
    "WINDOWS_SERVER.md", "REVIEW_PROGRESS.md", "REVIEW_REPORT.md",
    "서버시작.bat", "인터넷공유.bat", "START_SERVER.bat", "SHARE_INTERNET.bat",
    ".gitignore", ".gitattributes",
]
for folder, pattern in [
    ("server", "*.mjs"), ("tests", "*.test.js"), ("scripts", "*.py"),
    ("scripts", "*.mjs"), ("assets", "*"), ("node_modules/ws", "**/*")
]:
    server += sorted(f.relative_to(root).as_posix() for f in (root / folder).glob(pattern)
                     if f.is_file() and not f.is_symlink() and not f.name.startswith("."))
for name in ["node_modules/ws/index.js", "server/room.mjs", "assets/title.woff", "tests/core.test.js"]:
    if name not in server:
        raise FileNotFoundError(name)
for name, files in [("hansu-omok", offline), ("hansu-omok-server-windows", server)]:
    with zipfile.ZipFile(root / (name + ".zip"), "w", zipfile.ZIP_DEFLATED) as archive:
        for f in files:
            data = (root / f).read_bytes()
            if f.endswith(".bat"):
                data = data.replace(b"\r\n", b"\n").replace(b"\n", b"\r\n")
            archive.writestr(f, data)
        # Text copies open easily in Windows Notepad.
        for f, label in zip(docs, ["사용법과 게임 규칙", "증강 도감", "변경 내역"]):
            archive.writestr(label + ".txt", (root / f).read_text(encoding="utf8").encode("utf-8-sig"))
    with zipfile.ZipFile(root / (name + ".zip")) as archive:
        assert archive.testzip() is None
        print(name, len(archive.infolist()))
