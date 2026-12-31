'use strict';
{
const $=(q,e=document)=>e.querySelector(q),$$=(q,e=document)=>[...e.querySelectorAll(q)];
const still=matchMedia('(prefers-reduced-motion:reduce)').matches; // Windows is set to show fewer animations
const {sin,cos,PI,floor,max,min,abs,hypot,exp}=Math;
const now=()=>performance.now();

// ---- Colors and effects, with the same math as Glowpane ----
const wrap=(v,m)=>((v%m)+m)%m,clamp=v=>max(0,min(1,v)),smooth=v=>v*v*(3-2*v);
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const dim=(c,k)=>c.map(v=>v*k),mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
const css=(c,a=1)=>`rgb(${c.map(v=>v|0).join(' ')}/${a})`;
const hsv=(h,s,v)=>[5,3,1].map(o=>{const k=(o+wrap(h,360)/60)%6;return 255*(v-v*s*clamp(min(k,4-k)))});
const toHsv=([r,g,b])=>{const m=max(r,g,b),d=m-min(r,g,b);let h=0;if(d)h=m===r?(g-b)/d:m===g?(b-r)/d+2:(r-g)/d+4;return[h*60,m?d/m:0,m/255]};
const blend=(list,at)=>{const s=wrap(at,1)*list.length,i=floor(s);return mix(list[i%list.length],list[(i+1)%list.length],smooth(s-i))};
const effects={
 Solid:c=>c,
 Breathing:(c,x,y,t)=>dim(c,.05+.95*(.5-.5*cos(t*PI/2))**1.4),
 Cycle:(c,x,y,t)=>hsv(t*36,1,1),
 Rainbow:(c,x,y,t)=>hsv((x*.9-t*.2)*360,1,1),
 Aurora:(c,x,y,t,drift=30)=>{const[h,s,v]=toHsv(c),d=sin(x*3+t*.7)+sin(y*2.2+x*1.5-t*.5);return hsv(h+d*drift,s,v*(.6+.4*sin(x*5-t*.9+y*2)))},
 Twinkle:(c,x,y,t)=>{const s=abs(sin(x*127.1+y*311.7)*43758.5453)%1;return dim(c,.07+.93*max(0,sin((t/(2.5+s*2)+s)*PI*2))**8)},
 Comet:(c,x,y,t)=>{const b=t*.45%1.6-x;return dim(c,.03+.97*(b>=0&&b<.55?(1-b/.55)**2:0))},
 Fire:(c,x,y,t)=>{const n=.5+.25*sin(x*9+t*3.1)+.25*sin(x*17-t*4.3+y*5),h=clamp(.2+.7*y+(n-.5)*.9);return[h*1.7,(h-.35)*.95,(h-.92)*1.2].map(v=>255*clamp(v))}
};
const scenes=Object.fromEntries(Object.entries({
 Sunset:['Aurora',.35,'#FF4A00','#FF9A00','#FF1F6B','#8A1FE0'],
 Ocean:['Aurora',.4,'#0050FF','#00B4FF','#00FFC8','#0084FF'],
 Neon:['Aurora',.6,'#FF00A8','#7A00FF','#00D9FF'],
 Forest:['Aurora',.3,'#00C853','#9BE800','#00A86B','#2E9E00'],
 Galaxy:['Twinkle',.5,'#6A3DFF','#C04DFF','#3D7BFF','#FF5AC8']
}).map(([name,[fx,speed,...c]])=>[name,{scene:name,fx,speed,bright:1,color:hex(c[0]),palette:c.map(hex),css:c.join()}]));
const rate=speed=>.25*16**speed;
const shade=(look,x,y,t)=>{
 const c=look.palette?blend(look.palette,x*.7+y*.25-(look.fx==='Solid'?0:t*.05)):look.color;
 return dim(effects[look.fx](c,x,y,t,look.palette?6:30),look.bright);
};

// ---- What your mouse and keyboard are doing. It only lives here, and nothing is saved or sent. ----
const one=n=>Array(n).fill(1); // key widths, row by row. Negative ones are gaps.
const rows=[[1,-1,...one(4),-.5,...one(4),-.5,...one(4),-.3,1,1,1],[...one(13),2,-.3,1,1,1],[1.5,...one(12),1.5,-.3,1,1,1],[1.75,...one(11),2.25],[2.25,...one(10),2.75,-1.3,1],[1.25,1.25,1.25,6.25,1.25,1.25,1.25,1.25,-.3,1,1,1]];
const codes=('Escape F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 PrintScreen ScrollLock Pause '
 +'Backquote Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal Backspace Insert Home PageUp '
 +'Tab KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight Backslash Delete End PageDown '
 +'CapsLock KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote Enter '
 +'ShiftLeft KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash ShiftRight ArrowUp '
 +'ControlLeft MetaLeft AltLeft Space AltRight Fn ContextMenu ControlRight ArrowLeft ArrowDown ArrowRight').split(' ');
const names={Escape:'Esc',PrintScreen:'Prt',ScrollLock:'Scr',Pause:'Pse',Backquote:'`',Minus:'-',Equal:'=',Backspace:'Back',Insert:'Ins',PageUp:'PgUp',BracketLeft:'[',BracketRight:']',Backslash:'\\',Delete:'Del',PageDown:'PgDn',CapsLock:'Caps',Semicolon:';',Quote:"'",ShiftLeft:'Shift',ShiftRight:'Shift',Comma:',',Period:'.',Slash:'/',ArrowUp:'↑',ControlLeft:'Ctrl',MetaLeft:'Win',AltLeft:'Alt',Space:'',AltRight:'Alt',ContextMenu:'Menu',ControlRight:'Ctrl',ArrowLeft:'←',ArrowDown:'↓',ArrowRight:'→'};
const keys=rows.flatMap((r,y)=>{let x=0;return r.flatMap(w=>{const k={x,y:y+(y?.25:0),w,level:0,heat:0,down:false};x+=abs(w);return w>0?[k]:[]})});
keys.forEach((k,i)=>{k.code=codes[i];k.label=names[k.code]??k.code.replace(/^(Key|Digit)/,'')});
let waves=[]; // rings of light that spread over the keys
const wave=(x,y)=>{waves.push({x,y,t:now()});if(waves.length>8)waves.shift()};
const mouse={held:[0,0,0],level:[0,0,0],x:0,y:0,sx:0,sy:0,roll:0,goal:0};
const press=k=>{k.down=true;k.level=1;wave(k.x+k.w/2,k.y+.5)};
const letGo=()=>{for(const k of keys)if(k.clicked)k.down=k.clicked=false;mouse.held.fill(0)};
const letAllGo=()=>{for(const k of keys)k.down=false;letGo()};
const keyAt=(board,e)=>{const x=e.offsetX/board.clientWidth*18.9-.3,y=(e.offsetY-(board.clientHeight-board.clientWidth*board.part/18.9*6.9)/2)/(board.clientWidth*board.part)*18.9-.3,X=(e.offsetX/board.clientWidth-(1-board.part)/2)/board.part*18.9-.3;return keys.find(k=>X>=k.x&&X<k.x+k.w&&y>=k.y&&y<k.y+1)};
const step=dt=>{
 for(const k of keys){if(!k.down)k.level=max(0,k.level-dt*3.4);k.heat=max(0,k.heat-dt*1.7)}
 for(let i=0;i<3;i++)if(!mouse.held[i])mouse.level[i]=max(0,mouse.level[i]-dt*4);
 const back=exp(-dt*1.8),near=min(1,dt*13);
 mouse.x*=back;mouse.y*=back;mouse.sx+=(mouse.x-mouse.sx)*near;mouse.sy+=(mouse.y-mouse.sy)*near;mouse.roll+=(mouse.goal-mouse.roll)*near;
 const t=now();waves=waves.filter(w=>t-w.t<1100);
};
const isBusy=()=>waves.length||abs(mouse.sx)+abs(mouse.sy)>.01||abs(mouse.goal-mouse.roll)>.02||mouse.level.some(Boolean)||keys.some(k=>k.level||k.heat);

// ---- Drawing ----
const fit=c=>{const d=min(2,devicePixelRatio||1),w=c.clientWidth*d|0,h=c.clientHeight*d|0;if(c.width!==w||c.height!==h){c.width=w;c.height=h}const g=c.getContext('2d');g.clearRect(0,0,w,h);return g};
const box=(g,x,y,w,h,r,fill)=>{g.fillStyle=fill;g.beginPath();g.roundRect(x,y,max(0,w),max(0,h),max(0,r));g.fill()};
const drawBoard=(g,X0,Y0,W,color)=>{
 const u=W/18.9,pad=u*.3,t=now();
 box(g,X0,Y0,W,u*6.9,u*.35,'#141118');
 g.textAlign='center';g.textBaseline='middle';
 for(const k of keys){
  const c=color((k.x+k.w/2)/18.3,k.y/6.25);
  let lit=max(k.level,k.heat*.75);
  for(const v of waves){const age=(t-v.t)/1000,off=hypot(k.x+k.w/2-v.x,(k.y+.5-v.y)*1.2)-age*19;lit=max(lit,exp(-off*off/2.2)*(1-age/1.1))}
  const glow=mix(c,mix(c,[255,255,255],.62),lit*.95),X=X0+pad+k.x*u,Y=Y0+pad+k.y*u+k.level*u*.09,w=k.w*u-u*.1,h=u*.9;
  box(g,X,Y,w,h,u*.17,css(glow));
  box(g,X+u*.09,Y+u*(.06+k.level*.05),w-u*.18,h-u*.2,u*.12,css(glow.map(v=>v*(.26+lit*.5)+15)));
  if(k.label&&u>14){g.font=`600 ${u*(k.label.length>1?.27:.38)}px "Segoe UI",system-ui,sans-serif`;g.fillStyle=lit>.5?'#fff':css(mix(c,[255,255,255],.5));g.fillText(k.label,X+w/2,Y+h*.46)}
 }
};
const egg=new Path2D('M30 0C52 0 60 16 60 40V66C60 88 48 100 30 100S0 88 0 66V40C0 16 8 0 30 0Z');
const drawMouse=(g,cx,cy,tall,color)=>{
 const s=tall/100;
 g.save();g.translate(cx,cy);g.rotate(mouse.sx*.16);g.scale(s,s);
 g.save();g.scale(1.13,1.03);g.translate(-30,-48);g.shadowColor=css(color);g.shadowBlur=26*s;g.fillStyle=css(color);g.fill(egg);g.restore();
 g.translate(-30,-50);
 const body=g.createLinearGradient(0,0,0,100);body.addColorStop(0,'#2d2932');body.addColorStop(1,'#131116');
 g.fillStyle=body;g.fill(egg);g.save();g.clip(egg);
 [[0,0],[2,30]].forEach(([i,x])=>{if(mouse.level[i]){const p=g.createLinearGradient(0,0,0,42);p.addColorStop(0,css(mix(color,[255,255,255],.35),.95*mouse.level[i]));p.addColorStop(1,css(color,.5*mouse.level[i]));g.fillStyle=p;g.fillRect(x,0,30,42)}});
 g.strokeStyle='#08070a';g.lineWidth=1.4;g.beginPath();g.moveTo(30,0);g.lineTo(30,42);g.moveTo(0,42);g.lineTo(60,42);g.stroke();g.restore();
 box(g,23.5,9.5,13,25,6.5,'#0a090c');
 box(g,26,12,8,20,4,css(mix(color,[255,255,255],mouse.level[1]*.8)));
 g.save();g.beginPath();g.roundRect(26,12,8,20,4);g.clip();g.beginPath();
 for(let i=-1;i<7;i++){const y=12+i*3.6+wrap(mouse.roll*3.6,3.6);g.moveTo(26,y);g.lineTo(34,y)}
 g.lineWidth=1.3;g.stroke();g.restore();g.restore();
};
const blade=new Path2D('M-.1,-.2 C-.16,-.45 -.1,-.7 .06,-.88 C.2,-.88 .34,-.84 .45,-.76 C.28,-.6 .2,-.42 .16,-.18 Z');
const drawFan=(g,cx,cy,r,color,turn)=>{
 box(g,cx-r*1.1,cy-r*1.1,r*2.2,r*2.2,r*.26,'#211e25');
 g.fillStyle='#0a090c';g.beginPath();g.arc(cx,cy,r,0,7);g.fill();
 g.fillStyle=css(mix([44,40,48],color(.5,.5),.24));
 for(let i=0;i<9;i++){g.save();g.translate(cx,cy);g.rotate(turn+i*PI/4.5);g.scale(r,r);g.fill(blade);g.restore()}
 g.fillStyle='#1b181f';g.beginPath();g.arc(cx,cy,r*.27,0,7);g.fill();
 g.lineWidth=max(2.5,r*.11);
 for(let i=0;i<30;i++){g.strokeStyle=css(color((i+.5)/30,.5));g.beginPath();g.arc(cx,cy,r*.94,i/30*2*PI-PI/2,(i+1.15)/30*2*PI-PI/2);g.stroke()}
};
const drawMemory=(g,W,H,color)=>{
 const w=W*.8,h=min(H*.42,w*.3),x=(W-w)/2,y=(H-h)/2;
 g.fillStyle='#c99c4d';for(let i=0;i<30;i++)if(i!==16)g.fillRect(x+w*(.04+i*.0308),y+h-2,w*.02,h*.14);
 const body=g.createLinearGradient(0,y,0,y+h);body.addColorStop(0,'#332f38');body.addColorStop(1,'#17141a');
 g.fillStyle=body;g.beginPath();[[0,.16],[1,.16],[1,.78],[.97,1],[.03,1],[0,.78]].forEach(([a,b],i)=>g[i?'lineTo':'moveTo'](x+w*a,y+h*b));g.fill();
 box(g,x+w*.06,y+h*.48,w*.3,h*.2,2,'#0a090c');
 g.strokeStyle='#ffffff38';g.lineWidth=1;g.beginPath();for(let i=0;i<3;i++){const a=x+w*(.66+i*.07);g.moveTo(a+w*.05,y+h*.36);g.lineTo(a,y+h*.84)}g.stroke();
 const bar=g.createLinearGradient(x,0,x+w,0);for(let i=0;i<6;i++)bar.addColorStop(i/5,css(color((i+.5)/6,.5)));
 g.save();g.shadowColor=css(color(.4,.5));g.shadowBlur=h*.4;box(g,x+3,y-h*.12,w-6,h*.32,h*.14,bar);g.restore();
};
// A tiny picture that the browser stretches, so its colors melt together
const smear=(c,color)=>{
 if(c.width!==18){c.width=18;c.height=8}
 const g=c.getContext('2d'),p=c.pixels??=g.createImageData(18,8);
 for(let y=0,i=0;y<8;y++)for(let x=0;x<18;x++,i+=4){const v=color(x/17,y/7);p.data[i]=v[0];p.data[i+1]=v[1];p.data[i+2]=v[2];p.data[i+3]=255}
 g.putImageData(p,0,0);
};

// ---- The desk ----
const site=$('.site'),hero=$('.hero'),board=$('#keys'),rat=$('#mouse');
board.part=1;
let scene=scenes.Sunset,wanted='Sunset',spreading=null,heroClock=1.2;
const opened=now();
const pick=name=>{scene=scenes[name];site.dataset.scene=name;for(const b of $$('#scenes button'))b.setAttribute('aria-pressed',b.dataset.name===name)};
$('#scenes').innerHTML=Object.values(scenes).map((s,i)=>`<button type="button" data-name="${s.scene}" style="--i:${i}"><span style="background:linear-gradient(135deg,${s.css})"></span>${s.scene}</button>`).join('');
const change=b=>{
 if(b.dataset.name===wanted)return;
 wanted=b.dataset.name;
 if(still){pick(wanted);draw();return}
 const at=b.getBoundingClientRect(),area=hero.getBoundingClientRect(),root=document.documentElement.style;
 const x=at.x+at.width/2-area.x,y=at.y+at.height/2-area.y;
 root.setProperty('--x',x+'px');root.setProperty('--y',y+'px');
 root.setProperty('--far',hypot(max(x,area.width-x),max(y,area.height-y))+'px'); // the corner furthest away
 const go=()=>{
  pick(wanted);wave(9,-1);
  $('.screen>svg').animate([{transform:'scale(1.25) translateX(-9%)'},{transform:'none'}],{duration:1100,easing:'cubic-bezier(.16,.9,.24,1)'});
 };
 if(!document.startViewTransition)return go();
 const mine=spreading=document.startViewTransition(go);
 mine.ready.catch(()=>{}); // skipped, because you pressed the next one
 mine.finished.finally(()=>{if(spreading===mine)spreading=null});
};
$('#scenes').addEventListener('click',e=>{const b=e.target.closest('button');if(b)change(b)});
const bounce=e=>still||e.animate([{transform:'none'},{transform:'translateY(-38%) scale(1.08,.96)',offset:.35},{transform:'translateY(0) scale(1.12,.86)',offset:.65},{transform:'none'}],{duration:480,easing:'ease-out'});
$('.screen .apps').addEventListener('click',e=>{const b=e.target.closest('b');if(b)bounce(b)});
$('.pop').addEventListener('click',e=>{if(e.target.matches('i'))e.target.classList.toggle('on')});

// ---- Glowpane's window ----
const gp=$('#gp');
const quick=['#FF0000','#FF5A00','#FFC800','#00FF3C','#00E5FF','#0040FF','#9000FF','#FFFFFF'];
const words=['Red','Orange','Yellow','Green','Cyan','Blue','Purple','White'];
const swatches=e=>{e.innerHTML=quick.map((c,i)=>`<button type="button" data-color="${c}" aria-label="${words[i]}" style="background:${c}"></button>`).join('')};
const choice=(name,extra='')=>`<button type="button" class="pick" data-name="${name}" aria-pressed="false">${extra||'<canvas width="18" height="8"></canvas>'}<span>${name}</span></button>`;
$('.devs',gp).innerHTML=[['Keyboard','87 lights'],['Mouse','Solid color only'],['Fans','360 lights'],['Memory','6 lights'],['Memory','6 lights']].map(([n,l])=>`<button type="button" class="dev" aria-pressed="true"><canvas></canvas><span><b>${n}</b>${l}</span></button>`).join('');
$('.fxs',gp).innerHTML=Object.keys(effects).map(n=>choice(n)).join('');
$('.scs',gp).innerHTML=Object.keys(scenes).map(n=>choice(n)).join('');
swatches($('.sw',gp));
let look={...scenes.Sunset},turn=0;
const devices=$$('.dev',gp).map((button,i)=>({button,canvas:$('canvas',button),kind:['keyboard','mouse','fans','memory','memory'][i],look,old:look,since:-1e4,clock:1.2+i*.4,on:true}));
devices[0].canvas.part=.86;
const colorOf=d=>{
 const t=now()-d.since,flat=d.kind==='mouse';
 const plain=l=>dim(l.palette?l.palette[0]:l.color,l.bright);
 return(x,y)=>{
  const c=flat?plain(d.look):shade(d.look,x,y,d.clock);
  if(t>900||still)return c;
  // New colors sweep in from the left, with a bright edge
  const p=clamp((t/800-x*.6)/.32),edge=4*p*(1-p);
  return mix(mix(flat?plain(d.old):shade(d.old,x,y,d.clock),c,p),[255,255,255],edge*.45);
 };
};
const drawDevice=d=>{
 const g=fit(d.canvas),W=d.canvas.width,H=d.canvas.height,color=colorOf(d);
 const back=g.createLinearGradient(0,0,W,0);for(let i=0;i<5;i++)back.addColorStop(i/4,css(mix([19,16,20],color(i/4,.5),d.kind==='mouse'?.42:.3)));
 g.fillStyle=back;g.fillRect(0,0,W,H);
 if(d.kind==='keyboard'){const w=W*.86;drawBoard(g,(W-w)/2,(H-w/18.9*6.9)/2,w,color)}
 else if(d.kind==='mouse')drawMouse(g,W/2+mouse.sx*W*.17,H/2+mouse.sy*H*.09,H*.76,color(.5,.5));
 else if(d.kind==='fans'){const r=min(H*.33,W*.128);for(let i=-1;i<2;i++)drawFan(g,W/2+i*r*2.32,H/2,r,color,turn)}
 else drawMemory(g,W,H,color);
 // The frame has the colors of the lights, and a tick shows that it's picked
 const k=W/d.canvas.clientWidth,edge=x=>{const c=color(x,.5),m=max(60,...c);return css(mix(c.map(v=>v*255/m),[255,255,255],.3))};
 const frame=g.createLinearGradient(0,0,W,0);for(let i=0;i<5;i++)frame.addColorStop(i/4,d.on?edge(i/4):'#ffffff30');
 g.strokeStyle=frame;g.lineWidth=2*k;g.beginPath();g.roundRect(k,k,W-2*k,H-2*k,7*k);g.stroke();
 if(d.on){const x=W-13*k,y=13*k;g.fillStyle=edge(1);g.beginPath();g.arc(x,y,6*k,0,7);g.fill();g.strokeStyle='#17131a';g.lineWidth=1.6*k;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(x-2.6*k,y+.2*k);g.lineTo(x-.7*k,y+2.1*k);g.lineTo(x+2.7*k,y-1.8*k);g.stroke();g.lineCap='butt'}
};
const line=e=>e.style.setProperty('--v',(e.value-e.min)/(e.max-e.min)*100+'%');
const showLook=()=>{
 const own=['Cycle','Rainbow','Fire'].includes(look.fx),on=devices.filter(d=>d.on);
 for(const b of $$('.fxs .pick',gp))b.setAttribute('aria-pressed',on.length>0&&on.every(d=>d.look.fx===b.dataset.name));
 for(const b of $$('.scs .pick',gp))b.setAttribute('aria-pressed',on.length>0&&on.every(d=>d.look.scene===b.dataset.name));
 $('#gp-hint').textContent=own?`${look.fx} brings its own`:look.palette?'Using a mix':'';
 $('#gp-speed').value=look.speed;$('#gp-bright').value=look.bright;
 $$('#gp input:not(.hue)').forEach(line);
 if(still)draw();
};
const relight=(patch,sweep=true)=>{
 look={...look,...patch};
 for(const d of devices)if(d.on){if(sweep){d.old=d.look;d.since=now()}d.look={...d.look,...patch}}
 showLook();
};
gp.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.matches('.dev')){const d=devices.find(d=>d.button===b);d.on=!d.on;b.setAttribute('aria-pressed',d.on);showLook()}
 else if(b.closest('.fxs'))relight({fx:b.dataset.name,scene:''});
 else if(b.closest('.scs'))relight(scenes[b.dataset.name]);
 else if(b.dataset.color){const color=hex(b.dataset.color);$('#gp-hue').value=toHsv(color)[0];relight({color,palette:null,scene:''})}
});
$('#gp-speed').addEventListener('input',e=>relight({speed:+e.target.value,scene:''},false));
$('#gp-bright').addEventListener('input',e=>relight({bright:+e.target.value,scene:''},false));
$('#gp-hue').addEventListener('input',e=>relight({color:hsv(+e.target.value,1,1),palette:null,scene:''},false));

