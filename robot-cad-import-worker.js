import occtImportJs from 'https://cdn.jsdelivr.net/npm/@sunbox/occt-import-js@0.0.29/dist/occt-import-js.js';

self.onmessage=async({data})=>{
  try{
    const occt=await occtImportJs();
    const bytes=new Uint8Array(data.buffer);
    const result=occt.ReadStepFile(bytes,{linearUnit:'meter',linearDeflectionType:'absolute_value',linearDeflection:.002,angularDeflection:.35});
    if(!result.success)throw Error('Open CASCADE could not read this robot STEP file.');
    const meshes=result.meshes||[];
    if(!meshes.length)throw Error('The STEP file contains no triangulated mesh geometry.');
    let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
    for(const mesh of meshes){const a=mesh.attributes?.position?.array||[];for(let i=0;i<a.length;i+=3){minX=Math.min(minX,a[i]);maxX=Math.max(maxX,a[i]);minY=Math.min(minY,a[i+1]);maxY=Math.max(maxY,a[i+1]);minZ=Math.min(minZ,a[i+2]);maxZ=Math.max(maxZ,a[i+2]);}}
    if(!Number.isFinite(minX)||maxX-minX<.01||maxY-minY<.01||maxZ-minZ<.01)throw Error('Robot CAD has invalid or near-zero dimensions.');
    const cx=(minX+maxX)/2,cy=(minY+maxY)/2,parts=[];
    for(let i=0;i<meshes.length;i++){
      const mesh=meshes[i],raw=mesh.attributes?.position?.array||[];
      if(raw.length<9)continue;
      const positions=new Float32Array(raw.length);
      for(let j=0;j<raw.length;j+=3){positions[j]=raw[j]-cx;positions[j+1]=raw[j+2]-minZ;positions[j+2]=raw[j+1]-cy;}
      const index=mesh.index?.array||mesh.index||null;
      parts.push({id:'robot-cad-'+i,name:mesh.name||'Component '+(i+1),positions,indices:index?.length?new Uint32Array(index):null});
    }
    if(!parts.length)throw Error('No usable component meshes were produced.');
    self.postMessage({success:true,parts,bounds:{length:maxX-minX,width:maxY-minY,height:maxZ-minZ},meshCount:meshes.length,partCount:parts.length,sourceName:data.fileName});
  }catch(error){self.postMessage({success:false,error:error?.message||String(error)});}
};
