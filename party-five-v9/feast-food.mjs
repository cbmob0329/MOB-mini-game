/* MOB KITCHEN dessert art, built in the exact plate/cut coordinates of Half Feast. */
export const FEAST_MENU=Object.freeze(['はちみつバターパンケーキ','あんバターどら焼き','カットパンケーキ']);
const palettes=[
 {edge:'#57352d',cake:'#d5914c',soft:'#ffe7a2',toast:'#d58538',deep:'#a35831',marble:'#ad5f29'},
 {edge:'#51302b',cake:'#cd8645',soft:'#ffe2a3',toast:'#c06c33',deep:'#94492e',marble:'#8e472b'},
 {edge:'#684333',cake:'#ecae65',soft:'#fff0b5',toast:'#d98441',deep:'#a25534',marble:'#c4773f'},
];
const path=poly=>{const p=new Path2D();poly.forEach((v,i)=>i?p.lineTo(v.x,v.y):p.moveTo(v.x,v.y));p.closePath();return p};
function grad(ctx,x1,y1,x2,y2,stops){const g=ctx.createLinearGradient(x1,y1,x2,y2);for(const [i,c]of stops)g.addColorStop(i,c);return g}
function ellipse(ctx,x,y,rx,ry,fill,stroke,w=1){
 ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
 if(fill){ctx.fillStyle=fill;ctx.fill()}
 if(stroke){ctx.lineWidth=w;ctx.strokeStyle=stroke;ctx.stroke()}
}
function paintPath(ctx,d,fill,stroke,w=1){const p=new Path2D(d);if(fill){ctx.fillStyle=fill;ctx.fill(p)}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke(p)}}
function gradientLayer(ctx,p,y,fill,stroke,w=3){ctx.save();ctx.translate(0,y);ctx.fillStyle=fill;ctx.fill(p);ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke(p);ctx.restore()}
export function paintFeastPlate(ctx,o){
 const {shift,kind}=o;ctx.save();ctx.translate(shift,0);
 const trim=['#18796c','#9a5b42','#745982'][kind],light=['#8ccabd','#d4a97b','#b69bcc'][kind];
 ellipse(ctx,240,346,175,139,'#2a1a2b32');
 ellipse(ctx,240,332,173,139,'#b39878','#4d3834',5);
 ellipse(ctx,240,324,174,136,grad(ctx,70,190,410,437,[[0,'#ffefd0'],[.36,'#fff9e7'],[.81,'#e6c299'],[1,'#f5deaf']]),'#564036',5);
 ellipse(ctx,240,324,162,124,null,trim,5);
 ellipse(ctx,240,324,155,117,null,light,2);
 ellipse(ctx,240,324,144,107,grad(ctx,110,251,330,425,[[0,'#f2dbb3'],[.35,'#f9eac8'],[1,'#f1ddbd']]),'#b39b74',2);
 for(const angle of [.35,2.8,3.55,5.96]){
  ctx.save();ctx.translate(240+154*Math.cos(angle),324+119*Math.sin(angle));ctx.rotate(angle+Math.PI/2);
  paintPath(ctx,'M-9 0Q-1-9 7-2Q2 5-9 0ZM-4 2q6 8 13 4',light,trim,1.4);ctx.restore();
 }
 ctx.restore();
}
function butter(ctx,x,y,scale=1){
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
 ellipse(ctx,1,8,27,12,'#81412d45');paintPath(ctx,'M-21-7L2-16L21-7L21 5L-1 15L-21 5Z','#edb44d','#78472b',3);
 paintPath(ctx,'M-21-7L2-16L21-7L-1 3Z','#fff1a0','#955f31',2);
 paintPath(ctx,'M-15-8L1-14L12-9',null,'#fff8d5',2);ctx.restore();
}
function syrup(ctx,x,y,scale=1){
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
 const syrupFill=grad(ctx,-50,-28,44,49,[[0,'#ffd772'],[.35,'#f9b34e'],[.78,'#bc692e'],[1,'#9a4c29']]);
 paintPath(ctx,'M-67-1C-60-29-28-43 13-40C42-42 71-30 74-15C78 3 46 16 41 36C36 62 17 65 12 45C7 22-4 17-26 21C-50 26-76 14-67-1Z',syrupFill,'#97532b',2.8);
 paintPath(ctx,'M-61-4Q-51-23-27-29M62-24Q74-17 63-9M31 40L26 53',null,'#ffebaf',3);
 paintPath(ctx,'M-45 10Q-35 13-27 11M40 25Q33 31 34 38',null,'#e6a255',2);
 ctx.restore();
}
function stamp(ctx,x,y){
 ctx.save();ctx.translate(x,y);
 paintPath(ctx,'M-33-5L-29-30L-15-20Q0-25 14-20L29-30L35-7Q42 17 17 26Q-11 33-31 19Q-44 10-33-5Z','#90502426','#8c4d2c',3.5);
 ellipse(ctx,-14,4,9,8,null,'#855134',3.1);ellipse(ctx,14,4,9,8,null,'#855134',3.1);
 paintPath(ctx,'M-5 3Q0 0 5 3',null,'#855134',2.8);
 ellipse(ctx,-14,4,2,2,'#855134');ellipse(ctx,14,4,2,2,'#855134');ctx.restore();
}
function toastedGrain(ctx,kind){
 for(let i=0;i<158;i++){
  const h=((i*7321+419)%31013)/31013,g=((i*4177+527)%15731)/15731;
  const x=105+h*267,y=213+g*207;
  const r=.48+(i%7)*.185, b=i%4===0;
  ellipse(ctx,x,y,r,r*.7,b?'#ffe9aa58':palettes[kind].marble+'58');
 }
}
function crustRim(ctx,p,palette){
 ctx.lineWidth=15;ctx.strokeStyle='#9e542965';ctx.stroke(p);
 ctx.lineWidth=7;ctx.strokeStyle='#ce773d';ctx.stroke(p);
 ctx.lineWidth=2;ctx.strokeStyle='#ffde9b80';ctx.stroke(p);
}
export function paintFeastFood(ctx,o){
 const p=path(o.poly),whole=path(o.whole), c=palettes[o.kind];ctx.save();ctx.translate(o.dx,o.dy);
 gradientLayer(ctx,p,22,'#39242c23','#39242c0e',6);
 if(o.kind===1){
  gradientLayer(ctx,p,17,c.deep,c.edge,4.8);
  gradientLayer(ctx,p,13,'#d58c4c',c.edge,1.3);
  gradientLayer(ctx,p,10,'#633332',c.edge,4);
  gradientLayer(ctx,p,7,'#aa5b49','#633332',1.3);
 }else{
  gradientLayer(ctx,p,23,c.deep,c.edge,4);
  gradientLayer(ctx,p,20,'#f4b56d','#a26040',2);
  gradientLayer(ctx,p,16,'#a15d3f',c.edge,2.4);
  gradientLayer(ctx,p,12,'#fbd18b','#a05c3d',2);
  gradientLayer(ctx,p,7,c.cake,c.edge,2);
 }
 ctx.save();ctx.clip(p);
 const top=grad(ctx,143,242,339,413,[[0,c.soft],[.32,'#f7c66d'],[.67,c.toast],[1,c.deep]]);
 ctx.fillStyle=top;ctx.fill(p);
 ctx.save();ctx.translate(240,317);ctx.rotate(o.angle);ctx.translate(-240,-317);
 toastedGrain(ctx,o.kind);
 if(o.kind===0){syrup(ctx,235,312,1.03);butter(ctx,225,289,1.08)}
 if(o.kind===1){stamp(ctx,235,300);butter(ctx,277,353,.73);paintPath(ctx,'M158 327q5-16 20-25M157 337l0 4',null,'#ffe69b9c',3)}
 if(o.kind===2){syrup(ctx,254,284,.84);butter(ctx,223,268,.76);paintPath(ctx,'M136 310q15 3 28 0m-16-11q5 1 8 1',null,'#ffebbb9c',3);}
 ctx.restore();
 crustRim(ctx,whole,c);
 ctx.restore();
 ctx.strokeStyle=c.edge;ctx.lineWidth=3.7;ctx.stroke(p);
 // This existing notch is part of the DX/draw/scoring footprint, not decoration.
 if(o.kind===2){
  const i=4,j=5;
  if(o.whole[i]&&o.whole[j]){
   const a=o.whole[i],b=o.whole[j];
   ctx.save();ctx.clip(p);paintPath(ctx,'M'+a.x+' '+a.y+' L'+b.x+' '+b.y,null,'#fff0b47d',8);ctx.restore();
  }
 }
 if(o.cut){
  const {a,b}=o.cut, dx=b.x-a.x,dy=b.y-a.y;
  // Lit cake crumb is drawn just inside the new edge and on the existing side stack.
  ctx.save();ctx.clip(p);
  paintPath(ctx,`M${a.x} ${a.y} L${a.x+dx} ${a.y+dy}`,null,o.kind===1?'#ffd183aa':'#fff1bdbb',8);ctx.restore();
 }
 ctx.restore();
}
