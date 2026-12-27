'use strict';
const $=id=>document.getElementById(id), icon=(id,n=18)=>'<svg width="'+n+'" height="'+n+'" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><use href="#'+id+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
const missions=[
 {name:'神经元',depth:50,title:'用一条线，分清鱼群和潜艇',task:'调节两个滑块，让青色圆点落在青色区域，橙色菱形落在橙色区域。',target:100,
  guide:'<b>一个神经元如何判断？</b> 它给回声强度乘上权重，再加上频率和偏置。总分 ≥ 0 判为潜艇，否则判为鱼群。',
  hint:'先把权重往右拉，让分界线从左上斜向右下。再调偏置，消掉最后几个虚线圈。可以试试权重 +0.50、偏置 +0.10。',
  tip:'背景色是模型的预测，图形是声呐记录的真实类别。',
  q:'权重不动，只增大偏置，哪些信号会变化？',
  answers:['分界线转动，倾斜方向改变','分界线下移，更多位置会被判为潜艇','鱼群和潜艇的真实标签交换'],answer:1,
  why:'每个点的总分都增加相同的量。因为本关频率的权重固定为 1，所以零分线向下平移，斜率不变。'},
 {name:'梯度下降',depth:120,title:'让神经元自己纠错',task:'换了一批信号。启动训练，让模型根据误差自动调节权重和偏置。',target:95,loss:.40,
  guide:'<b>损失</b>衡量预测和答案差多远。沿梯度反方向走一小步，损失通常会下降。学习率太大，可能跨过低点。',
  hint:'选 0.6，点击「开始训练」。准确率达标后，如果损失还偏高，就继续训练。重置本关后换成 0.2，比较达到同一目标要几轮。',
  tip:'每轮看完全部训练样本，沿梯度的反方向更新一次参数。',
  q:'模型已经全判对了，为什么损失还能下降？',
  answers:['它对正确类别的预测概率还能提高','准确率一定算错了','损失只记录训练轮数'],answer:0,
  why:'把潜艇的概率从 51% 提高到 95%，两次都判对了，但交叉熵损失会从约 0.67 降至 0.05。'},
 {name:'隐藏层',depth:260,title:'一条直线能分开四个角吗？',task:'同类信号占据对角。先训练直线模型，再试着加入一层神经元。',target:95,loss:.28,
  guide:'四团信号交错分布，称为<b>异或（XOR）</b>。观察直线模型的极限，再换一个能弯折边界的模型。',
  hint:'先训练直线模型 20 轮，观察它卡在哪里。切换为「4 个隐藏单元」后重新训练。每个单元都用了非线性函数 tanh。',
  tip:'切换结构会重新初始化参数，训练样本保持不变。',
  q:'为什么加入这一层后能分开交错的信号？',
  answers:['多训练几轮，直线总能绕过四个角','隐藏层自动删掉了分错的点','多个非线性响应组合出了弯曲的分界线'],answer:2,
  why:'隐藏层用 tanh 把输入变成新特征。输出层组合这些特征，才有机会分开对角的两类点。只叠加线性变换仍等价于一次线性变换。'},
 {name:'深层网络',depth:520,title:'围住藏在鱼群里的潜艇',task:'训练两层隐藏层的网络，让它沿着内圈和外圈之间的空隙画出封闭边界。',target:95,loss:.18,
  guide:'<b>反向传播</b>从输出的误差往回算，求出每层参数的梯度。随后梯度下降一起更新两层隐藏层和输出层。',
  hint:'选 0.6 持续训练。前几十轮准确率可能停在 60%，这时模型倾向于把所有点都判为鱼群。继续观察到约 160 轮。',
  tip:'网络图的每个圆点代表一个单元，连线颜色表示权重的正负。',
  q:'一次训练中，反向传播负责哪一步？',
  answers:['根据当前权重从输入算出预测','从损失向前面的层逐层计算梯度','用验证集替换训练集'],answer:1,
  why:'前向传播先给出预测，再计算损失。反向传播用链式法则求梯度，优化器再依据梯度更新参数。'},
 {name:'泛化',depth:1000,title:'驶入没见过的海域',task:'先用北区数据训练，再检查覆盖南北两区的验证集。找出模型漏学了什么。',target:90,
  guide:'<b>训练集</b>用来更新参数，<b>验证集</b>只用来检查效果。试试仅在北区学习的模型能否识别南区。',
  hint:'先训练 20 轮，再点「查看验证集」。观察南区的虚线圈，点「补采南区样本」，用两区的训练数据重新训练。验证点始终不参加训练。',
  tip:'采样偏差会让训练成绩虚高。验证集反复用于调参后，最终还需独立测试。',
  q:'为什么只学北区时，训练成绩很好，验证成绩却很差？',
  answers:['训练数据没有覆盖南区的信号规律','验证集里的点必须也拿来训练','隐藏层的数量越多，验证分数一定越低'],answer:0,
  why:'北区样本只展示了一半规律。补采南区的独立训练样本可以改善覆盖范围。验证集用于比较方案，最终效果还需要在独立测试集上评估。'}
];
let k=0,m,net,data,wide,added,valView,seen,epoch,rate,trace,trainStats,valStats,selected,loop=null,solved=false,baseline=null;
const done=new Set(),key='deepsignal-lessons-v1';
try{for(let n of JSON.parse(localStorage.getItem(key)||'[]'))if(Number.isInteger(n)&&n>=0&&n<5)done.add(n)}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify([...done]))}catch{}}
function nav(){
  $('steps').innerHTML=missions.map((x,i)=>'<button data-k="'+i+'" class="'+(k===i?'now ': '')+(done.has(i)?'passed':'')+'" '+(k===i?'aria-current="step"':'')+'><b>'+(done.has(i)?'✓':'0'+(i+1))+'</b>'+x.name+'</button>').join('');
  $('count').textContent=done.size+' / 5';
  $('bars').innerHTML=missions.map((x,i)=>'<i class="'+(done.has(i)?'done':'')+'"></i>').join('');
}
$('steps').onclick=e=>{let b=e.target.closest('button');if(b&&+b.dataset.k!==k)enter(+b.dataset.k)};
function stop(){clearInterval(loop);loop=null}
function refresh(){
  stop();net=model(k,wide);epoch=0;trace=[net.measure(data.train).loss];selected=null;
  say(''); controls();update();
}
function enter(i){
  k=i;m=missions[k];data=samples(k);wide=added=valView=seen=false;baseline=null;rate=.6;
  $('title').textContent=m.title;$('mission').textContent=m.task;
  $('tag').textContent='第 0'+(k+1)+' 关  /  '+m.name;
  $('depth').textContent='DEPTH '+String(m.depth).padStart(3,'0')+' M';
  $('tip').innerHTML=icon('flag')+m.tip;
  $('swap').hidden=k!==4;
  $('target').style.left=m.target+'%';
  nav();refresh();window.scrollTo(0,0);
}
$('reset').onclick=()=>enter(k);
function say(s){$('feedback').hidden=!s;$('feedback').textContent=s}
function controls(){
 let html='';
 if(!k){
   for(let [id,title,sub] of [['wx','强度权重','改变倾斜角度'],['bias','偏置','上下移动分界线']]){
     html+='<div><label for="'+id+'"><span>'+title+'　<em>'+sub+'</em></span><output id="'+id+'Val" for="'+id+'"></output></label><input id="'+id+'" type="range" min="-1" max="1" step="0.01"></div>';
   }
 }else{
   if(k===2)html+='<div class="choose" id="arch"><button class="'+(!wide?'on':'')+'">直线模型</button><button class="'+(wide?'on':'')+'">4 个隐藏单元</button></div>';
   if(k===3)html+='<div><div class="label">网络结构 <em>2 输入 → 8 → 6 → 1 输出</em></div><canvas id="layers"></canvas></div>';
   if(k===4)html+='<div class="label">'+(added?'南北两区':'仅北区')+' · '+data.train.length+' 个训练样本 <em>36 个验证样本</em></div>';
   html+='<div><div class="label"><span>损失 <output id="loss"></output></span><em id="round"></em></div><canvas id="curve" aria-label="训练损失随轮数变化"></canvas></div>';
   html+='<div class="flex"><b>学习率</b><div class="choose" id="rates">'+[.2,.6,1.2].map(v=>'<button class="'+(rate===v?'on':'')+'">'+v+'</button>').join('')+'</div></div>';
 }
 $('controls').innerHTML=html;
 if(!k){
   for(let [id,i] of [['wx',0],['bias',2]]){
     let s=$(id);s.value=net.layers[0][0][i];
     s.oninput=()=>{net.layers[0][0][i]=Number(s.value);say('');update()};
   }
 }else{
   if(k===2)Array.from($('arch').children).forEach((b,i)=>b.onclick=()=>{if(!!i!==wide){wide=!!i;if(!wide)baseline=null;refresh()}});
   for(let b of $('rates').children)b.onclick=()=>{rate=Number(b.textContent);for(let a of $('rates').children)a.classList.toggle('on',a===b)};
 }
}
function actions(){
 let html;
 if(solved||!k)html='<button class="primary" id="check">'+(solved?'完成任务':'检查分类')+icon('arrow',20)+'</button>';
 else if(k===4&&!added&&epoch>=20)html='<button class="primary" id="sample">'+(seen?'补采南区样本':'查看验证集')+icon('arrow')+'</button>';
 else if(k===2&&!wide&&epoch>=20)html='<button class="primary" id="expand">加入隐藏层'+icon('arrow')+'</button>';
 else html='<button class="secondary" id="single">训练 1 轮</button><button class="primary" id="run">'+(loop?'Ⅱ　暂停训练':epoch?'▶　继续训练':'▶　开始训练')+'</button>';
 if($('actions').dataset.markup!==html){
   $('actions').dataset.markup=html;
   $('actions').innerHTML=html;
   if($('run'))$('run').onclick=()=>{
     if(loop)stop();else{say('');loop=setInterval(()=>tick(2),55)}actions()
   };
   if($('single'))$('single').onclick=()=>{stop();tick(1)};
   if($('check'))$('check').onclick=()=>solved?quiz():say('还差 '+(data.train.length-trainStats.hit)+' 个点。看虚线圈，先调整斜率，再上下移动分界线。');
   if($('expand'))$('expand').onclick=()=>{wide=true;refresh()};
   if($('sample'))$('sample').onclick=()=>{
     if(!seen){view(true);return}
     added=true;data.train.push(...data.extra);valView=false;refresh();
   };
 }
}
function view(v){
 valView=v;selected=null;
 if(v&&epoch>=20)seen=true;
 update();
}
$('swap').onclick=()=>view(!valView);
function tick(n){
 for(let i=0;i<n;i++){
   net.step(data.train,rate);epoch++;trace.push(net.measure(data.train).loss);
   if(k===2&&!wide&&epoch>=20||k===4&&!added&&epoch>=20)break;
 }
 if(k===2&&!wide&&epoch>=20){stop();baseline=net.measure(data.train).acc}
 if(k===4&&!added&&epoch>=20){stop();if(valView)seen=true}
 update();
}
function update(){
 trainStats=net.measure(data.train);valStats=k===4?net.measure(data.val):null;
 let stat=valStats||trainStats;
 solved=stat.acc>=m.target&&(!m.loss||trainStats.loss<=m.loss)&&(k!==4||added&&trainStats.acc>=90);
 if(solved)stop();
 $('statL').textContent=k===4?'验证准确率':'分类准确率';
 $('score').innerHTML=stat.acc+'<small>%</small>';
 $('fill').style.width=stat.acc+'%';
 $('other').textContent=k===4?'训练准确率':k===0?'正确识别':'训练轮数';
 $('second').innerHTML=k===4?trainStats.acc+'<small>%</small>':!k?trainStats.hit+'<small> / '+data.train.length+'</small>':epoch+'<small> 轮</small>';
 $('goal').textContent=(solved?'✓ 已达标　':'目标　')+(k===4?'训练和验证均 ≥ 90%':'准确率 ≥ '+m.target+'%')+(m.loss?'　且损失 ≤ '+m.loss.toFixed(2):'');
 if(!k){
   for(let id of ['wx','bias']){
     let v=+$(id).value;$(id+'Val').textContent=(v>=0?'+':'−')+Math.abs(v).toFixed(2);$(id).style.setProperty('--v',(v+1)*50+'%');
   }
 }else{
   $('loss').textContent=trainStats.loss.toFixed(3);
   $('round').textContent='初始 '+trace[0].toFixed(3);
 }
 let guide=m.guide;
 if(k===2){$('arch').lastElementChild.disabled=baseline===null;if(baseline===null)guide='同类信号位于对角，称为<b>异或（XOR）</b>。先训练直线模型 20 轮，再加入隐藏层。'}
 if(k===2&&baseline!==null)guide=wide?'<b>直线模型 20 轮后为 '+baseline+'%。</b> 现在每个隐藏单元先用 tanh 做非线性变换，再把四个结果交给输出层。':'<b>直线模型只有 '+baseline+'%。</b> 不论怎么转，一条直线也无法分开两组对角点。试着加入隐藏层。';

 if(k===4) {
   $('swap').textContent=valView?'查看训练集':'查看验证集';
   $('scope').textContent=valView?'验证集':'训练集';
   if(epoch>=20&&!added)guide='<b>训练 '+trainStats.acc+'%，验证 '+stat.acc+'%。</b> 模型只见过北区，南区的分布恰好相反。'+(seen?'补采南区训练样本，再从头训练。':'切到验证集找一找误判。');
   if(added)guide='<b>已补采 14 个南区样本。</b> 从同一组初始权重重新训练。验证集的 36 个点依然只用于评估。';
 }else $('scope').textContent='声呐图';
 if(solved)guide=['<b>全部识别成功！</b> 你用权重和偏置找到了分界线。点击「完成任务」，判断只动偏置会怎样。','<b>训练达标！</b> 留意准确率和损失的差别。还有把握不高但已经判对的点吗？','<b>分开了！</b> 非线性隐藏层让原来的直线边界发生弯折。同一批点，现在能按对角分类了。','<b>包围成功！</b> 两层隐藏层共同学出了环状分类需要的特征。点击样本查看它的潜艇概率。','<b>两区识别达标！</b> 补采样本后，模型能把学到的规律用于训练时没见过的验证点了。'][k];
 $('guide').innerHTML=icon('bulb',19)+'<div>'+guide+'</div>';
 actions();draw();inspect();
}
function inspect(){
 let str='点选任意信号，查看模型的预测和真实类别。';
 if(selected){
   let [x,y,c]=selected,p=net.forward(x,y),pred=+(p>=.5);
   str='实际是'+(c?'潜艇':'鱼群')+' · 潜艇概率 '+(100*p).toFixed(1)+'% · '+(c===pred?'判对了':'误判');
   if(!k)str+=' · 总分 '+(net.layers[0][0][0]*x+y+net.layers[0][0][2]).toFixed(2);
 }
 $('inspect').innerHTML=icon('focus')+str;
}
function modal(title,body,tag='潜航手册'){
 stop();actions();
 $('pop').innerHTML='<div class="row"><div class="tag">'+tag+'</div><button id="close" class="plain" aria-label="关闭">✕</button></div><h2 id="popTitle">'+title+'</h2>'+body;
 $('close').onclick=()=>$('pop').close();
 if(!$('pop').open)$('pop').showModal();
}
$('manual').onclick=()=>modal('从声呐信号到深层网络','<p>五次下潜，训练一台能分辨鱼群和潜艇的分类器。这里使用模拟数据，每个点记录了归一化的回声强度 x 和信号频率 y。</p><ul><li>青色圆点是鱼群，橙色菱形是潜艇。背景是模型判断，虚线圈标出误判。点选信号可查预测。</li><li>第一关手调参数，后面可以连续训练或逐轮观察。达到目标后回答一道判断题，即可通关。</li><li>可自由选关。「重置本关」会恢复初始参数，保留通关记录。切换关卡时本轮训练会重置。</li></ul><div class="teach">第一关总分 z = w × x + y + b，潜艇概率为 sigmoid(z)。后续训练使用二元交叉熵损失和全批量梯度下降，隐藏层使用 tanh。所有运算都在本机完成。</div>');
$('help').onclick=()=>modal(m.name+' · 操作提示','<p>'+m.hint+'</p><button class="primary" id="return">回到控制台</button>','第 0'+(k+1)+' 关');
$('pop').addEventListener('click',e=>{if(e.target.id==='return')$('pop').close()});
function quiz(){
 modal(m.q,'<p>实验已达标。根据刚才的变化，选出最合适的解释。</p>'+m.answers.map((s,i)=>'<button class="answer">'+String.fromCharCode(65+i)+'　'+s+'</button>').join('')+'<div id="why" role="status"></div>','第 0'+(k+1)+' 关 · 潜航复盘');
 const btns=Array.from($('pop').querySelectorAll('.answer'));
 btns.forEach((b,i)=>b.onclick=()=>{
   if(i!==m.answer){b.classList.add('wrong');$('why').textContent=['想一想，偏置对每个点增加的分数相同吗？','比较两次正确判断，潜艇概率分别为 51% 和 95%。','如果只转动一条直线，能把两对对角点分开吗？','先预测，再求梯度，最后才更新权重。','先比较两张图的南区，训练时模型看过这里吗？'][k];return}
   b.classList.add('correct');btns.forEach(el=>el.disabled=true);done.add(k);save();nav();
   const next=Array.from({length:5},(_,i)=>(k+1+i)%5).find(i=>!done.has(i));
   $('why').innerHTML='<div class="teach"><div><b>判断正确！</b> '+m.why+'</div></div><button id="next" class="primary">'+(next===undefined?'查看潜航报告':'下一关 · '+missions[next].name)+icon('arrow')+'</button>';
   $('next').onclick=()=>{
     if(next!==undefined){$('pop').close();enter(next);return}
     modal('五关全部通过！','<p>从手调一个神经元，到训练两层隐藏层的神经网络，你完成了五次下潜。</p><div class="teach"><div><b>下次模型表现不佳时</b><br>训练损失还在下降，可以观察更多轮。直线分不开交错数据，可以加入非线性特征。训练成绩好、验证成绩差，先检查样本覆盖和过拟合。</div></div><button class="primary" id="return">返回实验台</button><button class="plain" id="again">清空通关记录，重新挑战五关</button>','深海信号站 · 05 / 05');
     $('again').onclick=()=>{$('pop').close();done.clear();save();enter(0)};
   };
 });
}
