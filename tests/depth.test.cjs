const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');
const code = ['model','depth'].map(n=>readFileSync(join(__dirname,'../src',n+'.js'),'utf8')).join('\n');
const {DepthNet,samples} = runInNewContext(code+'\n;({DepthNet,samples})');
const data=samples(3).train;
function experiment(d,skip=false,act='tanh'){
  const net=new DepthNet(d,act,skip);
  let early;
  for(let i=1;i<=200;i++){
    net.step(data,.6);
    if(i===80)early=net.measure(data).acc;
  }
  return [net.params,early,net.measure(data).acc];
}
test('04 / parameter budgets and fixed training checkpoints distinguish both missions',()=>{
  assert.deepEqual(experiment(2),[105,60,100]);
  assert.deepEqual(experiment(8),[537,60,83]);
  assert.deepEqual(experiment(8,true),[537,100,100]);
  assert.ok(experiment(16,true)[0]>550);
  assert.ok(experiment(0)[2]<95);
});
test('04 / affine layers cannot enclose the inner ring',()=>{
  for(const d of [1,2,4,8,16]) {
    const net=new DepthNet(d,'linear',false);
    const z=x=>{let p=net.forward(x,.4);return Math.log(p/(1-p))};
    assert.ok(Math.abs(z(.5)+z(-.5)-2*z(0))<1e-10);
  }
});
test('04 / residual backprop matches independent central differences',()=>{
  const net=new DepthNet(4,'tanh',true);
  const checks=[];
  for(const layer of net.layers)for(const row of layer)for(let j=0;j<row.length;j++){
    const w=row[j],h=1e-5;
    row[j]=w+h;const hi=net.measure(data).loss;
    row[j]=w-h;const lo=net.measure(data).loss;
    row[j]=w;checks.push([row,j,w,(hi-lo)/(2*h)]);
  }
  net.step(data,.01);
  for(const [row,j,w,g] of checks)assert.ok(Math.abs((w-row[j])/.01-g)<1e-7);
});
