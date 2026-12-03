import json
import os
import re
import subprocess
from pathlib import Path
from PIL import Image

ROOT = Path(r"c:\Users\Admin\Documents\Kênh 2 - Dukes & Hidden Hearts")
SITE = ROOT / "Website"
ASSETS_BRAND = SITE / "assets" / "brand"
ASSETS_THUMBS = SITE / "assets" / "thumbs"
ASSETS_AUDIO = SITE / "assets" / "audio"
DATA_DIR = SITE / "data"
SCRIPTS_DIR = DATA_DIR / "scripts"

for d in [ASSETS_BRAND, ASSETS_THUMBS, ASSETS_AUDIO, DATA_DIR, SCRIPTS_DIR]:
    d.mkdir(parents=True, exist_ok=True)

# Catalog of stories (newest first), synced with https://www.youtube.com/@DukesHiddenHearts
STORIES = [
    {
        "id": "vid25",
        "num": 25,
        "title": "“Enjoy Your New Love With Your Mistress,” She Told the Duke—Then Left Him Forever",
        "youtubeUrl": "",
        "status": "early_access",
        "tropes": ["Betrayal & Revenge", "Arranged Marriage"],
        "featured": False,
    },
    {
        "id": "vid24",
        "num": 24,
        "title": "The Duke Said His Wife Meant Nothing—Then She Exposed His Best Friend’s Forged Letter at the Ball",
        "youtubeUrl": "https://www.youtube.com/watch?v=kDzHdSXUaIg",
        "status": "published",
        "tropes": ["Betrayal & Revenge", "Arranged Marriage"],
        "featured": False,
    },
    {
        "id": "vid23",
        "num": 23,
        "title": "They Told the Duke the Heiress Was Dead—Then She Appeared at the Garden Covered in Blood",
        "youtubeUrl": "https://www.youtube.com/watch?v=hNASOjhWuxY",
        "status": "published",
        "tropes": ["Hidden Identity", "Betrayal & Revenge"],
        "featured": False,
    },
    {
        "id": "vid22",
        "num": 22,
        "title": "She Tried To Run Away To Hide The Truth — But The Duke Saw The Bruises On Her Skin",
        "youtubeUrl": "https://www.youtube.com/watch?v=zBfNbdklOG8",
        "status": "published",
        "tropes": ["Maid & Governess", "Hidden Identity"],
        "featured": False,
    },
    {
        "id": "vid21",
        "num": 21,
        "title": "The Duke Returned After 5 Years to Leave His Wife—Then a Little Boy Asked, “Are You My Father?”",
        "youtubeUrl": "https://www.youtube.com/watch?v=ei3m0QR7znI",
        "status": "published",
        "tropes": ["Secret Child & Reunion", "Arranged Marriage"],
        "featured": False,
    },
    {
        "id": "vid20",
        "num": 20,
        "title": "The Duke Found a “Dying” Governess on Christmas Eve—Then Her Secret Exposed a Viscount",
        "youtubeUrl": "https://www.youtube.com/watch?v=JsGyvvBwK-0",
        "status": "published",
        "tropes": ["Christmas & Winter", "Maid & Governess", "Hidden Identity"],
        "featured": False,
    },
    {
        "id": "vid19",
        "num": 19,
        "title": "The Wounded Duke Paid Her Father’s Debt—Then She Drew a Line Across Their Wedding Bed",
        "youtubeUrl": "https://www.youtube.com/watch?v=wBbbR3xp_5g",
        "status": "published",
        "tropes": ["Arranged Marriage"],
        "featured": False,
    },
    {
        "id": "vid18",
        "num": 18,
        "title": "The Duke Broke Open a Locked Room—Then Learned His Butler Had Kept The Maid There for Six Years",
        "youtubeUrl": "https://www.youtube.com/watch?v=fMn_E2oszWU",
        "status": "published",
        "tropes": ["Maid & Governess", "Betrayal & Revenge"],
        "featured": False,
    },
    {
        "id": "vid17",
        "num": 17,
        "title": "She Kissed Me to Escape Her Arranged Marriage—Then They Announced I Was the Duke She Feared",
        "youtubeUrl": "https://www.youtube.com/watch?v=pMB2auXuFIE",
        "status": "published",
        "tropes": ["Hidden Identity", "Arranged Marriage"],
        "featured": False,
    },
    {
        "id": "vid16",
        "num": 16,
        "title": "The Duke Married a “Mute” Heiress for Her Fortune—On Their Wedding Night, She Asked for a Key",
        "youtubeUrl": "https://www.youtube.com/watch?v=G48107S70ro",
        "status": "published",
        "tropes": ["Arranged Marriage", "Hidden Identity"],
        "featured": True,
    },
    {
        "id": "vid15",
        "num": 15,
        "title": "“Christmas in the Barn, Maid!” His Fiancée Ordered—The Duke Returned Early and Followed Her Tracks",
        "youtubeUrl": "https://www.youtube.com/watch?v=7IOXy_E-DA0",
        "status": "published",
        "tropes": ["Christmas & Winter", "Maid & Governess", "Betrayal & Revenge"],
        "featured": False,
    },
    {
        "id": "vid14",
        "num": 14,
        "title": "A Runaway Bride Hid in the Duke’s Carriage—Then He Recognized His Signature on Her Evidence",
        "youtubeUrl": "https://www.youtube.com/watch?v=HTin8EF6h7k",
        "status": "published",
        "tropes": ["Hidden Identity", "Betrayal & Revenge"],
        "featured": False,
    },
    {
        "id": "vid13",
        "num": 13,
        "title": "His Daughter Called the Nanny “Mama”—The Duke Couldn’t Bear What He Heard",
        "youtubeUrl": "https://www.youtube.com/watch?v=M83KMI_HBAE",
        "status": "published",
        "tropes": ["Secret Child & Reunion", "Maid & Governess"],
        "featured": False,
    },
    {
        "id": "vid12",
        "num": 12,
        "title": "The Duke Thought She Was an Honored Guest—Until the Maid Exposed the Wager at Dinner",
        "youtubeUrl": "https://www.youtube.com/watch?v=ABAh_7HYPEs",
        "status": "published",
        "tropes": ["Maid & Governess", "Betrayal & Revenge"],
        "featured": False,
    },
    {
        "id": "vid11",
        "num": 11,
        "title": "She Burned the Bride's Priceless Silk Gown Before 40 Guests—Unaware the Cold Duke Knew Something",
        "youtubeUrl": "https://www.youtube.com/watch?v=zEVjlEwxhHQ",
        "status": "published",
        "tropes": ["Betrayal & Revenge", "Arranged Marriage"],
        "featured": False,
    },
    {
        "id": "vid5",
        "num": 5,
        "title": "The Duke Fired His Maid for Taking a Key—Hours Later, He Begged Her to Save His Village",
        "youtubeUrl": "https://www.youtube.com/watch?v=_WjQ8tA9Y4A",
        "status": "published",
        "tropes": ["Maid & Governess", "Secret Child & Reunion"],
        "featured": False,
    },
]


