function trainerLab(host,pass){
function experiment(random,standard,anneal){
 let seed=42;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const samples=n=>Array.from({length:n},(_,i)=>{
   const a=i%2?1:-1,b=i%4<2?1:-1;
   return [30*(a*.7+rand()-.5),b*.7+rand()-.5,+(a!==b)]
 });
 const train=samples(24),test=samples(48);
 if(standard)for(let j=0;j<2;j++){
   const mean=train.reduce((v,x)=>v+x[j],0)/train.length;
   const sd=Math.sqrt(train.reduce((v,x)=>v+(x[j]-mean)**2,0)/train.length);
   for(const x of train.concat(test))x[j]=(x[j]-mean)/sd;
 }
 const init=d=>random?(2*rand()-1)*Math.sqrt(6/d):0;
 const units=Array.from({length:4},()=>[init(6),init(6),0,init(5)]);
 let bias=0,loss=[],acc=0;
 function compute(data,rate){
   let diff=0,right=0,sum=0;
   const grad=units.map(()=>[0,0,0,0]);
   for(const [x,y,label] of data){
     const h=units.map(w=>Math.tanh(x*w[0]+y*w[1]+w[2]));
     const z=units.reduce((s,w,i)=>s+w[3]*h[i],bias);
     const p=1/(1+Math.exp(-z)),err=p-label;
     sum+=Math.max(z,0)-z*label+Math.log1p(Math.exp(-Math.abs(z)));
     right+=+(+(p>=.5)===label);
     diff+=err;
     if(rate)h.forEach((v,i)=>{
       const g=grad[i],e=err*units[i][3]*(1-v*v);
       g[0]+=e*x;g[1]+=e*y;g[2]+=e;g[3]+=err*v;
     });
   }
   if(rate){
     bias-=rate*diff/data.length;
     units.forEach((w,i)=>w.forEach((v,j)=>w[j]-=rate*grad[i][j]/data.length));
   }
   return [sum/data.length,Math.round(right*100/data.length)];
 }
 for(let n=0;n<=60;n++){
   const [l,a]=compute(test,0);
   loss.push(l);acc=a;
   if(n<60)compute(train,anneal&&n>=10?1:12);
 }
 return {loss,acc};
}
 host.innerHTML=`
 <section class="trainerLab">
  <style>
   .trainerLab{display:grid;grid-template-columns:minmax(0,1.73fr) minmax(352px,1fr);gap:20px;container-type:inline-size;font-size:15px;line-height:1.55}
   .trainerLab .tlview,.trainerLab .tlmenu{display:flex;flex-direction:column;gap:15px;padding:clamp(15px,2.1vw,24px);border-radius:22px;min-width:0}
   .trainerLab .tlview{background:radial-gradient(ellipse at 12% 8%,#15515e,transparent 59%),#0a293a;color:#e2f2ef}
   .trainerLab .tlmenu{background:#fffefa;border:1px solid #d8e0db;color:#122f3a}
   .trainerLab .tlrow{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
   .trainerLab .tlhead{font-size:18px;font-weight:750;letter-spacing:.02em}
   .trainerLab .tlhead:before{display:inline-block;content:"";width:8px;height:8px;border-radius:50%;background:#38dfc8;margin:0 10px 2px 0;box-shadow:0 0 0 5px #38dfc825}
   .trainerLab .tllegend{display:flex;gap:13px;font-size:13px}
   .trainerLab .tllegend span:before{content:"";display:inline-block;width:20px;border-top:3px solid #38dfc8;margin:0 6px 4px 0}
   .trainerLab .tllegend span+span:before{border-top:2px dashed #ffbf48}
   .trainerLab .tlplot{display:block;width:100%;flex:auto;min-height:210px}
   .trainerLab .tlplot svg{display:block;width:100%}
   .trainerLab .tlview small{color:#bbd4d7;font-size:13px}
   .trainerLab .tlview footer{border-top:1px solid #ffffff30;padding-top:13px;font-size:14px;color:#e3f6f3;line-height:1.75}
   .trainerLab .tlview footer b{color:#ffbf48}
   .trainerLab .tlmetric{display:grid;grid-template-columns:1fr 1fr;gap:8px;background:#eef5f0;border-radius:13px;padding:12px 14px}
   .trainerLab .tlmetric div+div{border-left:1px solid #cbdcd5;padding-left:14px}
   .trainerLab .tlmetric strong{display:block;font:700 30px/1.3 Consolas,monospace;color:#007d74}
   .trainerLab .tlmetric span,.trainerLab .tlmetric small{color:#546f72;font-size:13px}
   .trainerLab .tlmenu label{display:block;font-size:14px;margin-bottom:5px}
   .trainerLab .tlbuttons{display:flex;gap:4px;background:#eaf0ed;border-radius:11px;padding:4px}
   .trainerLab .tlbuttons button{flex:1;padding:7px 1px;font-size:14px;border-radius:8px;color:#3b5c65}
   .trainerLab .tlbuttons button[aria-pressed=true]{color:white;background:#007d74;box-shadow:0 2px 5px #062b3914}
   .trainerLab .tlmenu small.tlhint{font-size:13px;color:#576e74;line-height:1.6}
   .trainerLab .tlrow .tlbadge{font-size:13px;background:#fff0cb;color:#835222;border-radius:7px;padding:4px 8px;font-weight:700}
   .trainerLab .tlrow .tlbadge.good{color:#056958;background:#d8f7e8}
   @media(max-width:875px){.trainerLab{grid-template-columns:minmax(0,1fr);gap:14px}.trainerLab .tlmenu,.trainerLab .tlview{gap:11px}}
   @media(max-width:480px){.trainerLab .tlmetric strong{font-size:26px}.trainerLab .tlhead{font-size:16px}.trainerLab .tlplot{min-height:0}.trainerLab .tlview footer{font-size:13px}.trainerLab .tlbuttons button{font-size:13px}}
  </style>
  <div class="tlview">
   <div class="tlrow"><div class="tlhead">验证损失 · 越低越好</div><div class="tllegend"><span>当前</span><span class="tlprev">上次</span></div></div>
   <div class="tlplot"></div>
   <small>横轴为训练轮数。纵轴压缩了高损失区间，方便看清接近零时的变化。</small>
   <footer aria-live="polite" class="tlreport"></footer>
  </div>
  <div class="tlmenu">
   <div class="tlrow"><b style="font-size:18px">训练策略</b><span class="tlbadge">尚未达标</span></div>
   <div class="tlmetric" aria-live="polite">
    <div><span>验证准确率</span><strong class="tlacc"></strong><small>目标 ≥ 95%</small></div>
    <div><span>验证损失</span><strong class="tlloss"></strong><small>目标 ≤ 0.15</small></div>
   </div>
   <div class="tloptions"></div>
   <small class="tlhint">每改一项就从头训练 60 轮。固定使用 24 个训练样本、48 个验证样本和同一个 2 → 4 → 1 网络。</small>
  </div>
 </section>`;
 const get=s=>host.querySelector('.trainerLab '+s);
 const opts=[['权重初始化','全零','Xavier 随机'],['输入尺度','原始信号','逐项标准化'],['学习率调度','恒定 12','10 轮后降至 1']];
 get('.tloptions').innerHTML=opts.map(([title,a,b],i)=>`<div style="margin-top:${i?13:0}px"><label>0${i+1}　${title}</label><div class="tlbuttons" role="group" aria-label="${title}"><button type="button" data-base="${i}">${a}</button><button type="button" data-fix="${i}">${b}</button></div></div>`).join('');
 const flags=[false,false,false];
 let current=null,passed=false;
 function plot(now,prev){
   const w=Math.max(250,get('.tlplot').clientWidth),h=Math.min(300,Math.max(202,w*.45)),x=n=>35+(w-48)*n/60,y=v=>h-30-(h-46)*Math.log1p(10*v)/Math.log(91);
   const poly=(v,color,dash)=>`<polyline points="${v.map((l,i)=>x(i)+','+y(l)).join(' ')}" fill="none" stroke="${color}" stroke-linejoin="round" stroke-width="${dash?2:2.6}" ${dash?'stroke-dasharray="5 5"':''}/>`;
   get('.tlplot').innerHTML=`<svg role="img" aria-label="验证损失曲线，当前从 ${now[0].toFixed(3)} 到 ${now[60].toFixed(3)}" viewBox="0 0 ${w} ${h}" font-size="12" font-family="Consolas, monospace" fill="#c8e6e7">
    ${[0,.1,.3,1,3,9].map(t=>`<path d="M35 ${y(t)} H${w-13}" stroke="#d2edef32"/><text x="26" y="${y(t)+4}" text-anchor="end">${t}</text>`).join('')}
    ${[0,10,20,30,40,50,60].map(n=>`<path d="M${x(n)} 16 V${h-30}" stroke="#d2edef18"/><text x="${x(n)}" y="${h-9}" text-anchor="middle">${n}</text>`).join('')}
    <path d="M35 ${y(.15)} H${w-13}" stroke="#e5fff8" stroke-dasharray="2 5" stroke-opacity=".62"/>
    ${prev?poly(prev,'#ffbf48',true):''}
    ${poly(now,'#38dfc8',false)}
    <circle cx="${x(60)}" cy="${y(now[60])}" r="4" fill="#38dfc8" stroke="#f3fffe" stroke-width="1.5"/>
   </svg>`;
 }
 function render(){
   flags.forEach((v,i)=>{
     get('[data-fix="'+i+'"]').setAttribute('aria-pressed',String(v));
     get('[data-base="'+i+'"]').setAttribute('aria-pressed',String(!v));
   });
   const prev=current;
   current=experiment(...flags);
   const {loss,acc}=current,l=loss[60],success=acc>=95&&l<=.15;
   get('.tlacc').textContent=acc+'%';
   get('.tlloss').textContent=l.toFixed(3);
   get('.tlbadge').textContent=success?'✓ 已达标':'尚未达标';
   get('.tlbadge').classList.toggle('good',success);
   get('.tlprev').hidden=!prev;
   plot(loss,prev&&prev.loss);
   let advice;
   if(!flags[0])advice='<b>曲线纹丝不动。</b> 本关两类样本一样多，全零权重让梯度也全为零。试试 Xavier 随机初始化，让不同单元从不同权重出发。';
   else if(!flags[1])advice='<b>信号尺度失衡。</b> 一个特征的尺度是另一个的 30 倍，容易让 tanh 进入梯度很小的区域。试试标准化，按训练集的均值和标准差缩放两项输入。';
   else if(!flags[2])advice='<b>步子太大。</b> 标准化后，恒定的大步长仍让损失反复升降。试试从第 11 轮起降低学习率，观察后半段曲线。';
   else advice='<b>信号恢复！</b> 随机初始化打破对称，标准化平衡输入尺度，后期小步更新让损失趋于平稳。换一批数据时，合适的学习率也会改变。';
   get('.tlreport').innerHTML=(prev?'<div style="margin-bottom:6px;color:#b8dee0">上次验证　'+prev.acc+'%　损失 '+prev.loss[60].toFixed(3)+'</div>':'')+advice;
   if(passed&&!success)get('.tlreport').innerHTML+=' · 已取得通关资格，当前为对照实验。';
   if(success&&!passed){passed=true;pass()}
 }
 for(let i=0;i<3;i++)for(const on of [true,false])get((on?'[data-fix="':'[data-base="')+i+'"]').onclick=()=>{
   if(flags[i]===on)return;
   flags[i]=on;render();
 };
 render();
}
