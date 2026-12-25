"""Cut the individual Sound drum samples and remove leading silence."""
import wave
from pathlib import Path
import numpy as np

with wave.open(str(next(Path(".sound-originals").glob("*-8s-*.wav")))) as f:
    pcm = np.frombuffer(f.readframes(f.getnframes()), "<i2").reshape(-1, 2).mean(1)
for index in range(8):
    name = "damru" if index < 4 else "dholak"
    segment = pcm[max(0, index*48000-4000):index*48000+35000].copy()
    peak = abs(segment).max()
    segment = segment[max(0, np.argmax(abs(segment)>peak*.045)-40):]
    segment *= 0.8 * 32767 / peak
    segment[:28] *= np.linspace(0, 1, 28)
    segment[-3600:] *= np.linspace(1, 0, 3600)
    with wave.open(f"public/samples/{name}-{index%4}.wav","wb") as out:
        out.setparams((1, 2, 48000, 0, "NONE", "not compressed"))
        out.writeframes(segment.astype("<i2").tobytes())
