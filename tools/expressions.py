"""Additional muscle channels on the same subdivision and UV topology as heads.py."""
from heads import *
def add_expressions():
 source=P('src/faces.json');data=P('assets/faces.dat');info=json.loads(source.read_text())
 def pair(n):return expr(n.replace('*','left'))+expr(n.replace('*','right'))
 def append(name,delta):
    b=intPos(head.eval(delta))
    desc=info['index']
    if name in desc:
       k,c,d=desc[name]
       assert c==b.size and d==b.dtype.str
       with data.open('r+b') as out:
          out.seek(k)
          out.write(b.tobytes())
    else:
       with data.open('ab') as out:
          if out.tell()%4:out.write(bytes(4-out.tell()%4))
          desc[name]=[out.tell(),b.size,b.dtype.str]
          out.write(b.tobytes())
 append('listen',.62*pair('eyebrows-*-inner-up')+.371*pair('eyebrows-*-up')+.146*pair('eye-*-opened-up'))
 append('warm',expr('mouth-corner-puller')*.55+pair('eye-*-slit')*.123+pair('nose-*-dilatation')*.234)
 append('round',expr('mouth-pursing')*.34+.107*expr('mouth-compression'))
 append('thought',.866*pair('eyebrows-*-down')+.21*pair('eye-*-slit')+.114*expr('mouth-retraction'))
 source.write_text(json.dumps(info,ensure_ascii=False))
if __name__=='__main__':add_expressions()
