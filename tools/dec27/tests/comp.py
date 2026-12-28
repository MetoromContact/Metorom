import sys
from PIL import Image,ImageDraw,ImageFilter,ImageChops
S='/home/claude/work/shots/'; L='/home/claude/metorom/assets/lineup/'
for src,dst in(('still','gs1'),('lit','gs1-lit')):
    im=Image.open(S+src+'.png').convert('RGBA'); q=eval(open(S+src+'.txt').read()); sh=Image.new('L',im.size,0); ImageDraw.Draw(sh).polygon([tuple(x) for x in q],fill=255)
    a=ImageChops.lighter(sh.filter(ImageFilter.GaussianBlur(46)).point(lambda v:int(v*.62)),sh.filter(ImageFilter.GaussianBlur(9)).point(lambda v:int(v*.75)))
    base=Image.merge('RGBA',[Image.new('L',im.size,c) for c in(4,7,38)]+[a]); base.alpha_composite(im); base.resize((1120,960),Image.LANCZOS).save(L+dst+'.webp',quality=90,method=6)
m=Image.new('RGB',(2240,960))
for k,n in enumerate(('gs1','gs1-lit')):
    t=Image.new('RGBA',(1120,960),(16,29,143,255)); t.alpha_composite(Image.open(L+n+'.webp').convert('RGBA')); m.paste(t.convert('RGB'),(k*1120,0))
m.save(S+'lit2.png')