// ---- The 8 strips. Click one to send light through it and play it in the window above. ----
$('#fx').innerHTML=Object.keys(effects).map(n=>`<div>${n}<canvas data-fx="${n}"></canvas></div>`).join('');
const strips=$$('#fx canvas'),pink=hex('#FF2D6F');
let stripClock=1.2;
const drawStrip=c=>{
 const g=fit(c),n=max(12,c.clientWidth/13|0),s=c.width/n,age=(now()-(c.hit??-1e4))/1000;
 for(let i=0;i<n;i++){
  const x=(i+.5)/n;let lit=c.over==null?0:exp(-(((x-c.over)*n/2.2)**2))*.8;
  if(age<.9)lit=max(lit,exp(-(((abs(x-c.from)-age*1.5)*9)**2))*(1-age/.9));
  box(g,i*s+s*.1,c.height*(.1-lit*.1),s*.8,c.height*(.8+lit*.2),s*.25,css(mix(effects[c.dataset.fx](pink,x,.6,stripClock),[255,255,255],lit)));
 }
};
for(const c of strips){
 c.addEventListener('pointermove',e=>{c.over=e.offsetX/c.clientWidth});
 c.addEventListener('pointerleave',()=>{c.over=null});
 c.addEventListener('click',e=>{c.from=e.offsetX/c.clientWidth;c.hit=now();relight({fx:c.dataset.fx,scene:''})});
}

