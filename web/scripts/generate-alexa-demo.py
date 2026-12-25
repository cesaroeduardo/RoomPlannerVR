"""Render an original, simple instrumental reggae loop for the virtual Alexa."""
import math
import wave
import numpy as np
from pathlib import Path
import subprocess
import tempfile

sr=24000
beat=60/86
bars=8
seconds=bars*4*beat
N=round(seconds*sr)
mix=np.zeros(N,dtype=np.float64)
rng=np.random.default_rng(71903)
def hz(note):return 440*2**((note-69)/12)
def add(time,waveform,amp=1):
    idx=(round(time*sr)+np.arange(len(waveform)))%N
    np.add.at(mix,idx,waveform*amp)
def env(t,attack,decay):
    return np.minimum(1,t/attack)*np.exp(-t/decay)
def bass(note,duration):
    t=np.arange(round(duration*sr))/sr
    f=hz(note)
    signal=(np.sin(2*np.pi*f*t)+.24*np.sin(4*np.pi*f*t)+.08*np.sin(6*np.pi*f*t))
    return signal*env(t,.025,.40)*np.minimum(1,(duration-t)/.045)
def organ(notes):
    t=np.arange(round(.21*sr))/sr
    signal=np.zeros(len(t))
    for n in notes:
        f=hz(n);phase=2*np.pi*f*t+.04*np.sin(2*np.pi*5.4*t)
        signal+=np.sin(phase)+.22*np.sin(2*phase)+.08*np.sin(3*phase)
    return signal/len(notes)*env(t,.016,.10)*np.minimum(1,(.21-t)/.035)
def guitar(note):
    f=hz(note);length=round(.16*sr);period=max(2,round(sr/f))
    y=np.zeros(length);y[:period]=rng.normal(0,.42,period)
    for i in range(period,length):y[i]=.975*.5*(y[i-period]+y[i-period+1])
    t=np.arange(length)/sr
    return y*env(t,.002,.065)*np.minimum(1,(.16-t)/.02)
def kick():
    t=np.arange(round(.22*sr))/sr
    phase=2*np.pi*(49*t+48*.035*(1-np.exp(-t/.035)))
    return np.sin(phase)*env(t,.002,.07)
def stick():
    t=np.arange(round(.115*sr))/sr
    noise=rng.normal(0,.35,len(t));noise=np.concatenate(([0.],np.diff(noise)))
    return (.6*np.sin(2*np.pi*900*t)+.45*np.sin(2*np.pi*1720*t)+noise)*env(t,.001,.028)
def hat():
    t=np.arange(round(.10*sr))/sr;n=rng.normal(0,.4,len(t));n=np.concatenate(([0.],np.diff(n)))
    return n*env(t,.001,.025)

# Generic original accompaniment, without a borrowed tune or vocal line.
chords=[(45,[57,60,64,67]),(48,[55,60,64,69]),(43,[55,59,62,66]),(50,[57,62,65,69]),
        (45,[57,60,64,67]),(48,[55,60,64,69]),(43,[55,59,62,66]),(50,[57,62,65,69])]
for b,(root,voicing) in enumerate(chords):
    start=b*4*beat
    pattern=[(0,root,.77),(1.25,root+7,.48),(2,root+12,.64),(3.25,root+7,.47)] if b%2==0 else [(0,root,.66),(.85,root+7,.48),(2,root,.74),(3.25,root+12,.45)]
    for offset,n,dur in pattern:add(start+offset*beat,bass(n,dur*beat),.26)
    for off in [.5,1.5,2.5,3.5]:
        add(start+off*beat,organ(voicing),.105)
        for j,n in enumerate(voicing):add(start+off*beat+j*.008,guitar(n),.13)
    add(start+2*beat,kick(),.30);add(start+2*beat,stick(),.16)
    if b%2==0:add(start+3.5*beat,kick(),.14)
    for step in range(8):add(start+step*.5*beat,hat(),.050 if step%2==0 else .033)
    if b%4==3:add(start+3.75*beat,stick(),.08)
mix=np.tanh(mix*1.35)
mix=mix/(max(.01,np.max(np.abs(mix))))*.74
output=Path(__file__).resolve().parents[1]/'public'/'audio'/'alexa-demo.mp3'
output.parent.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory() as folder:
    wav=Path(folder)/'demo.wav'
    with wave.open(str(wav),'wb') as fh:
        fh.setnchannels(1);fh.setsampwidth(2);fh.setframerate(sr);fh.writeframes((mix*32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(wav),'-codec:a','libmp3lame','-b:a','64k','-metadata','title=Reggae instrumental original - RoomPlanner',str(output)],check=True)
print(output)
