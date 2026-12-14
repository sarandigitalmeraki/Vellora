const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const icon = (id,cls='') => `<svg aria-hidden="true" class="${cls}"><use href="#${id}"/></svg>`;
const rupees = n => '₹' + n.toLocaleString('en-IN');
const find = id => designs.find(d=>d.id===id);
const header = $('header'), menu = $('.menu'), modal = $('dialog');
function closeNav(){
  header.classList.remove('open');
  menu.setAttribute('aria-expanded','false');
}
menu.onclick=()=>menu.setAttribute('aria-expanded',header.classList.toggle('open'));
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeNav()});
function scrollState(){
  header.classList.toggle('solid',scrollY>32);
  const current=all('main section').filter(s=>s.getBoundingClientRect().top<=innerHeight*.35).pop();
  all('nav a').forEach(a=>a.classList.toggle('current',a.hash==='#'+current?.id));
}
addEventListener('scroll',scrollState,{passive:true});
scrollState();
const observer = new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
  if(isIntersecting){target.classList.add('reveal');observer.unobserve(target)}
}));
all('.pad h2,.tiers,.servicegrid,#about>div').forEach(el=>observer.observe(el));
const slides=all('.scenes img');
let slide=0, start;
function changeSlide(dir){
  slide=(slide+dir+slides.length)%slides.length;
  slides.forEach((el,n)=>{el.classList.toggle('show',n===slide);el.setAttribute('aria-hidden',n!==slide)});
  $('#slide').textContent=String(slide+1).padStart(2,'0');
  $('.track').style.setProperty('--at',slide*100+'%');
}
changeSlide(0);
$('.prev').onclick=()=>changeSlide(-1);
$('.next').onclick=()=>changeSlide(1);
$('#home').addEventListener('touchstart',e=>start=e.touches[0],{passive:true});
$('#home').addEventListener('touchend',e=>{
  if(!start)return;
  const dx=start.clientX-e.changedTouches[0].clientX,dy=start.clientY-e.changedTouches[0].clientY;
  if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)changeSlide(Math.sign(dx));
  start=null;
},{passive:true});
$('.dust').innerHTML=Array.from({length:26},()=>`<b style="top:${Math.random()*100}%;left:${Math.random()*100}%;animation-delay:-${Math.random()*10}s"></b>`).join('');

