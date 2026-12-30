from mot import clip,tail
# the hand-over is one long shot: the second half starts on the last 5 frames of the first
o=clip('G1','kG1.jpg'); clip('G2','kG1.jpg',first=tail(o[0],-5)); clip('D2','kD2.jpg')
