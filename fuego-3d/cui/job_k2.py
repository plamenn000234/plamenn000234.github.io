from lib import *
from q import do
from style import *
P=PAINT+KEEP+FIRE+REST; R="Picture 1 is the frame to repaint. Picture 2 shows only the colour and glow of the fire. "
for n,i,p,s,r in (('A1','G1_0.jpg',P,1,None),('A2','G1_0.jpg',P,2,None),('B1','G1_0.jpg',R+P,1,'b1.jpg'),('W1','W1_0.jpg',P,1,None),('D1','D1_0.jpg',PAINT+KEEP+CLOSE,1,None),('D2','D1_0.jpg',PAINT+KEEP+CLOSE,2,None)): do(edit(i,p,s,n,ref=r),n)
