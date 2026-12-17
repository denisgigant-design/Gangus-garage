"""Pack the supplied, uncropped 9:16 mobile cut into seekable WebP atlases."""
import subprocess
import sys
from pathlib import Path
from PIL import Image

source, output = map(Path, sys.argv[1:3])
output.mkdir(parents=True, exist_ok=True)
W, H, fps = 432, 768, 15
N = 611  # 40.708 seconds; ffmpeg pads at most the last sampled frame.
guide_cols = 8
pipe = subprocess.Popen(
    ['ffmpeg', '-v', 'error', '-nostdin', '-threads', '2', '-i', str(source),
     '-vf', f'fps={fps},scale={W}:{H},setsar=1', '-frames:v', str(N),
     '-an', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-threads', '1', '-'],
    stdout=subprocess.PIPE,
)
guide = Image.new('RGB', (guide_cols * 81, 10 * 144))
frame = None
for i in range(N):
    raw = pipe.stdout.read(W * H * 3)
    if len(raw) == W * H * 3:
        frame = Image.frombytes('RGB', (W, H), raw)
    elif frame is None or i < N - 1:
        raise RuntimeError(f'Short portrait decode at {i}')
    if i == 0:
        frame.save(output / 'poster.webp', quality=89)
    if i % 4 == 0:
        sheet = Image.new('RGB', (W * 2, H * 2))
    tile = i % 4
    sheet.paste(frame, (tile % 2 * W, tile // 2 * H))
    if i % 8 == 0:
        k = i // 8
        guide.paste(frame.resize((81, 144), Image.Resampling.LANCZOS),
                    (k % guide_cols * 81, k // guide_cols * 144))
    if tile == 3 or i == N - 1:
        for missing in range(tile + 1, 4):
            sheet.paste(frame, (missing % 2 * W, missing // 2 * H))
        sheet.save(output / f'{i//4*4}.webp', quality=79, method=2)
guide.save(output / 'guide.webp', quality=80, method=3)
if pipe.wait() != 0:
    raise RuntimeError('Portrait footage decode failed')
print(f'{N} portrait frames at {W} × {H}, no crop')