def find_video(num: int):
    video_dir = ROOT / "Video"
    prefix = f"{num}_"
    for f in video_dir.iterdir():
        if f.is_file() and f.suffix.lower() == ".mp4" and f.name.startswith(prefix):
            return f
    return None


def find_thumb(num: int):
    thumb_dir = ROOT / "Thumbnail"
    prefix = f"Vid{num}_"
    for f in thumb_dir.iterdir():
        if f.is_file() and f.name.startswith(prefix):
            return f
    return None


def find_script(num: int):
    candidates = [
        ROOT / "KB DUKE" / f"Vid{num}.txt",
        ROOT / "KB DUKE" / f"Vid {num}.txt",
        ROOT / "KB DUKE" / "mới" / f"Vid{num}.txt",
        ROOT / "KB DUKE" / "mới" / f"Vid {num}.txt",
        ROOT / "KB DUKE" / "cũ" / f"Vid{num}.txt",
        ROOT / "KB DUKE" / "cũ" / f"Vid {num}.txt",
    ]
    for c in candidates:
        if c.exists():
            return c
    return None


def get_duration(media_path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(media_path),
        ],
        text=True,
    ).strip()
    return float(out)


def format_duration(seconds: float) -> str:
    total = int(round(seconds))
    h, rem = divmod(total, 3600)
    m, s = divmod(rem, 60)
    if h > 0:
        return f"{h}:{m:02d}:{s:02d}"
    return f"{m}:{s:02d}"


