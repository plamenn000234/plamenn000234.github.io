from lib import *
from q import do
from style import *
P=PAINT+KEEP+FIRE+REST
P2="Picture 1 is the frame to repaint. Picture 2 shows only how rich and luminous the fire and light must look. "+PAINT+KEEP.replace('Keep','Keep from picture 1')+FIRE+REST
for n,i,p,s,r in (('A1','G2.jpg',P,1,None),('A2','G2.jpg',P,2,None),('B1','G2.jpg',P2,1,'look.jpg'),('B2','G2.jpg',P2,2,'look.jpg'),('C1','cg.jpg',P,1,None),('E1','D3.jpg',P2,1,'look.jpg')): do(edit(i,p,s,n,ref=r),n)
