/* ================= 工具 & 数据渲染 ================= */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];

// 数字滚动
function countUp(el, target, decimal=0){
  const dur=1600, start=performance.now();
  function step(t){
    const p=Math.min((t-start)/dur,1);
    const eased=1-Math.pow(1-p,3);
    el.textContent=(target*eased).toLocaleString('en-US',{minimumFractionDigits:decimal,maximumFractionDigits:decimal});
    if(p<1)requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// 高频字云（可点击看真实例句）
(function(){
  const words=[['要',364],['学',331],['去',326],['得',288],['多',271],['天',256],['时',256],['点',252],['过',229],['想',225],['课',214]];
  const max=words[0][1];
  const box=$('#charCloud');
  words.forEach(([w,n],i)=>{
    const s=document.createElement('span');
    s.textContent=w;
    s.style.fontSize=(20+(n/max)*52)+'px';
    s.style.color=i%3===0?'#000000':(i%3===1?'#5d7aa8':'#000000');
    s.style.opacity=.62+.38*(n/max);
    s.dataset.tip='点我看我们说过的话';
    s.tabIndex=0;
    s.setAttribute('role','button');
    s.addEventListener('click',()=>openCharModal(w,n));
    s.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){e.preventDefault();openCharModal(w,n);} });
    box.appendChild(s);
  });
})();

// 字例句弹层
function openCharModal(ch,count){
  const modal=$('#charModal');
  $('#modalChar').textContent=ch;
  $('#modalCount').textContent=`出现 ${count} 次`;
  const list=$('#modalList'); list.innerHTML='';
  const ex=(typeof CHAR_EXAMPLES!=='undefined'&&CHAR_EXAMPLES[ch])?CHAR_EXAMPLES[ch]:[];
  if(!ex.length){list.innerHTML='<div class="char-modal__empty">这一句藏得太深啦</div>';}
  ex.forEach(e=>{
    const d=document.createElement('div');
    d.className='char-modal__quote '+(e.w==='self'?'mine':'yours');
    d.innerHTML=`<span class="char-modal__who">${e.w==='self'?'我':'你'}</span><span class="char-modal__text">${e.t}</span>`;
    list.appendChild(d);
  });
  modal.classList.add('show');
  if(typeof playSfx==='function') playSfx('chime');
}
(function(){
  const modal=$('#charModal');
  if(!modal)return;
  modal.querySelectorAll('[data-close]').forEach(el=>el.addEventListener('click',()=>{ modal.classList.remove('show'); if(typeof playSfx==='function') playSfx('swish'); }));
  document.addEventListener('keydown',e=>{if(e.key==='Escape')modal.classList.remove('show');});
})();

// 表情列（微信自带表情 + 键盘 Emoji）
function renderEmoji(id,list){
  const box=$(id); if(!box) return;
  const max=list[0][1];
  const emojiMap={'捂脸':'🤦','流泪':'😭','旺柴':'🐶','睡':'😴','苦涩':'😣','晕':'😵','恐惧':'😱','撇嘴':'🙁','疑问':'❓','得意':'😎','大笑':'😆','坏笑':'😏','OK':'👌','吃瓜':'🍉','炸弹':'💣','白眼':'🙄','奸笑':'😏','捂脸哭':'🥹'};
  list.forEach(([name,n],i)=>{
    const row=document.createElement('div'); row.className='emoji-row'; row.dataset.tip=name+' · '+n+' 次';
    row.innerHTML=`<span class="emoji-row__ico">${emojiMap[name]||'💬'}</span><span class="emoji-row__name">${name}</span><span class="emoji-row__bar" style="width:${Math.max(8,(n/max)*100).toFixed(1)}%;animation-delay:${i*70}ms"></span><span class="emoji-row__num">${n}</span>`;
    box.appendChild(row);
  });
}
renderEmoji('#emojiSelf',DATA.emoji_self);
renderEmoji('#emojiOther',DATA.emoji_other);

// 键盘 Emoji 云（🤔 等 Unicode 表情）
(function(){
  const box=$('#uniCloud');
  if(!box || typeof MEDIA==='undefined' || !MEDIA.emoji_uni) return;
  const uni=MEDIA.emoji_uni;
  const selfMap=Object.fromEntries(uni.self||[]), otherMap=Object.fromEntries(uni.other||[]);
  const top=uni.all.slice(0,10);
  const max=top[0][1];
  top.forEach(([e,n],i)=>{
    const chip=document.createElement('div');
    chip.className='uni-chip'+(i===0?' uni-chip--top':'');
    const s=selfMap[e]||0, o=otherMap[e]||0;
    chip.dataset.tip=`${e} 我们发了 ${n} 次（我 ${s} · 你 ${o}）`;
    chip.style.setProperty('--sz',(i===0?44:(22+(n/max)*16))+'px');
    chip.innerHTML=`<span class="uni-chip__e">${e}</span><span class="uni-chip__n">${n}</span>`;
    box.appendChild(chip);
  });
})();

// 小时图
(function(){
  const box=$('#hourChart');
  const hours=DATA.hours;
  const max=Math.max(...Object.values(hours));
  for(let h=7;h<=23;h++){
    const v=hours[h]||0;
    const bar=document.createElement('div');
    bar.className='hour-bar'+(h===19?' peak':'');
    bar.style.height='0%';
    bar.dataset.h=(v/max*100)+'%';
    bar.dataset.tip=`${h}:00 · ${v} 条`;
    bar.innerHTML=`<span class="hour-bar__val">${v}</span><span class="hour-bar__label">${h}</span>`;
    bar.addEventListener('click',()=>{
      if(typeof playSfx==='function') playSfx('tick');
      if(typeof toast==='function') toast(`${String(h).padStart(2,'0')}:00 · 我们聊了 ${v} 条消息`);
    });
    box.appendChild(bar);
  }
})();

// 话题条
(function(){
  const box=$('#topicBars');
  const t=DATA.topics; const max=Math.max(...Object.values(t));
  const sum=Object.values(t).reduce((a,b)=>a+b,0);
  Object.entries(t).forEach(([name,n])=>{
    const row=document.createElement('div'); row.className='topic-row is-tappable';
    const pct=Math.round(n/sum*100);
    row.dataset.tip=`占 ${pct}%`;
    row.innerHTML=`<span>${name}</span><div class="topic-row__bar"><span data-w="${n/max*100}%"></span></div><span class="topic-row__num">${n}</span>`;
    row.addEventListener('click',()=>{
      if(typeof playSfx==='function') playSfx('pop');
      if(typeof toast==='function') toast(`「${name}」出现了 ${n} 次 · 占所有话题的 ${pct}%`);
    });
    box.appendChild(row);
  });
})();

// 金句（过滤掉纯哈哈哈），点一下复制
(function(){
  const box=$('#quotes');
  DATA.quotes.forEach(q=>{
    if(/^哈{2,}$/.test(q.text)) return;
    const d=document.createElement('div'); d.className='quote is-tappable'+(q.wide?' quote--wide':'');
    d.dataset.tip='点一下复制这句';
    d.innerHTML=`<div class="quote__text">“${q.text}”</div><div class="quote__who ${q.who==='self'?'self':'yours'}">${q.who==='self'?'我说':'你说'}</div>`;
    d.addEventListener('click',()=>{
      if(typeof playSfx==='function') playSfx('chime');
      if(typeof copyText==='function') copyText(q.text);
      if(typeof toast==='function') toast(`已复制这句话`);
    });
    box.appendChild(d);
  });
})();

$('#imgSelf')&&($('#imgSelf').textContent=DATA.extra?DATA.extra.image_self:202);
$('#imgOther')&&($('#imgOther').textContent=DATA.extra?DATA.extra.image_other:151);
$('#selfCount').textContent=DATA.self.toLocaleString();
$('#otherCount').textContent=DATA.other.toLocaleString();
$('#miniDays').textContent=DATA.span;
$('#miniMsgs').textContent=DATA.total.toLocaleString();
$('#dateStart').textContent=DATA.start.replace(/-/g,'.');
$('#dateEnd').textContent=DATA.end.replace(/-/g,'.');

/* ================= 小提示气泡 / 复制 / 灯箱 ================= */
let toastTimer;
function toast(msg){
  const t=$('#toast'), txt=$('#toastText');
  if(!t) return;
  txt.textContent=msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>t.classList.remove('show'),2600);
}
function copyText(s){
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(s).catch(()=>{});}
  else{
    const ta=document.createElement('textarea'); ta.value=s; ta.style.position='fixed'; ta.style.opacity='0';
    document.body.appendChild(ta); ta.select(); try{document.execCommand('copy');}catch(e){} ta.remove();
  }
}
function openLightbox(src,cap,isSticker){
  const lb=$('#lightbox'); if(!lb) return;
  const img=$('#lightboxImg'), c=$('#lightboxCap');
  img.src=src; img.alt=cap||'';
  lb.classList.toggle('lightbox--sticker',!!isSticker);
  if(c) c.innerHTML=cap||'';
  lb.classList.add('show');
  if(typeof playSfx==='function') playSfx('camera');
}
function closeLightbox(){ const lb=$('#lightbox'); if(lb) lb.classList.remove('show'); }
(function(){
  const lb=$('#lightbox'); if(!lb) return;
  lb.querySelectorAll('[data-lb-close]').forEach(el=>el.addEventListener('click',closeLightbox));
  document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeLightbox(); });
})();

