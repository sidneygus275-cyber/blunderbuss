// stand-in for the platform's room: BroadcastChannel with lag, jitter and coalescing
{const mem={};try{Object.assign(mem,JSON.parse(sessionStorage.getItem('fake')||'{}'))}catch{}
const keep=()=>sessionStorage.setItem('fake',JSON.stringify(mem));
Object.defineProperty(window,'localStorage',{value:{getItem:k=>k in mem?mem[k]:null,setItem:(k,v)=>{mem[k]=String(v);keep()},removeItem:k=>{delete mem[k];keep()}}});
const me='p'+Math.random().toString(36).slice(2,10),LAG=70,JIT=40;window.netStats={max:0,sent:0};
const mk=name=>{const ch=new BroadcastChannel('room-'+name),others=new Map(),subs=new Set();let mine={},dirty=false,dead=false,last=0;
 const peer=(id,p)=>({peer:id,by:null,isMe:id===me,sameTab:id===me,kind:'viewer',guest:false,presence:p,updatedAt:Date.now()});let snap=[peer(me,mine)];
 const fire=()=>{snap=[peer(me,mine),...[...others].map(([k,v])=>peer(k,v.p))];subs.forEach(f=>f({peers:snap,joined:[],left:[],updated:[]}))};
 const send=(bye)=>{const j=JSON.stringify(mine);netStats.max=Math.max(netStats.max,j.length);netStats.sent++;if(j.length>4096)throw new Error('presence too big '+j.length);const at=Math.max(last,performance.now()+LAG+Math.random()*JIT);last=at;const m={id:me,j,bye};if(bye)ch.postMessage(m);else setTimeout(()=>dead||ch.postMessage(m),at-performance.now())};
 ch.onmessage=e=>{const m=e.data;if(m.bye){if(others.delete(m.id))fire();return}const isNew=!others.has(m.id);others.set(m.id,{p:Object.freeze(JSON.parse(m.j)),t:performance.now()});fire();if(isNew)send()};
 const iv=setInterval(()=>{if(dirty){dirty=false;send()}},33);addEventListener('pagehide',()=>{send(true)});
 return{name,presence:async p=>{mine={...mine,...p};for(const k in mine)if(mine[k]===null)delete mine[k];dirty=true;snap=[peer(me,mine),...snap.slice(1)]},peers:()=>snap,onPeers:f=>{subs.add(f);setTimeout(()=>f({peers:snap,joined:snap,left:[],updated:[]}));return()=>subs.delete(f)},connected:()=>true,leave:async()=>{dead=true;clearInterval(iv);ch.postMessage({id:me,bye:true});ch.close();subs.clear()}}};
const lobby=mk('lobby');window.claude={use:async n=>n==='room'?{...lobby,join:async n=>mk(n)}:null}}
