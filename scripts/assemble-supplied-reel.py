"""Pack owner-supplied 16:9 clips for frame-perfect forward/reverse scrubbing."""
import sys
import subprocess
from pathlib import Path
from PIL import Image

source, output = map(Path, sys.argv[1:3])
output.mkdir(parents=True, exist_ok=True)
W, H, fps = 1280, 720, 18
defaults=(("wash","31052.mp4",90),("pull","31050.mp4",54),("hood","31051.mp4",126),
          ("ignition","31056.mp4",108),("engine-reveal","31063.mp4",62),("engine-return","31057.mp4",79))
selected=sys.argv[3:]
clips=defaults if not selected else (entry for entry in defaults if entry[0] in selected)
for name, filename, count in clips:
    pipe = subprocess.Popen(
        ["ffmpeg","-v","error","-nostdin","-threads","2","-i",str(source/filename),
         "-vf",f"fps={fps},scale={W}:{H},setsar=1","-frames:v",str(count),
         "-an","-f","rawvideo","-pix_fmt","rgb24","-threads","1","-"],
        stdout=subprocess.PIPE,
    )
    low = Image.new("RGB",(12*192,((count+11)//12)*108))
    sheet = None
    last = None
    for i in range(count):
        raw = pipe.stdout.read(W*H*3)
        if len(raw)==W*H*3:
            last=Image.frombytes("RGB",(W,H),raw)
        elif last is None or i<count-1:
            raise RuntimeError(f"Short decode for {filename}, frame {i}")
        if name=="ignition" and i==0:
            last.save(output/"ignition-poster.webp",quality=88)
        if i%4==0:
            sheet=Image.new("RGB",(W*2,H*2))
        slot=i%4
        sheet.paste(last,(slot%2*W,slot//2*H))
        low.paste(last.resize((192,108),Image.Resampling.LANCZOS),(i%12*192,i//12*108))
        if slot==3 or i==count-1:
            if slot<3:
                for s in range(slot+1,4):sheet.paste(last,(s%2*W,s//2*H))
            sheet.save(output/f"{name}-{i//4*4}.webp",quality=84,method=3)
    low.save(output/f"{name}-guide.webp",quality=77,method=4)
    if pipe.wait()!=0: raise RuntimeError(filename)
    print(f"{filename}: {count} wide frames from source, no crop",flush=True)