def split_into_paragraphs(text: str):
    # Clean BOM and normalize newlines
    text = text.replace("\ufeff", "").replace("\r\n", "\n").strip()
    # Remove leading metadata lines if any (e.g. Title:, Chapter 1, etc. kept as clean text)
    raw_blocks = [b.strip() for b in re.split(r"\n\s*\n+", text) if b.strip()]
    paragraphs = []
    # Split very long single-block scripts into readable 3-4 sentence paragraphs
    sentence_re = re.compile(r'(?<=[.!?])\s+(?=[A-Z“"‘])|(?<=[.!?]["”’])\s+(?=[A-Z“"‘])')
    for block in raw_blocks:
        block_clean = re.sub(r"\s+", " ", block).strip()
        if len(block_clean) <= 520:
            paragraphs.append(block_clean)
        else:
            sentences = sentence_re.split(block_clean)
            buf = []
            buf_len = 0
            for sent in sentences:
                buf.append(sent)
                buf_len += len(sent)
                if len(buf) >= 3 and buf_len >= 320:
                    paragraphs.append(" ".join(buf))
                    buf = []
                    buf_len = 0
            if buf:
                paragraphs.append(" ".join(buf))
    return paragraphs


def make_synopsis(paragraphs):
    if not paragraphs:
        return "An original 19th-century Regency romance filled with noble secrets, quiet courage, and a love that defies society."
    # Pick first 2-3 sentences up to ~240 chars
    combined = " ".join(paragraphs[:2])
    sentences = re.split(r'(?<=[.!?])\s+|(?<=[.!?]["”’])\s+', combined)
    out = ""
    for s in sentences:
        if not out:
            out = s
        elif len(out) + len(s) + 1 <= 245:
            out += " " + s
        else:
            break
    if len(out) > 260:
        out = out[:257].rsplit(" ", 1)[0] + "..."
    return out


def optimize_brand():
    logo_src = ROOT / "Logo" / "Biểu tượng thư tình quý tộc.png"
    if not logo_src.exists():
        logo_src = ROOT / "Logo" / "Logo kênh 2.png"
    banner_src = ROOT / "Banner" / "Tình yêu bí mật của công tước.png"
    if not banner_src.exists():
        banner_src = ROOT / "Banner" / "Banner kênh 2.png"
    if logo_src.exists():
        img = Image.open(logo_src)
        img.thumbnail((512, 512), Image.Resampling.LANCZOS)
        img.save(ASSETS_BRAND / "logo.png", "PNG", optimize=True)
    if banner_src.exists():
        img = Image.open(banner_src).convert("RGB")
        img.thumbnail((1920, 1080), Image.Resampling.LANCZOS)
        img.save(ASSETS_BRAND / "banner.jpg", "JPEG", quality=86, optimize=True)