/* ================= 悬停小提示（data-tip 跟随光标） ================= */
(function(){
  const tip=document.createElement('div');
  tip.className='tip'; tip.setAttribute('role','tooltip');
  document.body.appendChild(tip);
  let cur=null, px=0, py=0, raf=0;
  const fine=matchMedia('(hover: hover) and (pointer: fine)').matches;

  function place(){
    raf=0;
    if(!cur) return;
    const w=tip.offsetWidth, h=tip.offsetHeight;
    let x=px+16, y=py+18;
    if(x+w>window.innerWidth-10) x=Math.max(8,px-w-14);
    if(y+h>window.innerHeight-10) y=Math.max(8,py-h-14);
    tip.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`;
  }
  function show(el){
    if(el===cur) return;
    cur=el;
    tip.textContent=el.dataset.tip||'';
    tip.classList.add('show');
    place();
  }
  function hide(){
    cur=null;
    tip.classList.remove('show');
  }
  if(!fine) return;
  document.addEventListener('pointerover',e=>{
    const el=e.target&&e.target.closest?e.target.closest('[data-tip]'):null;
    if(el && el!==cur) show(el);
    else if(!el && cur && !cur.contains(e.target)) hide();
  });
  document.addEventListener('pointermove',e=>{
    px=e.clientX; py=e.clientY;
    if(cur && !raf) raf=requestAnimationFrame(place);
  },{passive:true});
  document.addEventListener('pointerout',e=>{
    if(!cur) return;
    if(!e.relatedTarget || !cur.contains(e.relatedTarget)) hide();
  });
  document.addEventListener('scroll',hide,true);
  window.addEventListener('blur',hide);
  // 点击/触摸时先收起提示，避免遮挡
  document.addEventListener('pointerdown',()=>{ if(cur) hide(); },{passive:true,once:false});
})();

/* ================= 表情包墙 ================= */
(function(){
  const box=$('#stickerTop'); if(!box||typeof MEDIA==='undefined'||!MEDIA.stickers_top) return;
  const meta=$('#stickerMeta');
  MEDIA.stickers_top.slice(0,8).forEach((s,i)=>{
    const d=document.createElement('button');
    d.className='sticker-card is-tappable';
    d.dataset.tip='点一下看大图';
    d.style.setProperty('--i',i);
    d.innerHTML=`<span class="sticker-card__img"><img src="assets/stickers/${s.f}" alt="表情包" loading="lazy"></span><span class="sticker-card__n">×${s.n}</span><span class="sticker-card__who">我 ${s.me} · 你 ${s.you}</span>`;
    d.addEventListener('click',()=>{
      openLightbox('assets/stickers/'+s.f, `<b>×${s.n}</b> 我们发了 ${s.n} 次 · 我 ${s.me} 次 / 你 ${s.you} 次`, true);
    });
    box.appendChild(d);
  });
  if(meta) meta.innerHTML=`<span>表情包总数 <b>${MEDIA.stickers_total}</b></span><span>我发了 <b>${MEDIA.stickers_self}</b></span><span>你发了 <b>${MEDIA.stickers_other}</b></span><span>不重样 <b>335</b> 种</span>`;
})();

/* ================= 发过的图片：一个大卡包 → 拆开 → 左右滑动翻牌 → 收藏夹 ================= */
(function(){
  const gal=(typeof MEDIA!=='undefined'&&MEDIA.gallery)?MEDIA.gallery:[];
  const view=$('#packview'), bigpack=$('#bigPack');
  if(!gal.length||!view) return;

  const MN=['','一月','二月','三月','四月','五月','六月','七月','八月','九月','十月','十一月','十二月'];
  /* ---------- 全部照片的扁平索引 + 收藏夹（localStorage 持久化） ---------- */
  const ALL=[];
  gal.forEach(g=>g.photos.forEach(p=>ALL.push({key:g.ym+'/'+p.t,p,ym:g.ym,y:g.y,m:g.m})));
  const TOTAL=ALL.length;
  const FAV_KEY='bz19_favs_v1';
  let favSet=new Set();
  try{ const arr=JSON.parse(localStorage.getItem(FAV_KEY)||'[]'); if(Array.isArray(arr)) favSet=new Set(arr.filter(k=>ALL.some(it=>it.key===k))); }catch(e){}
  const saveFavs=()=>{ try{ localStorage.setItem(FAV_KEY,JSON.stringify([...favSet])); }catch(e){} };
  const favCount=()=>ALL.reduce((a,it)=>a+(favSet.has(it.key)?1:0),0);

  /* ---------- 0) 文案数字 + 大卡包封面（从不同月份各挑一张扇开） ---------- */
  const ptxt=$('#photoTotal'); if(ptxt) ptxt.textContent=TOTAL;
  const pc=$('#packCount'); if(pc) pc.textContent=TOTAL;
  const pm=$('#packMonths'); if(pm) pm.textContent=gal.length;
  const bpc=$('#bpCount'); if(bpc) bpc.textContent=TOTAL;
  const pvn=$('#pvPackN'); if(pvn) pvn.textContent=TOTAL+' 张';
  const coverIdx=[0,Math.floor(TOTAL*.3),Math.floor(TOTAL*.56),Math.floor(TOTAL*.82)];
  coverIdx.forEach((k,i)=>{ const el=$('#bpImg'+(i+1)); if(el) el.src='assets/gallery/'+(ALL[k].p.l||ALL[k].p.t); });
  [coverIdx[0],coverIdx[1],coverIdx[3]].forEach((k,i)=>{ const el=$('#pvPack'+'ABC'[i]); if(el) el.src='assets/gallery/'+(ALL[k].p.t); });

  /* ---------- 1) 卡包查看器：拆开大卡包 → 按月份选 → 滑动翻牌 ---------- */
  const deck=$('#pvDeck'), prevBtn=$('#pvPrev'), nextBtn=$('#pvNext'), favBtn=$('#pvFav'), favTxt=$('#pvFavTxt'), monthsBar=$('#pvMonths'), backBtn=$('#pvBack');
  let list=[], idx=0, mode='chooser', curYm='', opening=false, openTimer=0, wheelLock=0;

  const cardW=()=>deck.clientWidth||1;
  const curItem=()=>list[idx]||null;

  function refreshBadges(){
    const c=favCount();
    const fc=$('#favCount'); if(fc) fc.textContent=c+' 张';
    const fe=$('#favEntry'); if(fe) fe.classList.toggle('has-fav',c>0);
    const bf=$('#bigPackFav'); if(bf){ bf.hidden=!c; bf.textContent='♥ '+c; }
    if(mode==='fav'){ const tn=$('#pvCount'); if(tn) tn.textContent=c+' 张'; }
  }
  function renderFavBtn(){
    const it=curItem(), on=!!(it&&favSet.has(it.key));
    favBtn.classList.toggle('is-fav',on);
    favBtn.disabled=!it;
    favTxt.textContent=on?'已收藏':'收藏';
  }
  // 景深：离中心越远的卡越靠后、越淡（拖动时相邻卡片滑入会有纵深）
  function updateDepth(){
    const w=cardW(), mid=deck.scrollLeft+w/2, cards=deck.children;
    for(let k=0;k<cards.length;k++){
      const c=cards[k]; if(c.className.indexOf('pv-card')<0) continue;
      const d=Math.max(-1,Math.min(1,(c.offsetLeft+c.offsetWidth/2-mid)/w));
      c.style.setProperty('--d',d.toFixed(3));
      c.style.setProperty('--a',Math.abs(d).toFixed(3));
    }
  }
  function monthFavCount(ym){ let n=0; for(const it of ALL){ if(it.ym===ym&&favSet.has(it.key)) n++; } return n; }
  // 头顶标题：月份选择 / 某个月 / 收藏夹
  function setHead(){
    const ty=$('#pvYear'), tm=$('#pvMonth'), tc=$('#pvMonthCn'), tn=$('#pvCount');
    if(mode==='chooser'){
      ty.textContent='OUR PHOTOS · 2025 — 2026';
      tm.textContent=String(gal.length).padStart(2,'0');
      tc.textContent='个月 · 选一个月拆开';
      tn.textContent=TOTAL+' 张';
    }else if(mode==='fav'){
      ty.textContent='MY FAVORITES'; tm.textContent='收藏夹'; tc.textContent=''; tn.textContent=favCount()+' 张';
    }else{
      const it=curItem();
      ty.textContent='OUR PHOTOS · CARD PACK';
      tm.textContent=it?String(it.m).padStart(2,'0'):'—';
      tc.textContent=it?(MN[it.m]+' · '+it.y):'';
      tn.textContent=list.length+' 张';
    }
  }
  function updatePos(){
    const n=list.length, it=curItem();
    const c=$('#pvCur'), t=$('#pvTotal');
    if(c) c.textContent=String(n?idx+1:0).padStart(2,'0');
    if(t) t.textContent=String(n).padStart(2,'0');
    const d=$('#pvDate'); if(d) d.textContent=it?(it.p.d||''):'';
    prevBtn.disabled=idx<=0; nextBtn.disabled=idx>=n-1;
    renderFavBtn(); setHead(); updateDepth();
  }
  function goTo(i,smooth=true){
    const n=list.length; if(!n) return;
    i=Math.max(0,Math.min(n-1,i));
    const far=Math.abs(i-idx)>1;
    if(idx!==i){ idx=i; updatePos(); }
    clearTimeout(settleT);
    if(far || !smooth){
      // 一次跨好几张（Home / End）：直接落到那一张，再让这张卡重新入场
      deck.scrollLeft=i*cardW();
      const img=deck.children[i]&&deck.children[i].querySelector('.pv-card__img');
      if(img){ img.style.animation='none'; void img.offsetWidth; img.style.animation=''; }
      updateDepth();
      return;
    }
    try{ deck.scrollTo({left:i*cardW(),behavior:'smooth'}); }catch(e){ deck.scrollLeft=i*cardW(); }
  }

  // 滚动时同步当前卡片 + 景深；停下来后如果没停在整卡位置，就吸附到最近的一张（触摸滑动 / 鼠标拖动 / 箭头翻页都走这里）
  let sraf=0, settleT=0;
  function settle(){
    if(drag||opening||!list.length||!view.classList.contains('show')) return;
    const w=cardW(), want=idx*w;
    if(Math.abs(deck.scrollLeft-want)>1){
      try{ deck.scrollTo({left:want,behavior:'smooth'}); }catch(e){ deck.scrollLeft=want; }
    }
  }
  deck.addEventListener('scroll',()=>{
    if(sraf) return;
    sraf=requestAnimationFrame(()=>{
      sraf=0;
      updateDepth();
      if(!list.length) return;
      const i=Math.max(0,Math.min(list.length-1,Math.round(deck.scrollLeft/cardW())));
      if(i!==idx){ idx=i; updatePos(); }
      clearTimeout(settleT);
      settleT=setTimeout(settle,150);
    });
  },{passive:true});

  // 鼠标拖动翻牌（触摸用原生滚动）
  let drag=null;
  deck.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'||e.button!==0||opening||!list.length) return;
    drag={x:e.clientX,left:deck.scrollLeft,id:e.pointerId,moved:false};
    deck.classList.add('is-drag');
    try{ deck.setPointerCapture(e.pointerId); }catch(_){}
  });
  deck.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id) return;
    const dx=e.clientX-drag.x;
    if(Math.abs(dx)>5) drag.moved=true;
    deck.scrollLeft=drag.left-dx;
  });
  function endDrag(e){
    if(!drag||(e&&e.pointerId!==drag.id)) return;
    const d=drag; drag=null;
    deck.classList.remove('is-drag');
    if(!d.moved) return;
    const w=cardW(), start=Math.round(d.left/w);
    const dx=(e?e.clientX:d.x)-d.x;
    let target=Math.round(deck.scrollLeft/w);
    if(dx<-60) target=start+1; else if(dx>60) target=start-1;
    requestAnimationFrame(()=>goTo(target));
  }
  deck.addEventListener('pointerup',endDrag);
  deck.addEventListener('pointercancel',endDrag);

  prevBtn.addEventListener('click',()=>{ if(typeof playSfx==='function') playSfx('swish'); goTo(idx-1); });
  nextBtn.addEventListener('click',()=>{ if(typeof playSfx==='function') playSfx('swish'); goTo(idx+1); });

  // 滚轮：一次翻一张（不翻页）
  view.addEventListener('wheel',e=>{
    e.preventDefault();
    if(opening||!list.length) return;
    const now=Date.now(); if(now<wheelLock) return;
    const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
    if(Math.abs(d)<6) return;
    wheelLock=now+300;
    goTo(idx+(d>0?1:-1));
  },{passive:false});

  // 收藏 / 取消收藏
  favBtn.addEventListener('click',()=>{
    const it=curItem(); if(!it) return;
    const was=favSet.has(it.key);
    if(was) favSet.delete(it.key); else favSet.add(it.key);
    saveFavs();
    renderFavBtn(); refreshBadges();
    favBtn.classList.remove('bump'); void favBtn.offsetWidth; favBtn.classList.add('bump');
    if(typeof playSfx==='function') playSfx(was?'unpop':'heart');
    if(!was && typeof toast==='function') toast('已收进收藏夹');
  });

  /* ---------- 2) 三个视图：按月份选 / 某个月的牌组 / 收藏夹 ---------- */
  function buildDeck(items){
    deck.innerHTML=''; deck.classList.remove('is-in');
    idx=0; list=items;
    if(!items.length) return;
    const frag=document.createDocumentFragment();
    items.forEach((it,k)=>{
      const card=document.createElement('div'); card.className='pv-card'; card.dataset.k=it.key;
      card.innerHTML=`<img class="pv-card__img" src="assets/gallery/${it.p.l||it.p.t}" alt="${it.p.d}" draggable="false" decoding="async" loading="${k<4?'eager':'lazy'}">`;
      frag.appendChild(card);
    });
    deck.appendChild(frag);
    deck.scrollLeft=0;
  }
  // 视图 A：拆开大卡包后，先看到 11 个月份卡片
  function buildChooser(){
    monthsBar.innerHTML='';
    gal.forEach((g,i)=>{
      const favN=monthFavCount(g.ym);
      const b=document.createElement('button'); b.type='button';
      b.className='pv-month-card is-tappable'; b.dataset.ym=g.ym; b.style.setProperty('--i',i);
      b.dataset.tip=`拆开 ${g.y} 年 ${g.m} 月 · ${g.n} 张`;
      b.innerHTML=`<span class="pv-month-card__in">
          <span class="pv-month-card__crimp pv-month-card__crimp--t"></span>
          <span class="pv-month-card__top"><b>${g.y}</b><i>PHOTO PACK</i></span>
          <span class="pv-month-card__big">${String(g.m).padStart(2,'0')}<small>月</small></span>
          <span class="pv-month-card__bot"><span>${g.n} 张</span><em>拆开</em></span>
          <span class="pv-month-card__crimp pv-month-card__crimp--b"></span>
          <span class="pv-month-card__shine"></span>
          <span class="pv-month-card__star">✦</span>
        </span>
        <span class="pv-month-card__fav"${favN?'':' hidden'}>♥ ${favN||''}</span>`;
      b.addEventListener('click',()=>chooseMonth(g.ym));
      monthsBar.appendChild(b);
    });
    const hint=$('#pvHint'); if(hint) hint.textContent='点一个月份 · 拆开那个月的照片';
  }
  function showChooser(focusYm){
    clearTimeout(openTimer); opening=false;
    mode='chooser'; list=[]; idx=0;
    view.classList.remove('is-opening','has-burst','is-month','pv--fav','is-in');
    deck.innerHTML=''; deck.classList.remove('is-in');
    view.classList.add('is-chooser');
    buildChooser();
    setHead(); updatePos();
    if(focusYm){
      const t=monthsBar.querySelector('.pv-month-card[data-ym="'+focusYm+'"]');
      if(t) setTimeout(()=>{ try{ t.focus({preventScroll:true}); }catch(e){} },40);
    }
  }
  // 视图 B：某个月的牌组
  function chooseMonth(ym){
    const g=gal.find(x=>x.ym===ym); if(!g) return;
    clearTimeout(openTimer);
    mode='month'; curYm=ym;
    buildDeck(g.photos.map(p=>({key:ym+'/'+p.t,p,ym,y:g.y,m:g.m})));
    view.classList.remove('is-chooser','pv--fav','is-in');
    view.classList.add('is-month');
    const hint=$('#pvHint'); if(hint) hint.textContent='← 拖动或左右滑动翻牌 →';
    if(typeof playSfx==='function') playSfx('pack');
    opening=true;
    view.classList.add('is-opening');     // 先短暂空场，再让这个月的卡片依次落下
    updatePos();
    openTimer=setTimeout(()=>{
      opening=false;
      view.classList.remove('is-opening');
      deck.scrollLeft=0;
      deck.classList.add('is-in');
      updatePos();
    },460);
  }
  // 视图 C：收藏夹
  function showFav(){
    clearTimeout(openTimer); opening=false;
    mode='fav'; curYm='';
    monthsBar.innerHTML='';
    buildDeck(ALL.filter(it=>favSet.has(it.key)));
    const hintEl=$('#pvHint');
    if(!list.length){
      deck.innerHTML='<div class="pv-empty"><b>收藏夹还是空的</b><span>拆开大卡包，选一个月份，再点右上角的「收藏」，把喜欢的照片留下来</span></div>';
      if(hintEl) hintEl.textContent='';
    }else if(hintEl) hintEl.textContent='← 拖动或左右滑动翻牌 →';
    view.classList.remove('is-chooser','is-month','is-opening');
    view.classList.add('pv--fav');
    if(list.length) deck.classList.add('is-in');
    updatePos();
  }
  /* ---------- 3) 打开 / 关闭 ---------- */
  function openPack(m){
    clearTimeout(openTimer);
    const md=(m==='fav')?'fav':'all';
    if(md==='all' && bigpack){
      // 拆大卡包：页面上的大卡包炸开 + 星屑飞出来
      bigpack.classList.remove('is-rip'); void bigpack.offsetWidth; bigpack.classList.add('is-rip');
      setTimeout(()=>bigpack.classList.remove('is-rip'),900);
      const r=bigpack.getBoundingClientRect();
      if(typeof fxBurst==='function') fxBurst(r.left+r.width/2, r.top+r.height*.42, 16, ['✦','★','✧','♥','♡','✦'], 190);
    }
    view.classList.remove('is-chooser','is-month','pv--fav','is-in','is-opening','has-burst');
    monthsBar.innerHTML=''; deck.innerHTML=''; deck.classList.remove('is-in');
    list=[]; idx=0; mode='chooser';
    view.classList.add('show'); view.setAttribute('aria-hidden','false');
    if(typeof playSfx==='function') playSfx(md==='fav'?'swish':'pack');
    if(md==='all'){
      opening=true;
      view.classList.add('is-opening','has-burst');
      setHead(); updatePos();
      openTimer=setTimeout(()=>{ showChooser(); },980);
    }else{
      showFav();
    }
  }
  function closeView(){
    if(!view.classList.contains('show')) return;
    clearTimeout(openTimer); opening=false;
    view.classList.remove('show','is-opening','has-burst','is-month','is-chooser','pv--fav','is-in');
    deck.innerHTML=''; deck.classList.remove('is-in');
    view.setAttribute('aria-hidden','true');
    mode='chooser';
    refreshBadges();
    if(typeof playSfx==='function') playSfx('swish');
  }
  window.__openPack=openPack;
  window.__closePack=closeView;

  view.querySelectorAll('[data-pv-close]').forEach(el=>el.addEventListener('click',closeView));
  const fe=$('#favEntry'); if(fe) fe.addEventListener('click',()=>openPack('fav'));
  if(bigpack) bigpack.addEventListener('click',()=>openPack('all'));
  if(backBtn) backBtn.addEventListener('click',()=>{ if(mode==='month'){ if(typeof playSfx==='function') playSfx('swish'); showChooser(curYm); } });

  // 键盘：查看器打开时接管按键（捕获阶段，先于分屏翻页）
  window.addEventListener('keydown',e=>{
    if(!view.classList.contains('show')) return;
    if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); closeView(); return; }
    if(mode==='chooser'){
      // 月份卡片之间用方向键移动，Enter / 空格拆开
      const tiles=[...monthsBar.children]; if(!tiles.length) return;
      const k=tiles.indexOf(document.activeElement);
      if(e.key==='ArrowRight'){ e.preventDefault(); e.stopPropagation(); tiles[(k+1+tiles.length)%tiles.length].focus(); }
      else if(e.key==='ArrowLeft'){ e.preventDefault(); e.stopPropagation(); tiles[(k-1+tiles.length)%tiles.length].focus(); }
      else if(e.key==='ArrowDown'){ e.preventDefault(); e.stopPropagation(); tiles[Math.min(tiles.length-1,(k<0?0:k)+6)].focus(); }
      else if(e.key==='ArrowUp'){ e.preventDefault(); e.stopPropagation(); tiles[Math.max(0,(k<0?0:k)-6)].focus(); }
      else if(e.key==='Home'){ e.preventDefault(); e.stopPropagation(); tiles[0].focus(); }
      else if(e.key==='End'){ e.preventDefault(); e.stopPropagation(); tiles[tiles.length-1].focus(); }
      else if((e.key===' '||e.key==='Enter') && k>=0){ e.preventDefault(); e.stopPropagation(); tiles[k].click(); }
      return;
    }
    if(e.key==='Backspace'){ if(mode==='month'){ e.preventDefault(); e.stopPropagation(); if(typeof playSfx==='function') playSfx('swish'); showChooser(curYm); } return; }
    if(e.key==='ArrowRight'||e.key==='ArrowDown'||e.key===' '||e.key==='PageDown'){ e.preventDefault(); e.stopPropagation(); if(!opening) goTo(idx+1); }
    else if(e.key==='ArrowLeft'||e.key==='ArrowUp'||e.key==='PageUp'){ e.preventDefault(); e.stopPropagation(); if(!opening) goTo(idx-1); }
    else if(e.key==='Home'){ e.preventDefault(); e.stopPropagation(); goTo(0); }
    else if(e.key==='End'){ e.preventDefault(); e.stopPropagation(); goTo(list.length-1); }
  },true);

  // 窗口尺寸变化后：把当前卡片重新对齐
  let rraf=0;
  window.addEventListener('resize',()=>{
    if(!view.classList.contains('show')||rraf) return;
    rraf=requestAnimationFrame(()=>{ rraf=0; deck.scrollLeft=idx*cardW(); updateDepth(); });
  });

  refreshBadges();
})();

/* ================= 聊天热力图：507 天，一格一天 ================= */
(function(){
  const box=$('#heatGrid'); if(!box||typeof DATA==='undefined'||!DATA.daily||!DATA.daily.length) return;
  const map=new Map(DATA.daily);
  const pad=n=>String(n).padStart(2,'0');
  const key=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  const [sy,sm,sd]=DATA.start.split('-').map(Number);
  const [ey,em,ed]=DATA.end.split('-').map(Number);
  const start=new Date(sy,sm-1,sd), end=new Date(ey,em-1,ed);
  // 第一格：包含 start 的那一周的周一
  const gs=new Date(start); gs.setDate(gs.getDate()-((gs.getDay()+6)%7));
  const totalDays=Math.round((end-gs)/86400000)+1;
  const weeks=Math.ceil(totalDays/7);
  // 按分位数分 4 档颜色
  const vals=[...map.values()].sort((a,b)=>a-b);
  const q=p=>vals[Math.min(vals.length-1,Math.max(0,Math.floor(vals.length*p)))];
  const t1=q(.3), t2=q(.58), t3=q(.82), t4=q(.93);
  const lvl=n=>n<=0?0:n<=t1?1:n<=t2?2:n<=t3?3:4;
  const today=key(new Date());
  const frag=document.createDocumentFragment();
  const labels=new Array(weeks).fill('');
  let maxN=0, maxD='';
  for(let i=0;i<weeks*7;i++){
    const d=new Date(gs); d.setDate(gs.getDate()+i);
    const c=document.createElement('i');
    if(i%7===0) c.style.setProperty('--i', i/7);
    if(d<start||d>end){ c.className='heat-cell is-pad'; frag.appendChild(c); continue; }
    const k=key(d), n=map.get(k)||0, L=lvl(n), ds=k.replace(/-/g,'.');
    c.className='heat-cell'+(L?' l'+L:'')+(k===today?' is-today':'');
    c.dataset.n=String(n); c.dataset.d=ds; c.dataset.k=k;
    c.dataset.tip=n?`${ds} · 我们聊了 ${n} 条`:`${ds} · 这天没聊`;
    if(n>maxN){ maxN=n; maxD=ds; }
    if(d.getDate()===1 && d>=start){ labels[Math.floor(i/7)]=(d.getMonth()+1)+' 月'; }
    frag.appendChild(c);
  }
  // 开头那一列也标一下月份
  if(!labels[0]) labels[0]=(start.getMonth()+1)+' 月';
  box.appendChild(frag);
  const mrow=$('#heatMonths');
  if(mrow) mrow.innerHTML=labels.map(t=>`<span>${t}</span>`).join('');
  const sum=$('#heatSummary');
  if(sum) sum.innerHTML=`<b>${map.size}</b>个聊天日 · 平均 <b>${Math.round(DATA.total/map.size)}</b> 条/聊天日 · 最热 <b>${maxN}</b> 条`;
  const note=$('#heatNote');
  if(note) note.innerHTML=`${DATA.span} 天里有 <b>${map.size}</b> 天在聊天 —— 最热的那天是 ${maxD}，我们一口气聊了 ${maxN} 条。<br><span class="note-tip">↑ 点任意一格，看看那天我们聊了多少</span>`;
  // 点一格：高亮 + 报数
  let onEl=null;
  box.addEventListener('click',e=>{
    const c=e.target.closest&&e.target.closest('.heat-cell'); if(!c||c.classList.contains('is-pad')) return;
    if(onEl) onEl.classList.remove('is-on');
    onEl=c; c.classList.add('is-on');
    const n=Number(c.dataset.n||0);
    if(typeof playSfx==='function') playSfx(n>=100?'chime':'tick');
    if(typeof toast==='function') toast(n?`${c.dataset.d} · 我们聊了 ${n} 条消息`:`${c.dataset.d} · 这天我们没聊天`);
  });
})();

/* ================= 默契小测试（6 段真实对话：谁发了这句话，对方会怎么回） ================= */
(function(){
  const qz=$('#quiz'); if(!qz) return;
  const Q=$('#quizQ'), opts=$('#quizOpts'), noEl=$('#quizNo'), scoreEl=$('#quizScore'), fb=$('#quizFb'), nextBtn=$('#quizNext');
  const padX=x=>String(x).padStart(2,'0');
  const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  // 题干和正确选项来自真实聊天；错误选项是照着语气编的干扰项，别当真
  // who: 'self' = 我（做这份报告的人）发了这句话，猜“你”会怎么回；'other' = 你发了这句话，猜“我”会怎么回
  const QS=[
    { who:'self', t:'出门发现下雨了', ask:'你会怎么回？', date:'2026.11.25 22:08', a:2,
      opts:['那你多穿点呀','带伞了没','这么晚还出门','早点睡吧别出门了'],
      note:'那会儿我刚说完「我想回高中呜呜呜」，你连发四条：这么晚还出门 / 这么晚才会宿舍 / 我已经躺床上了 / 我们这边没有下雨。' },
    { who:'other', t:'饿死我了', ask:'我会怎么回？', date:'2026.10.14 13:06', a:0,
      opts:['快吃快吃','再忍忍就到了','我刚吃过饭','今天食堂关门了'],
      note:'你 11:40 下课，拖到 13:06 才吃上饭；我催完「快吃快吃」，又替你嘀咕了一句「那也拖了太久了」。' },
    { who:'self', t:'啊啊啊我六级没咋复习在刷手机', ask:'你会怎么回？', date:'2026.06.13 11:29', a:3,
      opts:['那我陪你一起刷会儿','看书本复习来得及','翻译靠临场发挥就行','你下午就要考了是吗'],
      note:'那天上午你刚考完四级，我下午要考六级，结果我还在刷手机——被你一眼看穿。' },
    { who:'self', t:'那打了麻醉再把头砍下来什么的会痛吗', ask:'你会怎么回？', date:'2026.06.13 17:45', a:1,
      opts:['这个我还真不清楚','这么残忍吗','你别想这些有的没的','动物们也都挺不容易的'],
      note:'那天你第一次进解剖实验室，说「当时流了好多血，但我们还好，那个血没有直接喷出来」。' },
    { who:'other', t:'我还是自己一个人去看', ask:'我会怎么回？', date:'2026.09.06 19:00', a:2,
      opts:['那个人挺多的','那你注意安全','我去','下次叫上我吧'],
      note:'你上一句还在说「早知道我买票的时候问一下你的」，我脱口一句「我去」，下一句紧接着「现在还能买到票吗」。' }
  ];
  let i=0, right=0, answered=false;
  function open(){
    i=0; right=0; answered=false;
    qz.classList.add('show'); qz.setAttribute('aria-hidden','false');
    if(typeof playSfx==='function') playSfx('pop');
    render();
  }
  function close(){
    if(!qz.classList.contains('show')) return;
    qz.classList.remove('show'); qz.setAttribute('aria-hidden','true');
    if(typeof playSfx==='function') playSfx('swish');
  }
  function render(){
    const item=QS[i]; answered=false;
    delete nextBtn.dataset.again;
    noEl.textContent=padX(i+1)+' / '+padX(QS.length);
    scoreEl.textContent='已答对 '+right+' 题';
    const mine=item.who==='self';
    const nm=mine?'我':'你';
    Q.innerHTML=
      '<div class="quiz__msg '+(mine?'is-self':'is-other')+'">'
        +'<span class="quiz__avatar" aria-hidden="true">'+nm+'</span>'
        +'<span class="quiz__msg-main">'
          +'<span class="quiz__who"><b>'+nm+'</b> 发了这句话<em>'+item.date+'</em></span>'
          +'<span class="quiz__bubble"><span>'+esc(item.t)+'</span></span>'
        +'</span>'
      +'</div>'
      +'<div class="quiz__ask"><b>'+(mine?'你':'我')+'</b> '+item.ask+'<small>A / B / C / D · 选一句最像的下一句</small></div>';
    fb.innerHTML=''; nextBtn.hidden=true; nextBtn.textContent='下一题 →';
    opts.innerHTML='';
    item.opts.forEach((t,k)=>{
      const b=document.createElement('button'); b.type='button'; b.className='quiz__opt is-tappable';
      b.innerHTML='<span class="quiz__opt-txt">'+esc(t)+'</span><i>'+'ABCD'[k]+'</i>';
      b.addEventListener('click',()=>answer(k));
      opts.appendChild(b);
    });
  }
  function answer(k){
    if(answered) return; answered=true;
    const item=QS[i], all=[...opts.children];
    all.forEach((b,idx)=>{ b.disabled=true; if(idx===item.a) b.classList.add('is-right'); else if(idx===k) b.classList.add('is-wrong'); else b.classList.add('is-dim'); });
    if(k===item.a){
      right++;
      if(typeof playSfx==='function') playSfx('sparkle');
      fb.innerHTML='<b>答对啦</b> · '+item.note;
    }else{
      if(typeof playSfx==='function') playSfx('unpop');
      fb.innerHTML='<b>正确答案是「'+esc(item.opts[item.a])+'」</b> · '+item.note;
    }
    scoreEl.textContent='已答对 '+right+' 题';
    nextBtn.hidden=false;
    nextBtn.textContent=(i===QS.length-1)?'看结果 →':'下一题 →';
  }
  function result(){
    noEl.textContent='RESULT'; scoreEl.textContent='';
    const line= right===QS.length ? '全对！原来你记得的，是我们聊过天的样子。'
      : right>=5 ? '只差一点点满分，大部分下一句都被你猜中了。'
      : right>=3 ? '还不错嘛，有些瞬间你记得比我想的还清楚。'
      : '没事，正确答案都是真说过的，翻回去慢慢看。';
    const sub= right>=4 ? '原来被记住的细节，比「生日快乐」更让人开心。' : '答案就藏在这份报告里。';
    Q.innerHTML='<div class="quiz__result"><div class="big">'+right+'<small> / '+QS.length+'</small></div><div class="t">'+line+'</div><div class="d">'+sub+'</div></div>';
    opts.innerHTML=''; fb.innerHTML='';
    nextBtn.hidden=false; nextBtn.textContent='再玩一次 ↻'; nextBtn.dataset.again='1';
    if(typeof playSfx==='function'){ playSfx('sparkle'); setTimeout(()=>playSfx('chime'),150); }
    const r=qz.querySelector('.quiz__box').getBoundingClientRect();
    if(typeof fxBurst==='function') fxBurst(r.left+r.width/2, r.top+r.height*.38, 28, ['✦','★','♥','✧','♡','19'], 220);
  }
  nextBtn.addEventListener('click',()=>{
    if(typeof playSfx==='function') playSfx('swish');
    if(nextBtn.dataset.again){ delete nextBtn.dataset.again; i=0; right=0; render(); return; }
    if(i>=QS.length-1){ result(); } else { i++; render(); }
  });
  qz.querySelectorAll('[data-quiz-close]').forEach(el=>el.addEventListener('click',close));
  const entry=$('#quizEntry'); if(entry) entry.addEventListener('click',open);
  // 键盘：1-4 / A-D 选答案，Enter / 空格 下一题，Esc 关闭
  window.addEventListener('keydown',e=>{
    if(!qz.classList.contains('show')) return;
    if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); close(); return; }
    if(e.key==='Enter'||e.key===' '){ if(!nextBtn.hidden){ e.preventDefault(); e.stopPropagation(); nextBtn.click(); } return; }
    const idx='1234'.indexOf(e.key)>=0 ? '1234'.indexOf(e.key) : 'abcd'.indexOf(e.key.toLowerCase?e.key.toLowerCase():'');
    if(idx>=0 && !answered){ const b=opts.children[idx]; if(b){ e.preventDefault(); e.stopPropagation(); b.click(); } }
  },true);
  window.__quizAnswers=()=>QS.map(q=>q.a);
})();
window.__openQuiz=()=>{ const q=$('#quiz'); const e=$('#quizEntry'); if(e) e.click(); else if(q) q.classList.add('show'); };
window.__quizState=()=>{ const o=[...document.querySelectorAll('#quizOpts .quiz__opt')]; return { no:(document.querySelector('#quizNo')||{}).textContent, q:(document.querySelector('#quizQ')||{}).textContent, opts:o.map(b=>b.textContent), right:o.map(b=>b.classList.contains('is-right')), show:document.querySelector('#quiz').classList.contains('show') }; };
window.__quizState=()=>{ const o=[...document.querySelectorAll('#quizOpts .quiz__opt')]; return { no:(document.querySelector('#quizNo')||{}).textContent, q:(document.querySelector('#quizQ')||{}).textContent, opts:o.map(b=>b.textContent), right:o.map(b=>b.classList.contains('is-right')), show:document.querySelector('#quiz').classList.contains('show') }; };

// 时钟
function updateClock(){
  const d=new Date();
  const days=['SUN','MON','TUE','WED','THU','FRI','SAT'];
  const mons=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
  $('#clock').textContent=`${days[d.getDay()]} ${d.getDate()} ${mons[d.getMonth()]}, ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
}
updateClock();setInterval(updateClock,30000);

/* ================= 头像互动：Q 版娃娃头 ================= */
(function(){
  const face=$('#face'), tilt=$('#faceTilt'), iris=$('#faceIris');
  if(!face||!tilt) return;
  let cx=0,cy=0,tx=0,ty=0;      // 头部倾斜
  let gx=0,gy=0,igx=0,igy=0;    // 视线（目标 / 当前）
  const ease=.09, eyeEase=.12;
  document.addEventListener('pointermove',e=>{
    const nx=(e.clientX/window.innerWidth-.5)*2;   // -1 ~ 1
    const ny=(e.clientY/window.innerHeight-.5)*2;
    tx=nx; ty=ny;
    // 视线：相对头像中心的偏移，幅度小、方向自然
    const r=face.getBoundingClientRect();
    const fcx=r.left+r.width/2, fcy=r.top+r.height/2;
    gx=Math.max(-1,Math.min(1,(e.clientX-fcx)/(window.innerWidth*.42)));
    gy=Math.max(-1,Math.min(1,(e.clientY-fcy)/(window.innerHeight*.42)));
  });
  (function loop(){
    cx+=(tx-cx)*ease; cy+=(ty-cy)*ease;
    tilt.style.transform=`rotateY(${(cx*8).toFixed(2)}deg) rotateX(${(-cy*6).toFixed(2)}deg) translate(${(cx*3).toFixed(1)}px,${(cy*2).toFixed(1)}px)`;
    if(iris){
      igx+=(gx-igx)*eyeEase; igy+=(gy-igy)*eyeEase;
      const w=face.clientWidth||320;
      const mx=w*0.0105, my=w*0.0062;   // 虹膜最大位移 ≈ 显示宽度的 1%
      iris.style.transform=`translate(${(igx*mx).toFixed(2)}px,${(igy*my).toFixed(2)}px)`;
    }
    requestAnimationFrame(loop);
  })();

  /* ---------- 点头像掉标签：每次一个，随机顺序，一轮不重复 ---------- */
  const TAGS=[
    {t:'意面',      tone:'cream', ico:'✦'},
    {t:'临床医学',  tone:'ice',   ico:'✚'},
    {t:'深圳大学',  tone:'blue',  ico:'✦'},
    {t:'中山一中',  tone:'white', ico:'✧'},
    {t:'222',       tone:'rose',  ico:'♥'},
    {t:'星光熠熠',  tone:'ink',   ico:'✦', cls:'is-sparkle'},
    {t:'英语课代表',tone:'white', ico:'A+', cls:'is-en'},
    {t:'舍长',      tone:'line',  ico:'⌂'},
    {t:'071227',    tone:'ink',   ico:'',  cls:'is-num'},
    {t:'摩羯座',    tone:'navy',  ico:'♑'},
    {t:'stella',    tone:'blush', ico:'✦', cls:'is-ital'},
    {t:'拼图达人',  tone:'line',  ico:'❖'}
  ];
  // 洗牌袋：一轮里 12 个标签每个各出现一次，顺序随机；新一轮开头不与上一轮末尾相同
  let bag=[], lastIdx=-1, curTag=null, curIn=null, tagTimers=[], shownLog=[];
  const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function refillBag(){
    const idx=TAGS.map((_,i)=>i);
    for(let i=idx.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [idx[i],idx[j]]=[idx[j],idx[i]]; }
    if(idx.length>1 && idx[0]===lastIdx){ const j=1+Math.floor(Math.random()*(idx.length-1)); [idx[0],idx[j]]=[idx[j],idx[0]]; }
    bag=idx;
  }
  function retireTag(fast){
    const el=curTag, inA=curIn;
    curTag=null; curIn=null;
    tagTimers.forEach(clearTimeout); tagTimers=[];
    if(!el) return;
    const inner=el.firstElementChild;
    const kill=()=>{ try{ if(inA) inA.cancel(); }catch(e){} try{ el.remove(); }catch(e){} };
    // 新标签要出来时，旧标签立刻让位 —— 任何时刻画面上只留一个
    if(fast || !inner){ kill(); return; }
    let rot=el.dataset.rot||'0';
    try{
      const out=inner.animate(
        [{opacity:1},{opacity:0,transform:'translateY(-12px) scale(.7) rotate('+(parseFloat(rot)-7)+'deg)'}],
        {duration:300,easing:'cubic-bezier(.4,0,.7,.2)',fill:'forwards'});
      out.onfinish=kill;
    }catch(e){ kill(); }
  }
  function spawnTag(){
    const layer=$('#tagLayer'); if(!layer||!TAGS.length) return;
    if(!bag.length) refillBag();
    const idx=bag.pop(); lastIdx=idx;
    const cfg=TAGS[idx];
    shownLog.push(cfg.t);
    retireTag(true);
    const el=document.createElement('div'); el.className='tag-pop';
    const inner=document.createElement('span');
    inner.className='tag-pop__in tone-'+cfg.tone+(cfg.cls?' '+cfg.cls:'');
    inner.innerHTML=(cfg.ico?'<i aria-hidden="true">'+cfg.ico+'</i>':'')+'<b>'+cfg.t+'</b>';
    el.appendChild(inner);
    // 先放进来量尺寸，再定位置（绕着头像一圈随机落点，避开正下方的小徽章）
    el.style.left='0px'; el.style.top='0px';
    layer.appendChild(el);
    const w=el.offsetWidth||inner.offsetWidth, h=el.offsetHeight||inner.offsetHeight;
    const cw=layer.clientWidth, chh=layer.clientHeight;
    const fr=face.getBoundingClientRect(), lr=layer.getBoundingClientRect();
    const fcx=fr.left-lr.left+fr.width/2, fcy=fr.top-lr.top+fr.height*.45;
    const ANCH=[
      [-.46,-.36,-9],[.46,-.36,9],
      [-.53,-.02,-7],[.53,-.02,7],
      [-.45,.32,-5],[.45,.32,5],
      [0,-.49,0],
      [-.27,.5,-4],[.27,.5,4]
    ];
    const A=ANCH[Math.floor(Math.random()*ANCH.length)];
    const jx=(Math.random()*2-1)*10, jy=(Math.random()*2-1)*8;
    const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
    const x=clamp(fcx+A[0]*fr.width+jx, w/2+5, Math.max(w/2+5, cw-w/2-5));
    const y=clamp(fcy+A[1]*fr.height+jy, h/2+5, Math.max(h/2+5, chh-h/2-5));
    const rot=Math.round(A[2]+(Math.random()*2-1)*4);
    el.style.left=x.toFixed(1)+'px'; el.style.top=y.toFixed(1)+'px';
    el.dataset.rot=String(rot);
    inner.style.setProperty('--rot',rot+'deg');
    curTag=el;
    if(!reduceMotion){
      try{
        const a=inner.animate([
          {transform:'scale(.2) rotate('+(rot-16)+'deg)',opacity:0},
          {transform:'scale(1.1) rotate('+(rot+3)+'deg)',opacity:1,offset:.56},
          {transform:'scale(1) rotate('+rot+'deg)',opacity:1}
        ],{duration:560,easing:'cubic-bezier(.22,1.25,.36,1)',fill:'both'});
        curIn=a;
        a.onfinish=()=>{ try{ a.cancel(); }catch(e){} };
      }catch(e){}
    }
    tagTimers.push(setTimeout(()=>retireTag(false),2100));
  }

  let taps=0, tapT=0;
  face.addEventListener('click',()=>{
    face.classList.add('face--pop');
    setTimeout(()=>face.classList.remove('face--pop'),450);
    const now=performance.now();
    taps=(now-tapT<2000)?taps+1:1; tapT=now;
    spawnTag();
    if(typeof playSfx==='function') playSfx(taps>=5?'boing':'pop');
    if(taps>=5){
      taps=0;
      const r=face.getBoundingClientRect();
      if(typeof fxBurst==='function') fxBurst(r.left+r.width/2, r.top+r.height*.42, 34, ['♥','✦','★','☆','♡','19','✧','♥'], 235);
      face.classList.add('face--party'); setTimeout(()=>face.classList.remove('face--party'),1000);
      if(typeof playSfx==='function'){ playSfx('sparkle'); setTimeout(()=>playSfx('chime'),140); }
      if(typeof toast==='function') toast('嘿嘿，被你连点 5 下发现了 · 19 岁快乐');
    }
  });
  window.__tagShown=()=>shownLog.slice();
  window.__tagPool=TAGS.map(t=>t.t);
  window.__tagLeft=()=>bag.map(i=>TAGS[i].t);
})();

/* ================= 粒子彩蛋 / 玩法面板 / 首页倒计时 ================= */
function fxLayer(){
  let l=$('#fxLayer');
  if(!l){ l=document.createElement('div'); l.className='fx-layer'; l.id='fxLayer'; document.body.appendChild(l); }
  return l;
}
// 从 (x,y) 炸开一圈字符粒子（♥ ✦ 19 …）
function fxBurst(x,y,n=22,chars=['♥','✦','★','☆','♡'],dist=180){
  const layer=fxLayer(), pal=['#e2566d','#5d7aa8','#1a1a1a','#ffffff','#f3a6b4','#9db6dc'];
  for(let i=0;i<n;i++){
    const b=document.createElement('span'); b.className='fx-bit';
    b.textContent=chars[i%chars.length];
    b.style.left=x+'px'; b.style.top=y+'px';
    b.style.fontSize=(10+Math.random()*15).toFixed(0)+'px';
    b.style.color=pal[i%pal.length];
    layer.appendChild(b);
    const a=(Math.PI*2)*(i/n)+Math.random()*.5, r=dist*(.42+Math.random()*.78);
    const dx=Math.cos(a)*r, dy=Math.sin(a)*r-26, rot=(Math.random()*2-1)*280;
    const d1=1150+Math.random()*650, dl=Math.random()*110;
    const anim=b.animate([
      {transform:'translate(-50%,-50%) scale(.25) rotate(0deg)',opacity:0,offset:0},
      {transform:`translate(calc(-50% + ${(dx*.42).toFixed(1)}px), calc(-50% + ${(dy*.42-22).toFixed(1)}px)) scale(1.18) rotate(${(rot*.35).toFixed(0)}deg)`,opacity:1,offset:.26},
      {transform:`translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${(dy+74).toFixed(1)}px)) scale(.45) rotate(${rot.toFixed(0)}deg)`,opacity:0,offset:1}
    ],{duration:d1,delay:dl,easing:'cubic-bezier(.2,.72,.3,1)',fill:'forwards'});
    anim.onfinish=()=>b.remove();
  }
}
// 玩法与快捷键面板
(function(){
  const btn=$('#helpBtn'), sheet=$('#helpSheet'); if(!btn||!sheet) return;
  const setOn=on=>{ sheet.classList.toggle('show',on); btn.classList.toggle('is-open',on); btn.setAttribute('aria-expanded',on?'true':'false'); };
  btn.addEventListener('click',e=>{
    e.stopPropagation();
    const on=!sheet.classList.contains('show');
    setOn(on);
    if(typeof playSfx==='function') playSfx(on?'pop':'unpop');
  });
  document.addEventListener('pointerdown',e=>{
    if(!sheet.classList.contains('show')) return;
    if(sheet.contains(e.target)||btn.contains(e.target)) return;
    setOn(false);
  });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape' && sheet.classList.contains('show')) setOn(false); });
})();
// 首页倒计时：距离 19 岁生日（2026.12.27）
(function(){
  const el=$('#heroCount'), tx=$('#heroCountTxt'); if(!el||!tx) return;
  const now=new Date();
  const d0=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  const b19=new Date(2026,11,27,0,0,0);
  const days=Math.round((b19-d0)/86400000);
  if(days>0){ tx.innerHTML=`距离 19 岁生日还有 <b>${days}</b> 天`; }
  else if(days===0){ el.classList.add('is-today'); tx.innerHTML='今天就是你的 <b>19</b> 岁生日 · 生日快乐！'; }
  else{ tx.innerHTML=`19 岁已经解锁 <b>${-days}</b> 天 · 每天都要开心`; }
  el.dataset.tip='2007.12.27 → 2026.12.27';
})();

/* ================= 音效合成：多音色 + 随机变奏，久听不腻 ================= */
let audioCtx, sfxBus=null, sfxDelay=null;
function getCtx(){
  if(!audioCtx){
    audioCtx=new (window.AudioContext||window.webkitAudioContext)();
    const bus=audioCtx.createGain(); bus.gain.value=.9; bus.connect(audioCtx.destination);
    const d=audioCtx.createDelay(.6); d.delayTime.value=.15;
    const fb=audioCtx.createGain(); fb.gain.value=.2;
    const wet=audioCtx.createGain(); wet.gain.value=.2;
    d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(bus);
    sfxBus=bus; sfxDelay=d;
  }
  if(audioCtx.state==='suspended')audioCtx.resume();
  return audioCtx;
}
const SFX={
  scale:[523.25,587.33,659.25,783.99,880,1046.5,1174.66,1318.51],   // C 大调五声/自然音，怎么随机都好听
  rnd(a,b){ return a+Math.random()*(b-a); },
  pick(a){ return a[Math.floor(Math.random()*a.length)]; },
  // 单个振荡器音符
  tone(ctx,o){
    const t=ctx.currentTime+(o.when||0);
    const osc=ctx.createOscillator(), g=ctx.createGain();
    osc.type=o.type||'sine';
    osc.frequency.setValueAtTime(o.f0,t);
    if(o.f1) osc.frequency.exponentialRampToValueAtTime(Math.max(20,o.f1),t+(o.dur||.15));
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(o.gain||.08,t+(o.attack||.006));
    g.gain.exponentialRampToValueAtTime(.0008,t+(o.dur||.15));
    osc.connect(g); g.connect(sfxBus);
    if(o.echo && sfxDelay){ const s=ctx.createGain(); s.gain.value=o.echo; g.connect(s); s.connect(sfxDelay); }
    osc.start(t); osc.stop(t+(o.dur||.15)+.03);
    return osc;
  },
  // 一小段带通噪声（点击/翻页/气流）
  noise(ctx,o){
    const t=ctx.currentTime+(o.when||0), dur=o.dur||.12;
    const len=Math.ceil(ctx.sampleRate*(dur+.03));
    const buf=ctx.createBuffer(1,len,ctx.sampleRate), d=buf.getChannelData(0);
    for(let i=0;i<len;i++) d[i]=Math.random()*2-1;
    const src=ctx.createBufferSource(); src.buffer=buf;
    const flt=ctx.createBiquadFilter(); flt.type=o.type||'bandpass'; flt.Q.value=o.q||1;
    flt.frequency.setValueAtTime(o.f0||1800,t);
    flt.frequency.exponentialRampToValueAtTime(Math.max(40,o.f1||600),t+dur);
    const g=ctx.createGain();
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(o.gain||.06,t+.008);
    g.gain.exponentialRampToValueAtTime(.0008,t+dur);
    src.connect(flt); flt.connect(g); g.connect(sfxBus);
    src.start(t); src.stop(t+dur+.03);
  }
};
let flipLast='';
function playSfx(type){
  let ctx; try{ ctx=getCtx(); }catch(e){ return; }
  const S=SFX, rnd=S.rnd;
  switch(type){
    case 'tick':     // 极轻的木头/玻璃小按点
      S.noise(ctx,{dur:.035,f0:rnd(2600,4200),f1:1400,gain:.032,q:.8});
      S.tone(ctx,{type:'triangle',f0:rnd(1400,1900),dur:.03,gain:.02});
      break;
    case 'click':    // 干脆的小按键
      S.tone(ctx,{type:'square',f0:rnd(300,380),dur:.045,gain:.035});
      S.noise(ctx,{dur:.03,f0:3000,f1:1500,gain:.025});
      break;
    case 'pop':      // 泡泡糖式的「啵」
      S.tone(ctx,{type:'sine',f0:rnd(660,940),f1:rnd(1350,1850),dur:.13,gain:.11});
      S.tone(ctx,{type:'triangle',f0:rnd(1320,1880),dur:.06,gain:.022});
      break;
    case 'unpop':    // 往下掉的「啵」
      S.tone(ctx,{type:'sine',f0:rnd(700,860),f1:rnd(260,340),dur:.13,gain:.09});
      break;
    case 'blip':     // 8-bit 两连音（随机调）
      { const a=S.pick(S.scale), b=S.pick(S.scale);
        S.tone(ctx,{type:'square',f0:a,dur:.07,gain:.045});
        S.tone(ctx,{type:'square',f0:b,when:.055,dur:.11,gain:.04}); }
      break;
    case 'chime':    // 小铃铛（随机音高）
      { const f=S.pick(S.scale);
        S.tone(ctx,{type:'sine',f0:f,dur:rnd(.7,1.0),gain:.075,echo:.5});
        S.tone(ctx,{type:'sine',f0:f*2.76,dur:.3,gain:.018}); }
      break;
    case 'sparkle':  // 上扬的四连星光
      { const st=Math.floor(rnd(0,3)), n=4;
        for(let i=0;i<n;i++) S.tone(ctx,{type:'sine',f0:S.scale[Math.min(S.scale.length-1,st+i)],when:i*.048,dur:rnd(.22,.34),gain:.06,echo:.45});
        S.noise(ctx,{type:'highpass',f0:5200,f1:7000,dur:.26,gain:.014,q:.5}); }
      break;
    case 'swish':    // 翻一张卡的纸感
      S.noise(ctx,{dur:.17,f0:rnd(900,1300),f1:rnd(2600,3600),gain:.045,q:.7});
      S.tone(ctx,{type:'sine',f0:rnd(1500,2200),f1:rnd(2400,3200),dur:.05,gain:.012,when:.02});
      break;
    case 'whoosh':   // 更长的气流（拆包 / 进场）
      S.noise(ctx,{dur:.3,f0:rnd(260,420),f1:rnd(1600,2200),gain:.06,q:.6});
      S.tone(ctx,{type:'sine',f0:rnd(170,220),f1:90,dur:.28,gain:.03});
      break;
    case 'flip':     // 翻屏：三种质感随机轮换，连着翻也不会重复
      { const pool=['swish','blip','whoosh','tick'].filter(x=>x!==flipLast);
        flipLast=S.pick(pool); playSfx(flipLast); }
      break;
    case 'heart':    // 收藏：两颗上行的糖
      S.tone(ctx,{type:'sine',f0:880,f1:1046,dur:.1,gain:.07});
      S.tone(ctx,{type:'sine',f0:1318.5,when:.075,dur:.2,gain:.075,echo:.35});
      break;
    case 'boing':    // 捏一下娃娃头：弹簧音
      { const o=S.tone(ctx,{type:'triangle',f0:300,f1:760,dur:.3,gain:.06});
        try{ o.frequency.setValueAtTime(760,ctx.currentTime+.12); o.frequency.exponentialRampToValueAtTime(430,ctx.currentTime+.3); }catch(e){}
        const lfo=ctx.createOscillator(), lg=ctx.createGain(); lfo.frequency.value=24; lg.gain.value=18; lfo.connect(lg); lg.connect(o.frequency); lfo.start(); lfo.stop(ctx.currentTime+.32); }
      break;
    case 'camera':   // 快门：看大图
      S.noise(ctx,{dur:.03,f0:4200,f1:2400,gain:.05,q:.6});
      S.noise(ctx,{dur:.05,f0:2600,f1:900,gain:.045,q:.7,when:.065});
      S.tone(ctx,{type:'square',f0:1700,dur:.02,gain:.018,when:.065});
      break;
    case 'pack':     // 撕开卡包
      S.noise(ctx,{dur:.22,f0:1100,f1:4800,gain:.06,q:.8});
      { const f=S.pick(S.scale);
        S.tone(ctx,{type:'sine',f0:f,when:.1,dur:.32,gain:.055,echo:.4});
        S.tone(ctx,{type:'sine',f0:f*1.5,when:.17,dur:.4,gain:.05,echo:.4}); }
      break;
    default:         // 兜底
      S.tone(ctx,{type:'sine',f0:rnd(600,900),f1:rnd(1000,1400),dur:.1,gain:.07});
  }
}

/* ================= 本地音乐：三首 y2k 感的曲子，随机轮播 ================= */
const TRACKS=['assets/music/track1.mp3','assets/music/track2.mp3','assets/music/track3.mp3'];
const bgm=$('#bgm'), musicBtn=$('#musicBtn');
let trackOrder=[], trackIdx=0, musicStarted=false;
if(bgm) bgm.volume=0.5;   // 当背景音，不抢人声

function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function setMusicUI(on){
  if(!musicBtn) return;
  musicBtn.classList.toggle('playing',on);
  const tx=musicBtn.querySelector('.music-btn__text'); if(tx) tx.textContent=on?'PLAYING ♪':'PLAY MUSIC ♪';
}
function playTrack(i){
  if(!bgm) return;
  trackIdx=i;
  bgm.src=trackOrder[i];
  const p=bgm.play();
  if(p) p.then(()=>setMusicUI(true)).catch(err=>{ console.warn('music play failed:',err); setMusicUI(false); });
}
function nextTrack(){
  trackIdx++;
  if(trackIdx>=trackOrder.length){trackOrder=shuffle(TRACKS.slice());trackIdx=0;}
  playTrack(trackIdx);
}
function activateMusic(){
  if(!bgm) return;
  if(musicStarted){ const p=bgm.play(); if(p) p.then(()=>setMusicUI(true)).catch(()=>{}); return; }
  musicStarted=true;
  getCtx();
  trackOrder=shuffle(TRACKS.slice());
  playTrack(0);
}
if(bgm){
  bgm.addEventListener('ended',nextTrack);
  bgm.addEventListener('error',()=>console.warn('bgm load error',bgm.error));
}
function toggleMusic(){
  if(!bgm) return;
  if(!musicStarted){activateMusic();return;}
  if(bgm.paused){ const p=bgm.play(); if(p) p.then(()=>setMusicUI(true)).catch(()=>{}); }
  else{ bgm.pause(); setMusicUI(false); }
}
if(musicBtn) musicBtn.addEventListener('click',toggleMusic);

/* ================= 进入遮罩：点击开启音乐 ================= */
const gate=$('#entryGate'), entryBtn=$('#entryBtn');
if(entryBtn){
  entryBtn.addEventListener('click',()=>{
    playSfx('sparkle'); playSfx('whoosh');
    activateMusic();
    if(gate){ gate.classList.add('gate-out'); setTimeout(()=>gate.remove(),800); }
  });
}

/* ================= 分屏切换（原站式：一屏一屏翻） ================= */
(function(){
  const slides=[...document.querySelectorAll('.slide')];
  if(!slides.length) return;
  const total=slides.length;
  let cur=0, lock=false;
  const SKEY='bz19_slide_v1';   // 看到第几屏了（下次打开接着看）
  const GROUPS={};
  slides.forEach((s,i)=>{ const g=s.dataset.group||'works'; (GROUPS[g]=GROUPS[g]||[]).push(i); });
  // 导航的 data-go 按分组自动定位（图库屏数是动态的）
  $$('.nav__item').forEach(a=>{ const g=GROUPS[a.dataset.nav]; if(g&&g.length) a.dataset.go=g[0]; });

  function updateChrome(){
    const c=$('#pagerCur'), t=$('#pagerTotal'), bar=$('#progress');
    if(c) c.textContent=String(cur+1).padStart(2,'0');
    if(t) t.textContent=String(total).padStart(2,'0');
    if(bar) bar.style.width=(total>1?cur/(total-1)*100:100)+'%';
    $$('.nav__item').forEach(a=>{
      const g=GROUPS[a.dataset.nav];
      a.classList.toggle('active',!!g&&g.includes(cur));
    });
    const ttl=slides[cur]&&slides[cur].dataset.title;
    if(ttl) document.title='JIN·19 — '+ttl;
    // 封面不显示左下角愿望入口（避开封面左下角的提示与统计），从第二屏起常驻
    document.documentElement.classList.toggle('is-cover',cur===0);
  }

  // 大数字：翻到 RECORDS 封面时触发
  function runBignums(){
    $$('.bignum').forEach(b=>{
      if(b.dataset.done) return;
      b.dataset.done='1';
      countUp(b.querySelector('.bignum__value'),parseFloat(b.dataset.count),parseInt(b.dataset.decimal||0));
    });
  }

  // 进度条 / 柱状图：每次翻到该屏重播长高动画
  function replayBars(el){
    el.querySelectorAll('.talk-ratio__bar span,.share-img__bar span').forEach(b=>{
      const w=b.style.getPropertyValue('--w'); if(!w) return;
      b.style.transition='none'; b.style.width='0'; void b.offsetWidth; b.style.transition='';
      requestAnimationFrame(()=>{b.style.width=w;});
    });
    el.querySelectorAll('.hour-bar').forEach(b=>{
      const h=b.dataset.h; if(!h) return;
      b.style.transition='none'; b.style.height='0%'; void b.offsetHeight; b.style.transition='';
      requestAnimationFrame(()=>{b.style.height=h;});
    });
    el.querySelectorAll('.topic-row__bar span').forEach(b=>{
      const w=b.dataset.w; if(!w) return;
      b.style.transition='none'; b.style.width='0'; void b.offsetWidth; b.style.transition='';
      requestAnimationFrame(()=>{b.style.width=w;});
    });
    // 表情条 / 表情包卡片：翻到该屏重播入场
    el.querySelectorAll('.emoji-row__bar').forEach((b,i)=>{
      const d=b.style.animationDelay; b.style.animation='none'; void b.offsetWidth;
      b.style.animation=''; b.style.animationDelay=d||(i*70+'ms');
    });
    el.querySelectorAll('.sticker-card').forEach(b=>{
      b.style.animation='none'; void b.offsetWidth; b.style.animation='';
    });
    el.querySelectorAll('.heat-cell').forEach(c=>{
      c.style.animation='none'; void c.offsetWidth; c.style.animation='';
    });
  }

  // 六种转场：warp 3D穿梭 · tilt 侧翻大卡 · zoom 缩放穿透 · stack 纵向推入 · flip 上下翻面 · spin 旋入
  const FX_ALL=['warp','tilt','zoom','stack','flip','spin'];
  const FX_POOL=['warp','warp','tilt','zoom','zoom','stack','flip','flip','spin'];
  const FX_BIG=['warp','zoom','spin','tilt'];       // 跨好几屏跳转：用穿透感更强的
  let fxLast='', fxForced='';
  function pickFx(dist){
    if(fxForced) return fxForced;
    const pool=(dist>2?FX_BIG:FX_POOL).filter(x=>x!==fxLast);
    const fx=pool[Math.floor(Math.random()*pool.length)]||'warp';
    fxLast=fx; return fx;
  }
  window.__lastFx=()=>fxLast;
  window.__setFx=f=>{ fxForced=f||''; };

  function go(i){
    i=Math.max(0,Math.min(total-1,i));
    if(i===cur||lock) return;
    if(document.querySelector('.lightbox.show')) return;
    const dir=i>cur?1:-1;
    const fx=pickFx(Math.abs(i-cur));
    const old=slides[cur], nx=slides[i];
    // 上一屏：带着新方向离场
    old.style.setProperty('--dir',dir);
    old.dataset.fx=fx;
    old.classList.remove('active');
    old.classList.add('out-'+fx);
    setTimeout(()=>old.classList.remove('out-'+fx),1000);
    // 新屏：先无过渡地落到「入场预制态」，再开始过渡
    nx.classList.remove('active'); FX_ALL.forEach(f=>nx.classList.remove('out-'+f));
    nx.style.transition='none';
    nx.style.setProperty('--dir',dir);
    nx.dataset.fx=fx;
    void nx.offsetWidth;
    nx.style.transition='';
    void nx.offsetWidth;
    nx.classList.add('active');
    cur=i; lock=true;
    setTimeout(()=>{lock=false;},780);
    try{ localStorage.setItem(SKEY,String(i)); }catch(e){}
    updateChrome();
    replayBars(nx);
    if(i===1) runBignums();
    if(typeof playSfx==='function') playSfx('flip');
    // 穿梭 / 缩放 / 旋入：星尘拉成曲速线
    if((fx==='warp'||fx==='zoom'||fx==='spin') && typeof window.__warpBurst==='function') window.__warpBurst(dir);
  }
  window.__goSlide=go;

  // 导航点击 → 跳到对应分屏
  $$('.nav__item').forEach(a=>{
    a.addEventListener('click',e=>{
      e.preventDefault();
      go(parseInt(a.dataset.go||'0',10));
    });
  });
  const back=$('#backHome');
  if(back) back.addEventListener('click',()=>go(0));

  // 滚轮：一次一屏
  window.addEventListener('wheel',e=>{
    if(document.querySelector('.packview.show')) return;
    if(document.querySelector('.lightbox.show')) return;
    if(document.querySelector('.quiz.show')) return;
    if(document.querySelector('.wish.show')) return;
    if(document.querySelector('.mpost.show')) return;
    if(e.target.closest && e.target.closest('.char-modal')) return;
    if(lock) return;
    const mm=document.querySelector('.slide--memories.active .mem-scroll, .slide--mbti.active .mbti-file');
    if(mm && e.target.closest && e.target.closest('.mem-scroll, .mbti-file')===mm){
      const scrollable=mm.scrollHeight>mm.clientHeight+2 && getComputedStyle(mm).overflowY!=='visible';
      if(scrollable){
        const atTop=mm.scrollTop<=1, atBottom=mm.scrollTop+mm.clientHeight>=mm.scrollHeight-2;
        if((e.deltaY>0&&!atBottom)||(e.deltaY<0&&!atTop)) return;
      }
    }
    if(Math.abs(e.deltaY)<10) return;
    go(cur+(e.deltaY>0?1:-1));
  },{passive:true});

  // 键盘
  window.addEventListener('keydown',e=>{
    if(document.querySelector('.packview.show')) return;
    if(document.querySelector('.char-modal.show')) return;
    if(document.querySelector('.lightbox.show')) return;
    if(document.querySelector('.quiz.show')) return;
    if(document.querySelector('.wish.show')) return;
    if(document.querySelector('.mpost.show')) return;
    if(e.key==='ArrowDown'||e.key==='PageDown'||e.key===' '||e.key==='ArrowRight'){e.preventDefault();go(cur+1);}
    else if(e.key==='ArrowUp'||e.key==='PageUp'||e.key==='ArrowLeft'){e.preventDefault();go(cur-1);}
    else if(e.key==='Home'){go(0);} else if(e.key==='End'){go(total-1);}
  });

  // 触摸滑动
  let ts=null;
  window.addEventListener('touchstart',e=>{ if(e.touches.length===1) ts={x:e.touches[0].clientX,y:e.touches[0].clientY,el:e.target}; },{passive:true});
  window.addEventListener('touchend',e=>{
    if(!ts) return;
    if(document.querySelector('.packview.show')||document.querySelector('.lightbox.show')||document.querySelector('.quiz.show')||document.querySelector('.char-modal.show')||document.querySelector('.wish.show')||document.querySelector('.mpost.show')){ts=null;return;}
    const t=e.changedTouches[0], dy=ts.y-t.clientY, dx=ts.x-t.clientX;
    if(ts.el && ts.el.closest && ts.el.closest('.slide--memories .mem-scroll, .slide--mbti .mbti-file')){
      const sc=ts.el.closest('.mem-scroll, .mbti-file');
      const scrollable=sc.scrollHeight>sc.clientHeight+2 && getComputedStyle(sc).overflowY!=='visible';
      if(scrollable){
        const atTop=sc.scrollTop<=1, atBottom=sc.scrollTop+sc.clientHeight>=sc.scrollHeight-2;
        if(!((dy>0&&atBottom)||(dy<0&&atTop))){ ts=null; return; }
      }
    }
    if(Math.abs(dy)>50 && Math.abs(dy)>Math.abs(dx)) go(cur+(dy>0?1:-1));
    else if(Math.abs(dx)>70 && Math.abs(dx)>Math.abs(dy)) go(cur+(dx>0?1:-1));
    ts=null;
  },{passive:true});

  // 续读：上次看到第几屏，这次接着看（回封面 / 清掉 localStorage 就从头开始）
  let resumed=false;
  try{
    const saved=parseInt(localStorage.getItem(SKEY)||'0',10);
    if(saved>0&&saved<total){
      slides[0].classList.remove('active');
      slides[saved].classList.add('active');
      cur=saved; resumed=true;
    }
  }catch(e){}

  // 首屏初始化
  updateChrome();
  replayBars(slides[cur]);
  if(resumed&&cur===1) runBignums();
  if(resumed&&typeof toast==='function') setTimeout(()=>toast('接着上次看到的地方 · 第 '+(cur+1)+' 屏'),900);
})();

/* ================= 加载动画 ================= */
// 兜底：5秒后所有未触发的数字直接显示终值，避免停留在 0
setTimeout(()=>{
  $$('.bignum').forEach(b=>{
    if(!b.dataset.done){
      b.dataset.done='1';
      b.querySelector('.bignum__value').textContent=parseFloat(b.dataset.count).toLocaleString('en-US',{minimumFractionDigits:parseInt(b.dataset.decimal||0),maximumFractionDigits:parseInt(b.dataset.decimal||0)});
    }
  });
},5000);

(function(){
  const loader=$('#loader'),num=$('#loaderNum'),bar=$('#loaderBar');
  let v=0;
  const iv=setInterval(()=>{
    v+=Math.random()*9+3;
    if(v>=100){v=100;clearInterval(iv);
      num.textContent='100';
      bar.style.width='100%';
      setTimeout(()=>loader.classList.add('done'),350);
    }
    num.textContent=Math.floor(v);
    bar.style.width=v+'%';
  },60);
})();

/* ================= 通用点击音效 ================= */
(function(){
  const hasOwn='.face,.char-cloud span,.entry-gate__btn,.char-modal__close,[data-close],.nav__item,.bigpack,#favEntry,.pv-btn,.pv-arrow,.pv-month,.help-btn,.quote,.hour-bar,.topic-row,.packview__backdrop';
  document.addEventListener('click',e=>{
    const el=e.target;
    if(!el||!el.closest) return;
    if(el.closest(hasOwn)) return;
    let sfx=null;
    if(el.closest('.footer__top')) sfx='sparkle';
    else if(el.closest('.music-btn')) sfx='tick';
    else if(el.closest('.quote')) sfx='chime';
    else if(el.closest('.hour-bar')) sfx='tick';
    else if(el.closest('.topic-row')) sfx='pop';
    else if(el.closest('.share-img__row')) sfx='blip';
    else if(el.closest('.microstat')) sfx='tick';
    else if(el.closest('.bignum')) sfx='click';
    else if(el.closest('.char-modal__backdrop')||el.closest('[data-close]')) sfx='swish';
    else if(el.closest('.lightbox__backdrop')||el.closest('.lightbox__close')) sfx='swish';
    if(sfx && typeof playSfx==='function') playSfx(sfx);
    else if(el.closest('.pv-arrow')){ if(typeof playSfx==='function') playSfx('swish'); }
  });
})();

/* ================= 节日弹窗：12.25 圣诞树 / 12.27 生日蛋糕·许愿柳 / 1.1 的 2027·新年愿望 ================= */
(function(){
  const root=$('#wish'); if(!root) return;
  // 今天是什么日子（支持 ?date=2026-12-27 / 2026-12-25 / 2027-01-01 预览）
  const TODAY=(()=>{ const m=location.search.match(/[?&]date=(\d{4})-(\d{1,2})-(\d{1,2})/); return m?new Date(+m[1],+m[2]-1,+m[3]):new Date(); })();
  const FEST=(()=>{ const md=(TODAY.getMonth()+1)*100+TODAY.getDate(); return md===1225?'xmas':md===1227?'bday':md===101?'ny':''; })();
  const IS_BDAY=FEST==='bday', IS_XMAS=FEST==='xmas', IS_NY=FEST==='ny';
  const NY_YEAR=TODAY.getFullYear(); // 1.1 那天就是新一年的年份（2027）
  /* ---------- 愿望：localStorage 持久化（只存在这台设备里，之后随时能看） ---------- */
  const WISH_KEY='bz19_wishes_v1';
  let wishes=[];
  try{ const a=JSON.parse(localStorage.getItem(WISH_KEY)||'[]'); if(Array.isArray(a)) wishes=a.filter(w=>w&&typeof w.t==='string'&&typeof w.ts==='number').map(w=>({id:String(w.id||('w'+w.ts)),t:w.t,ts:w.ts,k:w.k==='ny'?'ny':'bday'})); }catch(e){}
  const saveWishes=()=>{ try{ localStorage.setItem(WISH_KEY,JSON.stringify(wishes)); }catch(e){} };
  const pad2=n=>String(n).padStart(2,'0');
  const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmtTs=ts=>{ const d=new Date(ts); return d.getFullYear()+'.'+pad2(d.getMonth()+1)+'.'+pad2(d.getDate())+' '+pad2(d.getHours())+':'+pad2(d.getMinutes()); };
  const finePointer=matchMedia('(hover: hover) and (pointer: fine)').matches;

  const box=root.querySelector('.wish__box');
  const cakeEl=$('#wishCake'), xmasEl=$('#wishXmas'), nyEl=$('#wishNY'), castEl=$('#wishCast'), treeEl=$('#wishTree');
  const form=$('#wishForm'), input=$('#wishInput'), field=$('#wishField'), goBtn=$('#wishGo');
  const doneText=$('#wishDoneText'), wishNoEl=$('#wishNo');
  const listEl=$('#wishList'), emptyTxt=$('#wishEmptyTxt');
  const tabCake=root.querySelector('[data-wish-tab="cake"]'), tabList=root.querySelector('[data-wish-tab="list"]');
  const againBtn=$('#wishAgain'), toListBtn=$('#wishToList'), addBtn=$('#wishAddBtn');
  const fabBtn=$('#wishFab'), fabTxt=$('#wishFabTxt'), fabCount=$('#wishFabCount');

  // 各节日的文案 & 标签
  const FEST_CFG={
    bday:{tab:'许愿',tip:'今天有生日蛋糕在等你',zero:'生日蛋糕在等你',open:'生日蛋糕',empty:'在蛋糕前许下第一个愿望吧'},
    xmas:{tab:'圣诞树',tip:'今天有圣诞树在等你',zero:'圣诞树在等你',open:'圣诞树',empty:'还没有许下愿望'},
    ny:{tab:'新年许愿',tip:'今天有 '+NY_YEAR+' 在等你',zero:NY_YEAR+' 在等你',open:'新年愿望',empty:'在 '+NY_YEAR+' 面前许下第一个愿望吧'}
  };
  const fc=FEST_CFG[FEST]||null;

  let view='cake', phase='idle', newestId='';
  let castTimers=[]; const later=(fn,ms)=>{ castTimers.push(setTimeout(fn,ms)); };
  const clearCast=()=>{ castTimers.forEach(clearTimeout); castTimers=[]; };

  /* ---------- 节日场景：文案 / 标签 ---------- */
  function applyFestival(){
    root.classList.toggle('is-bday',IS_BDAY);
    root.classList.toggle('is-xmas',IS_XMAS);
    root.classList.toggle('is-ny',IS_NY);
    tabCake.hidden=!FEST;
    if(fc){ $('#wishTabFest').textContent=fc.tab; root.dataset.fest=FEST; }
    if(IS_NY){
      $('#wishTag').textContent='JAN 01 · HAPPY NEW YEAR';
      $('#wishTitle').innerHTML='新年快乐 · <em>'+NY_YEAR+'</em> 来了';
      $('#wishSub').textContent='对着 '+NY_YEAR+' 许个新年愿望吧 · 想许多少个都可以';
      input.placeholder='写下你的新年愿望…'; input.setAttribute('aria-label','写下你的新年愿望');
      $('#wishNote').textContent='愿望会收进 '+NY_YEAR+' 的愿望清单 · 一直留在这台设备里';
      $('#wishDoneOk').textContent='✦ 已放进 '+NY_YEAR;
      $('#wishCastTxt').textContent='正在把愿望送进 '+NY_YEAR+'…';
      box.setAttribute('aria-label','新年许愿与愿望清单');
    }else if(IS_XMAS){
      box.setAttribute('aria-label','圣诞树');
      $('#wishDoneOk').textContent='✦ 已挂上许愿柳';
    }
    if(entryBtn && fc) entryBtn.dataset.tip=fc.tip+' · 点开愿望清单';
    if(fabBtn && fc) fabBtn.dataset.tip=fc.tip+' · 点一下打开';
  }

  function paint(){
    root.classList.toggle('view-list',view==='list');
    root.classList.toggle('is-casting',phase==='casting');
    root.classList.toggle('is-cast',phase==='cast');
    root.classList.toggle('is-tree',phase==='tree');
    root.classList.toggle('has-none',!wishes.length);
    tabCake.classList.toggle('is-on',view==='cake');
    tabList.classList.toggle('is-on',view==='list');
  }
  function refreshCounts(){
    const n=wishes.length;
    root.classList.toggle('has-none',!n);
    const tc=$('#wishTabCount'); if(tc) tc.textContent=n;
    const sub=$('#wishListSub'); if(sub) sub.textContent=n?('已经许下 '+n+' 个愿望 · 都挂在许愿柳上'):'还没有许下愿望';
    if(emptyTxt) emptyTxt.textContent=fc?fc.empty:'还没有许下愿望';
    if(fabCount){ fabCount.textContent=n; fabCount.hidden=!n; }
    if(fabTxt) fabTxt.textContent=fc?fc.open:'愿望清单';
    if(fabBtn) fabBtn.classList.toggle('is-fest',!!fc);
  }
  function renderList(instant){
    listEl.innerHTML='';
    const hasTree=view==='list'&&wishes.length>0;
    root.classList.toggle('has-tree',hasTree);
    if(!wishes.length){
      listEl.hidden=true;
      if(view==='list'){ treeEl.innerHTML=''; treeEl.setAttribute('aria-hidden','true'); }
      return;
    }
    listEl.hidden=false;
    const frag=document.createDocumentFragment();
    for(let i=wishes.length-1;i>=0;i--){
      const w=wishes[i];
      const d=document.createElement('div');
      d.className='wish-item'+(w.id===newestId?' is-new':'');
      d.dataset.id=w.id;
      d.style.setProperty('--i',Math.min(wishes.length-1-i,8));
      const kind=w.k==='ny'?'新年愿望':'生日愿望';
      d.innerHTML='<span class="wish-item__no">'+pad2(i+1)+'</span>'
        +'<span class="wish-item__main">'
          +'<span class="wish-item__text">'+esc(w.t)+'</span>'
          +'<span class="wish-item__meta">许愿于 '+fmtTs(w.ts)+' · '+kind+'</span>'
          +'<span class="wish-item__confirm"><span class="wish-item__ask">删掉这个愿望？</span><button class="wish-item__cbtn is-tappable" type="button" data-wish-cancel>取消</button><button class="wish-item__cbtn wish-item__cbtn--danger is-tappable" type="button" data-wish-ok>删掉</button></span>'
        +'</span>'
        +'<button class="wish-item__del is-tappable" type="button" data-wish-del aria-label="删除这个愿望" data-tip="删掉这个愿望"><span>×</span></button>';
      frag.appendChild(d);
    }
    listEl.appendChild(frag);
    // 清单里也让许愿柳常驻（有愿望时挂在清单上方）
    if(view==='list') buildTree(newestId, instant);
    listEl.scrollTop=0;
  }
  function deleteWish(id){
    const i=wishes.findIndex(w=>w.id===id); if(i<0) return;
    wishes.splice(i,1);
    if(newestId===id) newestId='';
    saveWishes(); refreshCounts(); renderList(true);
    if(typeof playSfx==='function') playSfx('unpop');
    if(typeof toast==='function') toast('已删掉这个愿望');
  }

  /* ---------- 星空背景 ---------- */
  (function stars(){
    const bx=$('#wishStars'); if(!bx) return;
    for(let i=0;i<52;i++){
      const isBig=i%6===0;
      const t=document.createElement('span');
      t.className='wish-star'+(isBig?' is-big':'');
      if(isBig){ t.textContent='✦'; const fs=(6+Math.random()*8).toFixed(0); t.style.fontSize=fs+'px'; }
      else{ const sz=(1+Math.random()*1.8).toFixed(1); t.style.width=sz+'px'; t.style.height=sz+'px'; }
      t.style.left=(Math.random()*100).toFixed(2)+'%';
      t.style.top=(Math.random()*74).toFixed(2)+'%';
      t.style.setProperty('--d',(Math.random()*4).toFixed(2)+'s');
      t.style.setProperty('--t',(2.2+Math.random()*2.8).toFixed(2)+'s');
      bx.appendChild(t);
    }
  })();

  /* ---------- 许愿柳：SVG 现场生成 ---------- */
  const NS='http://www.w3.org/2000/svg';
  const TRUNK=[
    ['M322,512 C318,470 304,440 312,404 C318,372 312,336 314,302',15,0],
    ['M320,510 C296,504 276,506 256,514',7,.06],
    ['M322,510 C346,504 366,506 386,514',7,.06]
  ];
  const LIMBS=[
    ['M312,330 C276,318 236,312 198,306 C158,300 120,290 90,272',8,.24],
    ['M316,332 C352,320 394,312 434,306 C474,300 512,288 548,270',8,.26],
    ['M308,312 C282,272 250,240 214,218 C182,198 148,186 112,182',7,.32],
    ['M316,314 C340,274 372,242 406,220 C440,200 480,188 520,184',7,.34],
    ['M312,304 C310,266 314,226 326,192 C334,168 350,150 372,140',6,.3],
    ['M304,316 C282,294 260,282 234,276',3.5,.38],
    ['M320,316 C344,294 374,282 404,278',3.5,.4]
  ];
  const STRANDS=[
    ['M90,272 C74,300 66,340 70,384 C72,412 78,436 84,456',.44],
    ['M120,290 C110,320 106,356 112,394 C115,418 119,434 124,450',.48],
    ['M158,300 C150,328 148,360 154,396 C157,418 160,432 164,446',.52],
    ['M198,306 C192,332 190,360 196,392 C199,410 202,424 205,436',.56],
    ['M236,312 C232,336 232,360 236,386 C238,402 240,414 242,426',.6],
    ['M112,182 C98,202 88,236 90,282 C92,312 96,332 100,350',.5],
    ['M148,186 C138,210 132,246 138,288 C142,314 146,332 150,348',.54],
    ['M182,198 C174,222 172,252 178,288 C182,312 186,328 190,342',.58],
    ['M214,218 C206,240 204,266 208,296 C211,316 214,330 217,342',.62],
    ['M548,270 C564,298 572,338 568,382 C566,410 560,434 554,456',.46],
    ['M512,288 C522,318 526,354 520,392 C517,416 513,432 508,450',.5],
    ['M474,300 C482,326 484,358 478,394 C475,416 472,430 468,446',.54],
    ['M434,306 C440,332 442,360 436,392 C433,410 430,424 427,436',.58],
    ['M394,312 C398,336 398,360 394,386 C392,402 390,414 388,426',.62],
    ['M520,184 C536,206 546,240 544,288 C542,318 538,336 534,352',.5],
    ['M480,188 C492,212 498,246 494,286 C490,312 486,328 482,344',.54],
    ['M444,200 C454,224 456,252 450,288 C446,312 442,326 438,340',.58],
    ['M406,220 C416,242 420,268 416,298 C413,316 410,328 407,340',.62],
    ['M372,140 C392,160 402,196 398,236 C394,268 386,290 378,308 C374,322 372,330 370,340',.42],
    ['M350,152 C362,172 368,206 362,242 C356,270 348,288 342,304',.46],
    ['M326,190 C312,208 304,238 306,272 C308,296 304,314 300,330',.44],
    ['M234,276 C224,296 220,318 222,340',.6],
    ['M404,278 C414,298 418,318 416,338',.6]
  ];
  // 14 个挂愿望签的位置：[柳条下标, 挂在柳条上的位置(0~1)]
  const ANCH=[[20,.82],[13,.82],[2,.78],[9,.8],[6,.84],[15,.84],[4,.82],[14,.86],[16,.8],[21,.86],[5,.92],[10,.86],[18,.9],[0,.8]];
  const MAXTAG=ANCH.length;
  const FLIES=[[70,236,2.2],[132,128,1.7],[214,92,2.1],[292,70,1.6],[372,84,2.3],[460,138,1.8],[558,190,2.1],[598,286,1.6],[40,322,2],[486,306,1.5],[256,246,1.6],[398,250,1.9]];

  function buildTree(newId, instant){
    treeEl.classList.toggle('is-instant',!!instant);
    const total=wishes.length;
    const shown=wishes.slice(-MAXTAG);
    const baseIdx=total-shown.length;
    const cols=['#e8fbf1','#c9f3df','#fff6de','#b0e8cf','#ffe8c4','#f4fff9'];
    let s='<svg viewBox="0 0 640 520" preserveAspectRatio="xMidYMax meet" aria-hidden="true">';
    s+='<defs>'
      +'<linearGradient id="wtTrunk" gradientUnits="userSpaceOnUse" x1="0" y1="512" x2="0" y2="110"><stop offset="0" stop-color="#ffe2b6"/><stop offset=".45" stop-color="#f6e7d2"/><stop offset="1" stop-color="#d6e6ff"/></linearGradient>'
      +'<radialGradient id="wtGround" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe2a8" stop-opacity=".42"/><stop offset=".55" stop-color="#ffcf8a" stop-opacity=".14"/><stop offset="1" stop-color="#ffcf8a" stop-opacity="0"/></radialGradient>'
      +'<radialGradient id="wtAura" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#9fc4ff" stop-opacity=".16"/><stop offset=".6" stop-color="#9fc4ff" stop-opacity=".05"/><stop offset="1" stop-color="#9fc4ff" stop-opacity="0"/></radialGradient>'
      +'<filter id="wtGlow" x="-15%" y="-15%" width="130%" height="130%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
      +'</defs>';
    s+='<ellipse cx="320" cy="268" rx="288" ry="222" fill="url(#wtAura)"/><ellipse cx="320" cy="509" rx="230" ry="22" fill="url(#wtGround)"/>';
    s+='<g filter="url(#wtGlow)" fill="none" stroke-linecap="round" stroke-linejoin="round">';
    TRUNK.forEach(p=>{ s+='<path class="wt-draw" pathLength="1" d="'+p[0]+'" stroke="url(#wtTrunk)" stroke-width="'+p[1]+'" style="--dd:'+p[2]+'s"/>'; });
    LIMBS.forEach(p=>{ s+='<path class="wt-draw" pathLength="1" d="'+p[0]+'" stroke="url(#wtTrunk)" stroke-width="'+p[1]+'" stroke-opacity=".95" style="--dd:'+p[2]+'s"/>'; });
    STRANDS.forEach(p=>{ s+='<path class="wt-draw wt-strand" pathLength="1" d="'+p[0]+'" stroke="#cfe9d9" stroke-opacity=".82" stroke-width="1.9" style="--dd:'+p[1]+'s"/>'; });
    s+='</g>';
    s+='<g class="wt-leaves"></g><g class="wt-tags"></g>';
    FLIES.forEach((f,i)=>{ s+='<circle class="wt-fly" cx="'+f[0]+'" cy="'+f[1]+'" r="'+f[2]+'" fill="#fff3cf" style="--fd:'+(i*0.37).toFixed(2)+'s"/>'; });
    if(total>shown.length){
      s+='<text x="320" y="30" text-anchor="middle" font-family="Inter Tight, sans-serif" font-size="15" letter-spacing="1.6" fill="rgba(255,255,255,.62)">还有 '+(total-shown.length)+' 个愿望也挂在这棵柳树上 ✦</text>';
    }
    s+='</svg>';
    treeEl.innerHTML=s;
    treeEl.setAttribute('aria-hidden','false');
    const svg=treeEl.firstElementChild;
    const strands=[...svg.querySelectorAll('.wt-strand')];
    const leavesG=svg.querySelector('.wt-leaves');
    // 柳叶：沿每条柳条按长度铺过去
    strands.forEach((p,si)=>{
      const L=p.getTotalLength(); if(!L) return;
      let d=8, k=0;
      while(d<L-4){
        const pt=p.getPointAtLength(d), pt2=p.getPointAtLength(Math.min(L,d+3));
        const ang=Math.atan2(pt2.y-pt.y,pt2.x-pt.x)*180/Math.PI;
        const side=(k%2)?1:-1;
        const rot=ang-90+side*(17+Math.random()*12);
        const e=document.createElementNS(NS,'ellipse');
        e.setAttribute('class','wt-leaf');
        e.setAttribute('cx',(pt.x+side*3.4).toFixed(1)); e.setAttribute('cy',pt.y.toFixed(1));
        e.setAttribute('rx',(3.5+Math.random()*1.5).toFixed(2)); e.setAttribute('ry',(9.5+Math.random()*4).toFixed(2));
        e.setAttribute('fill',cols[(k+si)%cols.length]);
        e.setAttribute('transform','rotate('+rot.toFixed(0)+' '+pt.x.toFixed(1)+' '+pt.y.toFixed(1)+')');
        e.style.setProperty('--ld',(.72+d*.0022+si*.012).toFixed(2)+'s');
        leavesG.appendChild(e);
        d+=10.2+Math.random()*2.8; k++;
      }
    });
    // 愿望签
    const tagsG=svg.querySelector('.wt-tags');
    shown.forEach((w,k)=>{
      const a=ANCH[k%ANCH.length], p=strands[a[0]]; if(!p) return;
      const pt=p.getPointAtLength(p.getTotalLength()*a[1]);
      const isNew=w.id===newId, idx=baseIdx+k;
      const dur=(3.8+Math.random()*2.2).toFixed(2), beg=(-Math.random()*5).toFixed(2);
      const tilt=((pt.x-320)/320*-6).toFixed(1);
      const tip=('愿望 '+pad2(idx+1)+' · '+w.t).slice(0,56);
      let h='<g class="wt-tag-g'+(isNew?' is-new':'')+'" data-i="'+idx+'" transform="translate('+pt.x.toFixed(1)+','+pt.y.toFixed(1)+') rotate('+tilt+')" data-tip="'+esc(tip)+'">';
      if(isNew) h+='<circle class="wt-ring" cx="0" cy="46" r="14" fill="none" stroke="#ffd0a8" stroke-width="1.6"><animate attributeName="r" values="14;58;58" dur="1.7s" begin=".2s" repeatCount="2" fill="freeze"/><animate attributeName="opacity" values=".95;0;0" dur="1.7s" begin=".2s" repeatCount="2" fill="freeze"/></circle>';
      h+='<g><animateTransform attributeName="transform" type="rotate" values="-4;4;-4" keyTimes="0;0.5;1" dur="'+dur+'s" begin="'+beg+'s" repeatCount="indefinite"/>'
        +'<line x1="0" y1="0" x2="0" y2="16" stroke="rgba(255,255,255,.55)" stroke-width="1.3"/>'
        +'<rect x="-19" y="16" width="38" height="62" rx="6" fill="'+(isNew?'#fff0f3':'#ffffff')+'" fill-opacity="'+(isNew?'1':'.93')+'" stroke="'+(isNew?'#ff9ab0':'none')+'" stroke-width="1.7"/>'
        +'<text x="0" y="41" text-anchor="middle" font-family="Inter Tight, sans-serif" font-size="15" font-weight="600" fill="'+(isNew?'#c4486a':'#5d7aa8')+'">'+pad2(idx+1)+'</text>'
        +'<text x="0" y="62" text-anchor="middle" font-size="12" fill="#e2566d">♥</text>'
        +'</g></g>';
      tagsG.insertAdjacentHTML('beforeend',h);
    });
  }

  /* ---------- 圣诞树：SVG 现场生成 ---------- */
  function buildXmas(){
    if(!xmasEl||xmasEl.dataset.built) return;
    xmasEl.dataset.built='1';
    const tiers=[[64,138,44],[106,182,66],[148,222,86],[190,252,104]];
    const tierPath=(ty,b,hw)=>'M180,'+ty+' C'+(180-hw*.32).toFixed(1)+','+(ty+(b-ty)*.3).toFixed(1)+' '+(180-hw*.72).toFixed(1)+','+(ty+(b-ty)*.6).toFixed(1)+' '+(180-hw)+','+b
      +' Q'+(180-hw*.52).toFixed(1)+','+(b+15)+' 180,'+(b+19)+' Q'+(180+hw*.52).toFixed(1)+','+(b+15)+' '+(180+hw)+','+b
      +' C'+(180+hw*.72).toFixed(1)+','+(ty+(b-ty)*.6).toFixed(1)+' '+(180+hw*.32).toFixed(1)+','+(ty+(b-ty)*.3).toFixed(1)+' 180,'+ty+' Z';
    let s='<svg viewBox="0 0 360 300" role="img" aria-label="圣诞树">';
    s+='<defs>'
      +'<linearGradient id="xcGreen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#63cfa9"/><stop offset=".48" stop-color="#2f9c86"/><stop offset="1" stop-color="#186268"/></linearGradient>'
      +'<linearGradient id="xcGreenL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8fe3c4"/><stop offset=".5" stop-color="#3aab90"/><stop offset="1" stop-color="#1d7072"/></linearGradient>'
      +'<linearGradient id="xcTrunk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a07a55"/><stop offset="1" stop-color="#5c4330"/></linearGradient>'
      +'<radialGradient id="xcAura" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#7fe0c0" stop-opacity=".26"/><stop offset=".55" stop-color="#6fb7ff" stop-opacity=".08"/><stop offset="1" stop-color="#6fb7ff" stop-opacity="0"/></radialGradient>'
      +'<radialGradient id="xcStar" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fffbe8"/><stop offset=".45" stop-color="#ffe08a"/><stop offset="1" stop-color="#ffab4d"/></radialGradient>'
      +'<radialGradient id="xcSnow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#f4f9ff" stop-opacity=".95"/><stop offset="1" stop-color="#9db8e6" stop-opacity=".12"/></radialGradient>'
      +'<filter id="xcGlow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
      +'<filter id="xcSoft" x="-30%" y="-140%" width="160%" height="380%"><feGaussianBlur stdDeviation="6"/></filter>'
      +'</defs>';
    s+='<ellipse cx="180" cy="164" rx="156" ry="140" fill="url(#xcAura)"/>';
    // 远处的星
    [[44,74,10,'#fff6dd',.2],[318,90,12,'#ffe3b0',.9],[62,142,7,'#bcd6ff',1.4],[302,168,8,'#ffffff',.5],[34,208,6,'#ffe3b0',2.0],[330,222,7,'#bcd6ff',1.1],[110,42,7,'#ffffff',1.7],[254,38,9,'#ffe3b0',.4]].forEach(p=>{
      s+='<text class="wc-star" x="'+p[0]+'" y="'+p[1]+'" font-size="'+p[2]+'" fill="'+p[3]+'" style="--sd:'+p[4]+'s">✦</text>';
    });
    // 雪地 + 树影 + 树干
    s+='<ellipse cx="180" cy="272" rx="122" ry="11" fill="#030814" opacity=".55" filter="url(#xcSoft)"/>';
    s+='<ellipse cx="180" cy="268" rx="134" ry="13" fill="url(#xcSnow)"/>';
    s+='<rect x="170" y="244" width="20" height="26" rx="4" fill="url(#xcTrunk)"/>';
    // 树冠（从下往上叠）
    for(let ti=tiers.length-1;ti>=0;ti--){
      const t=tiers[ti];
      s+='<path d="'+tierPath(t[0],t[1],t[2])+'" fill="url(#'+(ti%2?'xcGreen':'xcGreenL')+')" stroke="rgba(170,240,212,.22)" stroke-width="1"/>';
    }
    // 彩灯：沿每层树冠横排
    const bc=['#ffe3a0','#ff9fb4','#9fd0ff','#fff6dd','#ffc27a'];
    let k=0;
    tiers.forEach((t,ti)=>{
      const ty=t[0],b=t[1],hw=t[2];
      [.34,.6,.84].forEach(f=>{
        const y=ty+(b-ty)*f, w=hw*f*.84, n=Math.max(2,Math.round(w/12));
        for(let j=-n;j<=n;j++){
          const x=180+(j*w/n);
          s+='<circle class="xc-bulb" cx="'+x.toFixed(1)+'" cy="'+(y+(j%2?2.4:-1.6)).toFixed(1)+'" r="'+(2+((k%3)*.35)).toFixed(2)+'" fill="'+bc[k%bc.length]+'" style="--bd:'+((k*0.23+ti*.37)%3).toFixed(2)+'s"/>';
          k++;
        }
      });
    });
    // 挂饰
    [[156,120,4.2,'#ff9fb4'],[204,128,4.6,'#ffe3a0'],[138,168,4.4,'#9fd0ff'],[188,164,3.8,'#fff6dd'],[226,176,4.6,'#ff9fb4'],[180,182,3.6,'#fff6dd'],[118,214,4.8,'#ffe3a0'],[164,206,4.2,'#9fd0ff'],[208,214,5,'#ff9fb4'],[250,222,4.2,'#fff6dd'],[142,244,4.4,'#ffe3a0'],[196,240,4.4,'#9fd0ff'],[232,248,3.8,'#ffc27a'],[108,242,4,'#ff9fb4']].forEach((o,i)=>{
      s+='<g class="xc-orn" style="--od:'+((i*.31)%2.6).toFixed(2)+'s"><circle cx="'+o[0]+'" cy="'+o[1]+'" r="'+o[2]+'" fill="'+o[3]+'"/><circle cx="'+(o[0]-o[2]*.32).toFixed(1)+'" cy="'+(o[1]-o[2]*.34).toFixed(1)+'" r="'+(o[2]*.3).toFixed(1)+'" fill="#fff" opacity=".85"/></g>';
    });
    // 树顶星
    s+='<circle cx="180" cy="50" r="34" fill="url(#xcStar)" opacity=".22"/>';
    s+='<g class="xc-topstar" filter="url(#xcGlow)">'
      +'<path d="M180,21 C183,39 189,45 208,50 C189,55 183,61 180,79 C177,61 171,55 152,50 C171,45 177,39 180,21 Z" fill="url(#xcStar)"/>'
      +'<path d="M180,12 L180,24 M180,76 L180,88 M146,50 L158,50 M202,50 L214,50" stroke="rgba(255,242,206,.6)" stroke-width="1.2" stroke-linecap="round" fill="none"/>'
      +'</g>';
    // 树下的小礼物
    s+='<g><rect x="94" y="245" width="28" height="23" rx="3" fill="#f298a8"/><rect x="94" y="245" width="28" height="6" rx="3" fill="#ffc2cf"/><rect x="106" y="245" width="4" height="23" fill="#fff6dd"/><path d="M108,245 C102,239 100,235 106,235 C110,235 109,241 108,245 Z M108,245 C114,239 116,235 110,235 C106,235 107,241 108,245 Z" fill="#fff6dd"/></g>';
    s+='<g><rect x="238" y="249" width="24" height="19" rx="3" fill="#9fd0ff"/><rect x="238" y="249" width="24" height="5" rx="2.5" fill="#d6ecff"/><rect x="248.5" y="249" width="3.5" height="19" fill="#fff6dd"/></g>';
    // 飘雪
    for(let i=0;i<18;i++){
      const x=+(8+Math.random()*344).toFixed(0), r=(.8+Math.random()*1.7).toFixed(1), dur=(4.6+Math.random()*4.6).toFixed(1), beg=(-Math.random()*9).toFixed(1), dx=+(Math.random()*26-13).toFixed(0);
      s+='<circle cx="'+x+'" cy="-10" r="'+r+'" fill="#eaf2ff"><animate attributeName="cy" values="-10;312" dur="'+dur+'s" begin="'+beg+'s" repeatCount="indefinite"/><animate attributeName="cx" values="'+x+';'+(x+dx)+';'+(x-dx*.5).toFixed(0)+'" dur="'+(dur*.92).toFixed(1)+'s" begin="'+beg+'s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;.82;.7;0" keyTimes="0;.12;.86;1" dur="'+dur+'s" begin="'+beg+'s" repeatCount="indefinite"/></circle>';
    }
    s+='</svg>';
    xmasEl.innerHTML=s;
    xmasEl.setAttribute('aria-hidden','false');
  }

  /* ---------- 元旦：2027 标识（SVG 现场生成） ---------- */
  function buildNY(){
    if(!nyEl||nyEl.dataset.built) return;
    nyEl.dataset.built='1';
    const Y=String(NY_YEAR);
    let s='<svg viewBox="0 0 360 300" role="img" aria-label="'+Y+' 新年">';
    s+='<defs>'
      +'<linearGradient id="nyChrome" gradientUnits="userSpaceOnUse" x1="0" y1="104" x2="0" y2="206">'
        +'<stop offset="0" stop-color="#ffffff"/><stop offset=".24" stop-color="#ffe8c0"/><stop offset=".46" stop-color="#ffc48a"/><stop offset=".52" stop-color="#fff7e8"/><stop offset=".72" stop-color="#d9e8ff"/><stop offset="1" stop-color="#8fb0e0"/>'
      +'</linearGradient>'
      +'<radialGradient id="nyGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd9a0" stop-opacity=".46"/><stop offset=".45" stop-color="#ffbe82" stop-opacity=".16"/><stop offset="1" stop-color="#ffbe82" stop-opacity="0"/></radialGradient>'
      +'<radialGradient id="nyHalo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6e0" stop-opacity=".5"/><stop offset=".5" stop-color="#ffd9a0" stop-opacity=".18"/><stop offset="1" stop-color="#ffc98a" stop-opacity="0"/></radialGradient>'
      +'</defs>';
    s+='<circle class="ny-glow" cx="180" cy="168" r="140" fill="url(#nyGlow)"/>';
    s+='<circle class="ny-halo" cx="180" cy="166" r="88" fill="url(#nyHalo)"/>';
    // 轨道
    s+='<ellipse cx="180" cy="168" rx="138" ry="44" fill="none" stroke="rgba(255,224,170,.42)" stroke-width="1" stroke-dasharray="2 7"/>';
    s+='<ellipse cx="180" cy="168" rx="154" ry="62" fill="none" stroke="rgba(160,196,255,.3)" stroke-width="1" stroke-dasharray="1 9"/>';
    s+='<circle cx="180" cy="168" r="100" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="1"/>';
    // 沿轨道飞的小星
    const orb='M42,168 A138,44 0 1,1 318,168 A138,44 0 1,1 42,168';
    const orb2='M26,168 A154,62 0 1,0 334,168 A154,62 0 1,0 26,168';
    s+='<circle r="3.4" fill="#fff2d2"><animateMotion path="'+orb+'" dur="10s" repeatCount="indefinite"/></circle>';
    s+='<circle r="2.6" fill="#bcd6ff"><animateMotion path="'+orb2+'" dur="15s" repeatCount="indefinite"/></circle>';
    // 星屑
    [[46,80,10,'#fff6dd',.2],[312,96,12,'#ffe3b0',.9],[64,146,7,'#bcd6ff',1.4],[304,178,8,'#ffffff',.5],[36,214,6,'#ffe3b0',2.0],[328,226,7,'#bcd6ff',1.1],[116,52,8,'#ffffff',1.7],[250,46,9,'#ffe3b0',1.2]].forEach(p=>{
      s+='<text class="wc-star" x="'+p[0]+'" y="'+p[1]+'" font-size="'+p[2]+'" fill="'+p[3]+'" style="--sd:'+p[4]+'s">✦</text>';
    });
    // 大号年份
    s+='<text class="ny-num" x="180" y="206" text-anchor="middle" font-size="124" font-weight="600" letter-spacing="-6" fill="url(#nyChrome)" stroke="rgba(255,255,255,.34)" stroke-width="1">'+esc(Y)+'</text>';
    s+='<text x="180" y="240" text-anchor="middle" font-family="Inter Tight, sans-serif" font-size="9.5" font-weight="600" letter-spacing="6" fill="rgba(255,255,255,.5)">HAPPY NEW YEAR</text>';
    s+='</svg>';
    nyEl.innerHTML=s;
    nyEl.setAttribute('aria-hidden','false');
  }

  /* ---------- 魔法开始：星屑被吸进烛光里 ---------- */
  function swirlSparks(){
    const r=castEl.getBoundingClientRect(); if(!r.width) return;
    const cx=r.left+r.width/2, cy=r.top+r.height*.47;
    const layer=fxLayer();
    const chars=['✦','✧','·','♥','★','✶','⋅','✦'];
    const pal=['#ffe6b0','#ffffff','#ffd0a8','#bcd6ff','#f3a6b4'];
    for(let i=0;i<36;i++){
      const b=document.createElement('span'); b.className='fx-bit';
      b.textContent=chars[i%chars.length];
      b.style.left='0px'; b.style.top='0px';
      b.style.fontSize=(9+Math.random()*14).toFixed(0)+'px';
      b.style.color=pal[i%pal.length];
      layer.appendChild(b);
      const a0=Math.random()*Math.PI*2, r0=120+Math.random()*120, turns=1.05+Math.random()*1.0, dir=(i%2)?1:-1;
      const dur=880+Math.random()*560, dl=Math.random()*420;
      const frames=[];
      for(let k=0;k<=6;k++){
        const t=k/6, rad=r0*(1-t), ang=a0+dir*turns*t*Math.PI*2;
        const x=cx+Math.cos(ang)*rad, y=cy+Math.sin(ang)*rad*.82;
        frames.push({transform:'translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) translate(-50%,-50%) scale('+(.5+t*.95).toFixed(2)+') rotate('+(t*320*dir).toFixed(0)+'deg)',opacity:k===0?0:(k>=5?.15:1)});
      }
      const anim=b.animate(frames,{duration:dur,delay:dl,easing:'cubic-bezier(.42,0,.5,1)',fill:'forwards'});
      anim.onfinish=()=>b.remove();
    }
  }

  /* ---------- 许愿 ---------- */
  function submitWish(){
    if(phase!=='idle') return;
    const text=input.value.replace(/\s+/g,' ').trim();
    if(!text){
      field.classList.remove('is-err'); void field.offsetWidth; field.classList.add('is-err');
      if(typeof playSfx==='function') playSfx('unpop');
      if(typeof toast==='function') toast('先写下一个愿望吧');
      try{ input.focus(); }catch(e){}
      return;
    }
    input.value='';
    const w={id:'w'+Date.now().toString(36)+Math.random().toString(36).slice(2,6), t:text, ts:Date.now(), k:FEST==='ny'?'ny':'bday'};
    wishes.push(w); newestId=w.id;
    saveWishes(); refreshCounts();
    if(document.activeElement&&document.activeElement.blur) document.activeElement.blur();
    startCast(w);
  }
  function startCast(w){
    clearCast();
    view='cake'; phase='casting'; paint();
    if(typeof playSfx==='function'){ playSfx('whoosh'); setTimeout(()=>playSfx('sparkle'),150); }
    later(()=>{ if(typeof playSfx==='function') playSfx('blip'); },420);
    later(()=>swirlSparks(),40);
    later(()=>{ if(typeof playSfx==='function'){ playSfx('sparkle'); playSfx('chime'); } },1080);
    later(()=>{
      if(IS_NY){
        // 元旦：愿望飞进 2027 里
        phase='cast'; paint();
        if(typeof playSfx==='function') playSfx('whoosh');
        const r=nyEl.getBoundingClientRect();
        if(r.width&&typeof fxBurst==='function') fxBurst(r.left+r.width/2, r.top+r.height*.5, 26, ['✦','✧','★','✶','♥','✦'], 235);
      }else{
        buildTree(w.id);
        phase='cast'; paint();
        if(typeof playSfx==='function') playSfx('whoosh');
        const r=castEl.getBoundingClientRect();
        if(r.width&&typeof fxBurst==='function') fxBurst(r.left+r.width/2, r.top+r.height*.46, 22, ['✦','✧','♥','★','✶','✦'], 210);
      }
    },1520);
    later(()=>{
      phase='tree'; paint();
      wishNoEl.textContent=pad2(wishes.length);
      doneText.innerHTML='“'+esc(w.t)+'”';
      renderList();
      if(typeof playSfx==='function'){ playSfx('chime'); setTimeout(()=>playSfx('sparkle'),150); }
      const r=(IS_NY?nyEl:treeEl).getBoundingClientRect();
      if(r.width&&typeof fxBurst==='function') fxBurst(r.left+r.width/2, r.top+r.height*(IS_NY?.5:.4), 28, ['✦','★','✧','♥','♡','✦'], 240);
    },1980);
  }

  /* ---------- 打开 / 关闭 / 切视图 ---------- */
  function resetMagic(){
    clearCast(); phase='idle'; newestId='';
    treeEl.innerHTML=''; treeEl.setAttribute('aria-hidden','true');
    doneText.textContent=''; wishNoEl.textContent='01';
  }
  function open(mode){
    resetMagic();
    if(!FEST) view='list';
    else if(mode==='list') view='list';
    else view='cake';
    paint(); refreshCounts(); renderList();
    root.classList.add('show'); root.setAttribute('aria-hidden','false');
    if(typeof playSfx==='function') playSfx(view==='cake'?'chime':'swish');
    if(view==='cake'){
      const el=IS_XMAS?xmasEl:(IS_NY?nyEl:cakeEl);
      const cx=el.getBoundingClientRect();
      const fy=IS_XMAS?.18:(IS_NY?.5:.32);
      setTimeout(()=>{
        if(!root.classList.contains('show')) return;
        if(typeof playSfx==='function') playSfx('sparkle');
        if(cx.width&&typeof fxBurst==='function') fxBurst(cx.left+cx.width/2, cx.top+cx.height*fy, 20, ['✦','★','♥','✧','♡','✦'], 200);
      },520);
      if((IS_BDAY||IS_NY)&&finePointer) setTimeout(()=>{ try{ input.focus({preventScroll:true}); }catch(e){} },680);
    }
  }
  function close(){
    if(!root.classList.contains('show')) return;
    resetMagic();
    root.classList.remove('show'); root.setAttribute('aria-hidden','true');
    refreshCounts();
    if(typeof playSfx==='function') playSfx('swish');
  }
  function again(){
    if(!IS_BDAY && !IS_NY){ view='list'; paint(); return; }
    resetMagic(); view='cake'; paint();
    if(typeof playSfx==='function') playSfx('pop');
    if(finePointer) setTimeout(()=>{ try{ input.focus({preventScroll:true}); }catch(e){} },460);
  }
  function toList(){
    // 保留 newestId：刚许下的那个愿望在清单里带 NEW
    clearCast(); phase='idle';
    treeEl.innerHTML=''; treeEl.setAttribute('aria-hidden','true');
    doneText.textContent=''; wishNoEl.textContent='01';
    view='list'; paint(); refreshCounts(); renderList();
    if(typeof playSfx==='function') playSfx('swish');
  }

  /* ---------- 事件 ---------- */
  form.addEventListener('submit',e=>{ e.preventDefault(); submitWish(); });
  input.addEventListener('input',()=>{ if(field.classList.contains('is-err')) field.classList.remove('is-err'); });
  root.querySelectorAll('[data-wish-close]').forEach(el=>el.addEventListener('click',close));
  tabCake.addEventListener('click',()=>{
    if(!FEST) return;
    if(view!=='cake'){ view='cake'; resetMagic(); paint(); if(typeof playSfx==='function') playSfx('tick'); if((IS_BDAY||IS_NY)&&finePointer) setTimeout(()=>{ try{ input.focus({preventScroll:true}); }catch(e){} },420); }
  });
  tabList.addEventListener('click',()=>{
    if(view!=='list'){ toList(); }
  });
  againBtn.addEventListener('click',again);
  toListBtn.addEventListener('click',toList);
  addBtn.addEventListener('click',again);
  if(fabBtn) fabBtn.addEventListener('click',()=>{ if(typeof playSfx==='function') playSfx('tick'); open(FEST?'cake':'list'); });

  // 愿望清单：点 × → 问一句 → 「删掉」才真的删
  listEl.addEventListener('click',e=>{
    const t=e.target;
    const del=t.closest('[data-wish-del]');
    if(del){
      const item=del.closest('.wish-item'); if(!item) return;
      listEl.querySelectorAll('.wish-item.is-confirm').forEach(x=>{ if(x!==item) x.classList.remove('is-confirm'); });
      item.classList.add('is-confirm');
      if(typeof playSfx==='function') playSfx('tick');
      return;
    }
    const cancel=t.closest('[data-wish-cancel]');
    if(cancel){
      const item=cancel.closest('.wish-item'); if(item) item.classList.remove('is-confirm');
      if(typeof playSfx==='function') playSfx('swish');
      return;
    }
    const ok=t.closest('[data-wish-ok]');
    if(ok){
      const item=ok.closest('.wish-item'); if(item) deleteWish(item.dataset.id);
    }
  });

  // 点柳树上的愿望签 → 报出那个愿望
  treeEl.addEventListener('click',e=>{
    const g=e.target&&e.target.closest?e.target.closest('.wt-tag-g'):null; if(!g) return;
    const i=parseInt(g.dataset.i||'-1',10), w=wishes[i]; if(!w) return;
    if(typeof toast==='function') toast('愿望 '+pad2(i+1)+' · '+w.t);
    if(typeof playSfx==='function') playSfx('tick');
  });

  // 键盘：Esc 关闭；施法过程中先不打断
  window.addEventListener('keydown',e=>{
    if(!root.classList.contains('show')) return;
    if(e.key==='Escape'){
      e.preventDefault(); e.stopPropagation();
      if(phase==='casting'||phase==='cast') return;
      close();
      return;
    }
    if(e.key===' '||e.key==='Enter'){
      // 焦点不在输入框/按钮上时，空格 = 许愿
      const ae=document.activeElement;
      const inCtrl=ae&&(ae.tagName==='INPUT'||ae.tagName==='BUTTON'||ae.tagName==='TEXTAREA');
      if(!inCtrl && view==='cake' && phase==='idle' && (IS_BDAY||IS_NY)){ e.preventDefault(); e.stopPropagation(); submitWish(); }
    }
  },true);

  // 节日当天（12.25 / 12.27 / 1.1）：点进页面之后，对应的惊喜弹出来
  if(entryBtn){
    entryBtn.addEventListener('click',()=>{
      if(!FEST) return;
      setTimeout(()=>{ if(!root.classList.contains('show')) open('cake'); },980);
    });
  }

  // 先把节日场景与文案准备好
  buildXmas(); if(IS_NY) buildNY();
  applyFestival();
  paint(); refreshCounts();
  window.__wishOpen=open; window.__wishClose=close; window.__wishIsBday=IS_BDAY;
  window.__wishFest=FEST; window.__wishDel=deleteWish;
  window.__wishSubmit=()=>submitWish();
  window.__wishList=()=>wishes.map(w=>({id:w.id,t:w.t,ts:w.ts,k:w.k}));
})();

/* ================= 回忆墙：41 张照片，ins 风 photo dump ================= */
(function(){
  const grid=$('#memGrid'), hl=$('#memHl'); if(!grid||typeof MEMORIES==='undefined') return;
  const P=MEMORIES.posts, SEC=MEMORIES.sections;
  const padN=x=>String(x).padStart(2,'0');
  const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const src=(n,size)=>'assets/memories/m'+padN(n)+'_'+size+'.webp';
  const carIco='<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><rect x="1.2" y="3.4" width="7.4" height="7.4" rx="1.4"/><path d="M3.6 3.2V2.4A1.2 1.2 0 0 1 4.8 1.2h5A1.2 1.2 0 0 1 11 2.4v5a1.2 1.2 0 0 1-1.2 1.2h-.7"/></svg>';
  function media(p){
    const a=p.photos, n=a.length, alt=esc(p.title);
    const img=(x,k)=>'<img src="'+src(x,'s')+'" alt="'+alt+' 第'+(k+1)+'张" loading="lazy" draggable="false">';
    if(n===1) return img(a[0],0);
    let cls='mem-tile__duo';
    if(n===3) cls='mem-tile__tri'; else if(n>=4) cls='mem-tile__quad';
    return '<span class="'+cls+'">'+a.map(img).join('')+'</span>';
  }
  let g='', hi=0, hlHTML='';
  SEC.forEach((s,si)=>{
    const first=P.findIndex(p=>p.tag===s.tag);
    if(first>=0){
      hlHTML+='<button class="mem-hl__item" type="button" data-sec="memSec'+si+'"><span class="mem-hl__cover"><img src="'+src(P[first].photos[0],'s')+'" alt="" draggable="false"></span><b>'+esc(s.title)+'</b><small>'+esc(s.sub)+'</small></button>';
    }
    const list=P.map((p,i)=>({p,i})).filter(o=>o.p.tag===s.tag);
    g+='<div class="mem-sec" id="memSec'+si+'"><b>'+s.no+'</b><span>'+esc(s.title)+'</span><em>'+esc(s.sub)+'</em><i>'+list.length+' 条回忆</i></div>';
    list.forEach(o=>{
      const n=o.p.photos.length;
      g+='<button class="mem-tile" type="button" data-post="'+o.i+'" style="--i:'+Math.min(hi,16)+'" aria-label="'+esc(o.p.title)+'，'+n+' 张照片，点开查看">'+media(o.p)+(n>1?'<span class="mem-tile__badge">'+carIco+n+'</span>':'')+'<span class="mem-tile__hover">♥ 查看回忆</span></button>';
      hi++;
    });
  });
  grid.innerHTML=g;
  if(hl) hl.innerHTML=hlHTML;
  window.__memTiles=()=>[...grid.querySelectorAll('.mem-tile')].map(t=>({i:parseInt(t.dataset.post,10),imgs:t.querySelectorAll('img').length,label:t.getAttribute('aria-label')}));
})();

/* ---------- 回忆墙：单条回忆帖子查看器 ---------- */
(function(){
  const root=$('#memPost'), track=$('#mpTrack'), grid=$('#memGrid'), hl=$('#memHl');
  if(!root||!track||!grid||typeof MEMORIES==='undefined') return;
  const P=MEMORIES.posts;
  const padN=x=>String(x).padStart(2,'0');
  const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const src=(n,size)=>'assets/memories/m'+padN(n)+'_'+size+'.webp';
  const prevB=$('#mpPrev'), nextB=$('#mpNext'), cntEl=$('#mpCount'), pairEl=$('#mpPair'), capEl=$('#mpCap'), metaEl=$('#mpMeta'), placeEl=$('#mpPlace'), idxEl=$('#mpIdx'), likeBtn=$('#mpLike'), likesEl=$('#mpLikes'), dotsEl=$('#mpDots'), mediaBox=root.querySelector('.mpost__media');
  let cur=-1, slideN=0, slideTotal=1, likeSet=new Set();
  try{ const a=JSON.parse(localStorage.getItem('bz19_mem_likes_v1')||'[]'); if(Array.isArray(a)) likeSet=new Set(a.filter(x=>typeof x==='number'&&x>=0&&x<P.length)); }catch(e){}
  const saveLikes=()=>{ try{ localStorage.setItem('bz19_mem_likes_v1',JSON.stringify([...likeSet])); }catch(e){} };
  const sfx=n=>{ if(typeof playSfx==='function') playSfx(n); };

  function syncView(){
    cntEl.textContent=(slideN+1)+' / '+slideTotal;
    prevB.hidden=slideN<=0; nextB.hidden=slideN>=slideTotal-1;
    [...dotsEl.children].forEach((d,i)=>d.classList.toggle('is-on',i===slideN));
  }
  function goSlide(k,instant){
    if(!slideTotal) return;
    k=Math.max(0,Math.min(slideTotal-1,k));
    const w=track.clientWidth;
    if(instant) track.scrollLeft=k*w; else track.scrollTo({left:k*w,behavior:'smooth'});
    slideN=k; syncView();
  }
  let sTim=0;
  track.addEventListener('scroll',()=>{
    clearTimeout(sTim); sTim=setTimeout(()=>{
      const w=track.clientWidth||1, k=Math.round(track.scrollLeft/w);
      if(k!==slideN && k>=0 && k<slideTotal){ slideN=k; syncView(); }
    },70);
  },{passive:true});

  function openPost(i){
    const p=P[i]; if(!p) return;
    cur=i; slideN=0; slideTotal=p.photos.length;
    track.innerHTML=p.photos.map((n,k)=>'<figure class="mpost__slide"><img src="'+src(n,'l')+'" alt="'+esc(p.title)+' 第'+(k+1)+'张" draggable="false"></figure>').join('');
    mediaBox.dataset.n=String(slideTotal);
    capEl.textContent=p.cap;
    placeEl.textContent=p.tag+(slideTotal>1?' · 配对 '+slideTotal+' 张':'');
    metaEl.textContent=p.date+' · '+p.title+' · 第 '+padN(i+1)+' / '+padN(P.length)+' 条回忆';
    pairEl.hidden=slideTotal<2;
    dotsEl.innerHTML=slideTotal>1?p.photos.map((_,k)=>'<i'+(k===0?' class="is-on"':'')+'></i>').join(''):'';
    idxEl.textContent=padN(i+1)+' / '+padN(P.length);
    const on=likeSet.has(i);
    likeBtn.classList.toggle('is-on',on);
    likeBtn.setAttribute('aria-pressed',String(on));
    likeBtn.firstElementChild.textContent=on?'♥':'♡';
    likesEl.textContent=on?'已喜欢 · 被你收藏':(slideTotal>1?'配对放在同一条回忆里':'点个喜欢');
    root.classList.add('show'); root.setAttribute('aria-hidden','false');
    track.scrollLeft=0; syncView();
    requestAnimationFrame(()=>goSlide(0,true));
    sfx('camera');
  }
  function closePost(){
    if(!root.classList.contains('show')) return;
    root.classList.remove('show'); root.setAttribute('aria-hidden','true');
    sfx('swish');
  }
  function step(d){
    if(cur<0) return;
    const k=slideN+d;
    if(k<0||k>=slideTotal){ sfx('unpop'); return; }
    goSlide(k); sfx('swish');
  }
  prevB.addEventListener('click',()=>step(-1));
  nextB.addEventListener('click',()=>step(1));
  root.querySelectorAll('[data-mp-close]').forEach(el=>el.addEventListener('click',closePost));
  likeBtn.addEventListener('click',()=>{
    if(cur<0) return;
    const on=!likeSet.has(cur);
    if(on) likeSet.add(cur); else likeSet.delete(cur);
    saveLikes();
    likeBtn.classList.toggle('is-on',on);
    likeBtn.setAttribute('aria-pressed',String(on));
    likeBtn.firstElementChild.textContent=on?'♥':'♡';
    const p=P[cur];
    likesEl.textContent=on?'已喜欢 · 被你收藏':(p.photos.length>1?'配对放在同一条回忆里':'点个喜欢');
    sfx(on?'chime':'tick');
  });
  window.addEventListener('keydown',e=>{
    if(!root.classList.contains('show')) return;
    if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); closePost(); }
    else if(e.key==='ArrowLeft'){ e.preventDefault(); e.stopPropagation(); step(-1); }
    else if(e.key==='ArrowRight'){ e.preventDefault(); e.stopPropagation(); step(1); }
  },true);
  grid.addEventListener('click',e=>{
    const t=e.target&&e.target.closest?e.target.closest('.mem-tile'):null; if(!t) return;
    const i=parseInt(t.dataset.post||'-1',10); if(i>=0) openPost(i);
  });
  if(hl) hl.addEventListener('click',e=>{
    const b=e.target&&e.target.closest?e.target.closest('[data-sec]'):null; if(!b) return;
    const sc=$('#memScroll'), el=$('#'+b.dataset.sec); if(!sc||!el) return;
    sc.scrollTo({top:Math.max(0,el.offsetTop-6),behavior:'smooth'});
    sfx('tick');
  });
  window.__memOpen=openPost; window.__memClose=closePost;
  window.__memPosts=()=>P.length; window.__memPhotos=()=>P.reduce((a,p)=>a+p.photos.length,0);
  window.__memState=()=>({open:root.classList.contains('show'),cur,slideN,slideTotal,cap:capEl.textContent,idx:idxEl.textContent,liked:likeSet.has(cur),mediaN:mediaBox.dataset.n,photos:cur>=0?P[cur].photos.slice():[]});
})();
