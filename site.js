// Text, scroll position, recipes and the enquiry list. Works with or without the 3D (world.js).
{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],root=document.documentElement;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{if(a===b)return x>=a?1:0;const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,WA='https://wa.me/919099009983?text=';

/* ---------- content ---------- */
const PACKS=[
 {id:'bottle',name:'1 L bottle',tab:'1 L bottle',size:'1 litre',k:.61,say:'The one to keep next to the stove. The bottle is clear, so you can see how much is left.'},
 {id:'can',name:'5 L can',tab:'5 L can',size:'5 litres',k:.65,say:'For a home that cooks with groundnut oil every day. The side handle makes it easy to lift and pour.'},
 {id:'tin',name:'15 Kg tin',tab:'15 Kg tin',size:'16.484 litres',k:.93,say:'The metal tin that shops, caterers and big families know well, with a carry handle and a pour cap.'}];
const DISHES=[
 {id:'bhajiya',img:'dish-bhajiya.webp',c:'#2a1c15',en:'Bhajiya',gu:'બટાકા અને મરચાંના ભજિયા',time:'30 minutes',serves:'Serves 4',oil:'Oil for frying',
  need:['2 potatoes','6 long green chillies','1½ cups besan','1 tsp chilli powder','½ tsp turmeric','½ tsp ajwain','A pinch of hing','A pinch of baking soda','Salt','Groundnut oil for deep frying'],
  steps:['Slice the potatoes into thin rounds and dry them well with a cloth. Slit the chillies and take out the seeds.','Mix the besan, spices and salt. Add about ¾ cup water, a little at a time, until the batter coats a spoon.','Heat the oil on a medium flame. It is ready when a drop of batter rises at once. Stir the soda and 1 tbsp of the hot oil into the batter.','Dip the slices and chillies in the batter and slide them into the oil, a few at a time.','Fry for 4 to 5 minutes, turning once, until golden. Lift out with a jharo and serve hot with green chutney.']},
 {id:'lasaniya-batata',img:'dish-batata.webp',c:'#33302a',en:'Lasaniya batata',gu:'લસણિયા બટાકા',time:'30 minutes',serves:'Serves 4',oil:'4 tbsp oil',
  need:['500 g baby potatoes','10 cloves garlic','2 tbsp Kashmiri chilli powder','1 tsp cumin seeds','1 tsp coriander-cumin powder','¼ tsp turmeric','Salt','½ lemon','Fresh coriander','4 tbsp groundnut oil'],
  steps:['Boil the potatoes until just soft, then peel them.','Pound the garlic with the chilli powder, turmeric, coriander-cumin powder and salt. Stir in ¼ cup water.','Heat the oil and let the cumin crackle. Add the garlic paste and cook on a low flame until the oil separates.','Add ½ cup water and the potatoes. Simmer for 8 minutes, until the gravy clings to them.','Finish with lemon juice and coriander.']},
 {id:'sev-tameta',img:'dish-sevtameta.webp',c:'#33241a',en:'Sev tameta nu shaak',gu:'સેવ ટામેટાનું શાક',time:'20 minutes',serves:'Serves 3',oil:'3 tbsp oil',
  need:['5 ripe tomatoes, chopped','1 onion, in large pieces','1 cup thick sev','1 tsp mustard seeds','½ tsp cumin seeds','A pinch of hing','¼ tsp turmeric','1½ tsp chilli powder','1 tsp jaggery','Salt','3 tbsp groundnut oil'],
  steps:['Heat the oil. Add the mustard seeds, then the cumin and hing.','Add the onion and cook for 2 minutes. Add the tomatoes, turmeric, chilli powder and salt. Cook for 8 minutes, until soft.','Stir in the jaggery and ¾ cup water. Boil for 3 minutes.','Add the sev just before you serve, so it stays a little crisp.']},
 {id:'methi-thepla',img:'dish-thepla.webp',c:'#4a382a',en:'Methi thepla',gu:'મેથીના થેપલા',time:'35 minutes',serves:'Makes 12',oil:'2 tbsp oil',
  need:['2 cups wheat flour','1 cup chopped methi leaves','3 tbsp curd','1 tsp ginger-chilli paste','½ tsp turmeric','1 tsp chilli powder','1 tbsp sesame seeds','Salt','2 tbsp groundnut oil, and a little more for the tava'],
  steps:['Mix everything except the oil for the tava. Add water a little at a time and knead a soft dough.','Rest it for 10 minutes, then make 12 balls.','Roll each ball into a thin round.','Cook on a hot tava for about a minute a side. Brush with oil until brown spots appear.']},
 {id:'methi-na-gota',img:'dish-gota.webp',c:'#35231a',en:'Methi na gota',gu:'મેથીના ગોટા',time:'25 minutes',serves:'Serves 4',oil:'Oil for frying',
  need:['1½ cups coarse gram flour','1½ cups chopped methi leaves','2 green chillies, chopped','1 tsp crushed black pepper','1 tsp crushed coriander seeds','1 tsp sugar','A pinch of baking soda','Salt','Groundnut oil for deep frying'],
  steps:['Mix the flour, methi, chillies, spices, sugar and salt. Add water to make a thick batter.','Rest for 10 minutes. Stir in the soda and 1 tbsp of hot oil.','Drop small spoonfuls into medium-hot oil.','Fry until deep golden, turning often. Serve hot with chutney.']}];
const full=p=>p.full||p.name;
$('#picks').innerHTML=PACKS.map(p=>`<a href="#${p.id}" aria-label="${p.name}">${p.tab}</a>`).join('');
$('#rows').innerHTML=PACKS.map(p=>`<div class="row" style="--k:${p.k}"><img src="${p.id}.webp" loading="lazy" alt=""><div><b>${full(p)}</b>${/Kg/.test(p.name)?'<small>16.484 litres</small>':''}</div><div data-add="${p.id}" data-always></div></div>`).join('');
$('#deck').innerHTML=DISHES.map(d=>`<button type="button" class="card" data-dish="${d.id}" style="--c:${d.c}"><img src="${d.img}" width="1040" height="1300" loading="lazy" alt=""><span class="glass"><b>${d.en}</b><i lang="gu">${d.gu}</i><u>Open the recipe</u></span></button>`).join('');

/* ---------- where are we? whole number = scene, fraction = how far through it ---------- */
const secs=$$('[data-scene]').map(el=>({el,id:el.id.slice(2),at:+(el.dataset.at||0),parts:$$('[data-r]',el).map(e=>({e,r:e.dataset.r.split(' ').map(Number)}))})),N=secs.length;
const sheet=$('#sheet');let vh=innerHeight,stamp=0,sig='';
/* where each scene's text starts, so the 3D can keep its object above it on tall screens */
const texts=Object.fromEntries(secs.map(s=>[s.id,s.id==='packs'?[$('.packs')]:s.parts.map(p=>p.e).filter(e=>!e.matches('.cue,.hint'))]));
const measure=()=>{vh=innerHeight;const g=[innerWidth,vh,$('.head').offsetHeight,$('.intro .glass').offsetTop+$('.intro .glass').offsetHeight,...Object.values(texts).flat().map(e=>e.offsetTop)].join();if(g!==sig){sig=g;stamp++}for(const s of secs){s.top=s.el.getBoundingClientRect().top+scrollY;s.end=Math.max(s.top+1,s.top+s.el.offsetHeight-vh)}};
const where=()=>{const y=scrollY;for(let i=N-1;i>=0;i--){const s=secs[i];if(y>=s.top-.5||!i){if(i===N-1)return i+clamp((y-s.top)/(s.end-s.top));if(y<=s.end)return i+.8*clamp((y-s.top)/(s.end-s.top));return i+.8+.2*clamp((y-s.end)/(secs[i+1].top-s.end))}}return 0};
$('#gauge').innerHTML=secs.map((s,i)=>`<a href="#${s.id}" style="top:${i/(N-1)*100}%" aria-label="${s.el.dataset.scene}"><span>${s.el.dataset.scene}</span></a>`).join('');

/* ---------- the six steps, and the scenes that are bright enough for dark text ---------- */
const STEPS=[['farm','the farm'],['sort','cleaning and sorting'],['roast','roasting'],['press','pressing'],['filter','filtration'],['fill','filling']],AT=Object.fromEntries(secs.map((s,i)=>[s.id,i])),LIGHT=[[AT.farm-.13,AT.farm+.93],[AT.filter+.5,AT.packs+.93],[AT.enquiry-.07,99]];
const bars=$$('.steps').map(e=>{const n=STEPS.findIndex(s=>s[0]===e.dataset.step);e.setAttribute('aria-label',`From farm to bottle, step ${n+1} of 6`);e.innerHTML=STEPS.map(([id,name],i)=>`<a href="#${id}" aria-label="Step ${i+1}: ${name}"${i===n?' aria-current="step"':''}><i></i></a>`).join('')+`<span>Step ${n+1} of 6</span>`;return{n,s:secs[AT[e.dataset.step]],i:$$('i',e)}});
const chips=$$('.chips').map(e=>({at:e.dataset.on.split(' ').map(Number),c:[...e.children],s:secs.find(s=>s.el.contains(e))}));
/* the packs share the first part of their scene. In the rest of it the tin is lifted off the stage */
const REST=.77;let now=-1;const cards=$$('.card'),flat=()=>root.classList.contains('flat');
const show=i=>{if(i===now)return;now=i;const p=PACKS[i];$('#info').innerHTML=`<h3>${p.name}</h3><div class="size">${p.size}${/Kg/.test(p.name)?'<button type="button" class="more plain" data-label>See the label</button>':''}</div><p>${p.say}</p><div class="act"><div data-add="${p.id}"></div><a class="more" target="_blank" rel="noopener" href="${WA+encodeURIComponent(`Hello Umiya Oil Mill, what is the rate for the Double Nine 99 ${full(p)}?`)}">Ask the rate</a></div>`;$('#packstill').src=p.id+'.webp';$('#packstill').alt=full(p);
 $$('#picks a').forEach((a,n)=>{if(n===i){a.setAttribute('aria-current','true');const b=$('#picks');b.scrollTo?.({left:a.offsetLeft-b.clientWidth/2+a.offsetWidth/2,behavior:calm?'auto':'smooth'})}else a.removeAttribute('aria-current')});sync()};
let first=true;const paint=()=>{const T=where(),y=scrollY;root.style.setProperty('--t',(T>=N-1?1:T/(N-1)).toFixed(4));root.classList.toggle('light',LIGHT.some(([a,b])=>T>a&&T<b));
 const at=clamp(Math.floor(T+.12),0,N-1);$('#gauge').classList.toggle('off',T>N-1.04);$$('.head nav a').forEach(a=>a.hash==='#'+secs[at].id||a.hash==='#farm'&&at>=AT.farm&&at<=AT.fill?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));if(flat())return;
 for(const s of secs){if(!first&&(y<s.top-vh*1.1||y>s.end+vh*1.1))continue;const p=clamp((y-s.top)/(s.end-s.top)),en=clamp(1-(s.top-y)/vh);
  for(const {e,r}of s.parts){const a=ss(r[0],r[1],p-(1-en)*.3),b=ss(r[2],r[3],p),o=a*(1-b);e.style.opacity=o.toFixed(3);e.style.visibility=o<.02?'hidden':'visible';e.style.transform=calm?'none':`translate3d(0,${((1-a)*70-b*90).toFixed(1)}px,0)`}
  for(const b of bars)if(b.s===s)b.i.forEach((e,i)=>e.style.setProperty('--p',i<b.n?1:i>b.n?0:Math.max(.06,p).toFixed(3)));for(const k of chips)if(k.s===s)k.c.forEach((e,i)=>e.classList.toggle('on',p>=k.at[i]));
  if(s.id==='packs')show(Math.min(PACKS.length-1,Math.floor(p/REST*PACKS.length)));
  if(s.id==='recipes'){const f=clamp((p-.571)/.4)*(cards.length-1)-(1-ss(.443,.568,p))*3.2,W=cards[0].offsetWidth*1.12;cards.forEach((c,i)=>{const d=i-f,v=Math.abs(d)<2.7&&p>.428;c.style.visibility=v?'visible':'hidden';if(v){c.style.transform=`translate3d(${(d*W).toFixed(1)}px,${(Math.abs(d)*16).toFixed(1)}px,${(-Math.abs(d)*190).toFixed(1)}px) rotateY(${(-clamp(d,-2,2)*26).toFixed(2)}deg) rotateZ(${(d*2.2).toFixed(2)}deg)`;c.style.zIndex=9-Math.round(Math.abs(d)*2);c.style.opacity=clamp(2.7-Math.abs(d)).toFixed(3)}})}}first=false};
