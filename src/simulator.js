function depthLab(host,pass){
  const data=samples(3).train;
  let depth=2,act='tanh',skip=false,epoch=0,net,timer=0;
  let phase=0,records=new Map(),early=null,pick=-1,unit=0,trained=false;
  host.innerHTML=`
  <div class="depthLab">
    <section class="ds-sea">
      <div class="row ds-head"><div><i class="live"></i>　<span id="ds-label">分类海图</span></div><span id="ds-round" class="mono"></span></div>
      <div class="ds-canvas"><canvas id="ds-map" aria-label="40 个模拟声呐信号，青色表示鱼群，橙色表示潜艇"></canvas></div>
      <div class="ds-foot row"><div class="flex"><span><i class="dot"></i> 鱼群</span><span><i class="gem"></i> 潜艇</span><span><i class="ring"></i> 误判</span></div><span id="ds-loss"></span></div>
      <div class="ds-net">
        <div class="row"><b>逐层看信号 <span id="ds-architecture"></span></b><button id="ds-out">返回分类图 ↗</button></div>
        <div id="ds-chain"></div>
        <div id="ds-explain"></div>
      </div>
    </section>
    <section class="panel ds-panel">
      <div id="ds-job"></div>
      <div class="row"><div><div class="statlabel">训练准确率</div><div class="num" id="ds-score"></div></div>
      <div style="text-align:right"><div class="statlabel">参数量 / 舱位上限</div><strong id="ds-size" class="mono"></strong></div></div>
      <div class="block"><div class="label">隐藏层数 <em>每层 8 个单元</em></div>
       <div class="choose" id="ds-depth">${[0,1,2,4,8,16].map(n=>'<button data-depth="'+n+'">'+n+'</button>').join('')}</div>
      </div>
      <div class="flex"><b>激活</b><div class="choose" id="ds-act"><button>线性</button><button>tanh</button></div></div>
      <div class="flex"><b>残差</b><div class="choose" id="ds-skip"><button>关闭</button><button>开启</button></div></div>
      <div class="teach" id="ds-coach" role="status"></div>
      <div class="flex"><button class="secondary" id="ds-again">重来</button><button class="primary" id="ds-run">▶　训练 200 轮</button></div>
    </section>
    <section class="ds-log">
      <div class="row"><b>航行记录</b><em>同一批 40 个点 · 学习率 0.4 · 固定随机种子</em></div>
      <div id="ds-records"></div>
      <div class="ds-note">准确率取自训练集。增减隐藏层也改变了参数量。比较残差时，网络的深度、宽度和初始权重相同。试着点击层号，看看中间特征怎样变化。</div>
    </section>
  </div>`;
  const el=id=>host.querySelector('#ds-'+id);
  function job(){
    el('job').innerHTML=phase===0?'<b>01 / 02　常规巡航</b><div>先各训练一次 2 层和 8 层普通 tanh 网络，再选一台上艇。200 轮准确率 ≥ 95%，最多 120 个参数。</div>':phase===1?'<b>02 / 02　紧急救援</b><div>新艇能装 550 个参数，但只来得及训练 80 轮。找出这时准确率就达到 95% 的方案。</div>':'<b>✓　两艘潜艇均已出发</b><div>你找到了两种适合不同限制的方案。可继续实验，或前往任务复盘。</div>';
  }
  function reset(){
    clearInterval(timer);timer=0;epoch=0;early=null;trained=false;pick=-1;unit=0;
    if(depth<2)skip=false;
    if(!depth)act='tanh';
    net=new DepthNet(depth,act,skip);net.step(data,0);
    for(let [id,value,disabled] of [['depth',depth,false],['act',+(act==='tanh'),!depth],['skip',+skip,depth<2]]){
      [...el(id).children].forEach((b,i)=>{
        let on=(id==='depth'?+b.dataset.depth:i)===value&&!disabled;
        b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));b.disabled=disabled;
      })
    }
    el('architecture').textContent=depth?'2 输入 → '+depth+' × 8 → 1 输出':'2 输入 → 1 输出';
    el('size').textContent=net.params+' / '+(phase===0?120:550);
    el('size').classList.toggle('over',net.params>(phase===0?120:550));
    el('chain').innerHTML=Array.from({length:depth+1},(_,i)=>'<button title="'+(i===depth?'输出层':'隐藏层 '+(i+1))+'" data-level="'+i+'"><i></i><span>'+(i===depth?'出':i+1)+'</span></button>').join('');
    el('chain').onclick=e=>{
      let b=e.target.closest('button');if(!b)return;
      const l=+b.dataset.level;
      unit=l===pick?(unit+1)%8:0;pick=l===depth?-1:l;paint();
    };
    el('coach').textContent=!depth?'没有隐藏层，输出层只能用直线划分。试试能不能围住内圈。':act==='linear'?'连续做线性变换仍只能得到直线边界。留意深层线性网络也可能训练发散。':skip?'每层把输入直接传给下一层，再叠加一小段修正。对照相同深度的普通网络，看看第 80 轮的结果。':depth===2?'先用 2 层训练，观察白色分界线能否围住内圈。再试 8 层，比较同一轮的成绩。':phase===1?'用 8 层网络打开残差连接，对比第 80 轮的成绩。':'深度增加后，信号要经过更多次变换。只增加层数，结果一定会更好吗？';
    el('run').disabled=false;el('run').textContent='▶　训练 200 轮';paint();
  }
  function set(id,fn){
    el(id).onclick=e=>{if(e.target.tagName!=='BUTTON'||e.target.classList.contains('on'))return;fn(e.target);reset()};
  }
  set('depth',b=>depth=+b.dataset.depth);
  set('act',b=>act=b===el('act').firstElementChild?'linear':'tanh');
  set('skip',b=>skip=b===el('skip').lastElementChild);
  el('again').onclick=reset;
  el('out').onclick=()=>{pick=-1;paint()};
  function paint(){
    let stats=net.measure(data);
    el('score').innerHTML=stats.acc+'<small>%</small>';
    el('round').textContent='第 '+epoch+' / 200 轮';
    el('loss').textContent='损失 '+stats.loss.toFixed(3);
    el('label').textContent=pick===-1?'分类海图':'第 '+(pick+1)+' 层 · 单元 '+(unit+1);
    el('explain').textContent=pick===-1?'点层号看单元响应。柱高按本轮各层梯度的均方根相对大小显示，最高一层为满格。':'亮黄表示正响应，深蓝表示负响应。再点同一层换单元。梯度均方根 '+net.norms[pick].toExponential(2);
    el('out').disabled=pick===-1;
    el('chain').classList.toggle('ds-residual',skip);
    const top=Math.max(...net.norms,1e-10);
    [...el('chain').children].forEach((b,i)=>{
      b.classList.toggle('active',i===(pick===-1?depth:pick));
      b.querySelector('i').style.height=3+30*net.norms[i]/top+'px';
      b.title=(i===depth?'输出层':'第 '+(i+1)+' 层')+' · '+net.norms[i].toExponential(2);
    });
    renderMap();
  }
  const heat=document.createElement('canvas');heat.width=76;heat.height=54;
  const hx=heat.getContext('2d');
  function renderMap(){
    if(!el('map'))return;
    let [c,w,h]=fit(el('map'));if(!w||!h)return;
    let grid=hx.createImageData(76,54),vals=[],offset=0;
    for(let j=0;j<54;j++){
      for(let i=0;i<76;i++){
        let p=net.forward((2*i+1)/76-1,1-(2*j+1)/54);
        let v=pick===-1?p-.5:net.a[pick+1][unit];
        vals.push(v);
        let color=pick===-1?v>=0?[187,91,49]:[0,164,145]:v>=0?[255,194,68]:[43,94,176];
        let f=pick===-1?.3+Math.abs(v)*.78:Math.min(.98,Math.abs(v)*.82);
        for(let a=0;a<3;a++)grid.data[offset++]=[10,43,60][a]*(1-f)+color[a]*f;
        grid.data[offset++]=255;
      }
    }
    hx.putImageData(grid,0,0);c.drawImage(heat,0,0,w,h);
    c.strokeStyle='#ddffff22';c.lineWidth=1;c.beginPath();
    for(let i=1;i<10;i++){
      c.moveTo(i*w/10,0);c.lineTo(i*w/10,h);
      c.moveTo(0,i*h/10);c.lineTo(w,i*h/10);
    }
    c.stroke();
    if(pick<0){
      c.beginPath();
      for(let i=0;i<75;i++)for(let j=0;j<53;j++){
        const a=j*76+i,v=[vals[a],vals[a+1],vals[a+77],vals[a+76]],dx=[0,1,1,0],dy=[0,0,1,1];let edges=0;
        for(let n=0;n<4;n++){
          const b=(n+1)%4;
          if((v[n]>=0)===(v[b]>=0))continue;
          const t=v[n]/(v[n]-v[b]),x=w*(i+.5+(1-t)*dx[n]+t*dx[b])/76,y=h*(j+.5+(1-t)*dy[n]+t*dy[b])/54;
          if(edges++%2)c.lineTo(x,y);else c.moveTo(x,y);
        }
      }
      c.strokeStyle='#fff9df';c.lineWidth=2;c.stroke();
    }
    for(let [x,y,truth] of data){
      let r=w<390?4.6:6.4;
      c.save();c.translate((1+x)*w/2,(1-y)*h/2);
      if(pick===-1&&+(net.forward(x,y)>=.5)!==truth){
        c.setLineDash([3,3]);c.beginPath();c.arc(0,0,r+5,0,2*Math.PI);c.strokeStyle='#ffda8b';c.lineWidth=1.5;c.stroke();c.setLineDash([]);
      }
      c.beginPath();if(truth){c.rotate(Math.PI/4);c.rect(-r*.85,-r*.85,r*1.7,r*1.7)}else c.arc(0,0,r,0,2*Math.PI);
      c.fillStyle=truth?'#ff9146':'#18d9bc';c.fill();c.strokeStyle='white';c.lineWidth=1.4;c.stroke();c.restore();
    }
  }
  const resize=new ResizeObserver(renderMap);resize.observe(el('map'));
  const basis=()=>records.has('2-tanh-false')&&records.has('8-tanh-false');
  function results(){
    const rows=[...records.values()];
    el('records').innerHTML=rows.length?'<div class="ds-grid ds-cols"><span>实验方案</span><span>参数</span><span>80 轮</span><span>200 轮</span><span>任务</span></div>'+rows.map((r,i)=>'<div class="ds-grid"><b>'+r.name+'</b><span>'+r.params+'</span><span>'+r.early+'%</span><span>'+r.final+'%</span><button data-use="'+i+'">'+(phase===2?'重试':'上艇')+'</button></div>').join(''):'<p>训练结束后，在这里对比两次检查点，选择能完成任务的网络。</p>';
    el('records').onclick=e=>{
      const b=e.target.closest('[data-use]');if(!b)return;
      const r=rows[+b.dataset.use];
      if(phase===2){depth=r.depth;act=r.act;skip=r.skip;reset();return}
      if(!basis()){notice('先完成 2 层和 8 层的对照，均用 tanh，关闭残差。');return}
      const {cap,acc,allowed}=deployment(r,phase);
      if(r.params>cap){notice('参数多了 '+(r.params-cap)+' 个，舱位不够。保留这份记录，试试更浅的网络。');return}
      if(!allowed){notice('到第 '+(phase===0?200:80)+' 轮时只分对了 '+acc+'%。'+(phase?'保持 8 层，打开残差后再训练。也可试试其他深度。':'尝试非线性的 2 层网络。'));return}
      phase++;job();results();
      if(phase===1){
        depth=8;act='tanh';skip=false;reset();
        notice('巡航艇已出发。紧急救援只看第 80 轮。可以改深度，也可以保留 8 层试试残差。');
        el('job').scrollIntoView({block:'nearest'});
      }else{
        if(timer)train();notice('救援成功！'+r.name+' 在 80 轮时准确率达到 '+acc+'%。'+(r.skip?'残差提供了一条直接通路。':'你用更少的层数也按时完成了任务。')+'换一组数据、初始权重或步长，结果可能不同。');pass();
      }
    };
  }
  function notice(text){
    el('coach').textContent=text;el('coach').scrollIntoView({block:'nearest'});
  }
  function train(){
    if(timer){clearInterval(timer);timer=0;el('run').textContent='▶　继续训练';return}
    if(trained)reset();
    pick=-1;el('run').textContent='Ⅱ　暂停训练';
    timer=setInterval(()=>{
      for(let i=0;i<8&&epoch<200;i++){
        net.step(data,.4);epoch++;
        const stats=net.measure(data);
        if(!Number.isFinite(stats.loss)||net.norms.some(n=>!Number.isFinite(n)||n>1e6)){
          reset();el('coach').textContent='这次梯度急剧放大，训练发散了。已恢复初始权重。试试 tanh 或更少的层数。';return;
        }
        if(epoch===80)early=stats.acc;
      }
      paint();
      if(epoch===200){
        clearInterval(timer);timer=0;trained=true;
        const final=net.measure(data).acc,key=depth+'-'+act+'-'+skip;
        records.set(key,{depth,act,skip,params:net.params,early,final,name:depth+' 层 '+(!depth?'直线':act==='linear'?'线性':'tanh')+(skip?' + 残差':'')});
        results();
        let advice=!records.has('2-tanh-false')?'下一步选 2 层、tanh、关闭残差，完成基线。':!basis()?'现在选 8 层，保持 tanh 和关闭残差，再训练一次。':phase===0?'两组对照已齐。查看下方航行记录，选择训练达标、能装上巡航艇的网络。':phase===1?'救援艇只看第 80 轮，在下方选择准确率 ≥ 95% 且参数 ≤ 550 的记录。':'可以继续改变层数或激活函数，再做一次对照。';
        el('coach').textContent='80 轮 '+early+'% → 200 轮 '+final+'%。'+advice;
        el('run').textContent=phase<2&&basis()?'选择上艇方案 ↓':'▶　重新训练';
      }
    },45);
  }
  el('run').onclick=()=>{if(trained&&phase<2&&basis())el('records').scrollIntoView({block:'center'});else train()};
  job();results();reset();
  return ()=>{clearInterval(timer);resize.disconnect()};
}
