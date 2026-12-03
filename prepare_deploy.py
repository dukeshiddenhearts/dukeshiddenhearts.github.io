import shutil
from pathlib import Path

SITE = Path(r"c:\Users\Admin\Documents\Kênh 2 - Dukes & Hidden Hearts\Website")
DEPLOY = SITE / "deploy_site"

if DEPLOY.exists():
    shutil.rmtree(DEPLOY)
DEPLOY.mkdir(parents=True)

for fname in ["index.html", "styles.css", "app.js"]:
    shutil.copy2(SITE / fname, DEPLOY / fname)

# Prevent Jekyll processing on GitHub Pages
(DEPLOY / ".nojekyll").write_text("", encoding="utf-8")

shutil.copytree(SITE / "assets" / "brand", DEPLOY / "assets" / "brand")
shutil.copytree(SITE / "assets" / "thumbs", DEPLOY / "assets" / "thumbs")
shutil.copytree(SITE / "data", DEPLOY / "data")

total_bytes = sum(f.stat().st_size for f in DEPLOY.rglob("*") if f.is_file())
print(f"Deploy package ready at: {DEPLOY}")
print(f"Total files: {sum(1 for f in DEPLOY.rglob('*') if f.is_file())}, Size: {total_bytes / (1024*1024):.2f} MB")
