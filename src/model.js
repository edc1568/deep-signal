// Each echo has two normalized features and a binary class.
function rng(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
function samples(k){
  let rand=rng(891+k),train=[],extra=[],val=[];
  function blob(set,x,y,n,c,r=.22){
    for(let i=0;i<n;i++){
      let t=6.283185*(i+rand()*.55)/n,d=r*Math.sqrt((i+1)/n);
      set.push([x+Math.cos(t)*d,y+Math.sin(t)*d,c]);
    }
  }
  if(k<2){
    for(let i=0;i<10;i++)for(let c of [0,1]){
      let x=-.85+i*.183+rand()*.07;
      let y=(k===0?-.52*x-.09:.51*x+.06)+(2*c-1)*(.135+rand()*.24);
      train.push([x,y,c]);
    }
  }else if(k===2||k===4){
    for(let y of [1,-1])for(let x of [-1,1]){
      let c=x*y<0?1:0;
      blob(k===4&&y<0?extra:train,x*.54,y*.52,7,c,.29);
      if(k===4)blob(val,x*.52,y*.51,9,c,.34);
    }
  }else{
    for(let i=0;i<24;i++){
      let t=i*Math.PI/12,r=.76+.12*rand();
      train.push([r*Math.cos(t),r*Math.sin(t),0]);
      if(i%2===0)train.push([.29*Math.cos(t),.29*Math.sin(t),1]);
    }
    blob(train,0,0,4,1,.12);
  }
  return {train,extra,val};
}
class Net{
  constructor(shape,seed=37){
    const rand=rng(seed);
    this.layers=shape.slice(1).map((n,i)=>Array.from({length:n},()=>
      Array.from({length:shape[i]+1},(_,j)=>
        j===shape[i]?(rand()-.5)*.36:(rand()*2-1)*Math.sqrt(6/(shape[i]+n)))));
  }
  forward(x,y,cache){
    let a=[x,y];
    if(cache)cache.push(a);
    for(let l=0;l<this.layers.length;l++){
      let layer=this.layers[l],v=[];
      for(let row of layer){
        let z=row[a.length];
        for(let j=0;j<a.length;j++)z+=row[j]*a[j];
        v.push(l===this.layers.length-1?1/(1+Math.exp(-z)):Math.tanh(z));
      }
      a=v;
      if(cache)cache.push(a);
    }
    return a[0];
  }
  measure(data){
    let hit=0,loss=0;
    for(let [x,y,c] of data){
      let p=this.forward(x,y);
      if(+(p>=.5)===c)hit++;
      loss-=Math.log(Math.max(1e-15,c?p:1-p));
    }
    return {hit,acc:Math.round(100*hit/data.length),loss:loss/data.length};
  }
  // Full-batch binary cross-entropy. Backpropagate through all tanh layers.
  step(data,rate){
    let g=this.layers.map(l=>l.map(w=>w.map(()=>0)));
    for(let [x,y,c] of data){
      let a=[],delta=[this.forward(x,y,a)-c];
      for(let l=g.length-1;l>=0;l--){
        let prev=a[l],next=prev.map(()=>0);
        for(let i=0;i<delta.length;i++){
          let row=g[l][i],w=this.layers[l][i];
          for(let j=0;j<prev.length;j++){
            row[j]+=delta[i]*prev[j];
            next[j]+=w[j]*delta[i]*(1-prev[j]*prev[j]);
          }
          row[prev.length]+=delta[i];
        }
        delta=next;
      }
    }
    this.layers.forEach((layer,l)=>layer.forEach((row,i)=>row.forEach((v,j)=>{
      row[j]=v-rate*g[l][i][j]/data.length;
    })));
  }
}
function model(k,wide){
  const net=new Net(k<2||k===2&&!wide?[2,1]:k===2?[2,4,1]:[2,8,6,1],k===4?17:37);
  if(k===0)net.layers[0][0]=[-.65,1,.28];
  if(k===1)net.layers[0][0]=[1.2,-.8,.45];
  return net;
}
