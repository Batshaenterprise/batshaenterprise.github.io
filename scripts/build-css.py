"""Bundle the existing stylesheet cascade for one-request public page loads."""
from pathlib import Path
import posixpath
import re
from urllib.parse import urlsplit

css_dir = Path(__file__).resolve().parents[1] / "css"
master = (css_dir / "main.css").read_text(encoding="utf-8")
imports = re.findall(r"@import\s+url\(['\"]([^'\"]+)['\"]\)\s*;", master)
if not imports or re.sub(r"@import\s+url\(['\"][^'\"]+['\"]\)\s*;", "", master).strip():
    raise ValueError("Expected an ordered stylesheet import manifest")
parts = ["/* Generated with scripts/build-css.py. Edit the source stylesheets. */"]
for source in imports:
    name = posixpath.normpath(source)
    content = (css_dir / name).read_text(encoding="utf-8")
    def rebase(match):
        quote, target = match.groups()
        if target.startswith(("/", "#")) or urlsplit(target).scheme:
            return match.group()
        rebased = posixpath.normpath(posixpath.join(posixpath.dirname(name), target))
        return f"url({quote}{rebased}{quote})"
    text = re.sub(r"url\(\s*(['\"]?)([^)'\"]+)\1\s*\)", rebase, content)
    parts.append(f"/* {name} */\n{text}")
(css_dir / "site.bundle.css").write_text("\n".join(parts), encoding="utf-8")
