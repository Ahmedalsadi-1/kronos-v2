from pathlib import Path
from PIL import Image, ImageDraw
import subprocess, shutil, numpy as np, wave
root=Path('/Users/albsheralsadi/kronterm/video/public/launch-v2')
base=Path('/var/folders/_1/w7l4468114zd9bd27_4kjrlm0000gn/T')
shots={'chat':'c12f67a5-7de1-4230-a07d-7e5872fcb60b','rail':'47de770a-eb8f-4171-a337-9319b7037690','sidebar':'36e925cc-dfb7-401d-898a-90373fd17383','blend':'7945898f-d79f-461c-9677-47364ade2506','browser':'ba068e4f-9fb2-430d-aecf-35efef73a8e3','home':'c903983d-7edc-4942-ac0b-6972ae5e1e78'}
for name,key in shots.items():
 im=Image.open(base/f'codex-clipboard-{key}.png').convert('RGB')
 # Conceal account information while retaining the original product surface.
 d=ImageDraw.Draw(im)
 if name=='chat': d.rectangle((1530,45,1700,78),fill='#454545')
 if name=='sidebar': d.rectangle((68,1112,245,1147),fill='#454545')
 im.crop((56,38,1812,1165)).save(root/f'{name}.png')
shutil.copy('/Users/albsheralsadi/kronterm/frontend/app/asset/logo.svg',root/'mark.svg')
src='/Users/albsheralsadi/Library/Messages/Attachments/33/03/F1E8CE85-CB61-4C55-9000-F470C4C8B205/f8901572c2f44beaa2ec4109aa6b2c87.MOV'
subprocess.run(['ffmpeg','-v','error','-y','-i',src,'-vf',"select='lt(t,1.5)+gte(t,2.8)',setpts=N/30/TB,fps=30",'-an','-c:v','libx264','-crf','17','-g','15',str(root/'browser-task.mp4')],check=True)
for name,t in [('request',0.6),('result',6.6)]:
 subprocess.run(['ffmpeg','-v','error','-y','-ss',str(t),'-i',src,'-frames:v','1',str(root/f'{name}.png')],check=True)
# Deterministic, locally synthesized original score; one shared 120 BPM grid.
sr=44100; dur=46; audio=np.zeros(sr*dur,dtype=np.float64); rng=np.random.default_rng(12)
def add(t,s,g=1):
 start=int(t*sr); n=min(len(s),len(audio)-start)
 if n>0: audio[start:start+n]+=s[:n]*g
def tone(freq,duration):
 t=np.arange(int(sr*duration))/sr
 return np.sin(2*np.pi*freq*t)*np.exp(-t*4)*(1-np.exp(-t*100))
for beat in range(92):
 t=beat*.5; groove=4<=t<32 or 36<=t<42
 if groove:
  x=np.arange(int(sr*.32))/sr
  add(t,np.sin(2*np.pi*(48*x+8*(1-np.exp(-x*35))))*np.exp(-x*18),.65)
  x=np.arange(int(sr*.09))/sr
  add(t+.25,rng.normal(0,1,len(x))*np.exp(-x*65),.055)
  if beat%2:
   x=np.arange(int(sr*.17))/sr
   add(t,rng.normal(0,1,len(x))*np.exp(-x*25),.13)
 chord=[130.81,155.56,103.83,116.54][int(t//4)%4]
 add(t,tone(chord*2**([0,7,12,3][beat%4]/12),.8),.10 if groove else .045)
 if groove: add(t+.25,tone(chord/2,.35),.22)
for t in [0,1,2,4,8,14,20,26,36,42]:
 x=np.arange(int(sr*.8))/sr
 add(t,np.sin(2*np.pi*(40*x+15*(1-np.exp(-x*12))))*np.exp(-x*7),.55)
for t in [8,14,20,26,36]:
 x=np.arange(int(sr*.5))/sr
 add(t-.5,rng.normal(0,1,len(x))*np.linspace(0,.10,len(x)),.7)
x=np.arange(sr*4)/sr
add(32,rng.normal(0,1,len(x))*np.linspace(0,.11,len(x)),.7)
for t in [24,29]:
 add(t,tone(1046.5,.6)+tone(1568,.6)*.5,.15)
audio=np.tanh(audio)*.65; audio[-sr:]*=np.linspace(1,0,sr)
with wave.open(str(root/'score.wav'),'w') as f:
 f.setnchannels(2); f.setsampwidth(2); f.setframerate(sr)
 f.writeframes(np.repeat((audio*32767).astype('<i2')[:,None],2,axis=1).tobytes())
