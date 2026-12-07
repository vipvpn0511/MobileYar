/* MobileYar Phase 6 — welcome access, resilient PIN, native biometrics, customer consent/signature, warranty and QC */
(()=>{
'use strict';
const $=s=>document.querySelector(s),toastSafe=m=>{try{toast(m)}catch(e){console.warn(m,e)}};
const addDays=(value,days)=>{if(!value)return '';const d=new Date(value+'T12:00:00');d.setDate(d.getDate()+Math.max(0,Number(days)||0));return iso(d)};
const checks=[['touch','تاچ صفحه'],['display','تصویر و روشنایی'],['charge','شارژ و سوکت'],['speaker','بلندگو و مکالمه'],['mic','میکروفون'],['camera','دوربین‌ها'],['network','آنتن و سیم‌کارت'],['wifi','وای‌فای و بلوتوث'],['buttons','دکمه‌ها و ویبره'],['sensors','حسگرها و اثر انگشت']];
const terms='اینجانب پس از مطالعه قوانین پذیرش، وضعیت ظاهری و لوازم همراه دستگاه را تأیید می‌کنم. اطلاعات و رمزهای دستگاه فقط در حد نیاز تعمیر استفاده می‌شوند. مسئولیت تهیه نسخه پشتیبان از اطلاعات شخصی بر عهده مشتری است. هزینه نهایی و موارد خارج از تعمیر با هماهنگی مشتری انجام می‌شود.';
let sigDrawn=false;
function signatureUI(c){
 const old=c&&c.signature?'<div class="it" style="display:block"><small>امضای ثبت‌شده قبلی</small><img alt="امضای قبلی مشتری" src="'+c.signature+'" style="display:block;max-width:100%;height:90px;object-fit:contain;background:#fff;border-radius:10px;margin-top:8px"></div>':'';
 return '<section id="my6-consent" style="margin:14px 0;padding:14px;border:1px solid var(--bd);border-radius:18px;background:var(--cd)"><h3 style="margin:0 0 8px">📄 قوانین پذیرش و رضایت مشتری</h3><div style="max-height:150px;overflow:auto;line-height:2;font-size:13px;color:var(--mu);padding:10px;border-radius:12px;background:rgba(127,160,210,.08)">'+terms+'</div><label style="display:flex;gap:8px;align-items:flex-start;margin:12px 0;color:var(--tx)"><input id="my6-terms" type="checkbox" style="width:20px;height:20px;margin:0" '+(c&&c.termsAcceptedAt?'checked':'')+'> متن قوانین را خواندم و می‌پذیرم.</label>'+old+'<b style="display:block;margin:10px 0 6px">امضای مشتری با انگشت</b><canvas id="my6-sign" aria-label="محل امضای مشتری" style="display:block;width:100%;height:145px;background:#fff;border:1px dashed #7da7d9;border-radius:14px;touch-action:none"></canvas><div class="row"><button type="button" class="btn s" id="my6-clear">پاک کردن امضا</button><small style="align-self:center;color:var(--mu)">روی صفحه امضا کن</small></div></section>';
}
function initSignature(){
 const canvas=$('#my6-sign');if(!canvas)return;sigDrawn=false;
 const ratio=Math.max(1,Math.min(2,window.devicePixelRatio||1)),w=Math.max(300,canvas.clientWidth||320),h=145;
 canvas.width=w*ratio;canvas.height=h*ratio;const ctx=canvas.getContext('2d');ctx.scale(ratio,ratio);ctx.lineWidth=2.8;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#123b73';
 let active=false;const pos=e=>{const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*w/r.width,y:(e.clientY-r.top)*h/r.height}};
 canvas.addEventListener('pointerdown',e=>{active=true;sigDrawn=true;canvas.setPointerCapture?.(e.pointerId);const p=pos(e);ctx.beginPath();ctx.moveTo(p.x,p.y)});
 canvas.addEventListener('pointermove',e=>{if(!active)return;const p=pos(e);ctx.lineTo(p.x,p.y);ctx.stroke()});
 const end=()=>{active=false};canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
 $('#my6-clear')?.addEventListener('click',()=>{ctx.clearRect(0,0,w,h);sigDrawn=false});
}
const baseE=window.E;
if(typeof baseE==='function')window.E=function(id){
 baseE(id);const c=id?D.c.find(x=>x.id==id):null,sh=$('#sh');if(!sh||!sh.innerHTML.includes('onclick="SV('))return;
 const marker='<button class="btn" onclick="SV(';if(sh.innerHTML.includes(marker))sh.innerHTML=sh.innerHTML.replace(marker,signatureUI(c)+marker);
 initSignature();
};
function acceptanceSmsText(c){
 const digits=v=>String(v||'').replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
 const shop=typeof nm==='function'?nm():'موبایل‌یار';
 const lines=['سلام '+c.name+' عزیز 🌹','دستگاه شما با موفقیت در تعمیرگاه '+shop+' پذیرش شد.','شماره رسید: '+c.id,'دستگاه: '+[c.brand,c.dev].filter(Boolean).join(' '),'وضعیت: پذیرش اولیه','از اعتماد شما سپاسگزاریم.'];
 if(D.shop&&D.shop.a)lines.push('آدرس: '+D.shop.a);
 if(D.shop&&D.shop.p)lines.push('تلفن: '+D.shop.p);
 return lines.filter(Boolean).join('\n');
}
window.MY6AskAcceptanceSms=function(id){
 const c=D.c.find(x=>x.id==id);if(!c||!c.phone)return;
 document.getElementById('my6-sms-confirm')?.remove();
 const overlay=document.createElement('div');overlay.id='my6-sms-confirm';
 overlay.style.cssText='position:fixed;inset:0;z-index:100000;background:rgba(3,10,28,.76);display:flex;align-items:center;justify-content:center;padding:18px;backdrop-filter:blur(8px)';
 const panel=document.createElement('section');panel.style.cssText='width:min(100%,440px);max-height:88vh;overflow:auto;background:var(--bg,#071936);color:var(--tx,#fff);border:1px solid var(--bd,rgba(255,255,255,.2));border-radius:22px;padding:18px;box-shadow:0 20px 70px rgba(0,0,0,.4)';
 const title=document.createElement('h3');title.textContent='📩 پیام پذیرش برای مشتری';title.style.cssText='margin:0 0 8px;font-size:18px';
 const info=document.createElement('p');info.textContent='برای '+c.name+' · '+c.phone+' · رسید '+c.id;info.style.cssText='font-size:13px;color:var(--mu,#9db0d6);margin:0 0 12px';
 const hint=document.createElement('p');hint.textContent='متن پیام را در صورت نیاز ویرایش کن. با تأیید، برنامه پیامک گوشی باز می‌شود؛ ارسال نهایی را داخل برنامه پیامک انجام بده.';hint.style.cssText='font-size:12px;line-height:1.9;color:var(--mu,#9db0d6);margin:0 0 8px';
 const area=document.createElement('textarea');area.value=acceptanceSmsText(c);area.rows=7;area.style.cssText='width:100%;resize:vertical;min-height:150px;padding:12px;border-radius:14px;border:1px solid var(--bd,rgba(255,255,255,.2));background:var(--cd,rgba(255,255,255,.08));color:var(--tx,white);font:14px/1.9 Tahoma,sans-serif;direction:rtl';
 const actions=document.createElement('div');actions.style.cssText='display:flex;gap:8px;margin-top:12px';
 const send=document.createElement('button');send.type='button';send.textContent='تأیید و باز کردن پیامک';send.style.cssText='flex:1;padding:12px;border:0;border-radius:12px;background:#1769e8;color:white;font: bold 14px Tahoma';
 const cancel=document.createElement('button');cancel.type='button';cancel.textContent='فعلاً نه';cancel.style.cssText='padding:12px 16px;border:1px solid var(--bd,rgba(255,255,255,.2));border-radius:12px;background:transparent;color:var(--tx,white);font:14px Tahoma';
 cancel.onclick=()=>overlay.remove();
 send.onclick=()=>{
  const number=String(c.phone||'').replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^0-9+]/g,'');
  if(!number){toastSafe('شماره مشتری معتبر نیست');return}
  const link=document.createElement('a');link.href='sms:'+number+'?body='+encodeURIComponent(area.value);link.style.display='none';document.body.appendChild(link);link.click();link.remove();overlay.remove();
  c.smsComposerOpenedAt=new Date().toISOString();c.smsMessageText=area.value;c.smsStatus='composer_opened';c.smsStatusAt=c.smsComposerOpenedAt;
  D.pendingAcceptanceSms={customerId:c.id,openedAt:c.smsComposerOpenedAt};save();window.MY6SmsBackgroundSeen=false;
 };
 actions.append(send,cancel);panel.append(title,info,hint,area,actions);overlay.appendChild(panel);
 overlay.addEventListener('click',e=>{if(e.target===overlay)overlay.remove()});
 document.body.appendChild(overlay);
};
const baseSV=window.SV;
if(typeof baseSV==='function')window.SV=function(id){
 const c=id?D.c.find(x=>x.id==id):null,canvas=$('#my6-sign'),termsOk=$('#my6-terms')?.checked;
 if(!$('#f_name')?.value.trim())return toastSafe('نام مشتری را وارد کن');
 const imei=($('#f_imei')?.value||'').replace(/\D/g,'');if(imei&&imei.length!==15)return toastSafe('IMEI باید ۱۵ رقم باشد');
 if(!id&&!termsOk)return toastSafe('برای ثبت پذیرش، تأیید قوانین مشتری الزامی است');
 if(!id&&!sigDrawn)return toastSafe('امضای مشتری را روی صفحه ثبت کن');
 if(sigDrawn&&!termsOk)return toastSafe('برای ثبت امضا، تأیید قوانین مشتری الزامی است');
 const signature=sigDrawn&&canvas?canvas.toDataURL('image/png'):c?.signature,oldLen=D.c.length;
 baseSV(id);if(D.c.length===oldLen&&!id)return;
 const record=id?D.c.find(x=>x.id==id):D.c[D.c.length-1];if(!record)return;
 if(signature){record.signature=signature;if(termsOk){record.termsText=terms;record.termsVersion='2026-12-07';record.termsAcceptedAt=record.termsAcceptedAt||new Date().toISOString();}}save();
 if(!id&&record.phone)window.setTimeout(()=>window.MY6AskAcceptanceSms(record.id),350);
};
const baseO=window.O;
if(typeof baseO==='function')window.O=function(id){
 baseO(id);const c=D.c.find(x=>x.id==id),anchor=$('#ph');if(!c||!anchor)return;
 const checksHtml=checks.map(([k,label])=>'<label style="display:flex;gap:8px;align-items:center;padding:7px 0;color:var(--tx)"><input type="checkbox" style="width:19px;height:19px;margin:0" '+(c.checks&&c.checks[k]?'checked':'')+' onchange="MY6Check('+id+',\''+k+'\',this.checked)">'+label+'</label>').join('');
 const warrantyStart=c.warrantyStart||((c.st==='del'&&c.dd)?c.dd:''),warrantyEnd=c.warrantyEnd||(warrantyStart?addDays(warrantyStart,c.warr):'');
 const status=warrantyEnd?(warrantyEnd>=today()?'فعال تا ':'پایان‌یافته در ')+jd(warrantyEnd):'شروع ضمانت پس از تحویل دستگاه ثبت می‌شود';
 const smsLabels={composer_opened:'فقط برنامه پیامک باز شده',user_confirmed_sent:'ارسال‌شده با تأیید کاربر',not_sent:'ارسال نشده'};const smsInfo=c.smsStatus?'<section class="nh-card" style="margin:12px 0;padding:14px"><h3 style="margin:0 0 8px">📩 وضعیت پیامک پذیرش</h3><div class="kv"><span>وضعیت</span><b>'+smsLabels[c.smsStatus]+'</b></div><div class="kv"><span>زمان ثبت</span><b>'+new Date(c.smsStatusAt||c.smsComposerOpenedAt).toLocaleString('fa-IR')+'</b></div></section>':'';anchor.insertAdjacentHTML('beforebegin',smsInfo+'<section class="nh-card" style="margin:12px 0;padding:14px"><h3 style="margin:0 0 8px">🧪 چک‌لیست تست قبل از تحویل</h3><p style="font-size:12px;color:var(--mu);margin:0 0 8px">موارد تست‌شده را علامت بزن؛ تغییرات خودکار ذخیره می‌شوند.</p>'+checksHtml+'<div class="kv"><span>وضعیت تست</span><b>'+checks.filter(([k])=>c.checks&&c.checks[k]).length+' از '+checks.length+' مورد</b></div></section><section class="nh-card" style="margin:12px 0;padding:14px"><h3 style="margin:0 0 8px">🛡️ ضمانت تعمیر</h3><div class="kv"><span>مدت ضمانت</span><b>'+fa(c.warr||0)+' روز</b></div><div class="kv"><span>وضعیت ضمانت</span><b>'+status+'</b></div>'+(warrantyStart?'<div class="kv"><span>شروع</span><b>'+jd(warrantyStart)+'</b></div>':'')+'</section>'+(c.signature?'<section class="nh-card" style="margin:12px 0;padding:14px"><h3 style="margin:0 0 8px">✍️ رضایت و امضای مشتری</h3><img src="'+c.signature+'" alt="امضای مشتری" style="width:100%;height:100px;object-fit:contain;background:#fff;border-radius:12px"><small style="color:var(--mu)">ثبت رضایت: '+(c.termsAcceptedAt?new Date(c.termsAcceptedAt).toLocaleString('fa-IR'):'—')+'</small></section>':''));
};
window.MY6SmsBackgroundSeen=false;
function my6AskSmsResult(){
 if(!window.MY6SmsBackgroundSeen||!D.pendingAcceptanceSms||document.hidden)return;
 const pending=D.pendingAcceptanceSms,record=D.c.find(x=>String(x.id)===String(pending.customerId));
 if(!record){delete D.pendingAcceptanceSms;save();return}
 if(document.getElementById('my6-sms-result'))return;
 const overlay=document.createElement('div');overlay.id='my6-sms-result';overlay.style.cssText='position:fixed;inset:0;z-index:100001;background:rgba(3,10,28,.78);display:flex;align-items:center;justify-content:center;padding:18px;backdrop-filter:blur(8px)';
 const panel=document.createElement('section');panel.style.cssText='width:min(100%,400px);background:var(--bg,#071936);color:var(--tx,#fff);border:1px solid var(--bd,rgba(255,255,255,.2));border-radius:20px;padding:20px;box-shadow:0 20px 70px rgba(0,0,0,.4)';
 const title=document.createElement('h3');title.textContent='📩 نتیجه پیامک پذیرش';title.style.cssText='margin:0 0 8px;font-size:18px';
 const info=document.createElement('p');info.textContent='برای '+record.name+' · رسید '+record.id+' پیامک باز شده بود. آیا دکمه ارسال را زدی؟';info.style.cssText='font-size:14px;line-height:1.9;color:var(--mu,#9db0d6)';
 const note=document.createElement('small');note.textContent='این ثبت بر اساس پاسخ توست؛ برنامه امکان تشخیص تحویل پیامک را ندارد.';note.style.cssText='display:block;line-height:1.8;color:var(--mu,#9db0d6);margin:8px 0 14px';
 const actions=document.createElement('div');actions.style.cssText='display:flex;gap:8px';
 const yes=document.createElement('button');yes.type='button';yes.textContent='بله، ارسال کردم';yes.style.cssText='flex:1;padding:12px;border:0;border-radius:12px;background:#159568;color:white;font:bold 14px Tahoma';
 const no=document.createElement('button');no.type='button';no.textContent='نه، ارسال نکردم';no.style.cssText='flex:1;padding:12px;border:1px solid var(--bd,rgba(255,255,255,.2));border-radius:12px;background:transparent;color:var(--tx,white);font:14px Tahoma';
 const finish=sent=>{const now=new Date().toISOString();record.smsStatus=sent?'user_confirmed_sent':'not_sent';record.smsStatusAt=now;record.smsUserConfirmed=true;delete D.pendingAcceptanceSms;save();overlay.remove();window.MY6SmsBackgroundSeen=false;toastSafe(sent?'وضعیت «ارسال‌شده با تأیید شما» ثبت شد':'وضعیت «ارسال‌نشده» ثبت شد')};
 yes.onclick=()=>finish(true);no.onclick=()=>finish(false);actions.append(yes,no);panel.append(title,info,note,actions);overlay.appendChild(panel);document.body.appendChild(overlay);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){window.MY6SmsBackgroundSeen=true;return}if(window.MY6SmsBackgroundSeen)setTimeout(my6AskSmsResult,700)});