def main():
    print("Optimizing brand assets...")
    optimize_brand()

    catalog = []
    total_stories = len(STORIES)
    for idx, item in enumerate(STORIES):
        sid = item["id"]
        num = item["num"]
        web_ep = total_stories - idx
        print(f"Processing {sid} (Web Ep {web_ep}, Source {num})...")

        video_path = find_video(num)
        thumb_path = find_thumb(num)
        script_path = find_script(num)

        audio_out = ASSETS_AUDIO / f"{sid}.m4a"
        duration_sec = 0.0
        if video_path:
            if not audio_out.exists():
                subprocess.run(
                    [
                        "ffmpeg",
                        "-y",
                        "-v",
                        "error",
                        "-i",
                        str(video_path),
                        "-vn",
                        "-c:a",
                        "copy",
                        "-movflags",
                        "+faststart",
                        str(audio_out),
                    ],
                    check=True,
                )
            duration_sec = get_duration(audio_out)

        thumb_out = ASSETS_THUMBS / f"{sid}.jpg"
        if thumb_path:
            img = Image.open(thumb_path).convert("RGB")
            img.thumbnail((1280, 720), Image.Resampling.LANCZOS)
            img.save(thumb_out, "JPEG", quality=86, optimize=True)
        elif video_path:
            # Extract a crisp frame from the video for episodes without standalone thumbnail
            subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-v",
                    "error",
                    "-ss",
                    "00:00:10",
                    "-i",
                    str(video_path),
                    "-frames:v",
                    "1",
                    "-q:v",
                    "3",
                    str(thumb_out),
                ],
                check=True,
            )

        paragraphs = []
        word_count = 0
        if script_path:
            raw_text = script_path.read_text(encoding="utf-8", errors="replace")
            paragraphs = split_into_paragraphs(raw_text)
            word_count = len(raw_text.split())
            script_json = {
                "id": sid,
                "title": item["title"],
                "wordCount": word_count,
                "paragraphs": paragraphs,
            }
            (SCRIPTS_DIR / f"{sid}.json").write_text(
                json.dumps(script_json, ensure_ascii=False), encoding="utf-8"
            )

        synopsis = make_synopsis(paragraphs)
        yt_id = ""
        if item["youtubeUrl"]:
            m = re.search(r"v=([A-Za-z0-9_-]+)", item["youtubeUrl"])
            if m:
                yt_id = m.group(1)

        catalog.append(
            {
                "id": sid,
                "episode": web_ep,
                "sourceNum": num,
                "title": item["title"],
                "synopsis": synopsis,
                "tropes": item["tropes"],
                "status": item["status"],
                "featured": item["featured"],
                "durationSeconds": int(round(duration_sec)),
                "durationLabel": format_duration(duration_sec) if duration_sec else "60:00",
                "wordCount": word_count,
                "audioUrl": f"assets/audio/{sid}.m4a" if audio_out.exists() else "",
                "thumbUrl": f"assets/thumbs/{sid}.jpg" if thumb_out.exists() else "",
                "scriptUrl": f"data/scripts/{sid}.json" if paragraphs else "",
                "youtubeUrl": item["youtubeUrl"],
                "youtubeId": yt_id,
            }
        )

    channel_data = {
        "channel": {
            "name": "Dukes & Hidden Hearts",
            "handle": "@DukesHiddenHearts",
            "youtubeUrl": "https://www.youtube.com/@DukesHiddenHearts",
            "subscribeUrl": "https://www.youtube.com/@DukesHiddenHearts?sub_confirmation=1",
            "tagline": "Where every secret hides a love story.",
            "bio": "Step into the romantic world of 19th-century English aristocracy, where powerful dukes, courageous heroines, and noble families face unexpected love, betrayal, heartbreak, and second chances. All stories are original historical fiction crafted for cozy evening listening.",
            "logo": "assets/brand/logo.png",
            "banner": "assets/brand/banner.jpg",
        },
        "stories": catalog,
    }

    (DATA_DIR / "stories.json").write_text(
        json.dumps(channel_data, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(f"Done! Built catalog with {len(catalog)} stories.")


if __name__ == "__main__":
    main()
