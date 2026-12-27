function languageLab(host,pass){
  const words=[
    {label:'北上',xy:[0,1],code:'N1'}, {label:'西行',xy:[-1,0],code:'W1'},
    {label:'东行',xy:[1,0],code:'E1'}, {label:'南下',xy:[0,-1],code:'S1'}
  ];
  const tokens=['东行一格','西侧有礁','北上一格'];
  const target=[2,0], messages=['词向量与词序','门控记忆','逐词解码'];
  let stage=0,route=[],gates=[],decoded=[],finished=false;
  host.innerHTML=`<section class="languageLab" aria-label="航行指令解码实验">
  <style>
  .languageLab{container-type:inline-size;--ld:#0c3444;--lm:#38dfc8;--lg:#ffbf48;--li:#122f3a;--lt:#007d74}
  .languageLab .ll-grid{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(354px,1fr);gap:20px}
  .languageLab .ll-console,.languageLab .ll-screen{border-radius:23px;box-shadow:0 3px 10px #1238450a;overflow:hidden;display:flex;flex-direction:column}
  .languageLab .ll-screen{background:radial-gradient(ellipse at 55% 35%,#155569,#0a2e40 67%,#071f31);color:#eefdfb}
  .languageLab .ll-top,.languageLab .ll-bottom{display:flex;align-items:center;gap:10px;justify-content:space-between;padding:15px 21px}
  .languageLab .ll-top{border-bottom:1px solid #96dbd82c}
  .languageLab .ll-top b{font-size:15px}
  .languageLab .ll-top b:before{content:"";display:inline-block;background:var(--lm);border-radius:12px;width:8px;height:8px;box-shadow:0 0 0 4px #38dfc82e;margin-right:11px}
  .languageLab .ll-top small{font:12px Consolas,monospace;letter-spacing:1px;color:#a5dedb}
  .languageLab .ll-map{display:grid;align-items:center;flex:1;min-height:0}
  .languageLab .ll-map svg{display:block;width:100%;max-height:347px;overflow:visible}
  .languageLab .ll-bottom{border-top:1px solid #96dbd82c;font-size:14px;background:#06263577;flex-wrap:wrap}
  .languageLab .ll-bottom strong{color:var(--lm);font:700 15px Consolas,monospace}
  .languageLab .ll-console{border:1px solid #dce3da;background:#fffefa;color:var(--li);padding:21px 23px;gap:14px}
  .languageLab .ll-steps{display:flex;gap:6px}
  .languageLab .ll-steps i{height:5px;background:#dde8e4;border-radius:6px;flex:1}
  .languageLab .ll-steps .ll-active{background:var(--lt)}
  .languageLab h3{margin:0;font-size:20px;line-height:1.45;display:flex;align-items:center;gap:10px}
  .languageLab h3 span{font:bold 14px Consolas,monospace;letter-spacing:.3px;color:var(--lt)}
  .languageLab .ll-prompt{line-height:1.6;font-size:14px}
  .languageLab .ll-packet{display:flex;align-items:center;justify-content:center;gap:7px;padding:3px 14px 14px;color:#bcddde}
  .languageLab .ll-packet span{background:#123e4c;border:1px solid #85bfca70;border-radius:8px;font-size:13px;padding:7px 11px}
  .languageLab .ll-packet .ll-current{border-color:var(--lg);color:#ffe2af;background:#53432e}
  .languageLab .ll-packet .ll-kept{color:var(--lm);border-color:#38dfc890}
  .languageLab .ll-packet .ll-pass{text-decoration:line-through;color:#afc6cf}
  .languageLab .ll-choices{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  .languageLab .ll-choices button{border:1px solid #c7dbd8;background:#f6fbf8;display:flex;align-items:center;justify-content:center;gap:8px;border-radius:11px;min-height:46px;padding:8px 2px;font-size:15px}
  .languageLab .ll-choices button:hover:not(:disabled){border-color:var(--lt);background:#e4f7ef}
  .languageLab .ll-choices button:disabled{opacity:.52}
  .languageLab .ll-choices button small{font:14px Consolas,monospace;color:var(--lt)}
  .languageLab .ll-wide{grid-column:1/-1}
  .languageLab .ll-state{border-radius:10px;background:var(--ld);color:#e1f9f5;font-size:14px;padding:11px 13px}
  .languageLab .ll-state b{color:var(--lm);margin-left:8px}
  .languageLab .ll-note{border-radius:11px;background:#eef5ee;padding:10px 13px;font-size:13px;color:#34595a;line-height:1.65}
  .languageLab .ll-note.ll-error{background:#fff1df;color:#8a460d}
  .languageLab .ll-actions{display:flex;gap:12px;align-items:center;margin-top:auto}
  .languageLab .ll-actions button{font-size:14px;color:var(--lt);padding:6px 0}
  .languageLab .ll-actions .ll-next{background:var(--lg);font-size:15px;color:var(--li);border-radius:11px;padding:10px 14px;flex:1}
  .languageLab .ll-disclaimer{margin:12px 3px 0;color:#587175;font-size:13px;line-height:1.65}
  .languageLab .ll-actions [hidden]{display:none}
  @container(max-width:795px){
    .languageLab .ll-grid{grid-template-columns:1fr;gap:12px}
    .languageLab .ll-map svg{max-height:280px}
    .languageLab .ll-console{gap:11px;padding:17px}
    .languageLab .ll-top,.languageLab .ll-bottom{padding:11px 14px}
  }
  @container(max-width:440px){
    .languageLab .ll-packet{gap:4px;padding:3px 5px 10px}
    .languageLab .ll-packet span{font-size:12px;padding:6px}
    .languageLab .ll-bottom{font-size:13px;gap:6px}
    .languageLab .ll-console{padding:14px}
    .languageLab .ll-choices button{font-size:14px;gap:5px}
    .languageLab .ll-choices button small{font-size:12px}
    .languageLab .ll-top small{font-size:11px}
  }
  </style>
  <div class="ll-grid">
    <div class="ll-screen">
      <div class="ll-top"><b>航线译码台</b><small>CHANNEL 08</small></div>
      <div class="ll-map"></div><div class="ll-packet"></div>
      <div class="ll-bottom"></div>
    </div>
    <div class="ll-console">
      <div class="ll-steps"></div>
      <h3></h3>
      <div class="ll-prompt"></div>
      <div class="ll-state"></div>
      <div class="ll-choices"></div>
      <div class="ll-note" role="status" aria-live="polite"></div>
      <div class="ll-actions">
        <button type="button" data-ll="hint">提示</button>
        <button type="button" data-ll="undo">撤回</button>
        <button type="button" class="ll-next" data-ll="next" hidden>继续</button>
      </div>
    </div>
  </div>
  <div class="ll-disclaimer">教学模拟 · 方向词使用手工二维向量，用 0 / 1 写入门向记忆表追加动作，真实 RNN 会更新隐藏向量，解码使用固定词表。真实的词向量、门控和解码概率通常从数据中学习。这里只提取航行动作，实际导航仍须处理安全警报。</div>
  </section>`;
  const root=host.querySelector('.languageLab'), $=s=>root.querySelector(s);
  const button=(key,label,extra='',wide=false,disabled=false)=>'<button type="button" data-ll="'+key+'"'+(wide?' class="ll-wide"':'')+(disabled?' disabled':'')+'>'+label+(extra?'<small>'+extra+'</small>':'')+'</button>';
  const signed=n=>n>0?'+'+n:String(n);
  const xy=pair=>'('+pair.map(signed).join(', ')+')';
  const memory=()=>gates.flatMap((v,i)=>v?[[2,1,0][i]]:[]);
  const note=(str,error=false)=>{
    $('.ll-note').classList.toggle('ll-error',error);
    $('.ll-note').textContent=str;
  };
  function chart(){
    const moves=stage===0?route:stage===1?memory():decoded;
    let x=0,y=0,pts=[[230,143]];
    for(const i of moves){x+=words[i].xy[0];y+=words[i].xy[1];pts.push([230+x*52,143-y*52]);}
    const [cx,cy]=pts[pts.length-1];
    const caption=['航线预览','已记动作','已执行'][stage];
    const points=pts.map(p=>p.join(',')).join(' ');
    let grid='';
    for(let i=-4;i<=4;i++)grid+='<path d="M'+(230+i*52)+' 15v254"/>';
    for(let j=-2;j<=2;j++)grid+='<path d="M9 '+(143+j*52)+'h442"/>';
    $('.ll-map').innerHTML=`<svg viewBox="0 0 460 286" role="img" aria-label="先经过起点以东一格的浮标，再向北一格到接应点。当前坐标 ${xy([x,y])}">
      <g fill="none" stroke="#8cdddc" stroke-opacity=".13">${grid}
        <circle cx="230" cy="143" r="124"/><circle cx="230" cy="143" r="87"/><circle cx="230" cy="143" r="52"/>
      </g>
      <g stroke="#93d6de" fill="none" stroke-opacity=".22"><path d="M22 143h418M230 15v254"/></g>
      <g transform="translate(52 55)" text-anchor="middle">
        <circle r="21" fill="#0a3244" stroke="#92d6d9" stroke-opacity=".35"/>
        <path d="M0 -18L-6 6 0 2 6 6Z" fill="#ffbf48"/><path d="M0 18L-6 6 0 2 6 6Z" fill="#aacacf"/>
        <g font-size="14" fill="#d0edee"><text y="-26">北</text><text x="34" y="5">东</text></g>
      </g>
      <g fill="#588493" stroke="#8dafb5" stroke-width="1"><path d="M156 153l10-20 14 20Z"/><path d="M166 153l15-30 17 30Z"/></g>
      <g fill="none" stroke-width="1.6" stroke="#38dfc8"><circle cx="282" cy="91" r="16" stroke-dasharray="4 3"/><circle cx="282" cy="91" r="7"/></g>
      <path d="M282 131l9 12-9 12-9-12Z" fill="#ffbf48" stroke="#fff1c4" stroke-width="2"/>
      <circle cx="230" cy="143" r="5" fill="#d3eeee"/>
      <g font-size="16" font-weight="bold" fill="#c2dce0">
        <text x="306" y="96" fill="#83fae4">接应点</text>
        <text x="306" y="149" fill="#ffe2a0">浮标</text>
        <text x="214" y="178">起点</text>
        <text x="143" y="178" fill="#b0c6cd">礁石</text>
      </g>
      <polyline points="${points}" stroke="#38dfc8" stroke-width="4" stroke-linejoin="round" fill="none"/>
      ${pts.slice(1,-1).map(([a,b],i)=>'<g><circle cx="'+a+'" cy="'+b+'" r="10" fill="#ffbf48"/><text x="'+a+'" y="'+(b+5)+'" font-size="14" fill="#082333" text-anchor="middle">'+(i+1)+'</text></g>').join('')}
      <g transform="translate(${cx} ${cy})">
        <circle r="20" fill="#38dfc82a" stroke="#38dfc885"/>
        <g transform="rotate(${moves.length?[-90,180,0,90][moves[moves.length-1]]:0})">
          <path d="M-10 -3l-7-5V8l7-5" fill="#f6a83a"/>
          <rect x="-12" y="-7" width="27" height="14" rx="7" fill="#ffbf48" stroke="#ffedb9"/>
          <path d="M-3-6v-5h5" fill="none" stroke="#ffedb9" stroke-width="2.5"/>
          <circle cx="6" cy="0" r="4" fill="#0e4860" stroke="white"/>
        </g>
      </g>
    </svg>`;
    $('.ll-bottom').innerHTML='<span>'+caption+' · '+moves.length+' 步</span><strong>'+xy([x,y])+'</strong>';
    $('.ll-packet').innerHTML=tokens.map((t,i)=>{
      let c=stage===0?'':stage===1&&i===gates.length?'ll-current':i<gates.length?(gates[i]?'ll-kept':'ll-pass'):'';
      return '<span class="'+c+'">'+t+'</span>';
    }).join(' → ');
  }
  function render(){
    chart();
    $('.ll-steps').innerHTML=messages.map((_,i)=>'<i class="'+(i<=stage?'ll-active':'')+'"></i>').join('');
    $('h3').innerHTML='<span>0'+(stage+1)+' / 03</span>'+messages[stage];
    const next=$('[data-ll="next"]'),undo=$('[data-ll="undo"]');
    next.hidden=true;
    undo.hidden=finished||![route,gates,decoded][stage].length;
    $('[data-ll="hint"]').hidden=finished;
    if(stage===0){
      $('.ll-prompt').textContent='译出两个航行动作。先经过东侧浮标，再到北面的接应点。每点一个词，潜艇移动一格。';
      $('.ll-state').innerHTML='航行顺序<b>'+[0,1].map(i=>words[route[i]]?.label||'？').join(' → ')+'</b>';
      $('.ll-choices').innerHTML=words.map((w,i)=>button('dir'+i,w.label,xy(w.xy),false,route.length===2)).join('');
      note('向量的第一个数表示向东走多少，第二个数表示向北走多少。负数表示反向。');
      if(route.length===1)note(route[0]===2?'已到浮标。下一步要让第二个坐标增加 1。':'第一步没有到浮标。可以撤回，也可以走完两步看看终点。',route[0]!==2);
      if(route.length===2){
        if(route.every((v,i)=>v===target[i])){
          note('成功经过浮标！若把顺序对调，向量和仍为 (+1, +1)，却会错过浮标。');
          next.textContent='开始编码 →';next.hidden=false;
        }else note(route[0]===0&&route[1]===2?'终点对了，却错过浮标。向量相加丢失了词序，请撤回两步再试。':'偏离航线。撤回错误动作，先到浮标，再到接应点。',true);
      }
    }else if(stage===1){
      $('.ll-prompt').textContent='模拟带门控的循环网络（RNN）。依次读三段电文，只把航行动作按顺序写入记忆。';
      $('.ll-state').innerHTML='动作记忆<b>'+ (memory().map(i=>words[i].label).join(' → ')||'空')+'</b>';
      $('.ll-choices').innerHTML=button('write','写入','1',false,gates.length===3)+button('hold','保持','0',false,gates.length===3);
      if(gates.length<3)note('当前读到「'+tokens[gates.length]+'」。写入会追加一个动作，保持会保留已有记忆并跳过当前片段。');
      else{
        note('编码完成。方向词“西”出现在警报中，不应变成西行指令。简化编码器保留了两个有序动作。');
        next.textContent='逐步解码 →';next.hidden=false;
      }
    }else{
      $('.ll-prompt').textContent='现在做解码器。根据有序记忆，每次选一个操作码让潜艇前进，抵达后发送结束符。';
      $('.ll-state').innerHTML='记忆<b>'+memory().map(i=>words[i].label).join(' → ')+'</b><br>输出<b>'+([...decoded.map(i=>words[i].code),finished?'EOS':'…'].join('　'))+'</b>';
      $('.ll-choices').innerHTML=words.map((w,i)=>button('code'+i,w.code,w.label,false,finished)).join('')+button('end','结束','EOS',true,finished);
      note(finished?'接应成功！编码器保留了动作顺序，解码器逐个输出指令，并用 EOS 表示序列结束。':decoded.length===2?'已抵达。还需一个标记告诉接收方，后面没有动作了。':'词表中每个操作码移动一格。现在译出记忆中的第 '+(decoded.length+1)+' 个动作。');
    }
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('button[data-ll]');if(!b||b.disabled||finished)return;
    const a=b.dataset.ll;
    if(a==='hint'){
      note(['先选东行 (+1, 0)，再选北上 (0, +1)。若已走错，点撤回。','东行是动作，写入。西侧有礁是警报，保持。北上是动作，再写入。','依次发送 E1、N1，最后用 EOS 结束。'][stage]);return;
    }
    if(a==='undo')[route,gates,decoded][stage].pop();
    else if(a==='next'&&!b.hidden&&stage<2)stage++;
    else if(stage===0&&a.startsWith('dir')&&route.length<2)route.push(+a.slice(-1));
    else if(stage===1&&gates.length<3&&(a==='write'||a==='hold')){
      const v=+(a==='write');
      if(v!==[1,0,1][gates.length]){
        note(v?'警报“西侧有礁”描述环境。写入会让潜艇误向西行，请保持已有记忆。':'这是航行动作。若只保持原记忆，就会漏掉「'+tokens[gates.length]+'」。请写入。',true);return;
      }
      gates.push(v);
    }else if(stage===2&&a.startsWith('code')){
      const i=+a.slice(-1);
      if(i!==memory()[decoded.length]){
        note(decoded.length===2?'已经到达接应点。继续移动会偏航，请发送结束符。':'该码表示'+words[i].label+'，与当前记忆中的“'+words[memory()[decoded.length]].label+'”不一致。再选一次。',true);return;
      }
      decoded.push(i);
    }else if(stage===2&&a==='end'){
      if(decoded.length!==2){note('还有 '+(2-decoded.length)+' 个动作未译出，不能提前结束。',true);return;}
      finished=true;render();pass();return;
    }
    render();
  });
  render();
}
