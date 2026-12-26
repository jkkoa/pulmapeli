import sys
from PIL import Image
out,cols,w,*fs=sys.argv[1:];cols=int(cols);w=int(w)
im=[Image.open(f).convert('RGB') for f in fs];h=round(im[0].height*w/im[0].width);c=Image.new('RGB',(cols*w,-(-len(im)//cols)*h))
for i,x in enumerate(im):c.paste(x.resize((w,h),Image.LANCZOS),(i%cols*w,i//cols*h))
c.save(out)
