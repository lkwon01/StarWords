// Grid routes keep tap-to-walk paths clear of counters and furniture.
export function findPath(start, target, canWalk) {
 const step=15, cols=60, rows=35;
 const point=i=>({x:40+(i%cols)*step,y:70+Math.floor(i/cols)*step});
 const valid=i=>i>=0&&i<cols*rows&&canWalk(point(i).x,point(i).y);
 const nearest=p=>{let best=-1,d=Infinity;for(let i=0;i<cols*rows;i++){if(!valid(i))continue;const q=point(i),v=(q.x-p.x)**2+(q.y-p.y)**2;if(v<d){d=v;best=i}}return best};
 const a=nearest(start),b=nearest(target);if(a<0||b<0)return [];
 const queue=[a],prev=new Map([[a,-1]]);for(let n=0;n<queue.length&&!prev.has(b);n++){const i=queue[n],x=i%cols,y=Math.floor(i/cols);for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy,j=yy*cols+xx;if(xx<0||xx>=cols||yy<0||yy>=rows||prev.has(j)||!valid(j))continue;prev.set(j,i);queue.push(j)}}
 if(!prev.has(b))return [];const out=[];for(let i=b;i!==a;i=prev.get(i))out.push(point(i));out.reverse();return out;
}
