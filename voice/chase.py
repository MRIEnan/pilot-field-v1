# Cuts the calls of Sir on the Honda into one file, voice/chase.mp3, with start and length of each in src/plays/chase.json.
# python -X utf8 voice/chase.py <folder with a1 a2 (first seven calls, two takes) and b1 b2 (the other seven)>
import sys,json,subprocess as P,numpy as np
from pathlib import Path
R=44100; D=Path(sys.argv[1])
def dec(f): return np.frombuffer(P.run(['ffmpeg','-v','error','-i',str(f),'-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32)
def parts(x,want):
    n=R//50; e=np.array([np.sqrt((x[i:i+n]**2).mean()) for i in range(0,len(x)-n,n)]); on=np.where(e>max(.008,e.max()*.03))[0]; g=np.diff(on); cut=sorted(np.argsort(g)[::-1][:want-1]); a=[on[0]]+[on[c+1] for c in cut]; b=[on[c] for c in cut]+[on[-1]]
    print('  shortest break',round(min(g[c] for c in cut)*.02,2),'longest pause inside',round(sorted(g)[::-1][want-1]*.02,2)); return [x[max(0,int(s*n-.04*R)):int((t+1)*n+.1*R)].copy() for s,t in zip(a,b)]
def pitch(x):      # middle voice pitch: a shout is higher
    n=2048; o=[]
    for i in range(0,len(x)-n,n):
        w=x[i:i+n]*np.hanning(n)
        if np.sqrt((w**2).mean())<.02: continue
        c=np.fft.irfft(np.abs(np.fft.rfft(w,2*n))**2)[:n]; k=np.argmax(c[R//500:R//75])+R//500
        if c[k]>.35*c[0]: o.append(R/k)
    return float(np.median(o)) if o else 0
def even(x,db): w=x[np.abs(x)>.01]; x=x*(10**(db/20)/np.sqrt((w**2).mean())); x=np.tanh(x/.85)*.85; f=int(.01*R); x[:f]*=np.linspace(0,1,f); x[-f*4:]*=np.linspace(1,0,f*4); return x
at=[]; out=[]; t=0; gap=np.zeros(int(.12*R),np.float32)
for s in 'ab':
    A,B=parts(dec(D/f'{s}1.mp3'),7),parts(dec(D/f'{s}2.mp3'),7)
    for i,(p,q) in enumerate(zip(A,B)):
        f,g=pitch(p),pitch(q); x=p if f>=g*.97 else q; print(len(at),'pitch',round(f),round(g),'length',round(len(p)/R,2),round(len(q)/R,2),'take',1 if x is p else 2); x=even(x,-15); at.append([round(t/R,3),round(len(x)/R,3)]); out+=[x,gap]; t+=len(x)+len(gap)
P.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(R),'-ac','1','-i','-','-b:a','80k','voice/chase.mp3'],input=np.concatenate(out).astype(np.float32).tobytes(),check=True); json.dump(at,open('src/plays/chase.json','w'),separators=(',',':')); print(round(t/R,1),'s')