// ---- Glowbar's window ----
const gb=$('#gb'),pic=$('.pic',gb),tb=$('.tb',gb);
const looks={ // the same six as in the app
 Crystal:{style:'Clear',color:'#FFFFFF',tint:0,shape:'Full width',gap:6,corner:14},
 Frost:{style:'Blur',color:'#FFFFFF',tint:.14,shape:'Floating',gap:6,corner:14},
 Smoke:{style:'Blur',color:'#000000',tint:.55,shape:'Split',gap:6,corner:14},
 Ocean:{style:'Blur',color:'#0060FF',tint:.4,shape:'Split',gap:8,corner:20},
 Sunset:{style:'Blur',color:'#FF4A1F',tint:.4,shape:'Floating',gap:8,corner:20},
 Mint:{style:'Clear',color:'#1FD49A',tint:.35,shape:'Split',gap:4,corner:10}
};
let bar={...looks.Ocean,edge:'Bottom',icons:'Center',tab:'Glass',clock:'Big',date:true,secs:true,glow:true,pstyle:'Blur',pedge:'Glowbar',pglow:.5,pround:8};
const fill=(style,color,tint)=>style==='Normal'?'#1d1d21':css(hex(color),style==='Solid'?1:tint);
const frost=style=>style==='Blur'?'blur(9px) saturate(1.3)':'none';
const art={folder:['#ffc53a,#ff8a1f','M3 6a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z'],chat:['#5fe08a,#17a85a','M5 4h14a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-7l-5 4v-4H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Z'],music:['#ff6b7d,#e8264f','M9 5l11-2v13a3 3 0 1 1-2-3V7l-7 1.3V18a3 3 0 1 1-2-3Z'],play:['#c08bff,#7a3bf0','M5 3l16 9-16 9Z'],photo:['#4fe0b0,#0f8f86','M2 19l6-10 5 7 3-3 6 6ZM17 4a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z'],mail:['#7f9bff,#3f56e0','M3 6h18l-9 7ZM3 9l9 7 9-7v9H3Z']};
const icon=n=>`<b style="background:linear-gradient(140deg,${art[n][0]})"><svg viewBox="0 0 24 24"><path d="${art[n][1]}"/></svg></b>`;
$('.ic',tb).innerHTML=['folder','chat','music','play','photo'].map(icon).join('');
$('.co',tb).innerHTML='<div class="ti"><strong></strong><span></span></div>';
$('.start',gb).innerHTML='<u></u>'+['folder','chat','music','play','photo','mail','play','music','chat','folder','mail','photo'].map(n=>`<b style="background:linear-gradient(140deg,${art[n][0]})"></b>`).join('');
$('.qs',gb).innerHTML='<i class="on"></i><i class="on"></i><i></i><i></i><i></i><i></i><u></u>';
$('.looks',gb).innerHTML=Object.entries(looks).map(([n,l])=>{
 const s=`style="background:${css(hex(l.color),max(l.tint,.04))};${l.shape==='Full width'?'':'box-shadow:0 0 0 1px #ffffff45;'}${l.shape==='Split'?'':'flex:1;justify-content:space-between;padding-left:32%'}"`;
 return choice(n,`<span class="mb">${l.shape==='Split'?`<u ${s}></u><u class="e" ${s}></u>`:`<u ${s}></u>`}</span>`)}).join('');
