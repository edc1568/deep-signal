function visionLab(host,pass){
  // CNN-style valid cross-correlation, no padding or bias, followed by ReLU.
  const grid=(n,fn)=>Array.from({length:n*n},(_,i)=>fn(Math.floor(i/n),i%n));
  const kernels=[
    [-1,1,-1, -1,1,-1, -1,1,-1],
    [-1,-1,-1, 1,1,1, -1,-1,-1]
  ];
  const frames=[
    grid(8,(y,x)=>+(x===3&&y>=1&&y<=6||x===6&&y===1||x===1&&y===7)),
    grid(8,(y,x)=>+(y===4&&x<=5||x===6&&y===1||x===1&&y===2||x===7&&y===6)),
    grid(8,(y,x)=>+(x===5&&y>=2||x===1&&y===0||x===2&&y===5||x===7&&y===1))
  ];
  function patch(frame,i){
    const base=Math.floor(i/6)*8+i%6;
    return grid(3,(y,x)=>frame[base+8*y+x]);
  }
  function filter(frame,k){
    return grid(6,(y,x)=>patch(frame,y*6+x).reduce((a,v,j)=>a+v*kernels[k][j],0));
  }
  function group(feature,i){
    const base=12*Math.floor(i/3)+2*(i%3);
    return [0,1,6,7].map(j=>feature[base+j]);
  }
  function pool(feature,mode){
    return grid(3,(y,x)=>{
      const block=group(feature,y*3+x);
      return mode==='max'?Math.max(...block):block.reduce((a,b)=>a+b,0)/4;
    });
  }
  const cases=frames.map(frame=>kernels.map((_,k)=>{
    const raw=filter(frame,k),feature=raw.map(v=>Math.max(v,0));
    const pooled=pool(feature,'max');
    return {raw,feature,pooled,score:pooled.reduce((a,b)=>a+b,0)};
  }));
  let stage=0,frame=0,kernel=1,index=7,filled=0,method='',timer=null,finished=false;
  host.innerHTML=`<style>
    .visionLab{display:grid;grid-template-columns:minmax(0,1.72fr) minmax(345px,1fr);gap:20px;line-height:1.55;color:#122f3a}
    .visionLab *{box-sizing:border-box}
    .visionLab .vdeck,.visionLab .vctrl{border-radius:22px;min-width:0;box-shadow:0 3px 14px #132e3b0b}
    .visionLab .vdeck{background:radial-gradient(ellipse at 14% 0,#175161,transparent 72%),#092433;color:#f3ffff;padding:23px;display:flex;flex-direction:column;justify-content:space-between;gap:20px}
    .visionLab .vhead,.visionLab .vline,.visionLab .vchoices,.visionLab .vsteps{display:flex;align-items:center;justify-content:space-between;gap:9px}
    .visionLab .vhead b{font-size:16px;letter-spacing:1px}
    .visionLab .vhead b:before{content:'';display:inline-block;background:#38dfc8;width:8px;height:8px;border-radius:50%;margin:0 11px 2px 4px;box-shadow:0 0 0 5px #38dfc81f}
    .visionLab .vhead span,.visionLab .vtag{font:13px Consolas,monospace;color:#a3dada;letter-spacing:.75px}
    .visionLab .vgrids{display:grid;grid-template-columns:minmax(0,8fr) 19px minmax(0,6fr) 19px minmax(0,4fr);align-items:center;gap:7px}
    .visionLab .varrow{font-size:20px;text-align:center;color:#75c9c4}
    .visionLab .vgrids section{min-width:0;text-align:center}
    .visionLab .vgrids h4{margin:0 0 9px;font-size:14px}
    .visionLab .vgrids small{display:block;font:13px Consolas,monospace;color:#a8d7da;margin-top:9px}
    .visionLab .vmatrix,.visionLab .vmini{display:grid;position:relative;gap:2px;grid-template-columns:repeat(var(--n,3),minmax(0,1fr));aspect-ratio:1;align-content:stretch}
    .visionLab .vmatrix{border-radius:6px;background:#04202e;outline:3px solid #062331;grid-template-rows:repeat(var(--n),1fr)}
    .visionLab .vmatrix i,.visionLab .vmini i{display:grid;place-items:center;border-radius:3px;font:700 14px/1 Consolas,monospace;min-width:0;background:#163c4a;color:#84acb3}
    .visionLab .vmatrix .vbright{background:#38dfc8;color:#062f3c}
    .visionLab .vmatrix .vmark{position:absolute;z-index:2;border:2px solid #ffbf48;border-radius:5px;pointer-events:none;box-shadow:0 0 0 1px #22190288,0 0 14px #ffbf4838}
    .visionLab [data-grid="map"]{cursor:crosshair}
    .visionLab .vtrace{border-top:1px solid #b1ede535;padding-top:16px;display:flex;gap:19px;align-items:center}
    .visionLab .vtrace .vmini{width:102px;flex:none}
    .visionLab .vmini i{font-size:13px;background:#ffffff11;color:#b8d8da}
    .visionLab .vmini i.plus{background:#38dfc83b;color:#83fff0}
    .visionLab .vmini i.minus{background:#ff965a22;color:#ffbf91}
    .visionLab .vexplain{font-size:13px;color:#b0d4d9;line-height:1.7}
    .visionLab .vexplain strong{font-size:16px;color:#fff;display:block;margin:2px 0}
    .visionLab .vexplain b{color:#ffcf78}
    .visionLab .vctrl{background:#fffefa;border:1px solid #dce3da;padding:21px;display:flex;flex-direction:column;gap:14px}
    .visionLab .vsteps{gap:6px}
    .visionLab .vsteps span{font-size:13px;font-weight:700;color:#71838b;flex:1;text-align:center;border-top:4px solid #dee6e2;padding-top:7px}
    .visionLab .vsteps span.active{color:#007d74;border-color:#0ba08a}
    .visionLab .vctrl h3{font-size:19px;line-height:1.5;margin-bottom:5px}
    .visionLab .vctrl p{font-size:14px;color:#576e74}
    .visionLab .vchoices button,.visionLab .vline button{padding:10px 5px;border:1px solid #d4e0dc;border-radius:12px;background:#fff;flex:1;font-size:14px;color:#284952;min-height:43px}
    .visionLab .vchoices .vmini{margin:0 auto 7px;width:78px}
    .visionLab .vchoices i{background:#f6e9e1;color:#a25324}
    .visionLab .vchoices .vpos{background:#c3f2e7;color:#036d66}
    .visionLab .vchoices button[aria-pressed=true]{background:#e7f7f1;border-color:#008373;box-shadow:0 0 0 1px #008373 inset;color:#00736b}
    .visionLab .vmsg{font-size:14px;color:#345b5d;background:#eef5ef;padding:11px 13px;border-radius:12px;margin-top:auto}
    .visionLab .vmsg.vretry{background:#fff1db;color:#854520}
    .visionLab .vmsg.vgood{background:#def6ed;color:#03665a}
    .visionLab .vline button.vgo{flex:1.7;background:#ffbf48;border-color:#ffbf48;color:#122f3a;font-size:15px;font-weight:800}
    .visionLab .vmeters{display:grid;gap:12px;font-size:14px}
    .visionLab .vbar{height:8px;margin:6px 0;background:#e0ebe6;border-radius:8px;overflow:hidden}
    .visionLab .vbar span{height:100%;display:block;background:#009986;border-radius:8px}
    .visionLab .vtrack{height:4px;margin-top:9px;border-radius:4px;background:#ffffff1c;overflow:hidden}
    .visionLab .vtrack span{display:block;height:100%;background:#38dfc8}
    .visionLab [hidden]{display:none!important}
    @media(max-width:930px){.visionLab{grid-template-columns:minmax(0,1fr);gap:14px}.visionLab .vctrl{gap:12px}}
    @media(max-width:620px){.visionLab .vdeck,.visionLab .vctrl{padding:15px;border-radius:16px}.visionLab .vdeck{gap:15px}.visionLab .vgrids{grid-template-columns:minmax(0,8fr) 12px minmax(0,6fr) 12px minmax(0,4.6fr);gap:4px}.visionLab .varrow{font-size:13px}.visionLab .vmatrix i{font-size:11px}.visionLab .vmatrix{gap:1px}.visionLab .vgrids h4{font-size:12px}.visionLab .vtrace{gap:10px}.visionLab .vtrace .vmini{width:88px}.visionLab .vtrace .vmini i{font-size:11px}.visionLab .vexplain{font-size:12px}.visionLab .vexplain strong{font-size:14px}.visionLab .vhead b{font-size:14px}.visionLab .vhead span,.visionLab .vtag{font-size:11px}.visionLab .vhead b:before{margin-right:7px}}
  </style>
  <div class="visionLab">
    <div class="vdeck">
      <div><div class="vhead"><b data-v="scene"></b><span data-v="progress"></span></div><div class="vtrack"><span data-v="fill"></span></div></div>
      <div class="vgrids">
        <section><h4>声呐图像</h4><div data-grid="input" style="--n:8" class="vmatrix"></div><small>8 × 8</small></section>
        <div class="varrow">→</div>
        <section><h4>特征图</h4><div data-grid="map" style="--n:6" class="vmatrix" title="点选格子查看对应的滑窗"></div><small>6 × 6</small></section>
        <div class="varrow">→</div>
        <section><h4>池化图</h4><div data-grid="pool" style="--n:3" class="vmatrix"></div><small>3 × 3</small></section>
      </div>
      <div class="vtrace" data-v="trace"></div>
    </div>
    <div class="vctrl">
      <div class="vsteps"><span>01　卷积</span><span>02　池化</span><span>03　分类</span></div>
      <div data-v="task"></div><div class="vchoices" data-v="choices"></div>
      <div class="vmeters" data-v="meters" hidden></div>
      <div class="vmsg" role="status" data-v="msg"></div>
      <div class="vline" data-v="actions"></div>
    </div>
  </div>`;
  const root=host.querySelector('.visionLab');
  const get=id=>root.querySelector('[data-v="'+id+'"]');
  const matrix=id=>root.querySelector('[data-grid="'+id+'"]');
  const buttons=(list,active)=>list.map(([id,label,primary])=>'<button type="button" data-vision="'+id+'" '+(active!=null?'aria-pressed="'+(id===active)+'"':'')+(primary?' class="vgo"':'')+'>'+label+'</button>').join('');
  const miniature=values=>'<span class="vmini">'+values.map(v=>'<i class="'+(v>0?'vpos':'')+'">'+v+'</i>').join('')+'</span>';
  function message(text,mode=''){
    get('msg').textContent=text;get('msg').className='vmsg '+mode;
  }
  function showGrid(id,values,n,highlight,size){
    const el=matrix(id);
    if(!el.firstChild)el.innerHTML=grid(n,(y,x)=>'<i data-at="'+(y*n+x)+'"></i>').join('')+'<div class="vmark"></div>';
    for(let i=0;i<n*n;i++){
      const v=values[i],cell=el.children[i];
      cell.textContent=v==null?'·':v;
      cell.className=v>0?'vbright':'';
      cell.style.backgroundColor=v>0&&id!=='input'?'hsl(170 71% '+(30+v*10)+'%)':'';
    }
    let marker=el.lastElementChild;
    marker.hidden=highlight==null;
    if(highlight!=null){
      marker.style.gridArea=(Math.floor(highlight/n)+1)+' / '+(highlight%n+1)+' / span '+size+' / span '+size;
      marker.style.inset='-1px';
    }
  }
  function paint(){
    const {raw,feature}=cases[frame][kernel],pic=frames[frame],pos=Math.floor(index/6)*8+index%6;
    const tile=Math.floor(index/12)*3+Math.floor((index%6)/2),blockStart=12*Math.floor(tile/3)+tile%3*2;
    const pooled=method?pool(feature,method):[];
    showGrid('input',pic,8,pos,3);
    showGrid('map',feature.map((v,i)=>i<filled||i===index?v:null),6,stage===1?blockStart:index,stage===1?2:1);
    showGrid('pool',pooled,3,method?tile:null,1);
    get('scene').textContent=['训练片 · 浮标缆绳','检测片 A','检测片 B'][frame];
    get('progress').textContent=(kernel?'横向':'竖向')+'核　'+filled+' / 36';
    get('fill').style.width=filled/36*100+'%';
    if(stage===1){
      const block=group(feature,tile);
      get('trace').innerHTML='<span class="vmini" style="--n:2">'+block.map(v=>'<i class="'+(v>0&&v===Math.max(...block)?'plus':'')+'">'+v+'</i>').join('')+'</span><div class="vexplain"><span class="vtag">2 × 2　步幅 2</span><strong>最大值 '+Math.max(...block)+'　平均值 '+block.reduce((a,b)=>a+b,0)/4+'</strong>点选特征图，比较每组四个数如何缩成一个数。'+(method?'<br><b>当前输出 '+pooled[tile]+'</b>':'')+'</div>';
    }else{
      const vals=patch(pic,index);
      get('trace').innerHTML='<span class="vmini">'+vals.map((v,i)=>'<i class="'+(v?kernels[kernel][i]>0?'plus':'minus':'')+'">'+v+'×'+kernels[kernel][i]+'</i>').join('')+'</span><div class="vexplain"><span class="vtag">滑窗 '+(Math.floor(index/6)+1)+' 行 '+(index%6+1)+' 列</span><strong>乘积求和 '+raw[index]+' → ReLU 输出 <b>'+feature[index]+'</b></strong>逐格相乘再相加，负数归零。'+(stage===2?'每个核各生成一张图，可切换查看。':'点选特征图可检查任一窗口。')+'</div>';
    }
  }
  function stop(){clearInterval(timer);timer=null}
  function render(){
    root.querySelectorAll('.vsteps span').forEach((el,i)=>el.classList.toggle('active',i<=stage));
    const set=(h,s)=>get('task').innerHTML='<h3>'+h+'</h3><p>'+s+'</p>';
    let actions=[],choices=[],active;
    get('meters').hidden=stage!==2;
    if(stage===0){
      set('找到竖直的亮线','选一个方向核，逐格扫描整张图。步幅为 1，边缘不补零。目标是让至少一个窗口得到满分 3。');
      choices=[['vertical',miniature(kernels[0])+'竖向核'],['horizontal',miniature(kernels[1])+'横向核']];
      active=kernel?'horizontal':'vertical';
      if(filled===36){
        let peak=Math.max(...cases[0][kernel].feature);
        if(peak===3){
          message('峰值达到 3！卷积核中间的三个正权重对准了缆绳。换到别处时，仍使用这九个权重。','vgood');
          actions=[['pool','下一步 · 压缩特征',true]];
        }else{
          message('最高只有 '+peak+'。图像里的亮点沿竖直方向排列，试试把 +1 也排成一列，再扫描。','vretry');
          actions=[['retry','重扫'],['vertical','改用竖向核',true]];
        }
      }else{
        message('亮格为 1，暗格为 0。黄色方框标出输入和输出的对应位置。未扫描的格子用小点表示，当前窗口可预览。');
        actions=[['step','单步'],['scan',timer?'暂停扫描':filled?'继续扫描':'扫描全图',true]];
      }
    }else if(stage===1){
      set('把 36 格压缩成 9 格','每个 2 × 2 方块用一个数概括。哪种方法能保住原来的最强响应 3？先点选试试。');
      choices=[['mean','平均池化'],['max','最大池化']];active=method;
      let peak=method?Math.max(...pool(cases[0][kernel].feature,method)):0;
      if(peak===3){
        message('峰值仍为 3。最大池化保留局部最强响应，但会丢掉它在方块中的精确位置。','vgood');
        actions=[['classify','下一步 · 识别新图',true]];
      }else if(method)message('池化后最高只有 '+peak+'。平均值混合了明暗响应。想保留最高值，可以换另一种方法。','vretry');
      else message('观察黄色方框里的四个数。两种池化都能缩小尺寸，保留的信息不同。');
    }else{
      set(finished?'两张检测片均识别成功':'识别新图 · '+frame+' / 2','两个方向核分别做卷积、ReLU 和最大池化。把各自 9 个输出相加，分数更高的方向决定类别。');
      choices=[['vertical','查看竖向核'],['horizontal','查看横向核']];active=kernel?'horizontal':'vertical';
      get('meters').innerHTML=cases[frame].map((item,j)=>'<div><div class="vline"><b>'+(j?'横向 · 海底管线':'竖向 · 浮标缆绳')+'</b><b>'+item.score+' 分</b></div><div class="vbar"><span style="width:'+item.score/Math.max(...cases[frame].map(c=>c.score))*100+'%;background:'+(j?'#d77a30':'#009986')+'"></span></div></div>').join('');
      if(!finished){
        message(frame===1?'这两张新图都有噪点。比较两个通道的总分，判断它更像哪一类。':'A 图判断正确！和最初的缆绳相比，B 图里的竖线换了位置。同一个卷积核还能找到它吗？',frame===1?'':'vgood');
        actions=[['cable','浮标缆绳'],['pipe','海底管线']];
      }else message('本实验用手工方向核和固定分类规则。实际的卷积神经网络通常会从数据中学习卷积核和分类权重。','vgood');
    }
    get('choices').innerHTML=buttons(choices,active);get('actions').innerHTML=buttons(actions);get('actions').hidden=!actions.length;paint();
  }
  function step(){
    if(!host.contains(root)){stop();return}
    index=filled++;
    if(filled===36){stop();index=cases[0][kernel].feature.indexOf(Math.max(...cases[0][kernel].feature));render()}
    else paint();
  }
  root.addEventListener('click',e=>{
    const cell=e.target.closest('[data-grid="map"] [data-at]');
    if(cell){index=+cell.dataset.at;if(timer){stop();render()}else paint();return}
    const button=e.target.closest('[data-vision]');
    if(!button)return;
    const id=button.dataset.vision;
    if(id==='scan'){
      if(timer)stop();else timer=setInterval(step,92);
      render();return;
    }
    stop();
    if(id==='step'){step();if(filled<36)render();return}
    if(id==='vertical'||id==='horizontal'){
      const next=+(id==='horizontal');
      if(!stage&&kernel!==next)filled=0;
      kernel=next;index=stage===2?cases[frame][kernel].feature.indexOf(Math.max(...cases[frame][kernel].feature)):7;
    }else if(id==='retry'){filled=0;index=7}
    else if(id==='pool'){stage=1;index=cases[0][kernel].feature.indexOf(3)}
    else if(id==='mean'||id==='max')method=id;
    else if(id==='classify'){stage=2;frame=1;index=8}
    else if((id==='pipe'||id==='cable')&&!finished){
      const choice=+(id==='pipe');
      if(cases[frame][choice].score<cases[frame][1-choice].score){
        message('再看两个分数。竖向响应更强指向缆绳，横向响应更强指向管线。请重新选择。','vretry');return;
      }
      if(frame===1){frame=2;kernel=0;index=cases[frame][0].feature.indexOf(3)}
      else{finished=true;render();pass();return}
    }
    render();
  });
  render();
}