window.addEventListener('focus',()=>{if(window.MY6SmsBackgroundSeen)setTimeout(my6AskSmsResult,700)});
window.addEventListener('pagehide',()=>{if(D.pendingAcceptanceSms)window.MY6SmsBackgroundSeen=true});
window.addEventListener('pageshow',()=>{if(window.MY6SmsBackgroundSeen)setTimeout(my6AskSmsResult,700)});
/* Recover a pending SMS question if Android recreated the app while the SMS composer was open. */
if(D.pendingAcceptanceSms){window.MY6SmsBackgroundSeen=true;window.setTimeout(my6AskSmsResult,900)}
window.MY6Check=(id,key,value)=>{const c=D.c.find(x=>x.id==id);if(!c)return;c.checks=c.checks||{};c.checks[key]=!!value;save();};
const baseST=window.ST;
if(typeof baseST==='function')window.ST=function(id,s){const c=D.c.find(x=>x.id==id);if(c&&s==='del'&&!c.warrantyStart){c.warrantyStart=today();c.warrantyEnd=addDays(c.warrantyStart,c.warr)}baseST(id,s)};
const baseRC=window.RC;
if(typeof baseRC==='function')window.RC=async function(id){
 await baseRC(id);const c=id<0?null:D.c.find(x=>x.id==id);if(!c?.signature||!window._rc?.url)return;
 try{
  const original=new Image();original.src=window._rc.url;await new Promise((resolve,reject)=>{original.onload=resolve;original.onerror=reject});
  const sign=new Image();sign.src=c.signature;await new Promise((resolve,reject)=>{sign.onload=resolve;sign.onerror=reject});
  const cv=document.createElement('canvas');cv.width=720;cv.height=original.height+220;const ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);ctx.drawImage(original,0,0);ctx.fillStyle='#e7eefb';ctx.fillRect(28,original.height+18,664,1);ctx.direction='rtl';ctx.textAlign='right';ctx.fillStyle='#173b83';ctx.font='bold 22px Tahoma';ctx.fillText('امضای مشتری و تأیید قوانین',670,original.height+58);ctx.drawImage(sign,390,original.height+72,260,125);window._rc.url=cv.toDataURL('image/png');const img=$('#sh img');if(img)img.src=window._rc.url;
 }catch(e){console.warn('signature receipt composition failed',e)}
};
window.MY6BioStatus=async()=>{const auth=window.MobileYarBiometricAuth;if(!auth)return {ok:false,message:'ماژول اثر انگشت هنوز بارگذاری نشده است'};try{const r=await auth.checkBiometry();return {ok:!!r.isAvailable,type:r.biometryType||'biometric',result:r}}catch(e){return {ok:false,message:e.message||'بررسی اثر انگشت ناموفق بود'}}};
window.MY6ToggleBio=async()=>{
 if(!D.pin)return toastSafe('ابتدا رمز ورود برنامه را تنظیم کن');
 if(D.bio){D.bio=0;save();R();return toastSafe('ورود با اثر انگشت خاموش شد')}
 const state=await window.MY6BioStatus();if(!state.ok)return toastSafe(state.message||'اثر انگشت روی این گوشی فعال یا قابل استفاده نیست');
 try{await window.MobileYarBiometricAuth.authenticate({reason:'تأیید فعال‌سازی ورود امن موبایل‌یار',allowDeviceCredential:false,androidTitle:'فعال‌سازی ورود با اثر انگشت',androidSubtitle:'انگشت ثبت‌شده روی گوشی را تأیید کن'});D.bio=1;save();R();toastSafe('ورود با اثر انگشت فعال شد')}
 catch(e){toastSafe('فعال‌سازی اثر انگشت لغو شد یا ناموفق بود')}
};
window.MY6BioLogin=async()=>{try{if(!window.MobileYarBiometricAuth)throw new Error('ماژول اثر انگشت بارگذاری نشده است');await window.MobileYarBiometricAuth.authenticate({reason:'ورود امن به موبایل‌یار',allowDeviceCredential:false,androidTitle:'ورود به موبایل‌یار',androidSubtitle:'اثر انگشت خود را تأیید کن'});$('#lk')?.remove();LF=0;window._f=0}catch(e){if(e?.code!=='userCancel')toastSafe('تأیید اثر انگشت انجام نشد؛ با رمز وارد شو')}};
window.MY6Recover=async()=>{try{if(!window.MobileYarBiometricAuth)throw new Error('ماژول امنیتی بارگذاری نشده است');await window.MobileYarBiometricAuth.authenticate({reason:'برای بازیابی دسترسی، قفل خود گوشی را تأیید کن',allowDeviceCredential:true,androidTitle:'بازیابی دسترسی موبایل‌یار',androidSubtitle:'اثر انگشت یا رمز قفل خود گوشی'});delete D.pin;D.bio=0;save();$('#lk')?.remove();toastSafe('قفل برنامه برداشته شد؛ از تنظیمات رمز تازه بساز')}catch(e){toastSafe('بازیابی انجام نشد؛ قفل خود گوشی باید فعال باشد')}};
function attachLockActions(){const lock=$('#lk');if(!lock||lock.dataset.my6==='1')return;lock.dataset.my6='1';const row=document.createElement('div');row.style.cssText='width:min(100%,260px);display:grid;gap:8px;margin-top:6px';if(D.bio){const b=document.createElement('button');b.className='btn s';b.textContent='👆 ورود با اثر انگشت';b.onclick=window.MY6BioLogin;row.appendChild(b)}const recovery=document.createElement('button');recovery.className='btn s';recovery.textContent='بازیابی با قفل خود گوشی';recovery.onclick=window.MY6Recover;row.appendChild(recovery);lock.appendChild(row)}
/* Verify both legacy fallback hashes and modern SHA-256 PINs.
   Keep the old PIN usable on devices where WebCrypto became available after PIN creation. */
