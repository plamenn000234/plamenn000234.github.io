# finish: sharp 1080x1872 and 60 frames a second
import os,cv2,subprocess
from lib3 import fin
from q import do
W='/root/w/in/'
def d2():
    g=fin(W+'cD2m.mp4','mid',mult=4); g['13']['inputs']; g['14']['inputs']['images']=['1',0]
    for k in ('2','3','4','5','6','7','8','9','10','11','12'): g.pop(k)
    g['15']['inputs'].update(frame_rate=15,crf=4); do(g,'mid')
    r=lambda p:(lambda c:[f for ok,f in iter(c.read,(False,None))])(cv2.VideoCapture(p))
    A=r(W+'cD2.mp4'); M=r('/root/out/mid.mp4'); print('mid',len(M),len(A),flush=True); A[41:44]=[cv2.resize(m,(480,832)) for m in M[1:4]]
    v=cv2.VideoWriter('/tmp/d2.avi',cv2.VideoWriter_fourcc(*'MJPG'),15,(480,832)); v.set(cv2.VIDEOWRITER_PROP_QUALITY,99); [v.write(x) for x in A]; v.release()
def run(n,p=None): do(fin(p or W+f'c{n}.mp4','s'+n,fps=60),'s'+n)
