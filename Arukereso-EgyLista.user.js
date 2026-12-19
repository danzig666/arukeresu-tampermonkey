// ==UserScript==
// @name         Árukereső - Egyetlen ajánlatlista
// @namespace    local.arukereso.egylista
// @version      1.3.0
// @homepageURL  https://github.com/danzig666/arukeresu-tampermonkey
// @downloadURL  https://raw.githubusercontent.com/danzig666/arukeresu-tampermonkey/main/Arukereso-EgyLista.user.js
// @updateURL    https://raw.githubusercontent.com/danzig666/arukeresu-tampermonkey/main/Arukereso-EgyLista.user.js
// @description  A termékoldal összes betöltött ajánlata egy listában, szállítással együtt is rendezhető.
// @match        https://*.arukereso.hu/*
// @grant        GM_getValue
// @grant        GM_setValue
// @sandbox      DOM
// @run-at       document-end
// @noframes
// ==/UserScript==
(() => {
  'use strict';
  const all = (root, selector) => Array.from(root.querySelectorAll(selector));
  const txt = e => (e?.textContent || '').replace(/\s+/g,' ').trim();
  const number = s => Number(String(s).replace(/\s/g,'').replace(',','.'));

  const version='1.3.0';
  const product=()=>/-p\d+(?:\/|$)/i.test(document.location?.pathname||'') ||
    document.querySelector('#offer-list,.product-page-top,[itemtype$="/Product"]');
  let badge, panel, summary, counter, detail='', lastError='';
  function status(message,error=false){
    if(!product() && !document.querySelector('[data-ak-root]')) {badge?.remove();return;}
    if(!document.body || !document.createElement('div').attachShadow) return;
    if(!badge?.isConnected){
      badge=document.createElement('div');
      badge.id='ak-single-status';
      badge.style.cssText='all:initial!important;display:block!important;position:fixed!important;bottom:calc(12px + env(safe-area-inset-bottom,0px))!important;right:10px!important;z-index:2147483647!important';
      const shadow=badge.attachShadow({mode:'open'});
      const make=(tag,text,parent=shadow)=>{
        const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;
      };
      make('style',`
        button,section{font:600 14px/1.4 system-ui,sans-serif;color:white;background:#115f50;border:0;border-radius:12px;padding:10px;box-shadow:0 2px 9px #0003}
        button{cursor:pointer;min-height:42px}
        section{background:white;color:#163d34;width:min(285px,81vw);margin-bottom:6px;max-height:60vh;overflow:auto}
        section button{margin:4px 3px 4px 0}
        p{font-weight:400;overflow-wrap:anywhere}
        footer{display:flex;justify-content:flex-end;gap:4px}
      `);
      panel=make('section','');panel.hidden=true;
      make('strong','Árukereső · Egy lista '+version,panel);
      summary=make('p','',panel);
      for(const [id,title] of [['0','Olcsók elöl'],['total','Ár szállítással együtt']]){
        const btn=make('button',title,panel);
        btn.onclick=()=>{choose(id);panel.hidden=true;run();};
      }
      const retry=make('button','Újrakeresés',panel);
      retry.onclick=()=>run();
      const bar=make('footer','');
      counter=make('button','Egy lista',bar);
      counter.onclick=()=>{panel.hidden=!panel.hidden;};
      const close=make('button','×',bar);
      close.setAttribute('aria-label','Jelzés elrejtése az oldal újratöltéséig');
      close.onclick=()=>badge.style.setProperty('display','none','important');
      document.body.append(badge);
    }
    const label='Egy lista · '+message;
    if(counter.textContent!==label) counter.textContent=label;
    counter.style.background=error?'#944315':'#115f50';
    summary.textContent=detail+(lastError?' · '+lastError:'');
  }
  status('indul…');
  const style = document.createElement('style');
  style.textContent = [
    'h2.promoted', '.mpb-head', 'h2.product-header.more',
    '#quality-offers-description', '.quality-offers-description',
    '[data-single-empty]', '[data-single-copy]'
  ].map(s => '#offer-list[data-single-list] > '+s).join(',')+
    ',#offer-list [data-single-copy]{display:none!important}';
  (document.head || document.documentElement).append(style);

  const label = 'Ár szállítással együtt';
  const storeKey='offerOrder.v1';
  const valid=value=>['0','1','2','3','total'].includes(value);
  function readMode(){
    try {
      const value=GM_getValue(storeKey,'');
      if(valid(value)) return value;
    } catch (err) { console.warn('Árukereső: a rendezés nem olvasható',err); }
  }
  let saved=readMode(), totals=saved==='total', restore=true, replay=false;
  function choose(mode){
    if(!valid(mode) || replay) return;
    saved=mode;
    totals=mode==='total';
    restore=false;
    try { GM_setValue(storeKey,mode); }
    catch (err) { console.warn('Árukereső: a rendezés mentése sikertelen',err); }
  }
  function restoreNative(root,mode,current){
    if(!restore || !saved || totals || !root.querySelector('.optoffer')) return;
    if(document.readyState==='loading' || document.readyState==='interactive') return;
    const link=root.querySelector('#orderby-container a[data-akorderby="'+mode+'"]');
    const select=root.querySelector('#orderby-container select,select#orderby-container');
    if(!link && !select) return;
    restore=false;
    if(mode===current) return;
    // A távolságot és az értékelési sorrendet az oldal saját vezérlője tudja lekérni.
    replay=true;
    try {
      if(link) link.click();
      else if(all(select,'option').some(o=>o.value===mode)){
        select.value=mode;
        select.dispatchEvent(new Event('change',{bubbles:true}));
      }
    } finally { replay=false; schedule(); }
  }
  const format = new Intl.NumberFormat('hu-HU');
  style.textContent += ' #offer-list .ak-final{display:block;color:#126447;font:bold 14px/1.4 sans-serif;margin:4px 0;white-space:normal}'+
    '#offer-list .ak-final.unknown{color:#666;font-size:12px}'+
    '#orderby-container.ak-total-on li.selected:not(.ak-choice)>a{background:transparent;color:inherit;font-weight:normal}'+
    '#orderby-container.ak-total-on .ak-choice>a{font-weight:bold;color:#126447}'+
    '#orderby-container.ak-total-on #order-dropdown:after{content:" · Ár + szállítás"}'+
    'html[data-ak-merged] .product-page-top .featured-offers-top{display:none!important}'+
    '#offer-list .ak-mobile{display:inline-block;margin:8px 0;padding:8px 12px;white-space:normal;max-width:100%;height:auto;cursor:pointer}'+
    '#offer-list .ak-mobile[aria-pressed=true]{background:#126447;color:white}';

  style.textContent=style.textContent.replaceAll('#offer-list',':is(#offer-list,[data-ak-root])');
  function install(root) {
    const box = root.querySelector('#orderby-container');
    const menu = box?.querySelector('.dropdown-menu');
    box?.classList.toggle('ak-total-on',totals);
    if (menu && !menu.querySelector('.ak-choice')) {
      const li = document.createElement('li');
      li.className='ak-choice';
      const link=document.createElement('a');
      link.href='#';
      link.textContent=label;
      li.append(link);
      const first=menu.querySelector('[data-akorderby="0"]')?.closest('li');
      if(first) first.after(li); else menu.append(li);
    }
    const choice=menu?.querySelector('.ak-choice a');
    if(choice) choice.textContent=(totals?'✓ ':'')+label;
    let mobile=root.querySelector('.ak-mobile');
    if (!mobile) {
      mobile=document.createElement('button');
      mobile.type='button';
      mobile.className='ak-mobile btn btn-default';
      const form=root.querySelector('#offer-filter-form');
      if(form) form.after(mobile); else root.prepend(mobile);
    }
    mobile.textContent=totals?'✓ '+label+' · Kikapcsolás':label;
    mobile.setAttribute('aria-pressed',String(totals));
    if(!menu) mobile.style.display='block';
  }

  function shipping(row) {
    const info=row.querySelector('.delivery-info');
    const field=row.querySelector('[data-title^="Szállítási költség"],.delivery-cost,.shipping-cost');
    const text=field||info ? txt(field || info) :
      (row.innerText || txt(row)).split(/Összesen:|Legalább/)[0];
    if(/Ft\s*-?tól|felett|fölött|feltétel/i.test(text)) return Infinity;
    const fee=text.match(/\+\s*([\d .]+)\s*Ft/i) ||
      text.match(/([\d .]+)\s*Ft\s*szállítási díj/i) ||
      text.match(/(?:szállítási (?:díj|költség)|házhozszállítás)\s*:?\s*([\d .]+)\s*Ft/i) ||
      (field && text.match(/^([\d .]+)\s*Ft/i));
    if(fee && /\d/.test(fee[1])) return number(fee[1].replace(/\./g,''));
    if(/ingyenes\s*(?:házhoz|ki)?szállítás|szállítás\s*:?\s*ingyenes|díjmentes (?:ki|házhoz)?szállítás/i.test(text)) return 0;
    return Infinity;
  }

  function showTotal(x,best) {
    const parent=x.row.querySelector('.col-price,.row-price') || x.row;
    let el=x.row.querySelector('.ak-final');
    if(!totals){el?.remove();return;}
    if(!el){el=document.createElement('span');parent.append(el);}
    const known=Number.isFinite(x.total);
    el.className='ak-final'+(known?'':' unknown');
    const base=Math.round(x.price);
    let text=known?'Összesen: '+format.format(x.total)+' Ft':
      Number.isFinite(base)?'Legalább '+format.format(base)+' Ft · Szállítási díj ismeretlen':'Végösszeg nem ismert';
    if(!known && Number.isFinite(best) && base<best){
      text+=' · '+format.format(best-base)+' Ft alatti szállítással olcsóbb a legjobb ismert végösszegnél';
      el.style.color='#955000';
    } else el.style.color='';
    if(el.textContent!==text) el.textContent=text;
  }

  function parse(row) {
    const p = row.querySelector('[itemprop="price"],.row-price,.offer-price,[data-price],.price');
    const raw = p?.getAttribute('content') || p?.getAttribute('data-price') ||
      (txt(row.querySelector('.row-price') || p) || row.innerText || txt(row)).match(/\d[\d .\s]*(?=\s*Ft)/i)?.[0]?.replace(/\./g,'');
    const price = raw && number(raw)>0 ? number(raw) : Infinity;
    const shop = txt(row.querySelector('.shopname')) ||
      row.querySelector('.col-rating a.info')?.href || row.querySelector('.col-logo img')?.alt;
    const id = row.querySelector('[data-akjsid]')?.dataset.akjsid;
    const key = id && id !== '0' ? 'id:'+id : shop && isFinite(price)
      ? JSON.stringify([shop,price,txt(row.querySelector('h4')),txt(row.querySelector('.delivery-info'))]) : row;
    const stockText = txt(row.querySelector('.delivery-info')) || txt(row);
    const time = stockText.match(/(\d+)\s*(munkanap|nap|hét|óra)/i);
    const stock = /raktáron|készleten|azonnal/i.test(stockText) && !/nincs|nem elérhető/i.test(stockText)
      ? 0 : time ? +time[1] * (/hét/i.test(time[2])?7:/óra/i.test(time[2])?1/24:1) : Infinity;
    const dist = txt(row).match(/([\d]+(?:[.,]\d+)?)\s*(km|m)\b/i);
    const distance = dist ? number(dist[1]) * (dist[2].toLowerCase()==='km'?1000:1) : Infinity;
    const stars = row.querySelector('.review-stars');
    const rating = number(row.querySelector('[itemprop="ratingValue"]')?.getAttribute('content')) ||
      (stars && all(stars,'.star').reduce((n,s)=>n+(/half/i.test(s.className)?0.5:/empty|outline|inactive/i.test(s.className)?0:1),0)) || 0;
    const wrap=row.closest('.offer-wrap');
    const unit=wrap && wrap.querySelectorAll('.optoffer').length===1 && !wrap.contains(row.closest('[id^="offer-block-"]')) ? wrap : row;
    return {row,unit,key,price,stock,distance,rating,total:Math.round(price)+shipping(row)};
  }

  let timer;
  const priceSelector='[itemprop="price"],.row-price,.offer-price,[data-price],.price';
  const sellerSelector='[data-akjsid],.shopname,[itemprop="seller"],.jump-link,.jumplink-overlay,.fjump,.col-logo,a[href*="/outgoing/"],a[href*="/stores/"]';
  function discover(){
    let root=document.querySelector('#offer-list');
    const area=root || document.querySelector('#offers,.offer-list,[data-testid="offer-list"]') || document;
    let nodes=all(area,'.optoffer').filter(n=>!n.querySelector('.optoffer'));
    if(!nodes.length && product()){
      const found=new Set();
      for(const p of all(area,priceSelector)){
        if(p.closest('.product-page-top,.featured-offers-top,.ak-final,header,footer'))continue;
        for(let n=p.parentElement;n && n!==area && n!==document.body;n=n.parentElement){
          if(n.querySelectorAll('[itemprop="price"]').length>1 || n.querySelectorAll('[data-akjsid]').length>2) break;
          if(n.matches('[itemtype$="/Offer"],.offer-row,.offer-item,.offer-box,[data-offer-id]') ||
             (n.querySelector(sellerSelector) && (n.querySelector('.delivery-info,.delivery-cost,.shipping-cost,.shopname,[itemprop="seller"]') || /irány a bolt|bolt infó|szállítási díj/i.test(txt(n))))){
            found.add(n);break;
          }
        }
      }
      nodes=[...found].filter(n=>![...found].some(x=>x!==n && x.contains(n)));
      if(!root && nodes.length<2 && area===document) return null;
    }
    if(!nodes.length) return null;
    if(!root){
      root=area===document?nodes[0].parentElement:area;
      while(root && !nodes.every(n=>root.contains(n)))root=root.parentElement;
      if(!root || root===document.body || root===document.documentElement)return null;
    }
    root.setAttribute('data-ak-root','');
    return {root,nodes};
  }
  function merge() {
    lastError='';
    const data=discover();
    if(!data){
      document.documentElement.removeAttribute('data-ak-merged');
      detail='Ajánlatlista: '+all(document,'#offer-list').length+' · Sor: '+all(document,'.optoffer').length+' · Ármező: '+all(document,priceSelector).length+'. Nyisd meg a Boltok és árak részt, majd koppints az Újrakeresésre.';
      status('0 ajánlat',true);
      return;
    }
    const {root,nodes}=data;
    install(root);
    const current = root.querySelector('#orderby-container .selected [data-akorderby], #orderby-container option:checked');
    const nativeMode=current?.dataset.akorderby ?? current?.value;
    const mode=saved ?? nativeMode ?? '0';
    restoreNative(root,mode,nativeMode);
    if(!root.isConnected) return;
    const rows = nodes.map(parse);
    if (!rows.length) return;
    const target = root.querySelector('#offer-block-paying') || rows.at(-1).unit.parentElement;
    if(rows.some(x=>x.unit.contains(target) || rows.some(y=>y!==x && x.unit.contains(y.unit)))) {
      detail='Egymásba ágyazott ajánlatok: '+rows.length;
      status('eltérő szerkezet',true);return;
    }
    const blocks = all(root,':scope > [id^="offer-block-"]');
    const split = new Set(rows.filter(x=>!x.unit.hasAttribute('data-single-copy')).map(x=>x.unit.parentElement)).size>1;
    const seen = new Map();
    for (const x of rows) {
      const old = seen.get(x.key);
      if (!old || (old.unit.closest('#offer-block-promoted') && !x.unit.closest('#offer-block-promoted'))) seen.set(x.key,x);
    }
    const items = [...seen.values()];
    // Egységes szerveroldali sorrend esetén az értékelés és távolság pontosabb lehet a kijelzett értéknél.
    const byPrice = (a,b)=>a.price-b.price;
    // Ismeretlen díjnál az alsó korlát számít, azonos összegnél a biztos ár az első.
    const lower=x=>Number.isFinite(x.total)?x.total:Math.round(x.price);
    if (totals) items.sort((a,b)=>lower(a)-lower(b) || a.total-b.total || byPrice(a,b));
    else if (mode==='0') items.sort(byPrice);
    else if (split || nativeMode!==mode || root.dataset.singleMode!==mode && root.hasAttribute("data-single-list")) {
      if (mode==='1') items.sort((a,b)=>b.rating-a.rating);
      if (mode==='2') items.sort((a,b)=>a.stock-b.stock || byPrice(a,b));
      if (mode==='3') items.sort((a,b)=>a.distance-b.distance);
    }
    const best=items.reduce((min,x)=>Math.min(min,x.total),Infinity);
    items.forEach(x=>showTotal(x,best));
    root.setAttribute('data-single-list','');
    root.dataset.singleMode=mode;
    document.documentElement.setAttribute('data-ak-merged','');
    for (const x of rows) x.unit.toggleAttribute('data-single-copy',seen.get(x.key)!==x);
    // Az eredeti elemekkel együtt a kattintáskezelők és az ajánlatok hivatkozásai is megmaradnak.
    const visible = rows.filter(x=>seen.get(x.key)===x);
    if (items.some((x,i)=>visible[i]!==x || x.unit.parentElement!==target)) {
      const anchor = document.createComment('ajánlatok');
      const first = rows.find(x=>x.unit.parentElement===target);
      target.insertBefore(anchor,first?.unit || null);
      for (const x of items) anchor.before(x.unit);
      anchor.remove();
    }
    for (const block of blocks) block.toggleAttribute('data-single-empty',
      block!==target && !items.some(x=>block.contains(x.unit)) &&
      !all(block,'button').some(b=>!b.closest('.optoffer')));
    const priced=items.filter(x=>Number.isFinite(x.price)).length;
    const modeName={'0':'Ár','1':'Értékelés','2':'Készlet','3':'Távolság','total':'Ár + szállítás'}[mode]||'Ár';
    detail=modeName+' · '+items.length+' ajánlat · '+priced+' felismert ár · '+items.filter(x=>Number.isFinite(x.total)).length+' ismert végösszeg';
    status(priced===items.length?items.length+' · '+modeName:priced+'/'+items.length+' ár',priced!==items.length);
    for (const link of all(root,'[data-akorderby="0"],#order-dropdown,option')) {
      for (const n of link.childNodes) if(n.nodeType===3)
        n.data=n.data.replace(/Olcsók elöl és \d+ kiemelt/gi,'Olcsók elöl');
    }
  }
  const obs = new MutationObserver(schedule);
  function run(){
    obs.disconnect();
    try { merge(); }
    catch(err){lastError=String(err).slice(0,160);status('hiba',true);console.error(err);}
    finally { obs.observe(document.body || document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,
      attributeFilter:['class','content','selected','aria-selected']}); }
  }
  function schedule(){
    if (!timer) timer=setTimeout(()=>{timer=0;run();},90);
  }
  document.addEventListener('click',e=>{
    const custom=e.target.closest?.('[data-ak-root] .ak-choice, [data-ak-root] .ak-mobile');
    if(custom){
      e.preventDefault();
      e.stopPropagation();
      const active=document.querySelector('#orderby-container .selected [data-akorderby], #orderby-container option:checked');
      choose(totals ? (active?.dataset.akorderby ?? active?.value ?? '0') : 'total');
      const box=custom.closest('#orderby-container');
      box?.classList.remove('open','show');
      box?.querySelector('.dropdown-menu')?.classList.remove('show');
      box?.querySelector('#order-dropdown')?.setAttribute('aria-expanded','false');
      run();
      return;
    }
    const a=e.target.closest?.('[data-ak-root] [data-akorderby]');
    if (!a) return;
    choose(a.dataset.akorderby);
    schedule();
  },true);
  document.addEventListener('change',e=>{
    if(e.target.matches?.('#orderby-container select,select#orderby-container')) choose(e.target.value);
    schedule();
  },true);
  window.addEventListener('load',schedule);
  window.addEventListener('pageshow',e=>{
    if(e.persisted){
      saved=readMode();
      totals=saved==='total';
      restore=true;
    }
    schedule();
  });
  run();
})();
