'use strict';
(function(root){
// Sample only field bounding boxes. Shared cell edges disappear before contours are
// traced, so overlapping projectors produce one fill and one animated perimeter.
function simplify(points,tolerance){if(points.length<3)return points;const a=points[0],b=points.at(-1),dx=b[0]-a[0],dy=b[1]-a[1],len=dx*dx+dy*dy;let best=tolerance*tolerance,index=-1;for(let i=1;i<points.length-1;i++){const p=points[i],t=len?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/len)):0,d=(p[0]-a[0]-t*dx)**2+(p[1]-a[1]-t*dy)**2;if(d>best){best=d;index=i;}}return index<0?[a,b]:[...simplify(points.slice(0,index+1),tolerance).slice(0,-1),...simplify(points.slice(index),tolerance)];}
function contours(fields,reaches,n,step=.5){
 const cells=new Set(),key=(x,y)=>x+','+y;
 for(const f of fields){if(!Number.isFinite(f.r)||f.r<=0)continue;const r=f.r*1.4;
  for(let y=Math.max(0,Math.floor((f.y-r)/step));y<Math.min(Math.ceil(n/step),Math.ceil((f.y+r)/step));y++)
   for(let x=Math.max(0,Math.floor((f.x-r)/step));x<Math.min(Math.ceil(n/step),Math.ceil((f.x+r)/step));x++)if(reaches(f,{x:(x+.5)*step,y:(y+.5)*step,kind:'tile'}))cells.add(key(x,y));
 }
 const edges=new Map();let remaining=0;const add=(x,y,a,b)=>{const k=key(x,y);if(!edges.has(k))edges.set(k,[]);edges.get(k).push([a,b]);remaining++;};
 for(const cell of cells){const [x,y]=cell.split(',').map(Number);if(!cells.has(key(x,y-1)))add(x,y,x+1,y);if(!cells.has(key(x+1,y)))add(x+1,y,x+1,y+1);if(!cells.has(key(x,y+1)))add(x+1,y+1,x,y+1);if(!cells.has(key(x-1,y)))add(x,y+1,x,y);}
 const loops=[];
 while(edges.size){const first=edges.keys().next().value,start=first.split(',').map(Number),path=[start];let at=first,budget=remaining+1;
  while(budget-->0){const list=edges.get(at);if(!list?.length)break;const next=list.pop();remaining--;if(!list.length)edges.delete(at);at=key(...next);if(at===first)break;path.push(next);}
  if(path.length<3)continue;let points=path.map(p=>p.map(v=>v*step));
  // Remove sampling stair-steps before rounding: smoothing a raw grid contour leaves a wavy edge.
  const mid=Math.floor(points.length/2);points=[...simplify(points.slice(0,mid+1),step).slice(0,-1),...simplify([...points.slice(mid),points[0]],step).slice(0,-1)];
  // Corner cutting rounds intersection cusps without altering gameplay coverage.
  for(let pass=0;pass<3;pass++){const out=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];out.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]);}points=out;}
  const lengths=[0];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];lengths.push(lengths.at(-1)+Math.hypot(a[0]-b[0],a[1]-b[1]));}loops.push({points,lengths,length:lengths.at(-1)});
 }return loops;
}
function arc(loop,start,length){const {points,lengths}=loop,total=loop.length;if(!total)return[];start=((start%total)+total)%total;const out=[];const sample=d=>{d=((d%total)+total)%total;let lo=0,hi=points.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(lengths[m]<=d)lo=m;else hi=m-1;}const a=points[lo],b=points[(lo+1)%points.length],t=(d-lengths[lo])/(lengths[lo+1]-lengths[lo]||1);return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];};for(let d=0;d<length;d+=.15)out.push(sample(start+d));out.push(sample(start+length));return out;}
const api={contours,arc};root.FractureFieldGeometry=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
