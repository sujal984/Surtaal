"""Extract attacks and transcribe the supplied Sound renders. No notes are composed here."""
import json,os,sys,subprocess,re,wave
from pathlib import Path
from bs4 import BeautifulSoup
import numpy as np
tmp=Path(os.environ["TEMP"])
sys.path.insert(0,str(tmp/'surtaal-utils'))
from indic_transliteration import sanscript
import imageio_ffmpeg
ff=imageio_ffmpeg.get_ffmpeg_exe()
def original(seconds):
 return next(f for f in Path('.sound-originals').glob('*.wav') if f.stat().st_size==seconds*192000+44)
def signal(seconds):
 with wave.open(str(original(seconds))) as w:
  return np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,2).mean(1)/32768
def convert(args):
 subprocess.run([ff,'-loglevel','error','-y']+args,check=True)
src=signal(12)
for j,key in enumerate([0,1,4,5,6,7,8,9]):
 a=src[max(0,j*72000-1200):(j+1)*72000-1440].copy()
 a=a[max(0,np.argmax(abs(a)>abs(a).max()*.017)-32):]
 a*=.77/np.max(abs(a))
 a[:24]*=np.linspace(0,1,24)
 a[-2500:]*=np.linspace(1,0,2500)
 with wave.open('public/samples/tabla-'+str(key)+'.wav','wb') as f:
  f.setparams((1,2,48000,0,'NONE','not compressed'));f.writeframes((a*32767).astype('<i2').tobytes())
convert(['-i',str(original(176)),'-b:a','160k','public/tandav.mp3'])
html=BeautifulSoup((tmp/'surtaal-hymn.html').read_text('utf-8'),'html.parser')
verses=[re.sub('[\u200d\u200c]','',p.get_text(' ',strip=True)).strip() for p in html.find_all('p') if len(p.text)>120]
assert len(verses)==17
# Spectral salience for a monophonic guide and broadband flux for percussion cues.
data=signal(176).reshape(-1,4).mean(1)
window=np.hanning(1536)
freq=np.fft.rfftfreq(4096,1/12000)
spectra=np.array([abs(np.fft.rfft(data[i:i+1536]*window,4096)) for i in range(0,len(data)-1536,240)])
midi=np.arange(48,89)
bins=440*2.**((midi-69)/12)/freq[1]
partial=lambda mul: spectra[:,np.round(bins*mul).astype(int)]
sal=partial(1)+.37*partial(2)+.2*partial(3)
pitches=midi[np.argmax(sal,axis=1)]
pitches=np.array([int(np.median(pitches[max(0,i-2):i+3])) for i in range(len(pitches))])
conf=np.max(sal,axis=1)/(np.linalg.norm(sal,axis=1)+1e-6)
flux=np.maximum(0,np.diff(np.sqrt(spectra+1e-8),axis=0)).sum(1)
strong=[i for i,f in enumerate(flux) if f>max(6,np.median(flux[max(0,i-40):i+41])*1.7) and f==max(flux[max(0,i-5):i+6])]
# Section boundaries and intended tempos come from Sound's generation brief.
bounds=[0,8,18,28,38,48,58,68,77,86,95,104,113,122,131,141,151,163,176]
labels='C C# D D# E F F# G G# A A# B'.split()
swaras='Sa re Re ga Ga Ma Ma+ Pa dha Dha ni Ni'.split()
sections=[]
for i,(start,end) in enumerate(zip(bounds,bounds[1:])):
 bpm=75 if i==0 else 112 if i<=6 else 138 if i<=13 else 144 if i<=15 else 96
 st=verses[i-1] if i else ''
 notes=[];drums=[]
 for j in strong:
  t=j/50+.045
  if start<=t<end:
   spec=spectra[j+1]
   wide=spec[freq>1800].sum()/max(1,spec.sum())
   peak=freq[np.argmax(spec)]
   role='low' if peak<175 else 'bright' if wide>.25 else 'skin'
   drums.append(dict(at=round(t-start,3),beat=round((t-start)*bpm/60,3),stroke=role,velocity=round(min(1,float(flux[j])/200),3)))
 begin=int(start*50)
 while begin<min(len(pitches),end*50):
  stop=begin+1
  while stop<min(len(pitches),end*50) and pitches[stop]==pitches[begin]:stop+=1
  if stop-begin>=5 and np.mean(conf[begin:stop])>.365 and np.max(sal[begin:stop])>1.5:
   m=int(pitches[begin]);at=begin/50-start
   notes.append(dict(at=round(at,3),midi=m,note=labels[m%12]+str(m//12-1),sargam=swaras[(m-2)%12],duration=round((stop-begin)/50,3),velocity=round(float(min(1,np.max(sal[begin:stop])/55)),3),beat=round(at*bpm/60,3),lyricSyllable=None))
  begin=stop
 lines=[s.strip() for s in re.split('(?<=।)',st) if s.strip()]
 sections.append(dict(verseNumber=i,title='Invocation' if not i else 'Verse '+str(i) if i<=15 else 'Phalashruti '+str(i-15),sanskritLyrics=st,transliteration=sanscript.transliterate(st,sanscript.DEVANAGARI,sanscript.IAST),lines=[dict(text=s,latin=sanscript.transliterate(s,sanscript.DEVANAGARI,sanscript.IAST)) for s in lines],start=start,end=end,bpm=bpm,melodyNotes=notes,percussionPattern=drums))
Path('public/tandav.json').write_text(json.dumps(dict(source='Sound original instrumental. Automated pitch and attack estimates. Reading times and tempo labels are approximate. No vocal syllable alignment.',textSource='https://sa.wikisource.org/w/index.php?oldid=418608',sections=sections),ensure_ascii=False,indent=1),encoding='utf-8')
print([(len(s['lines']),len(s['melodyNotes']),len(s['percussionPattern'])) for s in sections])