function mobileYarFallbackPin(v){return 'x'+[...String(v)].reduce((a,c)=>(a*31+c.charCodeAt(0))|0,7)}
async function mobileYarVerifyPin(v){
 const stored=String(D.pin||'');
 if(!stored)return false;
 if(stored.startsWith('x'))return mobileYarFallbackPin(v)===stored;
 try{return await HS(v)===stored}catch(e){console.warn('PIN verification failed',e);return false}
}
window.mobileYarVerifyPin=mobileYarVerifyPin;
window.LU=async function(){
 if(Date.now()<LF)return toastSafe('چند ثانیه صبر کن');
 const input=$('#lkp');if(!input)return;
 const value=typeof N2==='function'?N2(input.value):String(input.value||'').replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\\D/g,'');
 if(value&&await mobileYarVerifyPin(value)){
  if(String(D.pin||'').startsWith('x')){try{D.pin=await HS(value);save()}catch(e){console.warn('PIN hash upgrade skipped',e)}}
  $('#lk')?.remove();LF=0;window._f=0;return;
 }
 window._f=(window._f||0)+1;input.value='';
 if(window._f>=5){LF=Date.now()+3e4;window._f=0}
 toastSafe('رمز اشتباه است');
};
window.PC=async function(){
 if(!D.pin)return true;
 const input=$('#po'),value=input?(typeof N2==='function'?N2(input.value):String(input.value||'')):'';
 return !!value&&await mobileYarVerifyPin(value);
};
const baseLK=window.LK;if(typeof baseLK==='function')window.LK=function(){baseLK();attachLockActions()};
window.addEventListener('mobileyar:biometric-ready',attachLockActions);if($('#lk'))attachLockActions();
const baseS=window.S;if(typeof baseS==='function')window.S=function(){let html=baseS(),button='<button class="btn s" onclick="PN()">',extra='<button class="btn s" onclick="MY6ToggleBio()">👆 '+(D.bio?'خاموش کردن ورود با اثر انگشت':'فعال‌سازی اثر انگشت')+'</button>';html=html.replace(button,extra+button);return html.replace('<button class="btn s" onclick="WL()">نمایش صفحه خوش‌آمدی</button>','<button class="btn s" onclick="D.onb=0;save();WL(1)">نمایش دوباره صفحه خوش‌آمدگویی</button>')};
})();
