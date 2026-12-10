/* MobileYar shared Supabase account login.
   Authenticates users and provisions/loads their shop membership only.
   It does NOT sync or upload repair records. */
(() => {
  'use strict';
  const cfg = window.MOBILEYAR_CLOUD_CONFIG;
  if (!cfg || !cfg.url || !cfg.publishableKey) return;
  const ROOT = cfg.url.replace(/\/$/, '');
  const STORE = 'mobileyar_cloud_session_v1';
  const $ = (tag, attrs = {}, text = '') => {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
    if (text) node.textContent = text;
    return node;
  };
  const style = (node, css) => { node.style.cssText = css; return node; };
  const button = style($('button', {type:'button', 'aria-label':'ورود به حساب ابری موبایل‌یار'}, '☁️ حساب ابری'), 'position:fixed;z-index:25;top:calc(12px + env(safe-area-inset-top));left:12px;border:1px solid #78baff66;border-radius:18px;padding:9px 13px;background:#0b2850ee;color:#fff;font:700 12px Tahoma;box-shadow:0 6px 20px #0004');
  button.id = 'my-cloud-open';
  const panel = style($('section', {id:'my-cloud-panel',role:'dialog','aria-modal':'true','aria-labelledby':'my-cloud-title'}), 'display:none;position:fixed;z-index:100001;inset:0;background:#020817eF;backdrop-filter:blur(8px);padding:18px;align-items:center;justify-content:center;direction:rtl;font-family:Tahoma,sans-serif');
  const card = style($('div'), 'width:min(100%,440px);max-height:88vh;overflow:auto;background:#0c1d3b;color:#f3f7ff;border:1px solid #75b8ff55;border-radius:24px;padding:20px;box-shadow:0 20px 70px #0009');
  const title = style($('h2',{id:'my-cloud-title'},'☁️ حساب مشترک موبایل‌یار'),'font-size:19px;margin:0 0 10px');
  const intro = style($('p',{},'با یک ایمیل و رمز ثابت می‌توانی روی دو دستگاه وارد همان حساب تعمیرگاه شوی. این بخش فعلاً فقط ورود و عضویت تعمیرگاه را فعال می‌کند؛ پرونده‌ها هنوز بین دستگاه‌ها همگام نمی‌شوند.'),'font-size:13px;line-height:2;color:#b9c9e6');
  const state = style($('div',{id:'my-cloud-state','aria-live':'polite'},'برای شروع وارد حساب شو یا حساب جدید بساز.'),'padding:13px;border-radius:14px;background:#ffffff10;margin:12px 0;font-size:13px;line-height:1.9;white-space:pre-wrap');
  const emailLabel = style($('label',{},'ایمیل'),'display:block;font-size:12px;color:#b9c9e6');
  const email = style($('input',{type:'email',autocomplete:'email',placeholder:'name@example.com'}),'width:100%;padding:12px;margin:6px 0 12px;border:1px solid #ffffff30;border-radius:12px;background:#ffffff0d;color:#fff;font:14px Tahoma;direction:ltr');
  const passLabel = style($('label',{},'رمز عبور (حداقل ۶ کاراکتر)'),'display:block;font-size:12px;color:#b9c9e6');
  const pass = style($('input',{type:'password',autocomplete:'current-password',placeholder:'رمز عبور'}),'width:100%;padding:12px;margin:6px 0 12px;border:1px solid #ffffff30;border-radius:12px;background:#ffffff0d;color:#fff;font:14px Tahoma');
  const shopLabel = style($('label',{},'نام تعمیرگاه (فقط برای ساخت حساب جدید)'),'display:block;font-size:12px;color:#b9c9e6');
  const shop = style($('input',{type:'text',autocomplete:'organization',placeholder:'مثلاً تعمیرگاه موبایل علی'}),'width:100%;padding:12px;margin:6px 0 12px;border:1px solid #ffffff30;border-radius:12px;background:#ffffff0d;color:#fff;font:14px Tahoma');
  const primary = style($('button',{type:'button'},'ورود به حساب'),'width:100%;padding:13px;border:0;border-radius:14px;background:linear-gradient(135deg,#2676e8,#4da7ff);color:#fff;font-weight:700;font-size:14px;margin-top:5px');
  const toggle = style($('button',{type:'button'},'حساب جدید می‌خواهم'),'width:100%;padding:11px;border:1px solid #ffffff30;border-radius:14px;background:transparent;color:#c9dcff;margin-top:8px;font-size:13px');
  const logout = style($('button',{type:'button'},'خروج از حساب'),'display:none;width:100%;padding:11px;border:1px solid #ff8a8a66;border-radius:14px;background:#8b263022;color:#ffb5b5;margin-top:8px;font-size:13px');
  const close = style($('button',{type:'button'},'بستن'),'width:100%;padding:11px;border:1px solid #ffffff30;border-radius:14px;background:transparent;color:#fff;margin-top:8px;font-size:13px');
  const note = style($('p',{},'نکته: اگر تأیید ایمیل در تنظیمات Supabase روشن باشد، بعد از ثبت‌نام باید ایمیلت را تأیید کنی و سپس وارد شوی. رمز را با کسی به‌جز دستگاه مورد اعتمادت به اشتراک نگذار.'),'font-size:11px;line-height:1.9;color:#9eb4d8;margin-bottom:0');
  card.append(title,intro,state,emailLabel,email,passLabel,pass,shopLabel,shop,primary,toggle,logout,close,note);
  panel.append(card);
  document.body.append(button,panel);

  let mode = 'login';
  let session = null;
  let shopInfo = null;
  try { session = JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (_) { session = null; }
  const save = value => { session=value; if(value) localStorage.setItem(STORE,JSON.stringify(value)); else localStorage.removeItem(STORE); };
  const say = (message, good=false) => { state.textContent=message; state.style.background=good?'#087b552b':'#ffffff10'; };
  const headers = token => ({apikey:cfg.publishableKey,Authorization:'Bearer '+(token||cfg.publishableKey),'Content-Type':'application/json'});
  async function auth(path, body) {
    const response=await fetch(ROOT+'/auth/v1/'+path,{method:'POST',headers:headers(),body:JSON.stringify(body)});
    const data=await response.json().catch(()=>({}));
    if(!response.ok) throw new Error(data.msg||data.message||data.error_description||data.error||('خطای سرور '+response.status));
    return data;
  }
  async function api(path, options={}, retry=true) {
    if(!session||!session.access_token) throw new Error('ابتدا وارد حساب شو.');
    const response=await fetch(ROOT+path,{...options,headers:{...headers(session.access_token),...(options.headers||{})}});
    if(response.status===401 && retry && session.refresh_token) {
      const fresh=await auth('token?grant_type=refresh_token',{refresh_token:session.refresh_token});
      save(fresh);
      return api(path,options,false);
    }
    const raw=await response.text();
    if(!response.ok) throw new Error(raw||('خطای سرور '+response.status));
    return raw?JSON.parse(raw):null;
  }
  async function loadShop() {
    const memberships=await api('/rest/v1/shop_members?select=shop_id,role&user_id=eq.'+encodeURIComponent(session.user.id));
    if(memberships && memberships.length) {
      const m=memberships[0];
      const shops=await api('/rest/v1/shops?select=id,name,slug&id=eq.'+encodeURIComponent(m.shop_id));
      shopInfo={...(shops&&shops[0]||{id:m.shop_id,name:'تعمیرگاه شما'}),role:m.role};
      return shopInfo;
    }
    const shopName=(shop.value||'تعمیرگاه من').trim();
    if(shopName.length<2) throw new Error('نام تعمیرگاه را حداقل دو حرف وارد کن.');
    const slug='shop-'+session.user.id.replace(/-/g,'').slice(0,12)+'-'+Math.random().toString(36).slice(2,7);
    const created=await api('/rest/v1/rpc/create_shop',{method:'POST',body:JSON.stringify({shop_name:shopName,shop_slug:slug})});
    shopInfo={id:created,name:shopName,role:'owner'};
    return shopInfo;
  }
  function renderLoggedIn() {
    if(!session||!session.access_token) return;
    email.value=session.user.email||'';
    pass.value='';
    shop.value=shopInfo&&shopInfo.name||'';
    email.disabled=true; pass.style.display='none'; passLabel.style.display='none'; shop.style.display='none'; shopLabel.style.display='none';
    primary.style.display='none'; toggle.style.display='none'; logout.style.display='block';
    say('✅ وارد حساب شدی\nایمیل: '+(session.user.email||'')+'\nتعمیرگاه: '+(shopInfo&&shopInfo.name||'')+'\nنقش: '+(shopInfo&&shopInfo.role||''),true);
    button.textContent='☁️ حساب: متصل';
  }
  function renderLoggedOut() {
    email.disabled=false; pass.style.display='block'; passLabel.style.display='block'; shop.style.display=mode==='signup'?'block':'none'; shopLabel.style.display=mode==='signup'?'block':'none';
    primary.style.display='block'; toggle.style.display='block'; logout.style.display='none';
    primary.textContent=mode==='signup'?'ثبت‌نام و ساخت تعمیرگاه':'ورود به حساب';
    toggle.textContent=mode==='signup'?'قبلاً حساب دارم؛ ورود':'حساب جدید می‌خواهم';
    button.textContent='☁️ حساب ابری';
  }
  function publishCloudContext() {
    window.MOBILEYAR_CLOUD_API = { api, get session(){ return session; }, get shop(){ return shopInfo; }, get user(){ return session && session.user || null; } };
    window.dispatchEvent(new CustomEvent('mobileyar:cloud-ready', {detail:{api, shop:shopInfo, user:session && session.user || null}}));
  }
  async function finishLogin(data) {
    if(!data.access_token||!data.user) throw new Error('ورود کامل نشد. اگر تازه ثبت‌نام کردی، ایمیلت را تأیید کن و دوباره وارد شو.');
    save(data);
    const s=await loadShop();
    renderLoggedIn();
  }
  primary.addEventListener('click',async()=>{
    const e=email.value.trim().toLowerCase(), p=pass.value;
    if(!e||!e.includes('@')) return say('ایمیل معتبر وارد کن.');
    if(p.length<6) return say('رمز عبور باید حداقل ۶ کاراکتر باشد.');
    primary.disabled=true; primary.textContent='در حال اتصال…';
    try {
      if(mode==='signup') {
        const created=await auth('signup',{email:e,password:p,data:{full_name:e.split('@')[0]}});
        if(!created.access_token) {
          say('ثبت‌نام انجام شد. اگر پیام تأیید ایمیل دریافت کردی، آن را تأیید کن و سپس از حالت ورود وارد شو.',true);
          mode='login'; renderLoggedOut(); return;
        }
        await finishLogin(created);
      } else {
        const data=await auth('token?grant_type=password',{email:e,password:p});
        await finishLogin(data);
      }
    } catch(err) { save(null); say('❌ '+(err.message||'خطای نامشخص')); }
    finally { primary.disabled=false; if(primary.style.display!=='none') primary.textContent=mode==='signup'?'ثبت‌نام و ساخت تعمیرگاه':'ورود به حساب'; }
  });
  toggle.addEventListener('click',()=>{mode=mode==='login'?'signup':'login';renderLoggedOut();say(mode==='signup'?'ایمیل، رمز و نام تعمیرگاه را وارد کن.':'با ایمیل و رمز قبلی وارد شو.');});
  logout.addEventListener('click',async()=>{try{if(session&&session.access_token) await fetch(ROOT+'/auth/v1/logout',{method:'POST',headers:headers(session.access_token)});}catch(_){}save(null);shopInfo=null;mode='login';renderLoggedOut();say('از حساب خارج شدی.');});
  const show=()=>{panel.style.display='flex';if(session&&session.access_token){loadShop().then(()=>{publishCloudContext();renderLoggedIn()}).catch(e=>{save(null);renderLoggedOut();say('نشست قبلی معتبر نیست: '+e.message);});}else renderLoggedOut();close.focus();};
  const hide=()=>{panel.style.display='none';button.focus();};
  button.addEventListener('click',show);close.addEventListener('click',hide);
  panel.addEventListener('click',e=>{if(e.target===panel)hide();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&panel.style.display==='flex')hide();});
  if(session&&session.access_token) button.textContent='☁️ حساب: متصل';
})();