let saved=new Set(),timer;
try{ saved=new Set(JSON.parse(localStorage.getItem('vellora-shortlist')||'[]').filter(find)) }catch{}
function sync(){
  const count=$('.saved span');
  count.textContent=saved.size;
  count.hidden=!saved.size;
  all('[data-save]').forEach(b=>{
    const active=saved.has(b.dataset.save);
    b.setAttribute('aria-pressed',active);
    if(b.querySelector('span'))b.querySelector('span').textContent=active?'Saved':'Save design';
  });
}
function toggleSave(id){
  if(saved.has(id))saved.delete(id);else saved.add(id);
  try{localStorage.setItem('vellora-shortlist',JSON.stringify([...saved]))}catch{}
  sync();
  if(!modal.open){
    $('.toast').textContent=saved.has(id)?'Added to saved designs':'Removed from saved designs';
    $('.toast').classList.add('on');
    clearTimeout(timer);
    timer=setTimeout(()=>$('.toast').classList.remove('on'),1900);
  }
}
const filters=['All',...new Set(designs.map(d=>d.type))];
$('.filters').innerHTML=filters.map(f=>`<button data-filter="${f}">${f}</button>`).join('');
function filter(type){
  all('.filters button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===type));
  $('.grid').innerHTML=designs.filter(d=>type==='All'||d.type===type).map(d=>`
    <article class="card">
      <button data-detail="${d.id}">
        <span class="photo"><img loading="lazy" src="assets/${d.image}-sm.webp" alt="${d.type} stage"></span>
        <span class="row"><span><span class="mini">${d.type} · ${d.id}</span><strong>${d.name}</strong></span>${icon('arrow','ne')}</span>
      </button>
      <button class="circle" data-save="${d.id}" aria-label="Save ${d.name}">${icon('heart')}</button>
    </article>`).join('');
  sync();
}
filter('All');
$('.tiers').innerHTML=packages.map((p,i)=>`
  <article><h3>${p.name}</h3><p>${p.text}</p><strong><small>From</small>${rupees(p.price)}</strong>
  <ul>${p.items.map(x=>'<li>'+x+'</li>').join('')}</ul>
  <button class="btn ${i===1?'gold':'outline'}" data-tier="${i}">Enquire Now ${icon('arrow','ne')}</button></article>`).join('');

function show(html,detail=false){
  modal.classList.toggle('detail',detail);
  $('.content').innerHTML=html;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
  $('.dismiss').focus({preventScroll:true});
}
$('.dismiss').onclick=()=>modal.close();
modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});
function shortlist(){
  const items=[...saved].map(find);
  show(`<div class="panel"><div class="mini">Your shortlist</div><h2 id="modal-title">Saved designs</h2>
  ${items.length?items.map(d=>`<div class="row short"><button data-detail="${d.id}" data-back><img src="assets/${d.image}-sm.webp" alt=""><span>${d.name}<span class="mini">${d.id}</span></span></button><button data-remove="${d.id}" aria-label="Remove ${d.name}">${icon('close')}</button></div>`).join(''):'<p>Tap the heart on a stage concept to save it here on this device.</p>'}
  <div class="links">${items.length?'<button class="btn wine" data-plan>Enquire about shortlist</button>':''}<button class="btn outline" data-browse>Browse designs</button></div></div>`);
}
$('.saved').onclick=shortlist;
function detail(d,back){
  show(`<img src="assets/${d.image}.webp" alt="${d.name} stage concept"><div class="panel"><div class="mini">${d.type} concept · ${d.id}</div>
  <h2 id="modal-title">${d.name}</h2><p>${d.detail}</p>
  <p>${packages[d.tier].name} package · Sample price from ${rupees(packages[d.tier].price)}</p>
  <div class="links"><button class="btn wine" data-design="${d.id}">Plan this look ${icon('arrow','ne')}</button><button class="btn outline" data-save="${d.id}">${icon('heart')}<span>Save design</span></button>${back?'<button class="textlink" data-shortlist>View shortlist</button>':''}</div></div>`,true);
  sync();
}
function plan(type='',tier='',selection=[...saved]){
  const events=[...filters.slice(1),'Wedding management','Baby shower','Other'];
  const today=new Date();
  const min=new Date(today.getTime()-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
  const chosen=selection.map(id=>find(id).name+' ('+id+')').join(', ');
  show(`<div class="panel"><div class="mini">Vellora Events</div><h2 id="modal-title">Plan your <em>event</em></h2>
    <form>
    ${chosen?'<p>Designs · '+chosen+'</p>':''}
    <div class="fields">
    <label>Event type<select name="Event" required><option value="">Choose event</option>${events.map(t=>`<option ${type===t?'selected':''}>${t}</option>`).join('')}</select></label>
    <label>Event date (optional)<input name="Date" type="date" min="${min}"></label>
    <label>Venue or town<input name="Venue" placeholder="e.g. Payyoli" maxlength="100"></label>
    <label>Budget (₹)<input type="number" name="Budget" min="1" max="99999999" placeholder="Optional" inputmode="numeric"></label>
    </div>
    <label>Package<select name="Package"><option value="">Help me choose</option>${packages.map((p,i)=>`<option value="${p.name}" ${String(tier)===String(i)?'selected':''}>${p.name} · from ${rupees(p.price)}</option>`).join('')}</select></label>
    <label style="margin-top:14px">Anything else?<textarea name="Notes" maxlength="480" placeholder="Colours, stage size, number of guests…"></textarea></label>
    <button type="button" class="btn outline" id="check-inquiry" hidden>Check this date</button>
    <button type="submit" class="btn wine">${icon('wa')} Continue to WhatsApp</button>
    <small>WhatsApp enquiries do not reserve a date.</small>
    </form></div>`);
  const eventDate=$('form input[type=date]');
  eventDate.oninput=()=>{$('#check-inquiry').hidden=!eventDate.value};
  $('#check-inquiry').onclick=()=>{
    if(!eventDate.reportValidity()||!eventDate.value)return;
    const info=Object.fromEntries(new FormData($('form')));
    const notes=[chosen,info.Package,info.Budget?rupees(Number(info.Budget)):'',info.Notes].filter(Boolean).join(' · ');
    document.dispatchEvent(new CustomEvent('vellora-date',{detail:{day:info.Date,occasion:info.Event,venue:info.Venue,notes}}));
  };
  $('form').onsubmit=e=>{
    e.preventDefault();
    const lines=['Hi Vellora Events, could you check availability and share a quote?'];
    for(let [key,val] of new FormData(e.target)){
      if(!val.trim())continue;
      if(key==='Budget')val=rupees(Number(val));
      if(key==='Date')val=new Date(val+'T12:00:00').toLocaleDateString('en-IN',{dateStyle:'long'});
      lines.push(key+': '+val.trim());
    }
    if(chosen)lines.push('Designs: '+chosen);
    window.open('https://wa.me/918606299215?text='+encodeURIComponent(lines.join('\n')),'_blank','noopener,noreferrer');
  };
}
document.addEventListener('click',e=>{
  if(!e.target.closest('.menu'))closeNav();
  const btn=e.target.closest('button');
  if(!btn)return;
  const d=btn.dataset;
  if(d.filter){
    filter(d.filter);
    if(btn.closest('#services'))$('#designs').scrollIntoView();
  }else if(d.detail)detail(find(d.detail),'back' in d);
  else if(d.save)toggleSave(d.save);
  else if(d.remove){toggleSave(d.remove);shortlist()}
  else if('shortlist' in d)shortlist();
  else if('browse' in d){modal.close();filter('All');$('#designs').scrollIntoView()}
  else if('plan' in d)plan(d.plan);
  else if('tier' in d)plan('',d.tier);
  else if(d.design){const item=find(d.design);plan(item.type,item.tier,[item.id])}
});
