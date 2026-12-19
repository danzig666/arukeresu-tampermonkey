// ==UserScript==
// @name         Árukereső - Egyetlen ajánlatlista
// @namespace    local.arukereso.egylista
// @version      1.6.1
// @homepageURL  https://github.com/danzig666/arukeresu-tampermonkey
// @downloadURL  https://raw.githubusercontent.com/danzig666/arukeresu-tampermonkey/main/Arukereso-EgyLista.user.js
// @updateURL    https://raw.githubusercontent.com/danzig666/arukeresu-tampermonkey/main/Arukereso-EgyLista.user.js
// @description  Egyedi, raktáron lévő ajánlatok szállítással számolt végösszeggel.
// @match        https://*.arukereso.hu/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// @connect      self
// @sandbox      DOM
// @run-at       document-end
// @noframes
// ==/UserScript==
(() => {
  'use strict';
  const all = (root, selector) => Array.from(root.querySelectorAll(selector));
  const txt = e => (e?.textContent || '').replace(/\s+/g,' ').trim();
  const number = s => Number(String(s).replace(/\s/g,'').replace(',','.'));

  const version='1.6.1';
  const product=()=>/-p\d+(?:\/|$)/i.test(document.location?.pathname||'') ||
    document.querySelector('#offer-list,.product-page-top,[itemtype$="/Product"]');
  const totalsActive=message=>message.includes('Ár + szállítás');
  let badge, panel, summary, counter, detail='', lastError='';
  function status(message,error=false){
    if(!product() && !document.querySelector('[data-ak-root]')) {badge?.remove();return;}
    if(!document.body || !document.createElement('div').attachShadow) return;
    if(!badge?.isConnected){
      badge=document.createElement('div');
      badge.id='ak-single-status';
      badge.style.cssText='all:initial!important;display:block!important;box-sizing:border-box!important;width:100%!important;padding:6px 10px!important;clear:both!important;order:-1!important';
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
        footer{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
        footer button{font-size:13px;padding:6px 10px;box-shadow:none;border-radius:7px;min-height:38px}
        footer button+button{background:#edf4f2;color:#144d43}
        section{box-sizing:border-box;box-shadow:none;padding:6px;width:100%}
      `);
      panel=make('section','');panel.hidden=true;
      make('strong','Árukereső · Egy lista '+version,panel);
      summary=make('p','',panel);
      for(const [id,title] of [['0','Olcsók elöl'],['total','Ár szállítással együtt']]){
        const btn=make('button',title,panel);
        btn.onclick=()=>{choose(id);panel.hidden=true;run();};
      }
      const retry=make('button','Újrakeresés',panel);
      retry.onclick=()=>{lookup={path:'',state:'idle',offers:[]};run();};
      const bar=make('footer','');
      counter=make('button','Egy lista',bar);
      counter.onclick=()=>{panel.hidden=!panel.hidden;};
      const quick=make('button','Ár + szállítás',bar);
      quick.className='ak-mobile';
      quick.onclick=()=>{choose(totals?'0':'total');panel.hidden=true;run();};
      const close=make('button','×',bar);
      close.setAttribute('aria-label','Jelzés elrejtése az oldal újratöltéséig');
      close.onclick=()=>badge.style.setProperty('display','none','important');
      shadow.append(panel);
    }
    const host=document.querySelector('[data-ak-root]');
    if(host){
      const form=host.querySelector(':scope > #offer-filter-form');
      if(form){ if(form.nextElementSibling!==badge)form.after(badge); }
      else if(host.firstElementChild!==badge)host.prepend(badge);
    }else if(!badge.isConnected){
      (document.querySelector('h1')||document.body.firstElementChild)?.after(badge);
      if(!badge.isConnected)document.body.append(badge);
    }
    if(typeof message==='string'){
      const quick=badge.shadowRoot.querySelector('.ak-mobile');
      quick.textContent=totalsActive(message)?'Csak ár':'Ár + szállítás';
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
  }

  // Mobilon a kártyák az eredeti szülőelemükben maradnak. Csak a vizuális sorrend változik.
  style.textContent+=`
    [data-ak-flow]{display:flex!important;flex-direction:column!important;align-items:stretch!important}
    [data-ak-flow] [data-ak-group]:not([hidden]):not([data-single-empty]){display:contents!important}
    [data-ak-flow] [data-ak-card]{order:var(--ak-rank)!important;min-width:0;max-width:100%;box-sizing:border-box}
    :is(#offer-list,[data-ak-root]) .ak-final[data-ak-note]{
      display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:4px 10px;
      padding:9px 12px;margin:6px 0 0;background:#edf7f3;box-sizing:border-box;clear:both;
      width:100%;font:600 14px/1.3 system-ui,sans-serif;color:#10543e;text-align:left;overflow-wrap:anywhere
    }
    :is(#offer-list,[data-ak-root]) .ak-final[data-ak-note].unknown{background:#fff5e3;color:#804300}
    :is(#offer-list,[data-ak-root]) .ak-final[data-ak-note] .ak-sum{
      justify-self:end;text-align:right;white-space:nowrap;font:800 clamp(22px,6.2vw,26px)/1.15 system-ui,sans-serif;
      font-variant-numeric:tabular-nums;color:inherit
    }
    :is(#offer-list,[data-ak-root]) .ak-final[data-ak-note] .ak-extra{
      grid-column:1/-1;font:400 13px/1.35 system-ui,sans-serif;color:inherit
    }
    [data-ak-flow] [data-ak-tail]{order:2147483646!important}
  `;
  const notes=new WeakMap();
  function visualOrder(root,rows,items,stats){
    const count=new Map(),groups=new Set(),cards=new Set(),live=new Set();
    for(const {row} of rows){
      for(let n=row;n && n!==root;n=n.parentElement)count.set(n,(count.get(n)||0)+1);
    }
    for(const x of rows){
      let card=x.row;
      while(card.parentElement!==root && count.get(card.parentElement)===1 &&
          !card.parentElement.matches('[id^="offer-block-"],#offers,.offer-list,[data-ak-root]') &&
          !card.parentElement.querySelector('#offer-filter-form,#ak-single-status,h2,form')) card=card.parentElement;
      x.unit=card;
      cards.add(card);
      for(let n=card.parentElement;n && n!==root;n=n.parentElement)groups.add(n);
    }
    for(const el of all(root,'[data-ak-card],[data-ak-group],[data-ak-tail],[data-single-copy]')){
      if(!cards.has(el)){el.removeAttribute('data-ak-card');el.removeAttribute('data-single-copy');}
      if(!groups.has(el))el.removeAttribute('data-ak-group');
      el.removeAttribute('data-ak-tail');
    }
    root.setAttribute('data-ak-flow','');
    for(const g of groups) if(getComputedStyle(g).display!=='none')g.setAttribute('data-ak-group','');
    for(const card of cards)card.setAttribute('data-single-copy','');
    items.forEach((x,i)=>{
      const card=x.unit;
      card.removeAttribute('data-single-copy');
      card.setAttribute('data-ak-card','');
      card.style.setProperty('--ak-rank',String(2*i+2));
      {
        let note=notes.get(card);
        if(!note){note=document.createElement('div');notes.set(card,note);note.setAttribute('data-ak-note','');}
        if(card.previousElementSibling!==note)card.before(note);
        note.style.setProperty('order',String(2*i+1),'important');
        showTotal(x,stats,note);
        live.add(note);
      }
    });
    for(const el of all(root,'[data-ak-note]'))if(!live.has(el))el.remove();
    for(const el of all(root,'[class*="pagination"],[class*="load-more"],[id*="load-more"]'))
      if(!count.has(el) && !el.closest('[data-ak-card]'))el.setAttribute('data-ak-tail','');
  }

  const feeField='.delivery-cost,.shipping-cost,.delivery-price,.shipping-price,[itemprop="shippingRate"],[data-title^="Szállítási költség"],[data-title^="Szállítási díj"],[title^="Szállítási díj"]';
  const feeAttrs=['data-shipping-cost','data-shipping-price','data-shipping-fee','data-delivery-cost','data-delivery-price','data-delivery-fee'];
  const normalizeFee=t=>String(t||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;|&#xA0;/gi,' ').replace(/[\s\u200b]+/g,' ').trim();
  function readFee(value,explicit=false){
    const t=normalizeFee(value);
    if(!t || /(?:Ft|HUF)\s*[-–]?\s*(?:tól|től)|felett|fölött|feltétel|minimum|személyes átvétel/i.test(t))return Infinity;

    const match=t.match(/\+\s*(\d[\d .]*)\s*(?:Ft|HUF)/i) ||
      t.match(/(\d[\d .]*)\s*(?:Ft|HUF)\s*(?:(?:ki)?szállítási (?:díj|költség)|postaköltség)/i) ||
      t.match(/(?:szállítás(?:i (?:díj|költség))?|postaköltség)\s*:?\s*(\d[\d .]*)\s*(?:Ft|HUF)/i) ||
      (explicit && t.match(/^\+?\s*(\d[\d .]*)(?:[,.]00)?\s*(?:Ft|HUF)?$/i));
    if(!match)return Infinity;
    const n=number(match[1].trim().replace(/[.,]00$/,'').replace(/\./g,''));
    return Number.isFinite(n) && n>0?n:Infinity;
  }

  function shipping(row){
    // A feltételes akciók szövege ne érvénytelenítse egy másik mező pontos díját.
    const areas=[row];
    let parent=row.parentElement;
    for(let i=0;i<3 && parent && !parent.matches('[data-ak-root],#offer-list,[id^="offer-block-"],body');i++,parent=parent.parentElement){
      if(parent.querySelectorAll('.optoffer,[itemtype$="/Offer"],[itemprop="price"]').length>2 ||
         parent.querySelectorAll('.optoffer').length>1 || parent.querySelectorAll('[itemprop="price"]').length>1 ||
         parent.querySelector('[data-ak-note],#ak-single-status'))break;
      areas.push(parent);
    }
    // A konkrét szállítási sor erősebb bizonyíték, mint egy adatmező vagy buboréksúgó.
    const amounts=new Set();
    let free=false;
    for(const area of areas){
      for(const field of all(area,feeField+',.delivery-info>*,.delivery-info,.shipping-info,.delivery-fee,.shipping-fee')){
        if(field.closest('[data-ak-note],#ak-single-status,[hidden],script,template'))continue;
        const t=normalizeFee(txt(field));
        if(/személyes átvétel|átvevőpont|csomagautomata|csomagpont/i.test(t))continue;
        const fee=readFee(t,field.matches(feeField));
        if(Number.isFinite(fee))amounts.add(fee);
        if(/^(?:(?:ingyenes|díjmentes)\s+(?:házhoz|ki)?szállítás|(?:házhoz|ki)?szállítás(?:i díj)?\s*:?\s*(?:ingyenes|díjmentes|0\s*(?:Ft|HUF))|\+?\s*0\s*(?:Ft|HUF)\s*szállítási (?:díj|költség))[.!]?$/i.test(t))free=true;
      }
    }
    if(amounts.size)return amounts.size===1?[...amounts][0]:Infinity;
    if(free)return 0;
    for(const area of areas){
      const attrs=feeAttrs.map(k=>'['+k+']').join(',');
      for(const field of [area,...all(area,attrs+',[itemprop="shippingRate"] [itemprop="value"],[itemprop="shippingRate"][content]')]){
        for(const key of feeAttrs){
          if(!field.hasAttribute(key))continue;
          const fee=readFee(field.getAttribute(key),true);
          if(Number.isFinite(fee))return fee;
        }
        if(field.closest('[itemprop="shippingRate"]')){
          const fee=readFee(field.getAttribute('content')||txt(field),true);
          if(Number.isFinite(fee))return fee;
        }
      }
      for(const el of all(area,feeField+',[data-content],[aria-label],[title],[data-original-title]')){
        if(el.closest('[data-ak-note],#ak-single-status,script,template'))continue;
        for(const t of [el.dataset.content,el.dataset.originalTitle,el.title,el.getAttribute('aria-label')]){
          const fee=readFee(t,el.matches(feeField));
          if(Number.isFinite(fee))return fee;
        }
      }
      const fee=readFee(txt(area));
      if(Number.isFinite(fee))return fee;
    }
    return Infinity;
  }

  // Az eredeti, látható kártyaszöveg megfigyelése még a szűrés és a rendezés előtt.
  const baseline=new WeakMap();
  function inspectOriginal(nodes){
    for(const n of nodes){
      if(baseline.has(n) || !n.getClientRects?.().length)continue;
      const lines=(n.innerText||'').split('\n');
      baseline.set(n,lines.some(line=>Number.isFinite(readFee(line))));
    }
  }

  let lookup={path:'',state:'idle',offers:[]};
  function fetchFees(items,nodes){
    const path=document.location?.pathname||'';
    if(lookup.path!==path)lookup={path,state:'idle',offers:[]};
    const mobile=window.matchMedia?.('(pointer:coarse), (max-width: 767px)').matches ||
      window.navigator?.maxTouchPoints>0 || nodes.some(n=>n.matches('.device-mobile'));
    if(!mobile || !items.length || !/-p\d+\/?$/i.test(path) || items.every(x=>Number.isFinite(x.fee)))return;
    if(lookup.state==='idle' && typeof GM_xmlhttpRequest!=='function'){lookup.state='unavailable';return;}
    if(lookup.state==='idle'){
      const task=lookup;
      task.state='loading';
      const finish=(state,offers=[])=>{
        if(lookup!==task || task.state!=='loading')return;
        task.offers=offers;task.state=state;schedule();
      };
      const fail=()=>finish('failed');
      try{
        const url=document.location.origin+path;
        GM_xmlhttpRequest({
          url,method:'GET',nocache:true,anonymous:true,redirect:'error',timeout:12000,
          headers:{'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/151.0.0.0 Safari/537.36'},
          onerror:fail,ontimeout:fail,onabort:fail,
          onload:res=>{
            try{
              task.http=res.status;
              if(res.status!==200 || (res.finalUrl && res.finalUrl!==url))return fail();
              // A válasz kizárólag leválasztott sablonba kerül, a tartalma nem fut le.
              const template=document.createElement('template');
              template.innerHTML=res.responseText;
              const rawRows=all(template.content,'#offer-list .optoffer');
              task.rows=rawRows.length;
              if(rawRows.length && rawRows.every(row=>row.matches('.device-mobile')))return finish('mobile');
              const offers=rawRows.map(parse)
                .filter(x=>Number.isFinite(x.fee) && Number.isFinite(x.price))
                .map(({keys,price,fee})=>({keys,price,fee}));
              finish(offers.length?'ready':'empty',offers);
            }catch{fail();}
          }
        });
        setTimeout(fail,15000);
      }catch{fail();}
    }
    for(const x of items){
      if(Number.isFinite(x.fee))continue;
      const matches=lookup.offers.filter(y=>Math.round(x.price)===Math.round(y.price) &&
        x.keys.some(key=>y.keys.includes(key) && !key.startsWith('logo:')));
      const fees=new Set(matches.map(y=>y.fee));
      if(fees.size===1){x.fee=matches[0].fee;x.fromDesktop=true;}
    }
  }

  // Minden újrarendezéskor csak az eredeti, egyedi, raktáron lévő ajánlatokból számolunk.
  function estimateShipping(items){
    const fees=items.map(x=>x.fee).filter(Number.isFinite);
    const average=fees.length ? Math.round(fees.reduce((a,b)=>a+b,0)/fees.length) : null;
    for(const x of items){
      x.estimated=!Number.isFinite(x.fee) && average!==null;
      x.total=Math.round(x.price)+(x.estimated?average:x.fee);
    }
    return {average,count:fees.length,single:items.length===1};
  }

  function showTotal(x,stats,el) {
    const ft=n=>format.format(n)+' Ft';
    const base=Math.round(x.price);
    const known=Number.isFinite(x.total);
    const label=!Number.isFinite(base)?'A termék ára nem ismert':
      !known?'Termékár':x.estimated?'Becsült végösszeg':'Szállítással';
    const value=Number.isFinite(base)?ft(known?x.total:base):'';
    const details=[];
    if(x.estimated)details.push('Becsült szállítás: '+ft(stats.average)+' ('+stats.count+' ismert díj alapján)');
    if(stats.average===null && lookup.state==='loading')details.push('Szállítási díjak ellenőrzése…');
    else if(stats.average===null)details.push(stats.single?'A szállítási díj nem becsülhető.':'Nem sikerült szállítási díjat kiolvasni, nincs becslés.');
    if(stats.single)details.push('Csak egy ajánlat van raktáron.');
    el.className='ak-final'+(x.estimated || !known?' unknown':'');
    const parts=[['ak-caption',label],['ak-sum',value],['ak-extra',details.join(' ')]];
    for(const [cls,text] of parts){
      let part=el.querySelector('.'+cls);
      if(!text){part?.remove();continue;}
      if(!part){part=document.createElement('span');part.className=cls;el.append(part);}
      if(part.textContent!==text)part.textContent=text;
    }
  }

  function parse(row) {
    const p = row.querySelector('[itemprop="price"],.row-price,.offer-price,[data-price],.price');
    const raw = p?.getAttribute('content') || p?.getAttribute('data-price') ||
      (txt(row.querySelector('.row-price') || p) || row.innerText || txt(row)).match(/\d[\d .\s]*(?=\s*Ft)/i)?.[0]?.replace(/\./g,'');
    const price = raw && number(raw)>0 ? number(raw) : Infinity;
    // A mobilos kártyán az azonosító magán a soron vagy az azt körülvevő linken is lehet.
    const wrapLink=row.closest('a,[data-akjsid],[data-offer-id]');
    const ids=new Set(), sellers=new Set();
    for(const n of [row,wrapLink,...all(row,'[data-akjsid],[data-offer-id],[data-shop-id],[data-store-id],a[href],[data-akjl-tr]')]){
      if(!n)continue;
      for(const id of [n.dataset.akjsid,n.dataset.offerId])if(id && id!=='0')ids.add('offer:'+id);
      const sid=n.dataset.shopId || n.dataset.storeId ||
        (n.dataset.akjlTr||n.getAttribute('href')||'').match(/(?:\/outgoing\/|-s)(\d+)(?:[/?#]|$)/)?.[1];
      if(sid)sellers.add('store:'+sid);
    }
    const clean=t=>t.toLowerCase().replace(/^www\./,'').replace(/\s*(ajánlatok|webáruház|webshop)$/i,'').replace(/\.hu$/,'').replace(/[^\p{L}\d]/gu,'');
    for(const el of all(row,'.shopname,[itemprop="seller"],[itemprop="seller"] [itemprop="name"],.shop-name,.store-name,.col-logo img,img.logo-host,img[alt]')){
      const label=el.getAttribute('alt')||el.getAttribute('content')||txt(el);
      if(!label || /megbízható|garancia|árukereső|rating|csillag|hivatalos|^logo$/i.test(label))continue;
      if(el.tagName==='IMG' && !el.matches('.col-logo img,.logo-host,[class*="logo"],[src*="shop"],[src*="store"]') && !/\.hu\b|webáruház/i.test(label))continue;
      const shop=clean(label);
      if(shop.length>=2)sellers.add('name:'+shop);
    }
    for(const logo of all(row,'img.logo-host,.col-logo img,img[class*="shop-logo"],img[src*="/shops/"],img[src*="/stores/"]')){
      const url=logo.getAttribute('data-lazy-src')||logo.getAttribute('data-src')||logo.getAttribute('src')||'';
      if(/^https?:|^\//i.test(url) && !/placeholder|blank|default|transparent|loading|no-logo/i.test(url))sellers.add('logo:'+url.split('?')[0]);
    }
    const keys=[...ids];
    if(Number.isFinite(price))for(const shop of sellers)keys.push(shop+'@'+Math.round(price));
    const availability=all(row,'[itemprop="availability"]').map(e=>e.getAttribute('href')||e.getAttribute('content')||txt(e)).join(' ');
    const state=all(row,'.delivery-time,.stock,.availability,[data-title],[aria-label]').map(e=>[txt(e),e.dataset.title,e.getAttribute('aria-label')].join(' ')).join(' ');
    const stockText=state+' '+txt(row);
    const negative=/outofstock|soldout|preorder|backorder|discontinued/i.test(availability) ||
      /(?:nincs|nem|nincsen)\s+(?:jelenleg\s+)?(?:raktáron|készleten)|elfogyott|előrendelhető|külső raktáron|beszállítói raktáron|(?:raktáron|készleten)\s*:\s*(?:nem|nincs|0\b)/i.test(stockText);
    const stock=!negative && (/\bInStock\b/i.test(availability) || /raktáron|készleten/i.test(stockText)) ? 0 : Infinity;
    const dist = txt(row).match(/([\d]+(?:[.,]\d+)?)\s*(km|m)\b/i);
    const distance = dist ? number(dist[1]) * (dist[2].toLowerCase()==='km'?1000:1) : Infinity;
    const stars = row.querySelector('.review-stars');
    const rating = number(row.querySelector('[itemprop="ratingValue"]')?.getAttribute('content')) ||
      (stars && all(stars,'.star').reduce((n,s)=>n+(/half/i.test(s.className)?0.5:/empty|outline|inactive/i.test(s.className)?0:1),0)) || 0;
    const wrap=row.closest('.offer-wrap');
    const unit=wrap && wrap.querySelectorAll('.optoffer').length===1 && !wrap.contains(row.closest('[id^="offer-block-"]')) ? wrap : row;
    return {row,unit,keys,price,stock,distance,rating,fee:shipping(row)};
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
    inspectOriginal(nodes);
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
    const index=new Map(), buckets=new Set();
    for(const x of rows){
      const matches=[...new Set(x.keys.map(k=>index.get(k)).filter(Boolean))];
      const bucket=matches.shift() || new Set();
      buckets.add(bucket);
      for(const other of matches){
        buckets.delete(other);
        for(const y of other){bucket.add(y);for(const k of y.keys)index.set(k,bucket);}
      }
      bucket.add(x);
      for(const k of x.keys)index.set(k,bucket);
    }
    const items=[];
    for(const bucket of buckets){
      const available=[...bucket].filter(x=>x.stock===0);
      if(!available.length)continue;
      const score=x=>4*Number.isFinite(x.price)+2*Number.isFinite(x.fee)+Number(!x.row.closest('#offer-block-promoted'));
      items.push(available.sort((a,b)=>score(b)-score(a))[0]);
    }
    const kept=new Set(items);
    // Egységes szerveroldali sorrend esetén az értékelés és távolság pontosabb lehet a kijelzett értéknél.
    const byPrice = (a,b)=>a.price-b.price;
    const localCount=items.filter(x=>Number.isFinite(x.fee)).length;
    fetchFees(items,nodes);
    const stats=estimateShipping(items);
    // Holtversenyben a ténylegesen megadott díj élvez elsőbbséget.
    if (totals) items.sort((a,b)=>a.total-b.total || Number(a.estimated)-Number(b.estimated) || byPrice(a,b));
    else if (mode==='0') items.sort(byPrice);
    else if (split || nativeMode!==mode || root.dataset.singleMode!==mode && root.hasAttribute("data-single-list")) {
      if (mode==='1') items.sort((a,b)=>b.rating-a.rating);
      if (mode==='2') items.sort((a,b)=>a.stock-b.stock || byPrice(a,b));
      if (mode==='3') items.sort((a,b)=>a.distance-b.distance);
    }
    const visual=root.hasAttribute('data-ak-flow') || window.matchMedia?.('(pointer:coarse), (max-width: 767px)').matches ||
      window.navigator?.maxTouchPoints>0 || nodes.some(n=>n.matches('.device-mobile'));
    if(visual)visualOrder(root,rows,items,stats);

    root.setAttribute('data-single-list','');
    root.dataset.singleMode=mode;
    document.documentElement.setAttribute('data-ak-merged','');
    if(!visual){
    for (const x of rows) x.unit.toggleAttribute('data-single-copy',!kept.has(x));
    // Az eredeti elemekkel együtt a kattintáskezelők és az ajánlatok hivatkozásai is megmaradnak.
    const visible = rows.filter(x=>kept.has(x));
    if (items.some((x,i)=>visible[i]!==x || x.unit.parentElement!==target)) {
      const anchor = document.createComment('ajánlatok');
      const first = rows.find(x=>x.unit.parentElement===target);
      target.insertBefore(anchor,first?.unit || null);
      for (const x of items) anchor.before(x.unit);
      anchor.remove();
    }
    const live=new Set();
    for(const x of items){
      let note=notes.get(x.unit);
      if(!note){note=document.createElement('div');note.setAttribute('data-ak-note','');notes.set(x.unit,note);}
      if(x.unit.previousElementSibling!==note)x.unit.before(note);
      showTotal(x,stats,note);
      live.add(note);
    }
    for(const note of all(root,'[data-ak-note]'))if(!live.has(note))note.remove();
    for (const block of blocks) block.toggleAttribute('data-single-empty',
      block!==target && !items.some(x=>block.contains(x.unit)) &&
      !all(block,'button').some(b=>!b.closest('.optoffer')));
    }
    const priced=items.filter(x=>Number.isFinite(x.price)).length;
    const modeName={'0':'Ár','1':'Értékelés','2':'Készlet','3':'Távolság','total':'Ár + szállítás'}[mode]||'Ár';
    detail=rows.length+' sor · '+buckets.size+' egyedi · '+items.length+' raktáron · '+priced+' felismert ár · '+stats.count+' ismert díj · '+items.filter(x=>x.estimated).length+' becslés'+(stats.average===null?'':' · Átlag: '+format.format(stats.average)+' Ft');
    const checked=nodes.filter(n=>baseline.has(n));
    const visibleFees=checked.filter(n=>baseline.get(n)).length;
    detail+=' · Eredeti kártyaszövegben felismert díjak: '+visibleFees+'/'+checked.length+
      ' · Helyi díjak a szűrt listán: '+localCount+' · Párosított díjak: '+items.filter(x=>x.fromDesktop).length;
    if(lookup.http)detail+=' · HTTP '+lookup.http+' · '+(lookup.rows||0)+' beérkezett sor · '+lookup.offers.length+' felismert díj';
    if(lookup.state==='loading')detail+=' · Lekérés folyamatban.';
    if(lookup.state==='unavailable')detail+=' · A Tampermonkey lekérési engedélye nem érhető el.';
    if(lookup.state==='mobile')detail+=' · A szerver mobilos listát küldött.';
    if(lookup.state==='failed')detail+=' · A díjak lekérése sikertelen.';
    if(lookup.state==='empty')detail+=' · A második lekérésben sem találtam díjakat.';
    status(items.length+' raktáron · '+modeName,priced!==items.length);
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
      attributeFilter:['class','content','selected','aria-selected','href','data-title','data-price','data-akjsid','data-offer-id','aria-label','data-content','title',...feeAttrs]}); }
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