swatches($('.sw',gb));
for(const s of $$('.seg',gb)){s.setAttribute('role','group');s.innerHTML='<i></i>'+s.dataset.list.split(',').map(n=>`<button type="button" data-value="${n}">${n}</button>`).join('')}
const tellTime=()=>{
 const d=new Date(),clock=$('.ti',tb);
 $('strong',clock).textContent=d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',...(bar.secs&&!/Left|Right/.test(bar.edge)?{second:'2-digit'}:{}),hour12:false});
 $('span',clock).textContent=bar.date?d.toLocaleDateString([],{weekday:'short',day:'numeric',month:'short'}):'';
 $('#clock').textContent=d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
};
const pills=()=>{for(const s of $$('.seg',gb)){const b=$('[aria-pressed=true]',s),i=$('i',s);if(b?.offsetWidth){i.style.width=b.offsetWidth+'px';i.style.translate=`${b.offsetLeft}px`}}};
const taste=b=>JSON.stringify({...b,tab:0});
let applied=taste(bar),working=false;
const showBar=()=>{
 const shape=bar.style==='Normal'?'Full width':bar.shape;
 Object.assign(tb.dataset,{edge:bar.edge,icons:bar.icons,shape});pic.dataset.edge=bar.edge;
 const set=(k,v)=>pic.style.setProperty(k,v);
 set('--gap',shape==='Full width'?0:bar.gap);set('--round',bar.corner);
 set('--fill',fill(bar.style,bar.color,bar.tint));set('--frost',frost(bar.style));
 set('--pfill',bar.pstyle==='Normal'?'#26262b':bar.pstyle==='Solid'?css(mix(hex(bar.color),[16,20,30],.45)):css(mix(hex(bar.color),[8,14,26],.5),.42));
 set('--pfrost',frost(bar.pstyle));set('--pr',bar.pround);set('--pg',/None|Line/.test(bar.pedge)?0:bar.pglow);
 set('--pedge',{None:'none',Line:'#ffffff59',Glowbar:'linear-gradient(135deg,#d4f542,#1fd49a 50%,#0b8fea)',Rainbow:'conic-gradient(from 200deg,#ff3b5c,#ffb52e,#4be36b,#22b8ff,#a24dff,#ff3b5c)'}[bar.pedge]);
 set('--pshade',bar.pedge==='Rainbow'?'#c06bff':'#1fd49a');
 pic.classList.toggle('pops',bar.tab==='Pop-ups');
 const clock=$('.ti',tb);clock.dataset.c=bar.clock;clock.classList.toggle('glow',bar.glow);
 for(const t of $$('.tab',gb))t.classList.toggle('on',t.dataset.tab===bar.tab);
 for(const s of $$('.seg',gb))for(const b of $$('button',s))b.setAttribute('aria-pressed',b.dataset.value===(s.dataset.key==='shape'?shape:bar[s.dataset.key]));
 for(const i of $$('input[data-key]',gb))if(i.type==='checkbox')i.checked=bar[i.dataset.key];else{i.value=bar[i.dataset.key];line(i)}
 for(const b of $$('.looks .pick',gb))b.setAttribute('aria-pressed',Object.entries(looks[b.dataset.name]).every(([k,v])=>bar[k]===v));
 const isNew=taste(bar)!==applied;
 $('.apply',gb).disabled=!isNew||working;
 $('.ft i',gb).style.background=isNew||working?'#ffb52e':'#1fd49a';
 $('.ft span',gb).textContent=working?'Changing your taskbar…':isNew?'Not applied yet':'Your look is on';
 tellTime();pills();
};
const off={Left:'translateX(-130%)',Right:'translateX(130%)',Top:'translateY(-130%)',Bottom:'translateY(130%)'};
let moving=0;
const setBar=patch=>{
 const before=bar;bar={...bar,...patch};
 if(patch.shape&&bar.style==='Normal')bar.style='Blur';
 if(still||before.edge===bar.edge){
  showBar();
  if(!still&&(before.shape!==bar.shape||before.style!==bar.style))tb.animate([{transform:'scale(.95,.8)'},{transform:'scale(1.015,1.06)',offset:.55},{transform:'none'}],{duration:420,easing:'ease-out'});
  return;
 }
 // The bar shoots off one side and swooshes in from the other
 const mine=++moving,next=bar;bar={...bar,edge:before.edge};showBar();bar=next;
 tb.animate([{transform:'none'},{transform:off[before.edge]}],{duration:170,easing:'cubic-bezier(.6,0,1,.6)'}).finished.catch(()=>{}).then(()=>{
  if(mine!==moving)return;
  showBar();tb.animate([{transform:off[bar.edge]},{transform:'none'}],{duration:480,easing:'cubic-bezier(.16,1.25,.4,1)'});
 });
};
gb.addEventListener('click',e=>{
 const icon=e.target.closest('.ic b');if(icon)return void bounce(icon);
 if(e.target.matches('.qs i'))return void e.target.classList.toggle('on');
 const b=e.target.closest('button');if(!b)return;
 if(b.matches('.apply')){
  working=true;showBar();
  setTimeout(()=>{working=false;applied=taste(bar);showBar();if(!still)sweep(pic,700)},still?0:550);
 }
 else if(b.dataset.value)setBar({[b.closest('.seg').dataset.key]:b.dataset.value});
 else if(b.dataset.name)setBar(looks[b.dataset.name]);
 else if(b.dataset.color)setBar({color:b.dataset.color,style:bar.style==='Normal'?'Blur':bar.style,tint:max(bar.tint,.4)});
});
gb.addEventListener('input',e=>{const i=e.target;if(i.dataset.key)setBar({[i.dataset.key]:i.type==='checkbox'?i.checked:+i.value})});
// ---- Glowcrop's screen. It behaves like the app, and nothing you draw is saved or sent. ----
const gc=$('#gc'),stage=$('.stage',gc),film=$('#gc-screen'),again=$('.again',gc),note=$('.note',gc);
const SW=960,SH=624,accent=['#FF6FCB','#9A4DFF','#3B5BFF'],font=(size,weight=400)=>`${weight} ${size}px "Segoe UI",system-ui,sans-serif`;
const wall=new Image();wall.onload=()=>{base=null;redraw()};wall.src='img/wall.svg';
const windows=[{x:48,y:56,w:520,h:404},{x:640,y:120,w:272,h:330}],whole={x:0,y:0,w:SW,h:SH};
const text=[[90,130,'Weekend in Lisbon',30,700,'#16131c'],[90,162,'Four people, two days, one very long list',16,400,'#5d5866'],
 ...[['What','Who','Price','Booked'],['Train to Lisbon','Everyone','€ 84','Yes'],['Apartment near the river','Sam','€ 210','Yes'],['Boat tour at sunset','Kim','€ 96','Not yet'],['Dinner on Saturday','Noor','€ 140','Not yet']].flatMap((r,i)=>r.map((w,j)=>[[90,312,408,482][j],200+i*35,w,16,i?400:650,i?'#16131c':'#5d5866'])),
 [90,386,'Apartment door code:',16,400,'#16131c'],[252,386,'4071',16,650,'#16131c'],[90,420,'Meet at platform 6 at 08:15.',16,400,'#16131c'],
 [664,186,'Did anyone book the boat?',15,400,'#f1ecf0'],[726,232,'Not yet, doing it tonight',15,400,'#fff'],[664,278,'Send me the list please',15,400,'#f1ecf0'],[816,324,'One second',15,400,'#fff']];