let ask=0;const onScroll=()=>{if(!ask)ask=requestAnimationFrame(()=>{ask=0;paint()})};
addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',()=>{measure();paint()});new ResizeObserver(()=>{measure();onScroll()}).observe($('main'));

/* ---------- links: #packs, #can, #sev-tameta and so on ---------- */
const go=(h,jump)=>{const y=(s,p)=>s.top+(s.end-s.top)*p,by=id=>secs.find(s=>s.id===id),i=PACKS.findIndex(p=>p.id===h),d=DISHES.find(d=>d.id===h);let t=0;measure();
 if(i>=0){if(flat())show(i);t=y(by('packs'),(i+.5)/PACKS.length*REST)}else if(d){t=y(by('recipes'),.571+.4*DISHES.indexOf(d)/(DISHES.length-1));openDish(d)}else if(h==='questions')t=$('#ask').getBoundingClientRect().top+scrollY-90;else if(h==='enquiry')t=$('#sheet').getBoundingClientRect().top+scrollY-vh*.3;else{const s=by(h);if(s)t=flat()?s.top:s.id==='home'?0:y(s,s.at)}
 scrollTo({top:t,behavior:jump||calm?'auto':'smooth'})};
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a){e.preventDefault();const h=a.hash.slice(1);if(location.hash!==a.hash)history.replaceState(null,'',a.hash);go(h)}});
addEventListener('hashchange',()=>go(location.hash.slice(1)||'home'));

