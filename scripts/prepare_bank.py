"""Rebuild the bundled isolated CC0 samples from the two GitHub tree indexes."""
from pathlib import Path
import os,json,sys,re,subprocess,concurrent.futures
from urllib.parse import quote
import numpy as np
tmp=Path(os.environ["TEMP"])
sys.path.insert(0,str(tmp/'surtaal-utils'))
import imageio_ffmpeg
ff=imageio_ffmpeg.get_ffmpeg_exe()
root=Path('public/samples')
root.mkdir(exist_ok=True)
jobs=[]
def paths(lib):
 data=json.loads((tmp/('surtaal-'+lib+'.json')).read_text('utf-8'))
 repo='VCSL' if lib=='vcsl' else 'VSCO-2-CE'
 return {e['path'].split('/')[-1][:-4]:'https://raw.githubusercontent.com/sgossner/'+repo+'/'+data['sha']+'/'+quote(e['path']) for e in data['tree'] if e['path'].endswith('.wav')}
v=paths('vcsl')
o=paths('vsco')
def collect(inst,keys,lib=v,layer=0):
 for i,name in enumerate(keys):
  if name in lib:jobs.append((inst,i,name,lib[name],layer))
  else: print('missing',name)
def tuned(inst,pattern,lib=v,layer=0):
 for name in lib:
  match=re.fullmatch(pattern,name)
  if not match:continue
  note=match.group(1)
  n=12*((int(note[-1]) if "-" not in note else -1)+1)+[0,2,4,5,7,9,11]['CDEFGAB'.index(note[0])]+int('#' in note)
  jobs.append((inst,n,name,lib[name],layer))
for layer in [2,3]:tuned('piano',r'GPiano_sus_([CAF]#?\d|A#-1)_v'+str(layer)+'_rr1_Player',v,layer)
tuned('violin',r'LLVln_ArcoVib_([ACEG][3456])_p',o)
tuned('xylophone',r'Xylo_Medium_([CG][34567])_ff_01_far')
tuned('marimba',r'Marimba_hit_Outrigger_([A-G][123456])_med_01')
tuned('harp',r'KSHarp_([CEGA][23456])_f1')
tuned('flute',r'LDFlute_susNV_([A-G]#?[3456])_v1_1',o)
tuned('organ',r'NT5_Man3Quiet_([A-G]#?[23456])_rr1')
tuned('kalimba',r'MBira3_pluck_Main_([A-G]#?[3456])_k\d+_50_100_rr2')
collect('kit',['BDrumNew_hit_v5_rr1_Sum','Snare2_HitSN_v5_rr1_Mid','Snare4_rimshot_v2_rr2_Mid','Snare2_HitNS_v2_rr1_Mid','Snare3M_HitNS_v2_rr1_Mid','HiHat_HitC_v3_rr1_Mid','HiHat_HitO_rr1_Mid','cymbal_crash1_ff2','susCymb2_hit_bell_f1'])
collect('cajon',['Cajon_hit2_f_rr1','Cajon_hit1_fff_rr1','Cajon_hit3_f_rr2','Cajon_hit2_pp_rr1'])
collect('bongos',['BongoL_Hit1_v3_rr1_Mid','BongoL_HitMuted2_v3_rr1_Mid','BongoH_Hit1_v3_rr1_Mid','BongoH_HitMuted1_v3_rr1_Mid'])
collect('shaker',['Mid_ShakerDouble_Down_rr1','Mid_ShakerDouble_Up_rr1','Mid_Shaker_Slap_rr1'])
collect('tambourine',['Tamb2_Hit_v2_rr2_Mid','Tamb2_Shake_rr3_Mid','Tamb2_Shake_rr4_Mid'])
collect('congas',['Tumba_HitN_v2_rr1_Sum','Tumba_HitFM_v2_rr1_Sum','Conga_HitN_v3_rr1_Sum','Conga_HitFM_v1_rr1_Sum'])
def fetch(job):
 inst,n,name,url,layer=job
 f=tmp/('surtaal-isolated-'+name+'.wav')
 if not f.exists():
  data=subprocess.run(['curl.exe','--retry','2','--max-time','45','-fsSL',url],capture_output=True).stdout
  if data[:4]!=b'RIFF':print('unavailable',name,flush=True);return
  f.write_bytes(data)
 raw=subprocess.check_output([ff,'-loglevel','error','-i',str(f),'-t','6','-f','f32le','-ar','32000','-ac','1','-'])
 a=np.frombuffer(raw,dtype='<f4')
 peak=np.max(np.abs(a))
 a=a[max(0,np.argmax(np.abs(a)>peak*.012)-40):].copy()
 a*=.78/peak
 if n>=10:
  x=a[2400:min(33000,len(a))]
  if len(x)<1500:return
  spec=np.abs(np.fft.rfft(x*np.hanning(len(x)),65536))
  freq=440*2**((n-69)/12)
  best=max([n-12,n,n+12],key=lambda k:np.max(spec[max(1,int(freq*2**((k-n)/12)*1.96)):int(freq*2**((k-n)/12)*2.14)]))
  if inst in ('piano','flute','organ','marimba','xylophone'):best=n+12
  if inst in ('harp','violin'):best=n
  n=best
 a[-min(2000,len(a)):]*=np.linspace(1,0,min(2000,len(a)))
 out=root/(inst+'-'+name+'.mp3')
 subprocess.run([ff,'-loglevel','error','-f','f32le','-ar','32000','-ac','1','-i','-','-b:a','96k','-y',str(out)],input=a.tobytes(),check=True)
 return dict(id=inst,key=n,file=out.name,source=url,layer=layer)
print(len(jobs),'CC0 samples',flush=True)
with concurrent.futures.ThreadPoolExecutor(6) as pool:results=list(filter(None,pool.map(fetch,jobs)))
(root/'index.json').write_text(json.dumps(results,indent=2))
print(len(results),'saved')