const boxOf=(a,b)=>({x:min(a[0],b[0]),y:min(a[1],b[1]),w:abs(a[0]-b[0]),h:abs(a[1]-b[1])}),inBox=(r,[x,y],more=0)=>x>=r.x-more&&y>=r.y-more&&x<=r.x+r.w+more&&y<=r.y+r.h+more;
const rainbow=(g,r)=>{const f=g.createLinearGradient(r.x,r.y,r.x+r.w,r.y+r.h);accent.forEach((c,i)=>f.addColorStop(i/2,c));return f};
const makeBase=k=>{ // the desktop that gets captured
 const c=document.createElement('canvas'),g=c.getContext('2d');c.width=SW*k;c.height=SH*k;c.k=k;g.scale(k,k);
 g.fillStyle='#020814';g.fillRect(0,0,SW,SH);
 if(wall.naturalWidth)g.drawImage(wall,-47,0,1054,SH);
 const [a,b]=windows;
 for(const [r,body,hat] of [[a,'#fbfafd','#e9e6ee'],[b,'#1b1822','#25212e']]){
  g.save();g.shadowColor='#000a';g.shadowBlur=34*k;g.shadowOffsetY=12*k;box(g,r.x,r.y,r.w,r.h,9,body);g.restore();
  g.save();g.beginPath();g.roundRect(r.x,r.y,r.w,r.h,9);g.clip();g.fillStyle=hat;g.fillRect(r.x,r.y,r.w,32);g.restore();
  g.strokeStyle=r===a?'#4b4654':'#cfc8d4';g.lineWidth=1.2;g.beginPath();
  const x=r.x+r.w-86,y=r.y+16;g.moveTo(x,y);g.lineTo(x+9,y);g.rect(x+30,y-4.5,9,9);g.moveTo(x+60,y-4.500);g.lineTo(x+69,y+4.5);g.moveTo(x+69,y-4.5);g.lineTo(x+60,y+4.5);g.stroke();
 }
 for(const [x,y,w,mine] of [[652,186,204],[714,232,188,1],[652,278,184],[804,324,98,1]])box(g,x,y-17,w,34,10,mine?'#5b35d6':'#322d3c');
 g.strokeStyle='#dcd8e2';g.lineWidth=1;g.beginPath();for(let i=0;i<4;i++){g.moveTo(90,217.5+i*35);g.lineTo(548,217.5+i*35)}g.stroke();
 g.textBaseline='middle';
 for(const t of text){g.font=font(t[3],t[4]);g.fillStyle=t[5];g.fillText(t[2],t[0],t[1]);t.w=g.measureText(t[2]).width}
 g.fillStyle='#0b0a10d9';g.fillRect(0,SH-40,SW,40);
 ['#4a94ff','#ffb52e','#1fd49a','#ff4d68','#a970ff'].forEach((c,i)=>box(g,SW/2-88+i*36,SH-32,24,24,6,c));
 return c;
};
let base=null,view=whole;
const tools={Pen:['P','M5 19l1-4L16 5l3 3L9 18Z'],Marker:['M','M8 4h8v7l-2 3v4l-4 2v-6l-2-3ZM8 9h8'],Line:['L','M6 18L18 6'],Arrow:['A','M6 18L18 6M10.5 6H18v7.5'],Box:['B','M5 6h14v12H5Z'],Circle:['O','M12 5a7 7 0 1 0 .01 0Z'],Text:['T','M6.5 8.200V6h11v2.200M12 6v12M10 18h4'],Numbers:['N','M12 4a8 8 0 1 0 .01 0ZM10.4 9.600L12.400 8.400V15.500'],Hide:['H','M5 5h4v4H5ZM15 5h4v4h-4ZM10 10h4v4h-4ZM5 15h4v4H5ZM15 15h4v4h-4Z']};
const isShape=t=>/Line|Arrow|Box|Circle|Hide/.test(t);
const mark=(tool,...p)=>({tool,color:'#FF2D55',thick:3.5,p});
const crop={mode:'Area',sel:{x:58,y:92,w:500,h:356},path:null,marks:[mark('Marker',[84,162],[374,162]),mark('Numbers',[72,235]),mark('Numbers',[72,270]),mark('Box',[80,289],[552,322]),mark('Arrow',[438,388],[392,331]),mark('Text',[402,403]),mark('Hide',[246,373],[298,400])],undone:[],tool:null,color:'#FF2D55',thick:3.5,drag:null,at:null};
crop.marks[1].word='1';crop.marks[2].word='2';crop.marks[5].word='Book this one!';
const drawMark=(g,m,from)=>{
 const t=m.thick,[a,b]=m.p,r=b&&boxOf(a,b);
 g.save();g.strokeStyle=g.fillStyle=m.color;g.lineWidth=t;g.lineCap=g.lineJoin='round';g.beginPath();
 if(m.tool==='Pen'||m.tool==='Marker'){
  if(m.tool==='Marker'){g.globalAlpha=.42;g.lineWidth=8+t*3}
  g.moveTo(...a);for(let i=1;i<m.p.length-1;i++){const p=m.p[i],q=m.p[i+1];g.quadraticCurveTo(p[0],p[1],(p[0]+q[0])/2,(p[1]+q[1])/2)}
  g.lineTo(...m.p.at(-1));g.stroke();
 }
 else if(m.tool==='Line'){g.moveTo(...a);g.lineTo(...b);g.stroke()}
 else if(m.tool==='Arrow'){
  const x=b[0]-a[0],y=b[1]-a[1],long=hypot(x,y);
  if(long>1){const u=x/long,v=y/long,head=min(9+t*3.2,long),half=head*.52,e=[b[0]-u*head*.8,b[1]-v*head*.8],q=[b[0]-u*head,b[1]-v*head];
   if(long>head){g.moveTo(...a);g.lineTo(...e);g.stroke();g.beginPath()}
   g.moveTo(...b);g.lineTo(q[0]-v*half,q[1]+u*half);g.lineTo(...e);g.lineTo(q[0]+v*half,q[1]-u*half);g.fill()}
 }
 else if(m.tool==='Box'){g.roundRect(r.x,r.y,r.w,r.h,2+t/2);g.stroke()}
 else if(m.tool==='Circle'){g.ellipse(r.x+r.w/2,r.y+r.h/2,r.w/2,r.h/2,0,0,7);g.stroke()}
 else if(m.tool==='Text'){g.font=font(9+t*2.6,600);g.textBaseline='middle';g.fillText(m.word,...a)}
 else if(m.tool==='Numbers'){
  const s=9+t*1.5,c=hex(m.color),top=c[0]*.3+c[1]*.59+c[2]*.11>165?'#000000e6':'#fff';
  g.fillStyle=top;g.arc(...a,s+1.5,0,7);g.fill();g.beginPath();g.fillStyle=m.color;g.arc(...a,s,0,7);g.fill();
  g.fillStyle=top;g.font=font(s*1.15,600);g.textAlign='center';g.textBaseline='middle';g.fillText(m.word,a[0],a[1]+.5);
 }
 else if(r.w>=1&&r.h>=1){ // Hide: big squares that stay in place while the box grows
  const s=9+t*1.2,x=floor(r.x/s),y=floor(r.y/s),n=Math.ceil((r.x+r.w)/s)-x,o=Math.ceil((r.y+r.h)/s)-y,k=from.k,c=document.createElement('canvas'),h=c.getContext('2d');c.width=n;c.height=o;
  // The average color of each square: many faint copies, each a little further
  h.imageSmoothingEnabled=true;for(let i=0;i<36;i++){h.globalAlpha=1/(i+1);h.drawImage(from,(x*s+(i%6-2.5)*s/6)*k,(y*s+((i/6|0)-2.500)*s/6)*k,n*s*k,o*s*k,0,0,n,o)}
  g.rect(r.x,r.y,r.w,r.h);g.clip();g.imageSmoothingEnabled=false;g.drawImage(c,x*s,y*s,n*s,o*s);
 }
 g.restore();
};
const trace=(g,p)=>{g.beginPath();p.forEach((q,i)=>g[i?'lineTo':'moveTo'](...q));g.closePath()};
const capture=(g,from)=>{ // what's inside the area, with everything you drew
 g.save();if(crop.path)trace(g,crop.path);else{g.beginPath();g.rect(crop.sel.x,crop.sel.y,crop.sel.w,crop.sel.h)}g.clip();
 g.drawImage(from,0,0,SW,SH);for(const m of crop.marks)drawMark(g,m,from);if(crop.drag?.mark)drawMark(g,crop.drag.mark,from);
 g.restore();
};
const windowAt=p=>windows.find(w=>inBox(w,p))||whole;
const drawCrop=()=>{
 const g=fit(film),k=film.width/view.w,u=view.w/film.clientWidth,phase=gc.dataset.phase,{sel,path,drag,at,mode}=crop;
 if(!film.width)return;
 if(base?.k!==k)base=makeBase(k);
 g.save();g.setTransform(k,0,0,k,-view.x*k,-view.y*k);g.drawImage(base,0,0,SW,SH);
 const shows=sel&&(phase==='edit'||drag?.kind==='new');
 if(phase!=='idle'){g.fillStyle=`rgb(0 0 0/${shows?.55:.4})`;g.fillRect(0,0,SW,SH)}
 const edge=(r,glow)=>{g.save();g.strokeStyle=rainbow(g,r);g.lineWidth=2*u;g.shadowColor='#9a4dff99';g.shadowBlur=glow*min(2,devicePixelRatio||1);if(path&&shows){trace(g,path);g.stroke()}else g.strokeRect(r.x-u,r.y-u,r.w+2*u,r.h+2*u);g.restore()};
 if(shows){
  capture(g,base);edge(sel,14);
  if(phase==='edit'&&!path&&!drag?.mark&&drag?.kind!=='new')for(const i of [0,.5,1])for(const j of [0,.5,1])if(i!==.5||j!==.5){
   const x=sel.x+sel.w*i,y=sel.y+sel.h*j;g.beginPath();g.fillStyle='#fff';g.arc(x,y,4.6*u,0,7);g.fill();g.beginPath();g.fillStyle=accent[i+j|0];g.arc(x,y,2.5*u,0,7);g.fill();
  }
  const size=`${sel.w*2|0} × ${sel.h*2|0}`;g.font=font(12.500*u,600);
  const w=g.measureText(size).width+20*u,h=23*u,out=sel.y-view.y>32*u,x=out?sel.x:sel.x+9*u,y=out?sel.y-31*u:sel.y+9*u;
  box(g,x,y,w,h,h/2,'#131014e6');g.fillStyle='#f4f0f3';g.textAlign='center';g.textBaseline='middle';g.fillText(size,x+w/2,y+h/2+.5*u);
 }
 else if(phase==='pick'){
  if(drag?.path){g.strokeStyle=rainbow(g,whole);g.lineWidth=2.5*u;g.lineJoin='round';g.beginPath();drag.path.forEach((p,i)=>g[i?'lineTo':'moveTo'](...p));g.stroke()}
  else if(at&&mode==='Window'){const r=windowAt(at);g.drawImage(base,r.x*base.k,r.y*base.k,r.w*base.k,r.h*base.k,r.x,r.y,r.w,r.h);edge(r,18)}
  else if(at&&mode==='Area'){const r=windowAt(at);g.strokeStyle='#ffffff73';g.lineWidth=1.5*u;g.strokeRect(r.x,r.y,r.w,r.h)}
 }
 // The magnifier shows the pixels around the mouse
 if(at&&!crop.touch&&(phase==='pick'&&/Area|Freehand/.test(mode)||drag?.kind==='side')){
  const s=92*u,n=15,d=s/n,far=20*u,x=at[0]+far+s>view.x+view.w?at[0]-far-s:at[0]+far,y=at[1]+far+s>view.y+view.h?at[1]-far-s:at[1]+far;
  g.save();g.shadowColor='#000c';g.shadowBlur=16;box(g,x,y,s,s,10*u,'#131014');g.restore();
  g.save();g.beginPath();g.roundRect(x,y,s,s,10*u);g.clip();g.imageSmoothingEnabled=false;
  g.drawImage(base,at[0]*base.k-n/2,at[1]*base.k-n/2,n,n,x,y,s,s);
  g.fillStyle='#9a4dff45';g.fillRect(x,y+d*7,s,d);g.fillRect(x+d*7,y,d,s);g.strokeStyle='#fff';g.lineWidth=1.5*u;g.strokeRect(x+d*7,y+d*7,d,d);g.restore();
  g.strokeStyle='#ffffff40';g.lineWidth=u;g.beginPath();g.roundRect(x,y,s,s,10*u);g.stroke();
 }
 g.restore();
};
let waits=false;
const redraw=()=>{if(!waits){waits=true;requestAnimationFrame(()=>{waits=false;drawCrop()})}};
const svg=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`,cell=(attr,name,d)=>`<button type="button" ${attr} aria-label="${name}" title="${name}">${svg(d)}</button>`;
const cross='M7 7l10 10M17 7L7 17';
$('.modes',gc).innerHTML=Object.entries({Area:'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4',Window:'M4 5h16v14H4ZM4 9h16',Screen:'M3 5h18v11H3ZM12 16v3M8 19.500h8',Freehand:'M5 14c-3-7 6-11 11-8s5 11-2 12-4-6 1-5'}).map(([n,d])=>`<button type="button" data-mode="${n}">${svg(d)}${n}</button>`).join('')+'<hr>'+cell('class="close"','Close (Esc)',cross);
$('.tools',gc).innerHTML=Object.entries(tools).map(([n,[k,d]])=>cell(`data-tool="${n}"`,`${n} (${k})`,d)).join('')+'<hr><button type="button" class="tint" aria-label="Color and thickness" title="Color and thickness"><i class="dot"></i></button><hr>'+cell('class="undo"','Undo (Ctrl + Z)','M8 5L4.500 8.500 8 12M5 8.500h8.500a5 5 0 0 1 0 10H9')+cell('class="redo"','Redo (Ctrl + Y)','M16 5l3.500 3.500L16 12M19 8.500h-8.500a5 5 0 0 0 0 10H15');
$('.ends',gc).innerHTML=cell('class="read"','Copy the text in it (Ctrl + T)','M4 7.500V4h3.500M16.500 4H20v3.500M20 16.500V20h-3.500M7.500 20H4v-3.500M8.500 8.500h7M12 8.500V16')+cell('class="save"','Save and copy (Ctrl + S)','M5 5h11l3 3v11H5ZM8 5v4h7V5M8 19v-6h8v6')+'<button type="button" class="copy">Copy</button><hr>'+cell('class="close"','Close (Esc)',cross);
swatches($('.colors .sw',gc));
const [toolBar,ends,colors]=['.tools','.ends','.colors'].map(q=>$(q,gc));
const place=()=>{ // the bars go next to the area, or in it if there's no room
 view=gc.clientWidth<520?{x:8,y:26,w:600,h:470}:whole;
 for(const e of [toolBar,ends,colors])e.style.translate='';
 if(!crop.sel||view!==whole)return;
 const W=stage.clientWidth,H=stage.clientHeight,s=W/view.w,l=crop.sel.x*s,t=crop.sel.y*s,r=l+crop.sel.w*s,b=t+crop.sel.h*s,G=8,R=6;
 const keep=(v,lo,hi)=>max(lo,min(v,hi)),[tw,th]=[toolBar.offsetWidth,toolBar.offsetHeight],[ew,eh]=[ends.offsetWidth,ends.offsetHeight];
 const ex=keep(r-ew,R,W-R-ew),ey=keep(b+G+eh<=H-R?b+G:b-t<130&&t-G-eh>=R?t-G-eh:b-G-eh,R,H-R-eh);
 let x=keep(r+G+tw<=W-R?r+G:l-G-tw>=R?l-G-tw:r-G-tw,R,W-R-tw),y=keep(b-th,R,H-R-th);
 if(x<ex+ew+4&&x+tw+4>ex&&y<ey+eh+4&&y+th+4>ey){if(ey-6-th>=R)y=ey-6-th;else x=ex-6-tw>=R?ex-6-tw:min(ex+ew+6,W-R-tw)}
 toolBar.style.translate=`${x}px ${y}px`;ends.style.translate=`${ex}px ${ey}px`;
 colors.style.translate=`${x-222>=R?x-222:x+tw+6}px ${keep(y+th*.7-40,R,H-R-colors.offsetHeight)}px`;
};
const showCrop=()=>{
 const pick=gc.dataset.phase==='pick';
 for(const b of $$('[data-mode]',gc))b.setAttribute('aria-pressed',b.dataset.mode===crop.mode);
 for(const b of $$('[data-tool]',gc))b.setAttribute('aria-pressed',b.dataset.tool===crop.tool);
 $('.undo',gc).disabled=!crop.marks.length;$('.redo',gc).disabled=!crop.undone.length;
 $('.dot',gc).style.background=crop.color;$('#gc-thick').value=crop.thick;line($('#gc-thick'));
 if(crop.drag&&!pick||crop.drag?.moved)gc.dataset.drag='';else delete gc.dataset.drag;
 place();redraw();
};
const phase=p=>{gc.dataset.phase=p;delete gc.dataset.colors};
const startOver=()=>{stopTyping();Object.assign(crop,{sel:null,path:null,marks:[],undone:[],tool:null,drag:null});note.classList.remove('on');phase('pick');showCrop()};
const choose=r=>{crop.sel={...r};crop.path=null;phase('edit')};
// Words you type on the picture
let typing=null;
const stopTyping=()=>{
 if(!typing)return;
 const {input,m}=typing;typing=null;m.word=input.value.trim();input.remove();
 if(m.word){crop.marks.push(m);crop.undone=[]}
 showCrop();
};
const startTyping=m=>{
 const s=film.clientWidth/view.w,size=9+m.thick*2.6,input=document.createElement('input'),x=(m.p[0][0]-view.x)*s;
 input.type='text';input.className='write';input.setAttribute('aria-label','Words on the picture');
 input.style.cssText=`left:${x-6}px;top:${(m.p[0][1]-view.y-size*.8)*s}px;height:${size*1.6*s}px;max-width:${film.clientWidth-x+2}px;color:${m.color};font-size:${size*s}px`;
 typing={input,m};stage.append(input);input.focus({preventScroll:true});
 input.size=6;input.addEventListener('input',()=>{input.size=max(6,input.value.length+1)});
 input.addEventListener('blur',stopTyping);
 input.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'||e.key==='Escape'){stopTyping();film.focus({preventScroll:true})}});
};
// The mouse on the picture
const spot=e=>{const r=film.getBoundingClientRect();return[view.x+(e.clientX-r.left)/r.width*view.w,view.y+(e.clientY-r.top)/r.height*view.h]};
const sideAt=p=>{
 const r=crop.sel;if(gc.dataset.phase!=='edit'||crop.path)return[0,0];
 const u=view.w/film.clientWidth,out=(crop.touch?16:8)*u,into=crop.tool?2*u:min(out,r.w/3,r.h/3);
 if(!inBox(r,p,out))return[0,0];
 const near=(v,lo,hi)=>v<lo+into?-1:v>hi-into?1:0;
 return[near(p[0],r.x,r.x+r.w),near(p[1],r.y,r.y+r.h)];
};
const hold=p=>[max(0,min(SW,p[0])),max(0,min(SH,p[1]))];
const down=p=>{
 stopTyping();delete gc.dataset.colors;crop.at=p;
 const phase=gc.dataset.phase;if(phase==='idle')return;
 if(phase==='pick'){crop.drag=crop.mode==='Area'?{kind:'new',from:p}:crop.mode==='Freehand'?{kind:'path',path:[p]}:{kind:'pick'};return showCrop()}
 const [sx,sy]=sideAt(p),r=crop.sel;
 if(sx||sy)crop.drag={kind:'side',x:sx?sx<0?r.x+r.w:r.x:null,y:sy?sy<0?r.y+r.h:r.y:null};
 else if(crop.tool){
  if(!inBox(r,p))return;
  const m={tool:crop.tool,color:crop.color,thick:crop.thick,p:isShape(crop.tool)?[p,p]:[p]};
  if(crop.tool==='Numbers')m.word=''+(crop.marks.filter(m=>m.tool==='Numbers').length+1);
  crop.drag={kind:'mark',mark:m};
 }
 else crop.drag=inBox(r,p)?{kind:'move',last:p}:{kind:'new',from:p};
 showCrop();
};
const straight=(tool,a,p)=>{
 const x=p[0]-a[0],y=p[1]-a[1],long=hypot(x,y),turn=Math.round(Math.atan2(y,x)/(PI/4))*PI/4,side=max(abs(x),abs(y));
 return /Box|Circle|Hide/.test(tool)?[a[0]+side*Math.sign(x),a[1]+side*Math.sign(y)]:[a[0]+cos(turn)*long,a[1]+sin(turn)*long];
};
const drag=(p,shift=false)=>{
 crop.at=p;const d=crop.drag,r=crop.sel,q=hold(p);if(!d)return redraw();
 if(d.kind==='new'){const n=boxOf(d.from,q);if(max(n.w,n.h)>=4){d.moved=true;const to=hold(shift?straight('Box',d.from,q):q);crop.sel=boxOf(d.from,to);crop.path=null}}
 else if(d.kind==='path'){d.moved=true;const l=d.path.at(-1);if(hypot(l[0]-q[0],l[1]-q[1])>=2)d.path.push(q)}
 else if(d.kind==='move'){
  const x=max(-r.x,min(p[0]-d.last[0],SW-r.x-r.w)),y=max(-r.y,min(p[1]-d.last[1],SH-r.y-r.h));
  d.last=[d.last[0]+x,d.last[1]+y];r.x+=x;r.y+=y;crop.path=crop.path?.map(q=>[q[0]+x,q[1]+y])||null;
 }
 else if(d.kind==='side')crop.sel=Object.assign(boxOf([d.x??r.x,d.y??r.y],[d.x==null?r.x+r.w:q[0],d.y==null?r.y+r.h:q[1]]));
 else if(d.mark){
  const m=d.mark;
  if(isShape(m.tool))m.p[1]=shift?straight(m.tool,m.p[0],p):p;
  else if(/Pen|Marker/.test(m.tool)){if(shift)m.p=[m.p[0],straight('Line',m.p[0],p)];else m.p.push(p)}
  else m.p[0]=p;
 }
 showCrop();
};
const up=p=>{
 const d=crop.drag;crop.drag=null;if(!d)return;
 if(d.kind==='new'&&!d.moved){if(gc.dataset.phase==='pick')choose(windowAt(p))}
 else if(d.kind==='new')phase('edit');
 else if(d.kind==='pick')choose(windowAt(p));
 else if(d.kind==='path'){
  const xs=d.path.map(q=>q[0]),ys=d.path.map(q=>q[1]),r=boxOf([min(...xs),min(...ys)],[max(...xs),max(...ys)]);
  if(d.path.length>2&&r.w>4&&r.h>4){choose(r);crop.path=d.path}
 }
 else if(d.mark){
  const m=d.mark;
  if(m.tool==='Text'){showCrop();return startTyping(m)}
  if(!isShape(m.tool)||hypot(m.p[0][0]-m.p[1][0],m.p[0][1]-m.p[1][1])>=3){crop.marks.push(m);crop.undone=[]}
 }
 showCrop();
};
const undo=()=>{const m=crop.marks.pop();if(m)crop.undone.push(m);showCrop()},redo=()=>{const m=crop.undone.pop();if(m)crop.marks.push(m);showCrop()};
// Copy, save and read. Your own click really copies it. The page showing itself off doesn't touch your clipboard.
const picture=k=>{
 const c=document.createElement('canvas'),r=crop.sel;c.width=max(1,r.w*k|0);c.height=max(1,r.h*k|0);
 const g=c.getContext('2d');g.setTransform(k,0,0,k,-r.x*k,-r.y*k);capture(g,k===base.k?base:makeBase(k));return c;
};
const say=(title,words)=>{$('b',note).textContent=title;$('span',note).textContent=words;note.classList.add('on');clearTimeout(note.timer);note.timer=setTimeout(()=>note.classList.remove('on'),6000)};
const finish=async(how,real)=>{
 stopTyping();if(gc.dataset.phase!=='edit')return;
 const r={...crop.sel},size=`${r.w*2|0} × ${r.h*2|0}`,big=real&&how!=='read'?picture(2):null,small=picture(base.k);
 const hidden=crop.marks.filter(m=>m.tool==='Hide').map(m=>boxOf(...m.p));
 const lines=new Map();for(const t of text)if(inBox(r,[t[0]+3,t[1]])&&inBox(r,[t[0]+t.w-3,t[1]])&&!hidden.some(h=>inBox(h,[t[0]+t.w/2,t[1]])))lines.set(t[1],[...lines.get(t[1])||[],t[2]]);
 const words=[...lines.values()].map(l=>l.join(' ')).join('\n');
 const thumb=$('canvas',note),g=thumb.getContext('2d'),W=thumb.width=148,H=thumb.height=96,s=max(W/small.width,H/small.height);g.drawImage(small,(W-small.width*s)/2,(H-small.height*s)/2,small.width*s,small.height*s);
 if(!still){
  const at=stage.getBoundingClientRect(),c=small,z=at.width/view.w,x=(r.x-view.x)*z,y=(r.y-view.y)*z,w=r.w*z;
  c.className='fly';c.style.width=w+'px';stage.append(c);
  c.animate([{transform:`translate(${x}px,${y}px)`,filter:'brightness(2.2)'},{transform:`translate(${x+w*.03}px,${y-14}px) scale(.94)`,filter:'brightness(1)',offset:.3},{transform:`translate(${at.width-90}px,${at.height-66}px) scale(${74/w})`,opacity:.4}],{duration:720,easing:'cubic-bezier(.5,0,.2,1)'}).finished.catch(()=>{}).then(()=>c.remove());
 }
 phase('idle');showCrop();
 const tell=(...a)=>setTimeout(()=>say(...a),still?0:520);
 if(how==='read'&&!words)return tell('No words found','Try a part with some text in it.');
 try{
  if(real&&how==='read')await navigator.clipboard.writeText(words);
  if(big){
   const file=new Promise((ok,no)=>big.toBlob(b=>b?ok(b):no(Error()),'image/png'));
   if(how==='save'){const a=document.createElement('a');a.href=URL.createObjectURL(await file);a.download='Screenshot.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000)}
   else await navigator.clipboard.write([new ClipboardItem({'image/png':file})]);
  }
  tell(...how==='read'?['Text copied',words.replace(/\n/g,' ')]:[how==='save'?'Saved':'Copied',how==='save'?'Look in your downloads.':real?`${size}. Paste it anywhere.`:size]);
 }catch{tell("Couldn't copy it","Your browser doesn't allow that here. The app can.")}
};
film.addEventListener('pointerdown',e=>{if(e.button)return;crop.touch=e.pointerType==='touch';gc.dataset.mouse='';e.preventDefault();film.focus({preventScroll:true});film.setPointerCapture(e.pointerId);down(spot(e))});
film.addEventListener('pointermove',e=>{
 const p=spot(e);if(e.pointerType==='touch'&&!crop.drag)return;drag(p,e.shiftKey);
 const [x,y]=sideAt(p),pick=gc.dataset.phase==='pick';
 if(!crop.drag)film.style.cursor=gc.dataset.phase==='idle'?'default':pick?crop.mode==='Window'?'pointer':'crosshair':x&&y?x===y?'nwse-resize':'nesw-resize':x?'ew-resize':y?'ns-resize':crop.tool?inBox(crop.sel,p)?crop.tool==='Text'?'text':'crosshair':'default':inBox(crop.sel,p)?'move':'crosshair';
});
film.addEventListener('pointerup',e=>up(spot(e)));film.addEventListener('pointercancel',()=>{crop.drag=null;showCrop()});
film.addEventListener('pointerleave',()=>{if(!crop.drag){crop.at=null;redraw()}});
gc.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const {mode,tool,color}=b.dataset;
 if(!b.matches('.copy,.save,.read'))stopTyping();
 if(mode){if(mode==='Screen')choose(whole);else crop.mode=mode;showCrop()} // there's one screen, so it's picked right away
 else if(tool){crop.tool=crop.tool===tool?null:tool;showCrop()}
 else if(color){crop.color=color;showCrop()}
 else if(b.matches('.tint')){gc.toggleAttribute('data-colors');place()}
 else if(b.matches('.undo'))undo();else if(b.matches('.redo'))redo();
 else if(b.matches('.close')){phase('idle');showCrop()}
 else if(b.matches('.again')){startOver();if(e.detail)film.focus({preventScroll:true})}
 else finish(b.classList[0],e.isTrusted);
});
$('#gc-thick').addEventListener('input',e=>{crop.thick=+e.target.value;showCrop()});
gc.addEventListener('keydown',e=>{
 delete gc.dataset.mouse; // someone using keys should see where they are
 const k=e.key.toLowerCase(),cmd=e.ctrlKey||e.metaKey,edit=gc.dataset.phase==='edit',on=e.target===film;let used=true;
 if(k==='escape'){if(gc.dataset.colors!=null)delete gc.dataset.colors;else phase('idle');showCrop()}
 else if(!edit)used=false;
 else if(cmd&&k==='z')e.shiftKey?redo():undo();
 else if(cmd&&k==='y')redo();
 else if(on&&(k==='enter'||cmd&&k==='c'))finish('copy',e.isTrusted);
 else if(on&&cmd&&k==='s')finish('save',e.isTrusted);
 else if(on&&k.startsWith('arrow')){
  const r=crop.sel,x=k==='arrowleft'?-2:k==='arrowright'?2:0,y=k==='arrowup'?-2:k==='arrowdown'?2:0;
  if(e.shiftKey&&!crop.path){r.w=max(4,min(r.w+x,SW-r.x));r.h=max(4,min(r.h+y,SH-r.y))}
  else{crop.drag={kind:'move',last:[0,0]};drag([x,y]);crop.drag=null}
  showCrop();
 }
 else if(!cmd&&!e.altKey&&e.target.type!=='range'){const t=Object.keys(tools).find(t=>tools[t][0].toLowerCase()===k);if(t){crop.tool=crop.tool===t?null:t;showCrop()}else used=false}
 else used=false;
 if(used)e.preventDefault();
});
new ResizeObserver(showCrop).observe(stage);

// ---- GlowUI: real screenshots, each one slides over the last ----
const gu=$('#gu'),shots=$$('.shot',gu),shotNames=$$('.names button',gu),shotCut=$('.cut',gu),big=$('#big');
let shot=0,layer=1;
shots[0].classList.add('on');
// `way` is 1 when the new one comes in from the right, and -1 from the left
const showShot=async(i,way=i>shot?1:-1)=>{
 if(i===shot)return;
 const next=shots[i],last=shots[shot];shot=i;
 shotNames.forEach((b,n)=>b.setAttribute('aria-pressed',n===i));
 next.loading=shots[(i+way+shots.length)%shots.length].loading='eager';try{await next.decode()}catch{}
 if(shot!==i)return; // somebody already picked another one
 shots.forEach(s=>s.setAttribute('aria-hidden',s!==next));
 next.style.zIndex=++layer;next.classList.add('on');
 const done=()=>{if(shot===i)shots.forEach(s=>s.classList.toggle('on',s===next))};
 if(still)return done();
 const how={duration:750,easing:'cubic-bezier(.5,0,.15,1)'};
 const ends=[{left:'100%',opacity:1},{left:'-1%',opacity:1}];
 shotCut.animate(way>0?ends:ends.reverse(),how);
 last.animate([{transform:'none'},{transform:`translateX(${way*-7}%)`}],how);
 next.animate([{clipPath:way>0?'inset(0 0 0 100%)':'inset(0 100% 0 0)',transform:`translateX(${way*7}%)`},{clipPath:'inset(0 0 0 0)',transform:'none'}],how).finished.then(done,done);
};
shotNames.forEach((b,i)=>b.addEventListener('click',()=>showShot(i)));
const showBig=()=>{const p=$('img',big);p.src=shots[shot].src;p.alt=shots[shot].alt};
const flick=way=>{
 showShot((shot+way+shots.length)%shots.length,way);
 if(!big.open)return;
 showBig();if(!still)$('img',big).animate([{opacity:.2,transform:`translateX(${way*9}%)`},{opacity:1,transform:'none'}],{duration:380,easing:'cubic-bezier(.16,1,.3,1)'});
};
// The arrows, the arrow keys, and a finger
for(const place of [$('.flicks',gu),big]){
 $$('.flick',place).forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();flick(b.matches('.next')?1:-1)}));
 place.addEventListener('keydown',e=>{const way={ArrowRight:1,ArrowLeft:-1}[e.key];if(way){e.preventDefault();flick(way)}});
 let from=null;
 place.addEventListener('pointerdown',e=>{from=e.isPrimary&&e.pointerType!=='mouse'?[e.clientX,e.clientY]:null});
 place.addEventListener('pointerup',e=>{
  if(!from)return;
  const x=e.clientX-from[0],y=e.clientY-from[1];from=null;
  if(Math.abs(x)>40&&Math.abs(x)>Math.abs(y)*1.5)flick(x<0?1:-1);
 });
}
$('.shots',gu).addEventListener('click',()=>{showBig();big.showModal();if(!still)big.animate([{opacity:0,transform:'scale(.92)'},{opacity:1,transform:'none'}],{duration:260,easing:'cubic-bezier(.16,1,.3,1)'})});
big.addEventListener('click',()=>big.close());

// A streak of light that flies across something
const sweep=(e,duration=1000)=>{
 const s=document.createElement('i');s.className='streak';e.prepend(s);
 s.animate([{transform:'translateX(-160%) skewX(-22deg)'},{transform:'translateX(460%) skewX(-22deg)'}],{duration,easing:'cubic-bezier(.35,.1,.3,1)'}).finished.catch(()=>{}).then(()=>s.remove());
};

// ---- Draw what's on screen ----
const pictures=[...$$('.fxs .pick',gp),...$$('.scs .pick',gp)].map(b=>({canvas:$('canvas',b),fx:b.closest('.fxs')&&b.dataset.name,scene:b.dataset.name}));
const all=[board,rat,...devices.map(d=>d.canvas),...pictures.map(p=>p.canvas),...strips],seen=new Set(all);
const draw=()=>{
 if(seen.has(board)){
  const age=(now()-opened-650)/800;
  drawBoard(fit(board),0,0,board.width,(x,y)=>{
   const c=shade(scene,x,y,heroClock);if(still||age>2.2)return c;
   const p=clamp((age*1.5-x)/.3); // the lights come on from left to right
   return mix(dim(c,p),[255,255,255],4*p*(1-p)*.6);
  });
 }
 if(seen.has(rat)){const g=fit(rat);drawMouse(g,rat.width/2,rat.height/2,rat.height*.493,scene.palette[0])}
 for(const d of devices)if(seen.has(d.canvas))drawDevice(d);
 for(const p of pictures)if(seen.has(p.canvas))smear(p.canvas,p.fx?(x,y)=>shade({...look,fx:p.fx,bright:1},x,y,stripClock*1.2):(x,y)=>shade(scenes[p.scene],x,y,stripClock));
 for(const c of strips)if(seen.has(c))drawStrip(c);
};
pick('Sunset');showLook();showBar();draw();
setInterval(tellTime,1000);
const sizes=new ResizeObserver(()=>{pills();draw()});
[board,gp,gb].forEach(e=>sizes.observe(e));

if(!still){
 const visible=new IntersectionObserver(list=>list.forEach(e=>seen[e.isIntersecting?'add':'delete'](e.target)));
 all.forEach(c=>visible.observe(c));
 let before=now(),drawn=0;
 const loop=t=>{
  const dt=max(0,min(.05,(t-before)/1000));before=t;
  const busy=isBusy()||devices.some(d=>t-d.since<900);
  step(dt);heroClock+=dt*rate(scene.speed);stripClock+=dt;turn+=dt*3.2;
  for(const d of devices)d.clock+=dt*rate(d.look.speed);
  rat.style.translate=`${mouse.sx*34}px ${mouse.sy*20}px`;
  if(t-drawn>(busy?12:30)){drawn=t;draw()}
  requestAnimationFrame(loop);
 };
 requestAnimationFrame(loop);

 // ---- Copy the real mouse and keyboard ----
 const beam=$('.beam');
 addEventListener('pointermove',e=>{
  mouse.x=max(-1,min(1,mouse.x+(e.movementX||0)*.007));mouse.y=max(-1,min(1,mouse.y+(e.movementY||0)*.007));
  const at=hero.getBoundingClientRect(),inside=e.pointerType!=='touch'&&e.clientY<at.bottom;
  beam.classList.toggle('on',inside);
  if(inside)beam.style.translate=`${e.clientX-at.left}px ${e.clientY-at.top}px`;
 },{passive:true});
 document.documentElement.addEventListener('pointerleave',()=>beam.classList.remove('on'));
 for(const c of [board,devices[0].canvas]){
  c.addEventListener('pointermove',e=>{const k=keyAt(c,e);if(k)k.heat=1}); // keys light up under the pointer
 }
 board.addEventListener('pointerdown',e=>{const k=keyAt(board,e);if(k){press(k);k.clicked=true}});
 addEventListener('pointerdown',e=>{
  const i=e.button<3?e.button:0;mouse.held[i]=mouse.level[i]=1;
  if(e.target!==board)wave(21,3);
  const r=document.createElement('i');r.className='ring';r.style.left=e.clientX+'px';r.style.top=e.clientY+'px';document.body.append(r);
  r.animate([{scale:.05,opacity:.95},{scale:1,opacity:0}],{duration:520,easing:'cubic-bezier(.1,.7,.3,1)'}).finished.catch(()=>{}).then(()=>r.remove());
  // The browser ignores presses while a scene spreads, so look for the button under the pointer ourselves
  if(!spreading)return;
  const b=$$('#scenes button').find(b=>{const r=b.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom});
  if(b){spreading.skipTransition();change(b)}
 },true);
 for(const n of ['pointerup','pointercancel'])addEventListener(n,letGo,true);
 addEventListener('wheel',e=>{mouse.goal-=max(-3,min(3,e.deltaY/40))},{passive:true});
 addEventListener('keydown',e=>{const k=!e.repeat&&keys.find(k=>k.code===e.code);if(k)press(k)});
 addEventListener('keyup',e=>{const k=keys.find(k=>k.code===e.code);if(k)k.down=false;if(e.key==='Meta')letAllGo()});
 addEventListener('blur',letAllGo);

 // ---- Things swoosh in the first time you see them ----
 const from={left:'translateX(-120px) skewX(14deg)',right:'translateX(140px) skewX(-8deg)',up:'translateY(70px) scale(.94)'};
 const parts=new Map();
 for(const [q,way] of [['.split .head,.split .lead,.split .row,.facts>div,.intro .head,.intro .lead,.intro .row','left'],['.split:not(.flip) .show','right'],['.flip .show','left'],['.fx>div,.list>div,.steps>div,.need>div,.intro+.show','up'],['#install h2,#questions h2','left']])
  for(const e of $$(q))parts.set(e,{way,wait:min(6,[...e.parentNode.children].indexOf(e))*65});
 const arrive=e=>{
  const p=parts.get(e);if(!p)return;
  parts.delete(e);arriving.unobserve(e);e.classList.remove('wait');
  e.animate([{opacity:0,transform:from[p.way]},{opacity:1,transform:'none'}],{duration:850,delay:p.wait,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'});
 };
 const arriving=new IntersectionObserver(list=>list.forEach(e=>{if(e.isIntersecting)arrive(e.target);else if(parts.has(e.target))e.target.classList.add('wait')}),{threshold:.1});
 for(const e of parts.keys())arriving.observe(e);
 addEventListener('focusin',e=>{for(let p=e.target;p;p=p.parentElement)arrive(p)});
 const streaks=new IntersectionObserver(list=>list.forEach(e=>{if(e.isIntersecting){streaks.unobserve(e.target);sweep(e.target,1200)}}),{threshold:.15});
 $$('.pane,.bar,.crop,.ui').forEach(e=>streaks.observe(e));

 // ---- Each window shows itself off until you take over ----
 const tour=(win,steps,screen,wait=1700)=>{
  const hand=document.createElement('div');hand.className='hand';hand.setAttribute('aria-hidden','true');
  hand.innerHTML='<svg viewBox="0 0 22 30"><path d="M2 2v21l5.5-4.5L11 27l4-1.7-3.400-8H19Z" fill="#fff" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  win.append(hand);
  let i=0,shown=false,rest=now()+(screen?3200:1800);
  new IntersectionObserver(([e])=>{shown=e.isIntersecting},{threshold:.45}).observe(win);
  const pause=ms=>{rest=max(rest,now()+ms);hand.classList.remove('on')};
  win.addEventListener('pointermove',()=>pause(3500));
  win.addEventListener('pointerdown',()=>{i=0;pause(screen?40000:15000)});
  win.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))pause(15000)});
  // Drags over Glowcrop's screen, from one place to another. With only one place it's a click.
  const swipe=async([x1,y1,x2=x1,y2=y1])=>{
   if(gc.dataset.phase==='idle'||!inBox(view,[x1,y1])||!inBox(view,[x2,y2],1))return;
   const go=(x,y)=>{const a=win.getBoundingClientRect(),b=film.getBoundingClientRect(),z=b.width/view.w;hand.style.translate=`${b.left-a.left+(x-view.x)*z}px ${b.top-a.top+(y-view.y)*z}px`};
   hand.classList.add('on');go(x1,y1);await new Promise(r=>setTimeout(r,900));if(now()<rest)return;
   const long=hypot(x2-x1,y2-y1),time=long?380+long*1.1:0,start=now();
   crop.touch=false;hand.style.transitionProperty='opacity';down([x1,y1]);
   await new Promise(done=>{const f=()=>{
    const p=time?clamp((now()-start)/time):1,s=smooth(p),x=x1+(x2-x1)*s,y=y1+(y2-y1)*s;
    if(now()<rest){if(crop.drag){crop.drag=null;showCrop()}return done()}
    go(x,y);if(long)drag([x,y]);if(p<1)requestAnimationFrame(f);else{up([x2,y2]);crop.at=null;redraw();done()}
   };f()});
   hand.style.transitionProperty='';
  };
  const next=async()=>{
   if(!shown||document.hidden||big.open||now()<rest)return setTimeout(next,400);
   const todo=steps[i++%steps.length];
   if(typeof todo!=='string'){await swipe(todo);return setTimeout(next,now()<rest?400:650)}
   const goal=$(todo,win);
   if(!goal?.offsetWidth||goal.disabled||getComputedStyle(goal).visibility==='hidden')return setTimeout(next,60);
   const a=win.getBoundingClientRect(),b=goal.getBoundingClientRect();
   hand.classList.add('on');hand.style.translate=`${b.left-a.left+b.width*.55}px ${b.top-a.top+b.height*.5}px`;
   await new Promise(r=>setTimeout(r,900));
   if(now()>=rest){
    hand.animate([{scale:1},{scale:.72,offset:.4},{scale:1}],{duration:260});
    goal.click();
   }
   setTimeout(next,wait);
  };
  next();
 };
 tour(gp,['[data-name=Ocean]','[data-name=Comet]','[data-color="#FF0000"]','[data-name=Rainbow]','[data-name=Galaxy]','.dev:nth-child(3)','[data-name=Fire]','.dev:nth-child(3)','[data-name=Neon]','[data-name=Sunset]']);
 tour(gu,['.flicks .next'],false,3200);
 tour(gc,['.copy','.again',[58,92,558,448],'[data-tool=Marker]',[84,162,374,162],'[data-tool=Box]',[80,289,552,322],'[data-tool=Arrow]',[438,392,392,331],'[data-tool=Hide]',[246,373,298,400],'.copy','.again','[data-mode=Window]',[780,390],'.read','.again','[data-mode=Area]',[58,92,558,448],'[data-tool=Numbers]',[72,235],[72,270],[72,305],'[data-tool=Circle]',[470,287,552,323],'.copy'],true);
 tour(gb,['[data-name=Frost]','[data-name=Sunset]','[data-key=edge] [data-value=Top]','[data-name=Mint]','[data-key=edge] [data-value=Left]','[data-key=edge] [data-value=Bottom]','[data-key=tab] [data-value=Clock]','[data-value="One line"]','[data-value=Big]','[data-key=tab] [data-value=Pop-ups]','[data-value=Rainbow]','[data-value=Glowbar]','[data-key=tab] [data-value=Glass]','[data-name=Ocean]','.apply']);
}
}
