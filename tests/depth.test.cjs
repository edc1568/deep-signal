const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');
const code = ['model','depth'].map(n=>readFileSync(join(__dirname,'../src',n+'.js'),'utf8')).join('\n');
const {DepthNet,samples,deployment} = runInNewContext(code+'\n;({DepthNet,samples,deployment})');
const data=samples(3).train;
function experiment(d,skip=false,act='tanh'){
  const net=new DepthNet(d,act,skip);
  let early;
  for(let i=1;i<=200;i++){
    net.step(data,.4);
    if(i===80)early=net.measure(data).acc;
  }
  return [net.params,early,net.measure(data).acc];
}
test('04 / parameter budgets and fixed training checkpoints distinguish both missions',()=>{
  assert.deepEqual(experiment(2),[105,73,100]);
  assert.deepEqual(experiment(8),[537,60,80]);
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
test('04 / deployment checks capacity and checkpoint, not the architecture name',()=>{
  for(const phase of [0,1]){
    const cap=phase===0?120:550;
    const record={params:cap,early:phase===1?95:10,final:phase===0?95:10};
    assert.ok(deployment(record,phase).allowed);
    assert.equal(deployment({...record,params:cap+1},phase).allowed,false);
    assert.equal(deployment({...record,early:94,final:94},phase).allowed,false);
  }
  const [params,early,final]=experiment(4);
  assert.ok(deployment({params,early,final},1).allowed);
});
