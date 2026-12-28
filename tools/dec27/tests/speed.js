// how far the picture moves (in % of the screen height) per screen of scrolling, for each camera move and each hold
const fs=require('fs');let s=fs.readFileSync('/home/claude/metorom/assets/film-lines.js','utf8');const cut=(a,b)=>{const i=s.indexOf(a);return s.slice(i,s.indexOf(b,i))};
const src=`const LINE=0,MK=1;`+
cut("  const END =","  // ---------- DOM").replace(/root\._parts = PARTS;/,'')+cut("  function timeAt(s)","  // ---------- the drawing").replace(/scrollPos/g,'x')+cut("  const FLOOR =","  // which parts each chapter is about")+cut("  const SCENE =","\n")+cut("  const EXPLODE =","\n")+cut("  const SZ =","  // ")+`;return {PARTS,TOTAL,timeAt,shotAt,KEYS,SCENE,EXPLODE,S1:typeof S1!=='undefined'?S1:null}`;
let F;try{F=new Function(src)()}catch(e){console.log(e.message);console.log(cut("  const SZ =","  // ").slice(0,600));process.exit()}
const ar=+(process.argv[2]||1.6),{timeAt,shotAt,KEYS,SCENE,EXPLODE,S1,TOTAL}=F;
function pts(t){const c=shotAt(t,ar),e=c.eye,g=c.target,n=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)},x=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],d=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],f=n(e.map((v,i)=>v-g[i])),r=n(x([0,1,0],f)),u=x(f,r),k=1/Math.tan(.3),sc=SCENE(t),a=S1.a*sc,o=[];
 for(const X of[-4.8,0,5.5])for(const y of[-6,0,6,12])for(const z of[-12,0,12]){const w=[Math.cos(a)*X+Math.sin(a)*z+S1.x*sc,y+(y===12?EXPLODE(t)*4.5:0),-Math.sin(a)*X+Math.cos(a)*z+S1.z*sc],p=w.map((v,i)=>v-e[i]),D=-d(p,f);if(D<1){o.push(null);continue}o.push([d(p,r)*k/D/2+c.shift[0]*ar/2,d(p,u)*k/D/2+c.shift[1]/2])}return o}
const on=(q)=>q&&Math.abs(q[1])<.6&&Math.abs(q[0])<.6*ar;
function flow(t0,t1){const a=pts(t0),b=pts(t1);let m=0,n=0;a.forEach((p,i)=>{if(on(p)||on(b[i]))if(p&&b[i]){m+=Math.hypot(p[0]-b[i][0],p[1]-b[i][1]);n++}});return n?m/n:0}
const inv=t=>{let lo=0,hi=TOTAL;for(let i=0;i<50;i++){const m=(lo+hi)/2;timeAt(m)<t?lo=m:hi=m}return lo};
if(require.main===module){console.log('total screens',TOTAL.toFixed(2));for(let i=0;i<KEYS.length-1;i++){const[t0,A]=KEYS[i],[t1,B]=KEYS[i+1],s0=inv(t0),s1=inv(t1);let L=0;const N=60;for(let j=0;j<N;j++)L+=flow(t0+(t1-t0)*j/N,t0+(t1-t0)*(j+1)/N);console.log((A+' > '+B).padEnd(26),'screens',(s1-s0).toFixed(2),' motion',(L*100).toFixed(0).padStart(4)+'%',' per screen',(L*100/(s1-s0)).toFixed(0).padStart(4)+'%')}}
