import {readCAD} from './cad-reader.js';

// Only the bundled examples use a network request. Never send or retry
// user-selected data. A cold edge or failed worker gets one fresh attempt.
export async function readExample(name,progress=()=>{},current=()=>true){
  if(!/^(?:RX-5(?:-base)?\.step|BM-110\.step|LP-240\.stl|AX-76\.stl|SB-112\.stl)$/.test(name))throw Error('Unknown example');
  for(let attempt=0;attempt<2;attempt++){
    if(!current())return null;
    try{
      const response=await fetch('assets/examples/'+name,{cache:attempt?'reload':'default'});
      if(!response.ok)throw Error('The example could not be loaded. Try again or use a local file.');
      const file=new File([await response.blob()],name);
      if(!current())return null;
      const data=await readCAD(file,progress);
      if(!current()){data.geometry.dispose();return null}
      return {file,data};
    }catch(e){
      if(attempt)throw e;
      if(!current())return null;
      await new Promise(resolve=>setTimeout(resolve,450));
    }
  }
}
