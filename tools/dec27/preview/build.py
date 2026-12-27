import os,re,shutil,base64,json,subprocess
S='/home/claude/metorom'; O='/tmp/pv/metorom-preview'; shutil.rmtree(O,ignore_errors=True); os.makedirs(O)
subprocess.run(f'git -C {S} archive HEAD | tar x -C {O}',shell=True,check=True)
for d in('textedit','products/textedit','product/textedit','contact/textedit','assets/textedit'): shutil.rmtree(f'{O}/{d}')
for f in('CNAME','.nojekyll'): os.remove(f'{O}/{f}')
# data files become scripts, because a page opened from a folder may not fetch files
for f in('assets/model/gs1.bin','assets/model/gs1-real.bin','assets/home/dots.bin'):
    open(f'{O}/{f}.js','w').write(f'(window.__D=window.__D||{{}})["/{f}"]="{base64.b64encode(open(f"{O}/{f}","rb").read()).decode()}";'); os.remove(f'{O}/{f}')
J={f'/content/{f}':open(f'{O}/content/{f}').read() for f in os.listdir(f'{O}/content')}; shutil.rmtree(f'{O}/content')
SHIM='''/* Only in this offline preview: lets the site run straight from a folder. Forms are answered here, nothing is sent. */
(()=>{const J=%s,real=window.fetch?window.fetch.bind(window):null;
const script=(p)=>new Promise((ok,no)=>{const s=document.createElement("script");s.src=window.__B+p.slice(1)+".js";s.onload=ok;s.onerror=no;document.head.appendChild(s)});
window.fetch=async(u,o)=>{const p=String(u.url||u).split("?")[0];
if(p.includes("api.web3forms.com")){await new Promise(r=>setTimeout(r,700));return new Response('{"success":true}',{status:200,headers:{"Content-Type":"application/json"}})}
if(J[p])return new Response(J[p],{status:200,headers:{"Content-Type":"application/json"}});
if(p.endsWith(".bin")){await script(p);const b=atob(window.__D[p]);delete window.__D[p];const a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return new Response(a,{status:200})}
if(p.startsWith("/"))return new Response("",{status:404});return real(u,o)};
const fix=()=>{for(const a of document.querySelectorAll('a[href^="/"]')){const[h,x]=a.getAttribute("href").split("#");a.setAttribute("href",window.__B+h.slice(1)+"index.html"+(x?"#"+x:""))}};
new MutationObserver(fix).observe(document.documentElement,{childList:true,subtree:true});addEventListener("DOMContentLoaded",fix)})();
'''%json.dumps(J,ensure_ascii=False)
open(f'{O}/assets/offline.js','w').write(SHIM)
for r,_,fs in os.walk(O):
    for n in fs:
        p=f'{r}/{n}'; rel=os.path.relpath(p,O)
        if n.endswith('.css'):
            s=open(p).read(); up='../'*rel.count('/'); s=re.sub(r'url\((["\']?)/(?!/)',lambda m:f'url({m[1]}{up}',s); open(p,'w').write(s)
        elif n.endswith('.js') and not n.endswith('.bin.js') and n!='offline.js':
            s=open(p).read()
            s=s.replace('src="/images/','src="${window.__B}images/').replace('`/assets/lineup/','`${window.__B}assets/lineup/').replace('location.pathname','window.__P'); open(p,'w').write(s)
        elif n.endswith('.html'):
            s=open(p).read(); d=rel.count('/'); b='../'*d; site='/'+os.path.dirname(rel)+('/' if d else '')
            s=re.sub(r'\s*<meta http-equiv="Content-Security-Policy"[^>]*>','',s,count=1); s=re.sub(r'<link rel="preload"[^>]*>','',s); s=re.sub(r'<link rel="canonical"[^>]*>','',s)
            s=s.replace('<script src="/assets/textedit/preview.js?v=4"></script>','')
            i=s.index('<meta name="referrer"'); s=s[:i]+f'<script>window.__B="{b}";window.__P="{site}"</script><script src="{b}assets/offline.js"></script>\n'+s[i:]
            s=re.sub(r'((?:src|href)=")/((?:assets|images)/[^"?]*)(\?v=\d+)?"',lambda m:f'{m[1]}{b}{m[2]}"',s)
            s=re.sub(r'(srcset=")([^"]*)"',lambda m:m[1]+re.sub(r'(^|, )/',lambda q:q[1]+b,m[2])+'"',s); s=s.replace(' crossorigin src=',' src='); open(p,'w').write(s)
print(subprocess.run(f'grep -rnoE "[\\"\'(`]/(assets|images|content)/[^\\"\'`)]{{0,40}}" {O} --include=*.js --include=*.html --include=*.css | grep -v "bin.js\\|offline.js\\|/\\*" | cut -c1-170 | sort -u | head -20',shell=True,capture_output=True,text=True).stdout)
