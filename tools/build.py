#!/usr/bin/env python3
"""Build unpacked extension folders and zip packages for Chrome and Firefox."""

import json
import shutil
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
UPLOAD = ROOT / "store" / "upload"
INCLUDE = ("manifest.json", "src", "popup", "options", "icons", "README.md", "LICENSE")
IGNORE = shutil.ignore_patterns("*.pyc", "__pycache__", ".DS_Store", "Thumbs.db")


def load_manifest():
    return json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))


def copy_tree(destination):
    if destination.exists():
        shutil.rmtree(destination)
    destination.mkdir(parents=True)
    for item in INCLUDE:
        source = ROOT / item
        if source.is_dir():
            shutil.copytree(source, destination / item, ignore=IGNORE)
        else:
            shutil.copy2(source, destination / item)


def write_manifest(destination, manifest):
    text = json.dumps(manifest, indent=2, ensure_ascii=False) + "\n"
    (destination / "manifest.json").write_text(text, encoding="utf-8")


def zip_dir(source_dir, zip_path):
    if zip_path.exists():
        zip_path.unlink()
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as archive:
        for file in sorted(source_dir.rglob("*")):
            if file.is_file():
                archive.write(file, file.relative_to(source_dir).as_posix())


def copy_uploads(packages):
    """Mirror the store packages into store/upload/ so the exact files to upload are in one place."""
    UPLOAD.mkdir(parents=True, exist_ok=True)
    for stale in UPLOAD.glob("justwatch-*-add-to-seerr-*"):
        if stale.is_file():
            stale.unlink()
    for source, name in packages:
        shutil.copy2(source, UPLOAD / name)


def sync_site(chrome_package, firefox_package):
    """Keep the GitHub Pages files in docs/ in step with the build."""
    downloads = ROOT / "docs" / "downloads"
    downloads.mkdir(parents=True, exist_ok=True)
    for stale in downloads.glob("*.zip"):
        stale.unlink()
    shutil.copy2(chrome_package, downloads / "justwatch-scenesource-add-to-seerr-chrome.zip")
    shutil.copy2(firefox_package, downloads / "justwatch-scenesource-add-to-seerr-firefox.zip")
    shutil.copy2(ROOT / "store" / "privacy-policy.html", ROOT / "docs" / "privacy-policy.html")


def main():
    manifest = load_manifest()
    version = manifest["version"]
    DIST.mkdir(exist_ok=True)
    for stale in DIST.glob("justwatch-*-add-to-seerr-*"):
        if stale.is_file():
            stale.unlink()

    chrome_dir = DIST / "chrome"
    copy_tree(chrome_dir)
    chrome_manifest = dict(manifest)
    chrome_manifest.pop("browser_specific_settings", None)
    write_manifest(chrome_dir, chrome_manifest)

    firefox_dir = DIST / "firefox"
    copy_tree(firefox_dir)
    firefox_manifest = dict(manifest)
    firefox_manifest.pop("update_url", None)
    write_manifest(firefox_dir, firefox_manifest)

    base_name = f"justwatch-scenesource-add-to-seerr-{version}"
    chrome_zip = DIST / f"{base_name}-chrome.zip"
    zip_dir(chrome_dir, chrome_zip)
    xpi = DIST / f"{base_name}-firefox.xpi"
    zip_dir(firefox_dir, xpi)
    shutil.copy2(xpi, DIST / f"{base_name}-firefox.zip")

    firefox_zip = DIST / f"{base_name}-firefox.zip"
    copy_uploads([(chrome_zip, chrome_zip.name), (xpi, firefox_zip.name)])
    sync_site(chrome_zip, firefox_zip)

    for folder in (DIST, UPLOAD):
        for path in sorted(folder.iterdir()):
            if path.is_file():
                print(path.relative_to(ROOT))


if __name__ == "__main__":
    main()
