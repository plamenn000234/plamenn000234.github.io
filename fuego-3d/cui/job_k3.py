from lib import *
from q import do
from style import *
P=PAINT+KEEP+FIRE+REST; Q=PAINT+KEEP
for n,i,p,s in (('G1a','G1_0.jpg',P,2),('G1b','G1_0.jpg',P,3),('W1','W1_0.jpg',P,2),('W2','W2_0.jpg',P,2),('D1','D1_0.jpg',Q+CLOSE,2),('D2','D2_0.jpg',Q+CLOSE2,2)): do(edit(i,p,s,n),n)
