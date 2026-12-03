import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

SITE = Path(r"c:\Users\Admin\Documents\Kênh 2 - Dukes & Hidden Hearts\Website")
SRC = SITE / "assets" / "audio"
OUT = SITE / "audio_release"
OUT.mkdir(parents=True, exist_ok=True)


def compress_one(src_file: Path):
    dst_file = OUT / src_file.name
    if dst_file.exists() and dst_file.stat().st_size > 1_000_000:
        return f"Skipped {src_file.name} (already exists)"
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(src_file),
            "-c:a",
            "aac",
            "-b:a",
            "64k",
            "-ac",
            "1",
            "-movflags",
            "+faststart",
            str(dst_file),
        ],
        check=True,
    )
    mb = dst_file.stat().st_size / (1024 * 1024)
    return f"Compressed {src_file.name} -> {mb:.1f} MB"


def main():
    files = sorted(SRC.glob("*.m4a"))
    print(f"Compressing {len(files)} audio files to 64kbps mono AAC...")
    with ThreadPoolExecutor(max_workers=4) as ex:
        for res in ex.map(compress_one, files):
            print(res)
    total_mb = sum(f.stat().st_size for f in OUT.glob("*.m4a")) / (1024 * 1024)
    print(f"Done! Total release audio size: {total_mb:.1f} MB")


if __name__ == "__main__":
    main()
