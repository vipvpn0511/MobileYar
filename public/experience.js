/* MobileYar visual dashboard, quick actions and local reminders. */
(() => {
  'use strict';
  D.reminders = Array.isArray(D.reminders) ? D.reminders : [];
  const escText = v => String(v || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icon = name => {
    const defs = '<defs><linearGradient id="b'+name+'" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#8bd8ff"/><stop offset=".48" stop-color="#268cff"/><stop offset="1" stop-color="#0750c7"/></linearGradient><linearGradient id="w'+name+'" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#c9ddf5"/></linearGradient><linearGradient id="g'+name+'" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff1a8"/><stop offset="1" stop-color="#f6a900"/></linearGradient><filter id="s'+name+'" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2.5"/></filter></defs>';
    const paths = {
      reminder:'<rect x="12" y="18" width="72" height="65" rx="12" fill="url(#wreminder)" stroke="#b8d4f4" stroke-width="2"/><rect x="12" y="13" width="72" height="20" rx="8" fill="url(#breminder)"/><path d="M27 8v14M48 8v14M69 8v14" stroke="#dbe8f8" stroke-width="6" stroke-linecap="round"/><g fill="url(#breminder)"><rect x="23" y="42" width="12" height="12" rx="3"/><rect x="42" y="42" width="12" height="12" rx="3"/><rect x="61" y="42" width="12" height="12" rx="3"/><rect x="23" y="61" width="12" height="12" rx="3"/></g><rect x="42" y="61" width="12" height="12" rx="3" fill="url(#greminder)"/><circle cx="69" cy="68" r="25" fill="url(#breminder)" stroke="#dcecff" stroke-width="4"/><circle cx="69" cy="68" r="18" fill="url(#wreminder)"/><path d="M69 56v13l9 5" fill="none" stroke="#1674df" stroke-width="4" stroke-linecap="round"/>',
      debt:'<path d="M15 35Q15 23 28 23H72Q84 23 84 36V69Q84 80 73 80H27Q15 80 15 68Z" fill="url(#bdebt)" stroke="#d8eaff" stroke-width="3"/><path d="M15 38h69" stroke="#c5e3ff" stroke-width="3"/><rect x="54" y="45" width="30" height="22" rx="6" fill="url(#wdebt)"/><circle cx="66" cy="56" r="4" fill="#287fe4"/><circle cx="32" cy="17" r="13" fill="url(#gdebt)" stroke="#fff1b8" stroke-width="2"/><path d="M32 9v16m-5-12h8q5 0 2 4l-9 5h10" stroke="#a56a00" stroke-width="2.6" fill="none" stroke-linecap="round"/>',
      partner:'<circle cx="34" cy="30" r="15" fill="url(#bpartner)" stroke="#d9edff" stroke-width="3"/><circle cx="67" cy="32" r="13" fill="url(#wpartner)" stroke="#b9d8fa" stroke-width="3"/><path d="M9 78q2-26 25-26t25 26" fill="url(#bpartner)" stroke="#d9edff" stroke-width="3"/><path d="M48 78q1-22 20-22t19 22" fill="url(#wpartner)" stroke="#b9d8fa" stroke-width="3"/>',
      income:'<ellipse cx="43" cy="70" rx="27" ry="10" fill="#0750b9" opacity=".22"/><path d="M16 49v19q0 11 27 11t27-11V49" fill="url(#bincome)" stroke="#d8edff" stroke-width="3"/><ellipse cx="43" cy="49" rx="27" ry="10" fill="url(#wincome)" stroke="#b8d8fb" stroke-width="3"/><path d="M29 43q0-9 14-9t14 9" fill="none" stroke="#f4b52b" stroke-width="5"/><path d="M73 53V17m-14 14 14-14 14 14" fill="none" stroke="#2b9d72" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="73" cy="17" r="5" fill="#b8ffe1"/>',
      expense:'<path d="M16 29v39q0 11 27 11t27-11V29" fill="url(#bexpense)" stroke="#d8edff" stroke-width="3"/><ellipse cx="43" cy="29" rx="27" ry="10" fill="url(#wexpense)" stroke="#b8d8fb" stroke-width="3"/><path d="M29 24q0-9 14-9t14 9" fill="none" stroke="#f4b52b" stroke-width="5"/><path d="M73 18v40m-14-14 14 14 14-14" fill="none" stroke="#e28a36" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="73" cy="58" r="5" fill="#ffe1b9"/>'
    };
    return '<svg viewBox="0 0 100 100" role="img" aria-hidden="true">'+defs+'<ellipse cx="50" cy="89" rx="35" ry="5" fill="#001b49" opacity=".16" filter="url(#s'+name+')"/>'+paths[name]+'</svg>';
  };
  window.MYICON = icon;
  window.MYDEBT = function(){
    const customers=D.c.filter(c=>c.st!=='can'&&(+c.price||0)>(+c.dep||0)).sort((a,b)=>(b.price-b.dep)-(a.price-a.dep));
    const partners=(D.pt||[]).map(p=>({p,b:PBL(p)})).filter(x=>x.b>0).sort((a,b)=>b.b-a.b);
    const customerTotal=customers.reduce((s,c)=>s+(+c.price||0)-(+c.dep||0),0);
    const partnerTotal=partners.reduce((s,x)=>s+x.b,0);
    const crows=customers.map(c=>'<div class="my-rem-row" onclick="O('+c.id+')"><div class="my-rem-copy"><b>'+escText(c.name)+'</b><small>#'+c.id+' · '+escText([c.brand,c.dev].filter(Boolean).join(' '))+'</small></div><b class="tag late">'+M(c.price-c.dep)+'</b></div>').join('');
    const prows=partners.map(x=>'<div class="my-rem-row" onclick="PTDETAIL('+x.p.id+')"><div class="my-rem-copy"><b>'+escText(x.p.name)+'</b><small>حساب همکار · '+escText(x.p.phone||'بدون شماره')+'</small></div><b class="tag wt">'+M(x.b)+'</b></div>').join('');
    sheet('<h2>بدهی و طلب‌ها</h2><div class="my-rem-summary"><b>'+fa(customers.length)+'</b><span>پرونده دارای مانده مشتری</span></div><div class="kv"><span>مانده مشتریان</span><b>'+M(customerTotal)+'</b></div><h3>مانده مشتریان</h3>'+(crows||'<p class="my-empty">مانده‌ای از مشتریان وجود ندارد.</p>')+'<h3 style="margin-top:18px">حساب همکاران</h3><div class="kv"><span>جمع مانده همکاران</span><b>'+M(partnerTotal)+'</b></div>'+(prows||'<p class="my-empty">مانده‌ای برای همکاران ثبت نشده.</p>')+'<button class="btn s" onclick="G(\'pt\')">ورود به پنل همکاران</button>');
  };
  window.MYREM = function(){
    const rows = D.reminders.slice().sort((a,b)=>a.when-b.when);
    const pending = rows.filter(x=>!x.done);
    const list = rows.map(x=>{
      const when = new Date(x.when).toLocaleString('fa-IR',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
      return '<div class="my-rem-row '+(x.done?'is-done':'')+'"><div class="my-rem-copy"><b>'+escText(x.title)+'</b><small>'+when+(x.person?' · '+escText(x.person):'')+(x.phone?' · '+escText(x.phone):'')+'</small></div><div class="my-rem-actions">'+(x.done?'': '<button onclick="MYRDONE('+x.id+')" aria-label="انجام شد">✓</button>')+'<button onclick="MYRNEW('+x.id+')" aria-label="ویرایش">✎</button><button onclick="MYRDEL('+x.id+')" aria-label="حذف">×</button></div></div>';
    }).join('');
    sheet('<div class="my-sheet-head"><div><h2>یادآوری‌های من</h2><small>قرارها و تماس‌های مهم تعمیرگاه</small></div><button class="my-close" onclick="X()">×</button></div><button class="btn" onclick="MYRNEW(0)">+ یادآوری جدید</button><div class="my-rem-summary"><b>'+fa(pending.length)+'</b><span>یادآوری در انتظار</span></div>'+ (list || '<p class="my-empty">هنوز یادآوری ثبت نکرده‌ای.</p>') );
  };
  window.MYRNEW = function(id){
    const x = id ? D.reminders.find(r=>r.id===id) : {title:'',person:'',phone:'',when:Date.now()+3600000};
    if(!x)return;
    const d=new Date(x.when), local=new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
    sheet('<h2>'+(id?'ویرایش یادآوری':'یادآوری جدید')+'</h2><label>موضوع یادآوری<input id="myr_title" maxlength="100" placeholder="مثلاً تماس با مشتری" value="'+escText(x.title)+'"></label><label>نام شخص<input id="myr_person" maxlength="80" placeholder="نام مشتری یا همکار" value="'+escText(x.person)+'"></label><label>شماره تماس (اختیاری)<input id="myr_phone" type="tel" inputmode="tel" value="'+escText(x.phone)+'"></label><label>تاریخ و ساعت<input id="myr_when" type="datetime-local" value="'+local+'"></label><button class="btn" onclick="MYRSAVE('+id+')">ذخیره یادآوری</button><button class="btn s" onclick="MYREM()">بازگشت</button>');
  };
  window.MYRSAVE = async function(id){
    const title=document.getElementById('myr_title')?.value.trim(),person=document.getElementById('myr_person')?.value.trim()||'',phone=document.getElementById('myr_phone')?.value.trim()||'',when=new Date(document.getElementById('myr_when')?.value||'').getTime();
    if(!title)return toast('موضوع یادآوری را وارد کن');
    if(!Number.isFinite(when)||when<=Date.now())return toast('تاریخ و ساعت باید در آینده باشد');
    const item={id:id||Date.now(),nid:id?(D.reminders.find(x=>x.id===id)?.nid||Math.floor(1000000000+Math.random()*1000000000)):Math.floor(1000000000+Math.random()*1000000000),title,person,phone,when,done:false};
    const i=D.reminders.findIndex(x=>x.id===id);
    if(i>=0)D.reminders[i]=item;else D.reminders.push(item);
    if(!save())return;
    MYREM();
    try { if(window.Capacitor?.Plugins?.LocalNotifications) { const p=await window.Capacitor.Plugins.LocalNotifications.requestPermissions(); if(p.display!=='granted'){toast('یادآوری ذخیره شد؛ برای اعلان سر ساعت، اجازه اعلان را فعال کن.');return;} await NT(0); } else { if('Notification' in window && Notification.permission!=='granted'){const p=await Notification.requestPermission();if(p!=='granted'){toast('یادآوری ذخیره شد؛ اما اجازه اعلان داده نشد.');return;}} MYRARM(); } }
    catch(e){toast('یادآوری ذخیره شد؛ اما فعال‌سازی اعلان ناموفق بود. مجوز اعلان را بررسی کن.');return;}
    toast('یادآوری ذخیره شد');
  };
  window.MYRDONE = async function(id){
    const x=D.reminders.find(r=>r.id===id);if(!x)return;x.done=true;save();MYREM();
    try{if(window.Capacitor?.Plugins?.LocalNotifications)await NT(0);else MYRARM()}catch(_){}
  };
  window.MYRDEL = async function(id){
    if(!confirm('این یادآوری حذف شود؟'))return;
    D.reminders=D.reminders.filter(r=>r.id!==id);save();MYREM();
    try{if(window.Capacitor?.Plugins?.LocalNotifications)await NT(0);else MYRARM()}catch(_){}
  };
  let webTimers=[];
  function MYRARM(){
    webTimers.forEach(clearTimeout);webTimers=[];
    if(window.Capacitor?.Plugins?.LocalNotifications)return;
    if(!('Notification' in window)||Notification.permission!=='granted')return;
    D.reminders.filter(r=>!r.done&&r.when>Date.now()).forEach(r=>{
      const delay=r.when-Date.now();if(delay<2147480000)webTimers.push(setTimeout(()=>{try{new Notification('یادآوری موبایل‌یار',{body:r.title+(r.person?' · '+r.person:''),icon:'./assets/icon.svg'});notifyBell()}catch(_){}},delay));
    });
  }
  function notifyBell(){
    const bell=document.querySelector('.my-bell');
    if(bell){bell.classList.remove('my-shake');void bell.offsetWidth;bell.classList.add('my-shake');setTimeout(()=>bell.classList.remove('my-shake'),1300);}
    try{
      const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
      const ctx=new AC(),gain=ctx.createGain(),osc=ctx.createOscillator();osc.type='sine';osc.frequency.setValueAtTime(880,ctx.currentTime);osc.frequency.setValueAtTime(1174,ctx.currentTime+.12);gain.gain.setValueAtTime(.0001,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.12,ctx.currentTime+.025);gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.42);osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+.44);osc.onended=()=>ctx.close();
    }catch(_){}
  }
  window.MYBellNotify=notifyBell;

  const oldNotes=window.notes;
  if(typeof oldNotes==='function')window.notes=function(){const list=oldNotes();D.reminders.filter(r=>!r.done&&r.when>Date.now()&&r.when-Date.now()<86400000).forEach(r=>list.push('⏰ یادآوری امروز: '+escText(r.title)+(r.person?' · '+escText(r.person):'')));return list;};
  const oldR=window.R;
  let previousNotes = typeof notes==='function' ? notes().join('|') : '';
  if(typeof oldR==='function')window.R=function(){const out=oldR.apply(this,arguments);let current='';try{current=notes().join('|')}catch(_){}if(current&&current!==previousNotes)notifyBell();previousNotes=current;return out;};
  const ln=window.Capacitor?.Plugins?.LocalNotifications;
  if(ln?.createChannel)ln.createChannel({id:'mobileyar-reminders',name:'یادآوری‌های موبایل‌یار',description:'یادآوری تماس‌ها و کارهای تعمیرگاه',importance:5,vibration:true,lights:true}).catch(()=>{});
  if(ln?.addListener)ln.addListener('localNotificationReceived',()=>notifyBell()).catch(()=>{});
  if(typeof window.R==='function')window.R();
  MYRARM();
})();