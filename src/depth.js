// A deterministic, full-batch MLP for mission 04. The output head is
// initialized separately so all nonzero depths start with the same head.
class DepthNet extends Net {
  constructor(depth, activation='tanh', residual=false, seed=2) {
    super([2,...Array(depth).fill(8),1],seed);
    this.depth=depth;
    this.activation=activation;
    this.residual=residual && depth>1;
    if(depth)this.layers[depth]=new Net([8,1],seed+91).layers[0];
    this.params=this.layers.flat().reduce((s,row)=>s+row.length,0);
    this.gradients=this.layers.map(layer=>layer.map(row=>row.map(()=>0)));
    this.a=[new Float64Array(2),...this.layers.map(l=>new Float64Array(l.length))];
    this.d=this.a.map(a=>new Float64Array(a.length));
    this.branch=this.a.map(a=>new Float64Array(a.length));
    this.norms=[];
  }
  forward(x,y) {
    this.a[0][0]=x;this.a[0][1]=y;
    for(let l=0;l<=this.depth;l++){
      const layer=this.layers[l],a=this.a[l],out=this.a[l+1],branch=this.branch[l+1];
      for(let i=0;i<layer.length;i++){
        const row=layer[i];
        let z=row[a.length];
        for(let j=0;j<a.length;j++)z+=row[j]*a[j];
        if(l===this.depth)out[i]=1/(1+Math.exp(-z));
        else{
          branch[i]=this.activation==='tanh'?Math.tanh(z):z;
          out[i]=this.residual&&l>0?a[i]+0.3*branch[i]:branch[i];
        }
      }
    }
    return this.a[this.depth+1][0];
  }
  step(data,rate){
    for(const block of this.gradients)for(const row of block)row.fill(0);
    for(const [x,y,target] of data){
      this.d[this.depth+1][0]=this.forward(x,y)-target;
      for(let l=this.depth;l>=0;l--){
        const incoming=this.d[l+1],back=this.d[l],a=this.a[l],branch=this.branch[l+1];
        const skip=this.residual&&l>0&&l<this.depth;
        back.fill(0);
        for(let i=0;i<incoming.length;i++){
          const g=this.gradients[l][i],weights=this.layers[l][i];
          let dz=incoming[i];
          if(skip){back[i]+=dz;dz*=0.3}
          if(l<this.depth&&this.activation==='tanh')dz*=1-branch[i]**2;
          for(let j=0;j<a.length;j++){
            g[j]+=dz*a[j];
            back[j]+=dz*weights[j];
          }
          g[a.length]+=dz;
        }
      }
    }
    this.layers.forEach((block,l)=>{
      let sum=0,n=0;
      block.forEach((row,i)=>row.forEach((w,j)=>{
        const g=this.gradients[l][i][j]/data.length;
        sum+=g*g;n++;row[j]=w-rate*g;
      }));
      this.norms[l]=Math.sqrt(sum/n);
    });
  }
}
function deployment(record,phase){
  const cap=phase===0?120:550;
  const acc=phase===0?record.final:record.early;
  return {cap,acc,allowed:record.params<=cap&&acc>=95};
}