/* ---------- recipes ---------- */
const box=$('#dish');
/* the whole label, large enough to read; a tap zooms in where you touched */
const openLabel=()=>{box.className='glass l lab';box.innerHTML='<div class="wrap"><button class="x" type="button" aria-label="Close"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg></button><button class="zoom" type="button" aria-label="Zoom the label in or out"><img src="label-full.webp" width="1956" height="3176" alt="Double Nine 99 groundnut oil, 15 Kg label with ingredients, nutrition facts, FSSAI licence and address"></button></div>';box.removeAttribute('aria-labelledby');box.setAttribute('aria-label','The full label');if(!box.open)box.showModal();box.scrollTop=0;root.style.overflow='hidden'};
document.addEventListener('click',e=>{if(e.target.closest('[data-label]'))openLabel();const z=e.target.closest('.zoom');if(z){const r=z.getBoundingClientRect(),x=(e.clientX-r.left)/r.width||0,y=(e.clientY-r.top)/r.height||0,b=box.getBoundingClientRect(),on=box.classList.toggle('in'),n=z.getBoundingClientRect();box.scrollLeft=on?x*n.width-b.width/2:0;box.scrollTop=(on?y*n.height:y*n.height)-b.height/2}});
const openDish=d=>{box.className='glass l';box.setAttribute('aria-labelledby','dish-name');box.removeAttribute('aria-label');box.innerHTML=`<button class="x" type="button" aria-label="Close"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg></button><div class="dish"><img src="${d.img}" width="1040" height="1300" alt="${d.en}"><div><h2 id="dish-name">${d.en}</h2><p class="gu" lang="gu">${d.gu}</p><p class="meta"><span>${d.time}</span><span>${d.serves}</span><span>${d.oil}</span></p><h3>You need</h3><ul>${d.need.map(x=>`<li>${x}</li>`).join('')}</ul><h3>How to make it</h3><ol>${d.steps.map(x=>`<li>${x}</li>`).join('')}</ol></div></div>`;if(!box.open)box.showModal();box.scrollTop=0;root.style.overflow='hidden'};
box.addEventListener('close',()=>{root.style.overflow=''});box.addEventListener('click',e=>{if(e.target===box||e.target.closest('.x'))box.close()});
$('#deck').addEventListener('click',e=>{const c=e.target.closest('[data-dish]');if(c)openDish(DISHES.find(d=>d.id===c.dataset.dish))});

