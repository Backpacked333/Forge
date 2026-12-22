import {createServer} from 'node:http';
import {createReadStream, existsSync, realpathSync, statSync} from 'node:fs';
import {extname, join, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {pipeline} from 'node:stream';

const root = fileURLToPath(new URL('../dist', import.meta.url));
const types = {
  '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8', '.wasm':'application/wasm',
  '.woff2':'font/woff2', '.mp3':'audio/mpeg', '.webp':'image/webp',
  '.stl':'model/stl', '.step':'model/step', '.txt':'text/plain; charset=utf-8',
  '.json':'application/json', '.glb':'model/gltf-binary', '.hdr':'application/octet-stream'
};
if (!existsSync(join(root,'index.html'))) {
  console.error('Build the site first with npm ci and npm run build.');
  process.exit(1);
}
const directory = realpathSync(root);
const port = Number(process.env.PORT ?? 5173);
if (!Number.isInteger(port) || port < 0 || port > 65535) throw Error('Invalid PORT');
const server = createServer((req,res) => {
  const fail = code => { res.writeHead(code); res.end() };
  if (!['HEAD','GET'].includes(req.method)) return fail(405);
  let name;
  try {
    const url = new URL(req.url,'http://localhost');
    const path = decodeURIComponent(url.pathname);
    if (path.includes('\\') || path.includes('\0') || path.split('/').some(part=>part.startsWith('.'))) return fail(400);
    name = join(directory,path);
    if(statSync(name).isDirectory()) {
      if (!path.endsWith('/')) {
        res.writeHead(302, { Location:'/'+url.pathname.replace(/^\/+/, '')+'/'+url.search });
        return res.end();
      }
      name=join(name,'index.html');
    }
    name=realpathSync(name);
    if(!name.startsWith(directory+sep))return fail(403);
    const file=statSync(name);
    if(!file.isFile())return fail(404);
    res.writeHead(200,{
      'Content-Type':types[extname(name).toLowerCase()] ?? 'application/octet-stream',
      'Content-Length':file.size,
      'X-Content-Type-Options':'nosniff',
      'Cache-Control':'no-store'
    });
  } catch {return fail(404)}
  if (req.method==='HEAD') return res.end();
  pipeline(createReadStream(name),res,err=>{if(err && !res.destroyed)res.destroy()});
});
server.on('error', err=>{
  console.error(err.code==='EADDRINUSE'?'Port in use. Set PORT to another number and run again.':err.message);
  process.exit(1);
});
server.listen(port,'127.0.0.1',()=>{
  const url='http://127.0.0.1:'+server.address().port+'/';
  console.log('3D world      '+url+'world/\nOne order     '+url+'#order\nExplore       '+url+'#explore\nPlanning      '+url+'planning/\nPress Ctrl+C to stop.');
});
