const R=require('../rules.js');
const legal=s=>R.moves(s).filter(m=>{const n=R.apply(s,m);return !R.attacked(n.b,R.king(n,s.turn),n.turn)});
const perft=(s,d)=>d?legal(s).reduce((a,m)=>a+perft(R.apply(s,m),d-1),0):1;
const fen=f=>{const[a,t,c,e]=f.split(' ');const b=Array(64).fill(0);a.split('/').forEach((row,i)=>{let x=0;for(const ch of row){if(+ch)x+=+ch;else{const v='pnbrqk'.indexOf(ch.toLowerCase())+1;b[(7-i)*8+x++]=ch<'a'?v:-v}}});let k=0;for(const ch of c)k|={K:1,Q:2,k:4,q:8}[ch]||0;return{b,turn:t=='w'?1:-1,castle:k,ep:e=='-'?-1:'abcdefgh'.indexOf(e[0])+(+e[1]-1)*8}};
const T=[['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',4,197281],['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -',3,97862],['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -',4,43238],['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq -',3,9467]];
for(const[f,d,n]of T){const g=perft(fen(f),d);console.log(g===n?'ok':'BAD',g,n)}
(async()=>{for(const l of[0,1,2]){let s=R.start(),mx=0;for(let i=0;i<40;i++){const t=performance.now();const m=await R.think(s,l,()=>0);mx=Math.max(mx,performance.now()-t);if(!m||R.king(s,1)<0||R.king(s,-1)<0)break;s=R.apply(s,m,Math.random()<.55)}console.log('level',l,'max ms',mx|0)}})();
