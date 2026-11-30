import {MathUtils,type BufferAttribute,type InterleavedBufferAttribute,type Mesh,type Object3D} from 'three';

type Vertex = {id:number;x:number;y:number;z:number;hem:number;left:number;right:number;near:number[]};
type Surface = {position:BufferAttribute|InterleavedBufferAttribute;verts:Vertex[];dx:Float32Array;dz:Float32Array;vx:Float32Array;vz:Float32Array};
/** The VRM's visible skirt isn't weighted to its auxiliary cloth joints. Only move garment indices. */
export function makeStageCloth(root:Object3D) {
  const surfaces:Surface[]=[];
  root.traverse(node=>{
    const mesh=node as Mesh;if(!mesh.isMesh)return;
    const {geometry}=mesh,position=geometry.getAttribute('position');if(!position)return;
    const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material],index=geometry.index;
    const groups=geometry.groups.length?geometry.groups:[{start:0,count:index?.count??position.count,materialIndex:0}];
    const links=new Map<number,Set<number>>();
    for(const g of groups){if(!/Tops.*CLOTH/i.test(materials[g.materialIndex??0]?.name??''))continue;
      const end=Math.min(g.start+g.count,index?.count??position.count);
      for(let i=g.start;i+2<end;i+=3){const tri=[0,1,2].map(d=>index?index.getX(i+d):i+d);
        for(const a of tri){let neighbors=links.get(a);if(!neighbors)links.set(a,neighbors=new Set());for(const b of tri)if(b!==a)neighbors.add(b);}
      }
    }
    if(!links.size)return;
    const ids=[...links.keys()],indices=new Map(ids.map((id,i)=>[id,i]));
    const verts=ids.map(id=>{const x=position.getX(id),y=position.getY(id),z=position.getZ(id),k=MathUtils.clamp((1.14-y)/.49,0,1);
      const press=(cx:number)=>z<-.04?Math.exp(-(((x-cx)/.082)**2)-(((y-1.012)/.092)**2)):0;
      return {id,x,y,z,hem:k*k*(3-2*k),left:press(-.088),right:press(.088),near:[...links.get(id)!].map(n=>indices.get(n)!)};});
    surfaces.push({position,verts,dx:new Float32Array(ids.length),dz:new Float32Array(ids.length),vx:new Float32Array(ids.length),vz:new Float32Array(ids.length)});
  });
  let wasActive=false;
  return (on:boolean,dt:number,t:number,left:number,right:number)=>{
    if(!on&&!wasActive)return;wasActive=on;
    const step=Math.min(dt,.033);
    for(const {verts,position,dx,dz,vx,vz} of surfaces){
      for(let i=0;i<verts.length;i++){const v=verts[i];
        if(!on){dx[i]=dz[i]=vx[i]=vz[i]=0;position.setXYZ(v.id,v.x,v.y,v.z);continue;}
        const phase=t*1.16+v.x*6+v.z*3.4;
        const gx=v.hem*(.012*Math.sin(phase)+.004*Math.sin(t*2.1-v.x*4));
        const gz=v.hem*(.009*Math.cos(t*.94-v.x*4.7)+.003*Math.sin(phase))+.004*(left*v.left+right*v.right);
        let nx=0,nz=0;for(const j of v.near){nx+=dx[j];nz+=dz[j];}
        const n=v.near.length||1;
        vx[i]+=(48*(gx-dx[i])+8*(nx/n-dx[i])-13*vx[i])*step;vz[i]+=(48*(gz-dz[i])+8*(nz/n-dz[i])-13*vz[i])*step;
        const lx=.016*v.hem+.001,lz=.012*v.hem+.0045;
        dx[i]=MathUtils.clamp(dx[i]+vx[i]*step,-lx,lx);dz[i]=MathUtils.clamp(dz[i]+vz[i]*step,-lz,lz);
        position.setXYZ(v.id,v.x+dx[i],v.y,v.z+dz[i]);
      }position.needsUpdate=true;
    }
  };
}
