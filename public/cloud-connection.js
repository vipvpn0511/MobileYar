/* MobileYar cloud connectivity — diagnostic only.
   This module never uploads, edits, or deletes local repair data. */
(() => {
  'use strict';
  const cfg = window.MOBILEYAR_CLOUD_CONFIG;
  if (!cfg || !cfg.url || !cfg.publishableKey) return;

  const $ = (tag, attrs = {}, text = '') => {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
    if (text) node.textContent = text;
    return node;
  };
  const button = $('button', {type:'button', 'aria-label':'وضعیت اتصال ابری موبایل‌یار'}, '☁️ اتصال ابری');
  button.id = 'my-cloud-open';
  button.style.cssText = 'position:fixed;z-index:25;top:calc(12px + env(safe-area-inset-top));left:12px;border:1px solid #78baff66;border-radius:18px;padding:9px 13px;background:#0b2850ee;color:#fff;font:700 12px Tahoma;box-shadow:0 6px 20px #0004';
  const panel = $('section', {id:'my-cloud-panel', role:'dialog', 'aria-modal':'true', 'aria-labelledby':'my-cloud-title'});
  panel.style.cssText = 'display:none;position:fixed;z-index:100001;inset:0;background:#020817d9;backdrop-filter:blur(8px);padding:18px;align-items:center;justify-content:center;direction:rtl;font-family:Tahoma,sans-serif';
  const card = $('div');
  card.style.cssText = 'width:min(100%,440px);max-height:85vh;overflow:auto;background:#0c1d3b;color:#f3f7ff;border:1px solid #75b8ff55;border-radius:24px;padding:20px;box-shadow:0 20px 70px #0009';
  const title = $('h2', {id:'my-cloud-title'}, '☁️ اتصال ابری موبایل‌یار');
  title.style.cssText='font-size:19px;margin:0 0 10px';
  const intro = $('p', {}, 'این مرحله فقط ارتباط برنامه با پروژه Supabase و وجود جدول‌های پایه را بررسی می‌کند. هیچ اطلاعات مشتری، عکس، امضا یا پرونده‌ای ارسال یا تغییر داده نمی‌شود.');
  intro.style.cssText='font-size:13px;line-height:2;color:#b9c9e6';
  const state = $('div', {id:'my-cloud-state', 'aria-live':'polite'}, 'هنوز بررسی نشده است');
  state.style.cssText='padding:13px;border-radius:14px;background:#ffffff10;margin:12px 0;font-size:13px;line-height:1.9';
  const details = $('p', {}, 'پروژه: '+new URL(cfg.url).host);
  details.style.cssText='font-size:11px;color:#93abd0;direction:ltr;text-align:left';
  const check = $('button', {type:'button'}, 'بررسی اتصال');
  check.style.cssText='width:100%;padding:13px;border:0;border-radius:14px;background:linear-gradient(135deg,#2676e8,#4da7ff);color:#fff;font-weight:700;font-size:14px;margin-top:8px';
  const close = $('button', {type:'button'}, 'بستن');
  close.style.cssText='width:100%;padding:12px;border:1px solid #ffffff30;border-radius:14px;background:transparent;color:#fff;margin-top:8px;font-size:14px';
  const note = $('p', {}, 'مرحله بعد از تأیید اتصال: ورود امن، ساخت حساب تعمیرگاه و طراحی همگام‌سازی آزمایشی با پیش‌نمایش و پشتیبان؛ اطلاعات محلی تا آن زمان دست‌نخورده می‌ماند.');
  note.style.cssText='font-size:12px;line-height:1.9;color:#9eb4d8;margin-bottom:0';
  card.append(title,intro,state,details,check,close,note);
  panel.append(card);
  document.body.append(button,panel);
  const show=()=>{panel.style.display='flex';close.focus()};
  const hide=()=>{panel.style.display='none';button.focus()};
  button.addEventListener('click',show);
  close.addEventListener('click',hide);
  panel.addEventListener('click',e=>{if(e.target===panel)hide()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&panel.style.display==='flex')hide()});

  check.addEventListener('click',async()=>{
    check.disabled=true;check.textContent='در حال بررسی…';
    state.textContent='در حال برقراری ارتباط امن با Supabase…';
    try {
      const endpoint=cfg.url.replace(/\/$/,'')+'/rest/v1/';
      const response=await fetch(endpoint,{
        method:'GET',
        headers:{apikey:cfg.publishableKey,Authorization:'Bearer '+cfg.publishableKey,Accept:'application/openapi+json'}
      });
      if(!response.ok) throw new Error('پاسخ سرور: '+response.status);
      const api=await response.json();
      const paths=api.paths||{};
      const expected=['/shops','/shop_members','/shop_settings','/repair_records'];
      const missing=expected.filter(path=>!Object.prototype.hasOwnProperty.call(paths,path));
      if(missing.length) {
        state.textContent='سرور در دسترس است، اما بعضی جدول‌ها در API دیده نمی‌شوند: '+missing.join('، ')+'. تنظیمات API و اجرای migration را بررسی می‌کنیم.';
        state.style.background='#6b4a151f';
      } else {
        state.textContent='✅ اتصال به Supabase موفق است. هر چهار جدول پایه از API شناسایی شدند. هنوز ورود کاربر و همگام‌سازی اطلاعات فعال نشده است.';
        state.style.background='#087b552b';
      }
    } catch(error) {
      state.textContent='❌ اتصال کامل نشد: '+(error&&error.message?error.message:'خطای ناشناخته')+'. اینترنت و آدرس پروژه را بررسی کن.';
      state.style.background='#8b263022';
    } finally {
      check.disabled=false;check.textContent='بررسی دوباره اتصال';
    }
  });
})();
