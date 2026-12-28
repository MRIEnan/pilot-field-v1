# Cuts the roll-call recordings into one file, voice/class.mp3, with the start and length of each clip in src/plays/voices.json.
# python -X utf8 voice/classroom.py <folder with roll_N, name_N and answer takes>
import sys,json,subprocess as P,numpy as np
from pathlib import Path
R=44100; D=Path(sys.argv[1])
def dec(f): return np.frombuffer(P.run(['ffmpeg','-v','error','-i',str(f),'-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32)
def parts(x,want):      # the longest want-1 quiet stretches are the breaks
    n=R//50; e=np.array([np.sqrt((x[i:i+n]**2).mean()) for i in range(0,len(x)-n,n)]); on=np.where(e>max(.008,e.max()*.03))[0]
    g=np.diff(on); cut=sorted(np.argsort(g)[::-1][:want-1]); a=[on[0]]+[on[c+1] for c in cut]; b=[on[c] for c in cut]+[on[-1]]
    print('  shortest break',min(g[c] for c in cut)*.02,'longest pause inside',sorted(g)[::-1][want-1]*.02 if len(g)>=want else 0)
    return [x[max(0,int(s*n-.05*R)):int((t+1)*n+.12*R)].copy() for s,t in zip(a,b)]
def pitch(x,k): return x if k==1 else np.frombuffer(P.run(['ffmpeg','-v','error','-f','f32le','-ar',str(R),'-ac','1','-i','-','-af',f'rubberband=pitch={k}','-f','f32le','-'],input=x.tobytes(),capture_output=True,check=True).stdout,np.float32).copy()
def even(x,db): w=x[np.abs(x)>.01]; x=x*(10**(db/20)/np.sqrt((w**2).mean())); x=np.tanh(x/.8)*.8 if np.abs(x).max()>.8 else x; f=int(.012*R); x[:f]*=np.linspace(0,1,f); x[-f*4:]*=np.linspace(1,0,f*4); return x
clip={}
for i,x in enumerate(parts(dec(D/'roll_1.mp3'),16)): clip[f'roll{i}']=even(x,-18)
for i,x in enumerate(parts(dec(D/'name_1.mp3'),16)): clip[f'name{i}']=even(x,-18)
for v,(f,k) in enumerate((('Morsalin_1',1.25),('Imran_2',1.25),('Huzaifa_1',1.12),('Morsalin_2',1.08))):
    for a,x in enumerate(parts(dec(D/(f+'.mp3')),4)): clip[f'yes{v}{a}']=even(pitch(x,k),-20)
at={}; out=[]; t=0; gap=np.zeros(int(.12*R),np.float32)
for k,x in clip.items(): at[k]=[round(t/R,3),round(len(x)/R,3)]; out+=[x,gap]; t+=len(x)+len(gap)
P.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(R),'-ac','1','-i','-','-b:a','72k','voice/class.mp3'],input=np.concatenate(out).astype(np.float32).tobytes(),check=True)
json.dump(at,open('src/plays/voices.json','w'),separators=(',',':')); print(len(at),'clips',round(t/R,1),'s'); print({k:v[1] for k,v in at.items()})