/* ---------- enquiry list ---------- */
const S={q:Object.fromEntries(PACKS.map(p=>[p.id,0])),f:{name:'',city:'',note:''}},KEY='dn99-enquiry';
const take=d=>{if(!d)return;for(const k in S.q)if(Number.isFinite(d.q?.[k]))S.q[k]=clamp(Math.round(d.q[k]),0,999);for(const k in S.f)if(typeof d.f?.[k]==='string')S.f[k]=d.f[k]};
try{take(JSON.parse(localStorage.getItem(KEY)))}catch{}
const text=()=>{const l=PACKS.filter(p=>S.q[p.id]).map(p=>`• ${S.q[p.id]} x ${full(p)}`),f=S.f,o=['Hello Umiya Oil Mill,',l.length?'I want to enquire about Double Nine 99 groundnut oil:':'I want to enquire about Double Nine 99 groundnut oil.',...l];if(f.note.trim())o.push('',f.note.trim());if(f.name.trim()||f.city.trim())o.push('',[f.name.trim(),f.city.trim()].filter(Boolean).join(', '));return o.join('\n')};
/* the control stays in place while the number changes, so a press can be seen and felt */
const sign=d=>`<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg>`,stepper=p=>`<div class="step"><button type="button" data-d="-1" aria-label="One less, ${full(p)}">${sign('M2 8h12')}</button><output aria-label="${full(p)} in your list"></output><button type="button" data-d="1" aria-label="One more, ${full(p)}">${sign('M2 8h12M8 2v12')}</button></div>`;
const sync=()=>{$$('[data-add]').forEach(e=>{const p=PACKS.find(p=>p.id===e.dataset.add),n=S.q[p.id],on=n||'always'in e.dataset;if(on){if(!$('.step',e))e.innerHTML=stepper(p);$('output',e).textContent=n;$('[data-d="-1"]',e).setAttribute('aria-disabled',!n)}else if(!$('.btn',e))e.innerHTML='<button type="button" class="btn y" data-d="1">Add to list</button>'});
 const t=Object.values(S.q).reduce((a,b)=>a+b,0);$$('[data-count]').forEach(e=>e.textContent=t||'');const m=text();$('#msg').textContent=m;$('#send').href=WA+encodeURIComponent(m);try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
document.addEventListener('click',e=>{const d=e.target.closest('[data-d]');if(!d)return;const b=d.closest('[data-add]'),k=b.dataset.add;S.q[k]=clamp(S.q[k]+ +d.dataset.d,0,999);sync();(b.querySelector(`[data-d="${d.dataset.d}"]`)||b.querySelector('button')).focus({preventScroll:true})});
$('#form').addEventListener('input',e=>{const k=e.target.dataset.f;if(k){S.f[k]=e.target.value;sync()}});$('#form').addEventListener('submit',e=>e.preventDefault());
const fill=()=>$$('[data-f]').forEach(i=>i.value=S.f[i.dataset.f]);$$('[data-wa]').forEach(a=>a.href=WA+encodeURIComponent(a.dataset.wa));$('#yr').textContent=new Date().getFullYear();

/* ---------- hand over to the 3D ---------- */
let done=false;const open=()=>{if(done)return;done=true;measure();paint();$('#load').classList.add('go');if(location.hash)go(location.hash.slice(1),true)};
window.DN99={where,rest:REST,at:Object.fromEntries(secs.map((s,i)=>[s.id,i])),stamp:()=>stamp,panels:()=>secs.flatMap((s,at)=>texts[s.id].filter(e=>e.offsetWidth&&(e.matches('.glass')||e.querySelector('.glass'))).map(e=>{const g=e.matches('.glass')?e:e.querySelector('.glass')||e,r=(s.parts.find(p=>p.e===e)||{r:[0,0,.9,1]}).r;let x=0,y=0;for(let n=g;n&&!n.matches('.pin');n=n.offsetParent){x+=n.offsetLeft;y+=n.offsetTop}return{at,r,x,y,w:g.offsetWidth,h:g.offsetHeight}})),head:()=>{const r=$('.head').getBoundingClientRect();return r.bottom+r.height*.38},low:(id,i)=>(texts[id][i]||texts[id][0]).offsetTop,intro:()=>$('.intro .glass').offsetTop+$('.intro .glass').offsetHeight+16,loading:f=>{root.style.setProperty('--load',f.toFixed(3));$('#pct').textContent=Math.round(clamp(f)*100)},ready:open,flat:()=>{if(done)return;root.classList.add('flat');show(0);open()}};
addEventListener('unhandledrejection',()=>DN99.flat());addEventListener('error',e=>{if(!done&&/world|three/.test(e.filename||''))DN99.flat()});setTimeout(()=>DN99.flat(),25000);
if(!document.createElement('canvas').getContext('webgl2'))DN99.flat();
fill();measure();show(0);sync();paint();
const hot=window.claude?.hot;hot?.snapshot?.(()=>S);hot?.ready?.(d=>{if(d?.q){take(d);fill();sync()}});
}
