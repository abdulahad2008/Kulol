from PIL import Image,ImageDraw,ImageFont
import json
models=json.load(open('.qa/profiles.json',encoding='utf-8'))
im=Image.new('RGB',(1200,1380),'#243e39');d=ImageDraw.Draw(im);font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',18)
for i,m in enumerate(models):
 x=(i%4)*300+150;y=(i//4)*230+180
 pts=[(x+r*65,y-m['height']*j/48*65) for j,r in enumerate(m['radii'])]
 pts += [(x-r*65,y-m['height']*j/48*65) for j,r in reversed(list(enumerate(m['radii'])))]
 d.polygon(pts,fill='#b97652');d.line(pts+[pts[0]],fill='#f0dbb2',width=2)
 d.text((x-130,y+15),m['id']+' · '+m['name'],font=font,fill='#eee7d5')
im.save('.qa/profiles.png')
