const labs={3:depthLab,5:trainerLab,6:visionLab,7:languageLab};
let disposeLab=null;
function switchLab(i){
  stop();
  if(disposeLab)disposeLab();
  disposeLab=null;
  $('lab-host').replaceChildren();
  const init=labs[i];
  $('lab-area').hidden=!init;
  $('classic').hidden=!!init;
  if(!init)return false;
  const host=document.createElement('div');
  $('lab-host').append(host);
  $('lab-ready').textContent='';
  $('lab-next').hidden=true;
  $('lab-reset').onclick=()=>enter(i);
  $('lab-next').onclick=quiz;
  disposeLab=init(host,()=>{
    if(!host.isConnected)return;
    $('lab-ready').textContent='✓ 实验达标，完成复盘即可通关';
    $('lab-next').hidden=false;
    $('lab-actions').scrollIntoView({block:'nearest'});
  });
  return true;
}
const depthMission={
  name:'网络深度',title:'深一层，就能看得更准吗？',
  task:'给两艘潜艇选网络。先比较 2 层和 8 层，再用残差连接挑战紧急救援。',
  hint:'先训练默认的 2 层，再选 8 层训练，保持 tanh、关闭残差。到「航行记录」把 2 层装上巡航艇。救援艇改用 8 层，打开残差，训练后选择第 80 轮就达标的记录。',
  tip:'层数按隐藏层计。2 层结构是 2 → 8 → 8 → 1，另有输出层。切换结构会恢复初始权重，保留航行记录。',
  q:'8 层普通网络落后于 2 层，能得出什么结论？',
  answers:['层数越多，准确率一定越低','任何任务只用 2 层就够了','在这组数据和训练预算下，更深的网络未必更好'],answer:2,
  why:'增加深度让网络能组合更多变换，也改变了参数量和优化难度。本例的残差块用输入加上 0.3 倍的变换结果，给梯度一条直接通路。换数据或训练设置，结果可能改变。'
};
const extraMissions=[
  {name:'训练调参',title:'救回失控的训练曲线',task:'每次只改一个设置，对照前后两条曲线，让模型在验证集上达标。',
   hint:'先把全零权重改成随机初始化。再统一两个输入特征的尺度，最后试试第 10 轮后降低学习率。注意中间一步可能让损失暂时升高。',
   tip:'标准化只使用训练集的均值和标准差，验证集沿用这组参数。',
   q:'两次实验前 10 轮的损失完全重合，之后一条趋于平稳。最可能改了什么？',
   answers:['第 10 轮后降低学习率','一开始就换了初始权重','从第一轮开始对输入做标准化'],answer:0,
   why:'前 10 轮沿用相同的输入、权重和步长。第 11 轮起减小步长，在这次实验中抑制了震荡。'},
  {name:'卷积识别',title:'从海底回波里找出缆绳',task:'挑选卷积核，保留关键响应，再用两个方向的得分识别新图。',
   hint:'亮线纵向延伸，先选择竖向核并完成扫描。用最大池化保留局部峰值。分类时比较横、竖两个方向得分，横向较强选管线，竖向较强选缆绳。',
   tip:'卷积核和分类规则由人设定。本关演示卷积、激活和池化的前向计算。',
   q:'同一条亮线换了位置，为什么仍有机会被识别？',
   answers:['最大池化会把线移回原位','同一组卷积权重会在不同位置重复使用','分类器记住了每个像素的位置'],answer:1,
   why:'卷积的权重共享让同一特征可在不同位置产生响应。池化能保留局部显著响应，但不能保证任何平移都不影响分类。'},
  {name:'序列解码',title:'译出潜艇的航行指令',task:'让潜艇经过浮标，过滤警报里的方向词，再把航线翻译成操作码。',
   hint:'先东行，再北上。读取电文时按「写入、保留、写入」处理三段信息。解码依次选 E1、N1，最后送出结束标记。',
   tip:'手工词向量、记忆表和固定词表用来解释顺序与门控。真实 RNN 会逐步更新隐藏向量。',
   q:'把两个方向向量直接相加，为什么看不出潜艇是否经过东侧浮标？',
   answers:['向量加法忽略先后顺序，相同终点可以对应不同路径','只要把向量维度翻倍，顺序就会自动保留','两个方向词的含义完全相同'],answer:0,
   why:'先东后北与先北后东的向量和相同，但途经点不同。编码序列需要保留顺序信息，解码时再按步骤输出动作。'}
];
