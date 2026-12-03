"""Build the offline game, GitHub Pages site and source distribution."""
import argparse
import re
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]


def read(name):
    return (ROOT / name).read_text(encoding="utf-8-sig")


def build(output, repository):
    if repository and not re.fullmatch(r"[\w.-]+/[\w.-]+", repository, re.ASCII):
        raise ValueError("Expected owner/repository")
    site = output / "site"
    site.mkdir(parents=True, exist_ok=True)
    html = read("index.html")
    assets = re.findall(r'<script src="([^"]+)"></script>', html)
    html = html.replace('<link rel="stylesheet" href="style.css">',
                        "<style>" + read("style.css") + "</style>")
    for asset in assets:
        script = read(asset).replace("</script", r"<\/script")
        html = html.replace(f'<script src="{asset}"></script>', "<script>\n" + script + "\n</script>")
    html = html.replace("</head>", "<!-- Three.js license\n" + read("vendor/LICENSE") + "\n-->\n</head>")
    offline = output / "Play AEGIS PROTOCOL.html"
    offline.write_text(html, encoding="utf-8")
    pages = html.replace('name="arena-github" content=""', f'name="arena-github" content="{repository}"')
    (site / "index.html").write_text(pages, encoding="utf-8")
    files = ["index.html", "style.css", *assets, "vendor/LICENSE", "README.md",
             "server.cjs", "Start Arena.cmd", "scripts/package.py", "scripts/check-budget.cjs",
             ".github/workflows/deploy.yml", ".gitignore"]
    with ZipFile(output / "AEGIS-PROTOCOL.zip", "w", ZIP_DEFLATED) as archive:
        for name in files:
            archive.write(ROOT / name, name)
        archive.write(offline, offline.name)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=ROOT / "dist")
    parser.add_argument("--repository", default="", help="GitHub owner/repository for the Pages exchange")
    args = parser.parse_args()
    build(args.out, args.repository)
