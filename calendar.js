(()=>{
 const demo=location.protocol==='file:'||document.body.hasAttribute('data-preview');
 const labels={pending:'Requested',booked:'Booked',blocked:'Closed',free:'Available',unknown:'Check with us',past:'Past'};
 const dateAt=t=>new Date(t+19800000).toISOString().slice(0,10);
 const plus=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10);
 const pretty=(d,opts={weekday:'short',day:'numeric',month:'long',year:'numeric'})=>new Date(d+'T12:00:00').toLocaleDateString('en-IN',opts);
 const monthShift=(month,n)=>{const d=new Date(month+'-01T00:00Z');d.setUTCMonth(d.getUTCMonth()+n);return d.toISOString().slice(0,7)};
 const h=s=>String(s||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
 const wa=message=>'https://wa.me/918606299215?text='+encodeURIComponent(message);
 const cta=(message,label='Ask on WhatsApp')=>`<a class="btn wine" target="_blank" rel="noopener" href="${h(wa(message))}">${icon('wa')}${label}</a>`;
 let today=dateAt(Date.now()),last=plus(today,730),month=today.slice(0,7);
 let token='',rows=[],online=false,requestNo=0,timeout;
 const samples=['pending','booked','blocked'].map((status,i)=>({day:plus(today,2+i*2),status,name:'Sample guest',phone:'0000000000',occasion:'Sample event',venue:'Demo venue',details:'Preview only',version:String(i)}));
 const rowFor=day=>rows.find(x=>x.day===day);
 const state=day=>rowFor(day)?.status||(day<today?'past':online?'free':'unknown');
 const nextOpen=day=>{
   let d=plus(day,1);
   while(d<=last && state(d)!=='free')d=plus(d,1);
   return d<=last?d:null;
 };
 // A file opened without the local server uses temporary sample data only.
 function preview(data,key){
   if(!data)return {today,last,events:samples.map(e=>key?{...e}:{day:e.day,status:e.status})};
   const index=samples.findIndex(x=>x.day===data.day);
   if(data.action==='release')samples.splice(index,1);
   else if(data.action==='confirm')samples[index].status='booked';
   else if(index<0)samples.push({...data,status:{block:'blocked',book:'booked',request:'pending'}[data.action],version:String(Date.now())});
   return {ok:true};
 }
 async function api(data,key=token){
   if(demo)return preview(data,key);
   const headers={};
   if(key)headers.Authorization='Bearer '+key;
   if(data)headers['Content-Type']='application/json';
   const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),10000);
   try{
     const r=await fetch('/api/calendar',{method:data?'POST':'GET',headers,body:data?JSON.stringify(data):undefined,cache:'no-store',signal:ctrl.signal});
     const out=await r.json();
     if(!r.ok)throw Object.assign(new Error(out.error),{code:r.status});
     if(data?!out.ok:!Array.isArray(out.events))throw Error();
     return out;
   }catch(err){if(err.code)throw err;throw Error('Could not reach the calendar. Refresh or contact us on WhatsApp.')}
   finally{clearTimeout(timer)}
 }
 function draw(){
   $('#month').textContent=pretty(month+'-01',{month:'long',year:'numeric'});
   const first=month+'-01',start=new Date(first).getUTCDay();
   const lower=token?plus(today,-90):today;
   $('#earlier').disabled=month<=lower.slice(0,7);
   $('#later').disabled=month>=last.slice(0,7);
   let html='<span></span>'.repeat(start);
   for(let day=first;day.startsWith(month);day=plus(day,1)){
     const status=state(day);
     const disabled=day<lower||day>last||status==='past'||(!token&&day<today);
     html+=`<button data-day="${day}" class="${status}" aria-label="${pretty(day)}, ${labels[status]}" ${day===today?'aria-current="date"':''} ${disabled?'disabled':''}>${Number(day.slice(-2))}</button>`;
   }
   $('#dates').innerHTML=html;
   $('#owner').textContent=token?'Sign out':demo?'Preview team view':'Team access';
   $('#inbox').hidden=!token;
   $('#inbox').textContent='Requests ('+rows.filter(e=>e.status==='pending').length+')';
   $('.legend').hidden=!online;
   $('.connection').textContent=demo?'Preview only · Sample dates. Use fictional details. Changes clear on reload.':!online?'Live dates unavailable. Pick a day to check by WhatsApp.':token?'Private team view · Tap a date to manage it.':'';
 }
 async function refresh(){
   const n=++requestNo;
   try{
     const response=await api();
     if(n!==requestNo)return;
     ({today,last,events:rows}=response);online=true;
   }catch{
     if(n!==requestNo)return;
     rows=[];online=false;
   }
   draw();
 }
 function signOut(){
   clearTimeout(timeout);token='';rows=[];online=false;month=today.slice(0,7);
   modal.close();$('.content').replaceChildren();draw();refresh();
 }
 function panel(title,body,tag='Event calendar'){
   show(`<div class="panel booking"><div class="mini">${tag}</div><h2 id="modal-title">${h(title)}</h2>${body}<p class="error" role="alert"></p></div>`);
 }
 function login(){
   panel('Team access',demo?'<p>Try managing sample bookings. No live records are connected.</p><button id="enter" class="btn wine">Open demo calendar</button>':
   '<form id="team-login"><label>Private access key<input type="password" name="key" required autocomplete="current-password"></label><button class="btn wine">Sign in</button></form>');
   const enter=async key=>{
     try{
       const response=await api(null,key);
       if(!modal.open||!$('#enter,#team-login'))return;
       ++requestNo;token=key;rows=response.events;online=true;draw();modal.close();
       timeout=setTimeout(signOut,15*60*1000);
     }catch(err){if($('.error'))$('.error').textContent=err.message}
   };
   if(demo)$('#enter').onclick=()=>enter('demo');
   else $('#team-login').onsubmit=e=>{e.preventDefault();enter(e.target.elements.key.value.trim())};
 }
 function requests(){
   const pending=rows.filter(e=>e.status==='pending');
   panel('Requests',pending.length?pending.map(e=>`<button data-pick="${e.day}" class="request-row">${pretty(e.day)}<br>${h(e.name)} · ${h(e.occasion)}</button>`).join(''):'<p>No pending requests.</p>','Team calendar');
 }
 function inspect(day){
   const entry=rowFor(day),status=state(day),date=pretty(day);
   if(status==='unknown'){panel(date,'<p>Please check this date with our team.</p>'+cta('Hi Vellora, are you available on '+date+'?'));return}
   if(!entry && day>=today)return booking(day,token?'book':'request');
   if(!entry)return;
   if(!token){
     const next=nextOpen(day);
     panel(date,`<p>${status==='pending'?'Another request is awaiting confirmation. Ask us about the waiting list.':'We’re unavailable on this day.'}</p>
       ${next?`<button class="btn wine" data-pick="${next}">Next open · ${pretty(next,{day:'numeric',month:'short',year:'numeric'})} ${icon('arrow')}</button>`:''}
       ${cta('Hi Vellora, please let me know if '+date+' becomes available.','Ask about this date')}`,labels[status]);
     return;
   }
   const digits=(entry.phone||'').replace(/\D/g,'');
   const num=digits.length===10?'91'+digits:digits;
   const contact=entry.name?`<strong>${h(entry.name)}</strong><p>${h(entry.occasion)} · ${h(entry.venue||'Venue undecided')}</p>
     <p>${h(entry.phone)}</p>
     ${demo?'':`<div class="contact-row"><a href="tel:+${num}">Call customer</a><a href="https://wa.me/${num}" target="_blank" rel="noopener">WhatsApp</a></div>`}`:'';
   panel(date,`${contact}<p>${h(entry.details)}</p>
   ${status==='pending'&&day>=today?'<button id="confirm-day" class="btn wine">Confirm booking</button>':''}
   <button class="btn outline" id="release">Release date</button>`,labels[status]+' · Private');
   if($('#confirm-day'))$('#confirm-day').onclick=e=>saveDay({day,action:'confirm',version:entry.version},e.currentTarget);
   $('#release').onclick=()=>{
     panel('Release this date?',`<p>This removes the saved record for ${date} and reopens the day if it’s still upcoming.</p><button class="btn wine" id="yes-release">Remove record</button><button class="btn outline" data-pick="${day}">Keep record</button>`);
     $('#yes-release').onclick=e=>saveDay({day,action:'release',version:entry.version},e.currentTarget);
   };
 }
 function booking(day,action){
   const block=action==='block',customer=action==='request';
   const choices=[...filters.slice(1),'Wedding management','Baby shower','Other'];
   const ideas=customer?[...saved].map(id=>find(id).name).join(', '):'';
   panel(pretty(day),`
     ${demo?'<p>Preview only. Use sample contact details.</p>':''}
     ${customer?'<p>We’ll contact you to confirm the venue, price and booking.</p>':`<button id="switch-book" class="switch">${block?'Add a booking instead':'Block this day instead'}</button>`}
     <form id="day-form">
       ${block?'':`<div class="fields">
         <label>Name<input name="name" autocomplete="name" required maxlength="80"></label>
         <label>Mobile number<input name="phone" type="tel" inputmode="tel" maxlength="22" autocomplete="tel" placeholder="+91" required></label>
         <label>Event<select name="occasion" required><option value="">Select event</option>${choices.map(t=>'<option>'+t+'</option>').join('')}</select></label>
         <label>Venue or town<input name="venue" placeholder="Optional" maxlength="150"></label>
       </div>`}
       <label>${block?'Private reason':'Details (optional)'}<textarea name="details" maxlength="700" placeholder="${block?'Travel or setup':'Event time, budget, colours…'}">${ideas?'Shortlist · '+h(ideas):''}</textarea></label>
       ${customer?'<small>Vellora will store these details to follow up on your request. Only the date status appears publicly.</small>':''}
       <button class="btn wine" type="submit">${block?'Block day':customer?'Request this date':'Save confirmed booking'}</button>
     </form>`,customer?'Available':block?'Close date':'New booking');
   if(!customer)$('#switch-book').onclick=()=>booking(day,block?'book':'block');
   $('#day-form').onsubmit=e=>{
     e.preventDefault();
     const data=Object.fromEntries(new FormData(e.target));
     if(!block&&(!data.name.trim()||!/^\+?[0-9]{8,15}$/.test(data.phone.replace(/[\s()-]/g,'')))){
       $('.error').textContent='Enter your name and a valid mobile number.';return;
     }
     saveDay({...data,day,action},e.target.querySelector('button'));
   };
 }
 async function saveDay(data,button){
   button.disabled=true;
   try{
     await api(data);
     month=data.day.slice(0,7);
     await refresh();
     if(!modal.open||!button.isConnected)return;
     if(data.action==='request'){
       panel(demo?'Sample request saved':'Request received',`<p>${pretty(data.day)} is marked as requested. ${demo?'This preview does not send requests.':'Your booking is pending team confirmation.'}</p>`+
       (demo?'':cta('Hi Vellora, I requested '+pretty(data.day)+' for a '+data.occasion+'. My name is '+data.name+'.','Follow up on WhatsApp')),'Pending');
     }else modal.close();
   }catch(err){
     if(err.code===409)await refresh();
     if(button.isConnected&&$('.error'))$('.error').textContent=err.message;
   }finally{button.disabled=false}
 }
 $('#earlier').onclick=()=>{month=monthShift(month,-1);draw()};
 $('#later').onclick=()=>{month=monthShift(month,1);draw()};
 $('#today').onclick=()=>{month=today.slice(0,7);draw()};
 $('#owner').onclick=()=>token?signOut():login();
 $('#inbox').onclick=requests;
 $('#reload').onclick=async()=>{await refresh();if(online&&!token&&!demo)$('.connection').textContent='Availability updated just now.'};
 $('#dates').onclick=e=>{const d=e.target.closest('[data-day]');if(d)inspect(d.dataset.day)};
 modal.addEventListener('click',e=>{
   const b=e.target.closest('[data-pick]');
   if(b){month=b.dataset.pick.slice(0,7);draw();inspect(b.dataset.pick)}
 });
 modal.addEventListener('close',()=>{if(!modal.open&&$('.booking'))$('.content').replaceChildren()});
 document.addEventListener('vellora-date',e=>{
   const {day,occasion,venue,notes}=e.detail;
   if(day<today||day>last){
     panel('Choose another date','<p>We take date requests up to two years ahead. Contact us for other dates.</p>'+cta('Could you check '+day+' for my event?'));
     return;
   }
   month=day.slice(0,7);draw();inspect(day);
   const fields=$('#day-form')?.elements;
   if(fields){
     fields.occasion.value=occasion;
     fields.venue.value=venue.slice(0,150);
     fields.details.value=notes.slice(0,700);
   }
 });
 function dock(){
   const box=$('#availability').getBoundingClientRect();
   $('.quick').classList.toggle('visible',box.bottom<90);
 }
 addEventListener('scroll',dock,{passive:true});dock();
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
 setInterval(()=>{if(!document.hidden&&!modal.open)refresh()},60000);
 draw();refresh();
})();
