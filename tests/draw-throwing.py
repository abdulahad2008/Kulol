from PIL import Image,ImageDraw,ImageFont
import json,math
states=json.load(open('.qa/throwing-states.json',encoding='utf-8'))
im=Image.new('RGB',(1280,660),'#243e39');d=ImageDraw.Draw(im);font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',16);small=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',13)
d.text((20,12),'Simulation geometry diagnostic — CPU projection, not a browser screenshot',font=font,fill='#f2e8d2')
for n,state in enumerate(states):
 cx=160+n*320;d.text((cx-140,50),state['name'],font=font,fill='#ead3a7')
 d.ellipse((cx-135,258,cx+135,300),fill='#77796f',outline='#aaa99a')
 faces=[]
 for surface in state['surfaces']:
  for i in range(48):
   for j in range(48):
    pts=[surface[i][j],surface[i+1][j],surface[i+1][j+1],surface[i][j+1]]
    screen=[(cx+x*75,280-(y*.92-z*.39)*75) for x,y,z in pts]
    depth=sum(y*.39+z*.92 for x,y,z in pts)/4
    shade=.73+.22*math.cos(j/48*math.tau-2.5)
    faces.append((depth,screen,tuple(int(v*shade) for v in (185,118,82))))
 for _,pts,c in sorted(faces,key=lambda item:item[0]):d.polygon(pts,fill=c)
 d.text((cx-140,320),state['stage']+' · volume '+str(round(state['volume'],5)),font=small,fill='#e6decb')
 section=state['section']
 floor=[(cx-section.get('oppositeOuter',section['outer'])[0]['r']*70,590),(cx+section['outer'][0]['r']*70,590),(cx+section['inner'][0]['r']*70,590-section['inner'][0]['y']*70),(cx-section.get('oppositeInner',section['inner'])[0]['r']*70,590-section.get('oppositeInner',section['inner'])[0]['y']*70)]
 d.polygon(floor,fill='#b97652')
 for side in [-1,1]:
  outer=section.get('oppositeOuter',section['outer']) if side<0 else section['outer']
  inner=section.get('oppositeInner',section['inner']) if side<0 else section['inner']
  pts=[(cx+side*p['r']*70,590-p['y']*70) for p in outer]+[(cx+side*p['r']*70,590-p['y']*70) for p in reversed(inner)]
  d.polygon(pts,fill='#b97652');d.line(pts+[pts[0]],fill='#e6c296',width=1)
 band=round(section['weak']['band']/15*48);p=section['outer'][band];x=cx+p['r']*70;y=590-p['y']*70;d.ellipse((x-4,y-4,x+4,y+4),fill='#ffac79')
 d.text((cx-140,615),'Weak band '+str(section['weak']['band'])+' · thickness '+str(round(section['weak']['thickness'],3)),font=small,fill='#ead3a7')
im.save('docs/throwing-diagnostic.png')
