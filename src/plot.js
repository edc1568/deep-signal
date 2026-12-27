const map=$('map'),field=document.createElement('canvas'),fc=field.getContext('2d');
let hitboxes=[];
function fit(el){
 let w=el.clientWidth,h=el.clientHeight,d=Math.min(2,window.devicePixelRatio||1);
 if(el.width!==Math.round(w*d)||el.height!==Math.round(h*d)){el.width=Math.round(w*d);el.height=Math.round(h*d)}
 let ctx=el.getContext('2d');ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
 return [ctx,w,h];
}
function draw(){
 const [ctx,W,H]=fit(map),compact=W<480;
 const l=compact?33:51,t=compact?53:71,w=W-2*l,h=H-t-(compact?58:72);
 if(w<1||h<1)return;
 let xPos=x=>l+(x+1)*w/2,yPos=y=>t+(1-y)*h/2;
 ctx.save();ctx.beginPath();ctx.roundRect(l,t,w,h,12);ctx.clip();
 const cols=96,rows=64;
 field.width=cols;field.height=rows;
 let pixels=fc.createImageData(cols,rows),vals=[],idx=0;
 for(let j=0;j<=rows;j++){
   let row=[];
   for(let i=0;i<=cols;i++){
     let p=net.forward(i*2/cols-1,1-j*2/rows);
     row.push(p);
     if(i<cols&&j<rows){
       let c=p>=.5?[242,130,66]:[11,193,167];
       for(let v of c)pixels.data[idx++]=v;
       pixels.data[idx++]=68+Math.abs(p-.5)*70;
     }
   }
   vals.push(row)
 }
 fc.putImageData(pixels,0,0);ctx.drawImage(field,l-w/cols/2,t-h/rows/2,w+w/cols,h+h/rows);
 ctx.lineWidth=1;
 for(let a=1;a<10;a++){
   ctx.strokeStyle=a===5?'#d3fcff50':'#d3fcff1c';
   ctx.beginPath();ctx.moveTo(l+w*a/10,t);ctx.lineTo(l+w*a/10,t+h);
   ctx.moveTo(l,t+h*a/10);ctx.lineTo(l+w,t+h*a/10);ctx.stroke()
 }
 ctx.beginPath();
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   let v=[vals[j][i],vals[j][i+1],vals[j+1][i+1],vals[j+1][i]],u=[0,1,1,0],z=[0,0,1,1],n=0;
   for(let a=0;a<4;a++){
     let b=(a+1)%4;if((v[a]>=.5)===(v[b]>=.5))continue;
     let r=(.5-v[a])/(v[b]-v[a]);
     let x=l+w*(i+u[a]*(1-r)+u[b]*r)/cols,y=t+h*(j+z[a]*(1-r)+z[b]*r)/rows;
     if(n++%2===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
   }
 }
 ctx.shadowColor='#fffad3';ctx.shadowBlur=6;ctx.strokeStyle='#fff8de';ctx.lineWidth=2.3;ctx.stroke();
 ctx.restore();
 ctx.strokeStyle='#c6e4e454';ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(l,t,w,h,12);ctx.stroke();
 ctx.font=(compact?11:12)+'px "Microsoft YaHei",sans-serif';ctx.fillStyle='#bee0e2';ctx.textAlign='center';
 ctx.fillText('回声强度  →',W/2,t+h+(compact?17:21));ctx.save();ctx.translate(compact?16:22,t+h/2);ctx.rotate(-Math.PI/2);ctx.fillText('信号频率  →',0,0);ctx.restore();
 ctx.font='11px Consolas';ctx.fillStyle='#a3c6cb';ctx.fillText('−1',l+6,t+h+16);ctx.fillText('+1',l+w-6,t+h+16);
 if(k===4){
   ctx.font='bold 12px "Microsoft YaHei"';ctx.fillStyle='#dbf3e8cc';
   ctx.fillText('北',l+w+16,t+h*.25);ctx.fillText('南',l+w+16,t+h*.75);
 }
 hitboxes=[];
 let list=valView?data.val:data.train;
 for(let p of list){
   let [x,y,c]=p,X=xPos(x),Y=yPos(y),s=compact?5:7,bad=+(net.forward(x,y)>=.5)!==c;
   hitboxes.push({p,X,Y});
   ctx.save();ctx.translate(X,Y);
   if(bad||p===selected){
     ctx.beginPath();ctx.arc(0,0,s+6,0,Math.PI*2);ctx.strokeStyle=p===selected?'white':'#ffdf8e';ctx.lineWidth=1.65;
     if(p!==selected)ctx.setLineDash([3,3]);ctx.stroke();ctx.setLineDash([]);
   }
   ctx.beginPath();
   if(c){ctx.rotate(Math.PI/4);ctx.roundRect(-s*.88,-s*.88,s*1.76,s*1.76,2)}
   else ctx.arc(0,0,s,0,Math.PI*2);
   ctx.fillStyle=c?'#ff9857':'#28e0c5';ctx.shadowColor='#041c2d';ctx.shadowBlur=4;ctx.fill();ctx.shadowBlur=0;
   ctx.strokeStyle=c?'#ffedcc':'#ddfffa';ctx.lineWidth=compact?1.4:1.8;ctx.stroke();ctx.restore()
 }
 if(k)curve();if(k===3)structure();
}
function nearest(e){
 let box=map.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top,d=19,p=null;
 for(let v of hitboxes){let dist=Math.hypot(x-v.X,y-v.Y);if(dist<d){p=v.p;d=dist}}
 return p
}
map.onpointermove=e=>map.style.cursor=nearest(e)?'pointer':'default';
map.onclick=e=>{selected=nearest(e);inspect();draw()};
function curve(){
 let [ctx,w,h]=fit($('curve'));let max=Math.max(...trace,.01)*1.06;
 ctx.beginPath();
 trace.forEach((v,i)=>ctx.lineTo(5+(w-10)*i/Math.max(trace.length-1,20),h-5-(h-9)*v/max));
 ctx.strokeStyle='#078573';ctx.lineWidth=2.1;ctx.stroke();
 let x=5+(w-10)*(trace.length-1)/Math.max(trace.length-1,20),y=h-5-(h-9)*trace[trace.length-1]/max;
 ctx.lineTo(x,h);ctx.lineTo(5,h);ctx.fillStyle='#0089731a';ctx.fill();
 ctx.beginPath();ctx.arc(x,y,3.5,0,Math.PI*2);ctx.fillStyle='#008973';ctx.fill()
}
function structure(){
 let [ctx,w,h]=fit($('layers')),pos=[2,8,6,1].map((n,l)=>Array.from({length:n},(_,i)=>[10+(w-20)*l/3,(i+.5)*h/n]));
 net.layers.forEach((layer,l)=>layer.forEach((row,i)=>pos[l].forEach(([x,y],j)=>{
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(...pos[l+1][i]);ctx.strokeStyle=row[j]>0?'#008978':'#d87527';
   ctx.globalAlpha=Math.min(.72,.08+Math.abs(row[j])*.32);ctx.stroke();
 })));
 ctx.globalAlpha=1;
 pos.forEach((group,l)=>group.forEach(([x,y])=>{ctx.beginPath();ctx.arc(x,y,l===0||l===3?4:3.3,0,Math.PI*2);ctx.fillStyle=['#173f4b','#028579','#028579','#ce6926'][l];ctx.fill()}))
}
function oceanArt(){
 let rand=rng(913),dust='',kelp='',lines='';
 for(let i=0;i<120;i++)dust+='<circle cx="'+720*rand()+'" cy="'+460*rand()+'" r="'+(rand()*1.6+.2)+'" opacity="'+(rand()*.48+.12)+'"/>';
 for(let i=0;i<18;i++){
   let x=(i<9?0:630)+rand()*90;let y=410+rand()*72,s=rand()*1+.36;
   kelp+='<path transform="translate('+x+' '+y+') scale('+s+')" d="M0 0 Q-29 -45 -9 -91 Q-13 -66 0 -39 Q16 -78 13 -108 Q26 -83 9 -48 Q3 -31 6 -24 Q14 -47 29 -55 Q19 -37 9 0Z"/>';
 }
 for(let i=0;i<11;i++) lines+='<path transform="translate('+(i*8)+' '+(i*8)+')" d="M-140 180 Q-15 100 18 194 T126 327 T291 447 T507 551 M400 -110 Q422 42 534 33 T640 107 T790 179"/>';
 $('dust').innerHTML=dust;$('kelp').innerHTML=kelp;$('contour').innerHTML=lines
}
oceanArt();enter(missions.findIndex((_,i)=>!done.has(i))<0?0:missions.findIndex((_,i)=>!done.has(i)));
new ResizeObserver(()=>draw()).observe(map);
window.addEventListener('resize',draw);
