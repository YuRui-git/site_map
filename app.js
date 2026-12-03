
var KEY='wb_nav_data_v1_blank';
var state={favs:[],custom:[],cats:[],overrides:{},collapsed:[],order:[],size:'s',sizeSet:false,removed:[],synced:[],siteName:'',siteLogo:'',catRename:{},catDeleted:[],catMoved:{},topSitesSeen:[],folderMap:{}};
try{
  var saved=localStorage.getItem(KEY);
  if(saved){
    var p=JSON.parse(saved);
    state.favs=Array.isArray(p.favs)?p.favs:[];
    state.custom=Array.isArray(p.custom)?p.custom:[];
    state.cats=Array.isArray(p.cats)?p.cats:[];
    state.overrides=p.overrides&&typeof p.overrides==='object'?p.overrides:{};
    state.collapsed=Array.isArray(p.collapsed)?p.collapsed:[];
    state.order=Array.isArray(p.order)?p.order:[];
    // 默认尺寸改为「紧凑」；旧数据若无显式设置标记，则统一迁移到紧凑
    state.sizeSet=p.sizeSet===true;
    if(state.sizeSet){state.size=p.size||'s';}else{state.size='s';}
    state.removed=Array.isArray(p.removed)?p.removed:[];
    state.synced=Array.isArray(p.synced)?p.synced:[];
    state.siteName=p.siteName||'';
    state.siteLogo=p.siteLogo||'';
    state.catRename=p.catRename&&typeof p.catRename==='object'?p.catRename:{};
    state.catDeleted=Array.isArray(p.catDeleted)?p.catDeleted:[];
    state.catMoved=p.catMoved&&typeof p.catMoved==='object'?p.catMoved:{};
    state.topSitesSeen=Array.isArray(p.topSitesSeen)?p.topSitesSeen:[];
    state.folderMap=p.folderMap&&typeof p.folderMap==='object'?p.folderMap:{};
  }
}catch(e){}
function saveData(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){alert('本地存储空间不足，请先导出备份');}}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function hostOf(url){try{return new URL(url).hostname.replace(/^www\./,'');}catch(e){return '?';}}
// 反向同步：在导航页删除网站时，把浏览器里对应的真实书签也删掉（扩展环境才生效）
function deleteBrowserBookmarks(urls){
  if(!window.chrome||!chrome.bookmarks||!chrome.bookmarks.getTree||!chrome.bookmarks.remove)return;
  var targets={};(urls||[]).forEach(function(u){if(u)targets[u]=1;});
  if(!Object.keys(targets).length)return;
  chrome.bookmarks.getTree(function(nodes){
    var ids=[];
    (function walk(ns){
      (ns||[]).forEach(function(n){
        if(n.url&&targets[n.url]&&n.id&&n.id!=='0'&&n.id!=='1'&&n.id!=='2')ids.push(n.id);
        if(n.children)walk(n.children);
      });
    })(nodes);
    // 逐个删除真实书签（含重复收藏的同网址）
    ids.forEach(function(id){try{chrome.bookmarks.remove(id,function(){});}catch(e){}});
  });
}
function bindIcons(root){
  (root||document).querySelectorAll('.favicon img').forEach(function(img){
    if(img.dataset.bound)return;
    img.dataset.bound='1';
    img.addEventListener('error',function(){this.style.display='none';this.parentNode.classList.add('noicon');});
  });
}
function makeCard(o,isCustom){
  var host=hostOf(o.url);
  var c=document.createElement('a');
  c.className='card';c.href=o.url;c.target='_blank';c.rel='noopener';c.title=o.desc||o.url;
  c.setAttribute('data-url',o.url);
  c.setAttribute('data-desc',o.desc||'');
  if(isCustom)c.setAttribute('data-custom','1');
  c.innerHTML='<span class="favicon" data-letter="'+esc(host.charAt(0).toUpperCase())+'"><img src="https://favicon.im/'+esc(host)+'" alt=""></span>'+
    '<span class="info"><span class="title">'+esc(o.name||host)+'</span><span class="desc">'+esc(o.desc||'')+'</span><span class="domain">'+esc(host)+'</span></span>'+
    '<span class="card-actions"><span class="edit" title="修改/常用/删除">✎</span></span>';
  return c;
}
function makeFavItem(url){
  var src=null;
  try{src=document.querySelector('#content .card[data-url="'+CSS.escape(url)+'"]');}catch(e){}
  var iconHtml='',name=url,desc='';
  if(src){
    var f=src.querySelector('.favicon');
    if(f)iconHtml=f.outerHTML;
    var t=src.querySelector('.title');
    if(t)name=t.textContent;
    desc=src.getAttribute('data-desc')||'';
  }else{
    var o=state.custom.filter(function(x){return x.url===url;})[0]||{url:url,name:url};
    name=o.name||hostOf(url);
    desc=o.desc||'';
    iconHtml='<span class="favicon" data-letter="'+esc(hostOf(url).charAt(0).toUpperCase())+'"><img src="https://favicon.im/'+esc(hostOf(url))+'" alt=""></span>';
  }
  var ov=state.overrides[url];if(ov){
    if(ov.name)name=ov.name;
    if(ov.desc)desc=ov.desc;
  }
  var a=document.createElement('a');
  a.className='fav-item';a.href=url;a.target='_blank';a.rel='noopener';a.title=(desc||url)+'（按住可拖动排序）';
  a.setAttribute('data-url',url);a.draggable=true;
  a.innerHTML='<span class="fav-icon">'+iconHtml+'</span><span class="fav-name">'+esc(name)+'</span><span class="edit" title="修改/常用/删除">✎</span>';
  return a;
}
function renderFavs(){
  var box=document.getElementById('favGrid');box.innerHTML='';
  if(!state.favs.length){
    box.innerHTML='<div class="fav-empty">还没有常用网站 —— 点任意卡片的 ✎，选「加入常用」</div>';
  }else{
    state.favs.forEach(function(url){box.appendChild(makeFavItem(url));});
  }
  document.getElementById('favCount').textContent=state.favs.length;
  bindIcons(box);applyFilter();
}
function renderCustom(){
  document.querySelectorAll('.card[data-custom="1"]').forEach(function(c){c.remove();});
  var migrated=false;
  state.custom.forEach(function(o){
    if(!o.catId||o.catId==='cat-custom'){o.catId='cat-other';migrated=true;}
    var sec=document.getElementById(o.catId)||document.getElementById('cat-other');
    var grid=sec&&sec.querySelector('.grid');
    if(!grid)return;
    var c=makeCard(o,true);c.setAttribute('data-id',o.id);grid.appendChild(c);
  });
  if(migrated)saveData();
  refreshCounts();
  applyOverrides();bindIcons(document.getElementById('content'));applyFilter();
}
function refreshCounts(){
  document.querySelectorAll('#content .cat').forEach(function(sec){
    if(sec.id==='cat-fav')return;
    var cnt=0;
    sec.querySelectorAll('.card').forEach(function(c){
      var u=c.getAttribute('data-url');
      if(state.removed.indexOf(u)>=0)return;
      if(state.favs.indexOf(u)>=0)return;
      cnt++;
    });
    var el=sec.querySelector('.count');if(el)el.textContent=cnt;
  });
  // 动态更新顶部统计栏（书签同步/新增网站后数字跟着变）
  var sl=document.getElementById('statsLine');
  if(sl){
    var totalCards=document.querySelectorAll('#content .card').length;
    var catCount=0;
    document.querySelectorAll('#content .cat').forEach(function(sec){
      if(sec.id==='cat-fav'||sec.style.display==='none')return;
      if(sec.querySelector('.card'))catCount++;
    });
    var d=new Date();
    var ds=d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);
    sl.textContent=totalCards+' 个网站 · '+catCount+' 类 · 按用途整理 · '+ds;
  }
}
function setSize(v){
  state.size=v;state.sizeSet=true;saveData();document.documentElement.setAttribute('data-size',v);
}
function toggleFold(id){
  var i=state.collapsed.indexOf(id);
  if(i>=0)state.collapsed.splice(i,1);else state.collapsed.push(id);
  saveData();applyFolds();
}
function applyFolds(){
  document.querySelectorAll('.cat').forEach(function(s){
    s.classList.toggle('folded',state.collapsed.indexOf(s.id)>=0);
  });
}
function rebuildNav(){
  var nav=document.getElementById('nav');
  nav.innerHTML='<a href="#cat-fav">⭐ 常用</a>'+Array.prototype.map.call(document.querySelectorAll('#content .cat'),function(s){
    if(s.id==='cat-fav')return '';
    return '<a href="#'+s.id+'">'+esc(s.querySelector('h2').childNodes[1].textContent.trim())+'</a>';
  }).join('');
}
// 「常用网站」始终锁定在所有分类的第一位：不可拖动、也不会被别的分类插到它前面
function pinFavFirst(){
  var fav=document.getElementById('cat-fav');
  var content=document.getElementById('content');
  if(!fav||!content||fav.parentNode!==content)return;
  var first=content.querySelector('.cat');
  if(first&&first!==fav)content.insertBefore(fav,first);
}
function saveOrder(){
  state.order=Array.prototype.map.call(document.querySelectorAll('#content .cat'),function(s){return s.id;})
    .filter(function(x){return x!=='cat-fav';});
  state.order.unshift('cat-fav');   // 常用网站固定排第一
  saveData();rebuildNav();pinFavFirst();
}
function applyOrder(){
  var content=document.getElementById('content');
  if(!state.order.length){pinFavFirst();return;}
  var anchor=content.querySelector('.add-cat-btn')||document.getElementById('empty');
  // 只重排预设分类（不含用户新建分类），用户新建分类固定留在最下面
  state.order.forEach(function(id){
    var s=document.getElementById(id);
    if(!s||s.getAttribute('data-usercat')==='1'||s.id==='cat-fav')return;
    if(anchor)content.insertBefore(s,anchor);else content.appendChild(s);
  });
  pinFavFirst();
}
var dragSec=null,dragFav=null;
document.addEventListener('dragstart',function(e){
  var fav=e.target.closest&&e.target.closest('.fav-item');
  if(fav){
    dragFav=fav.getAttribute('data-url');
    e.dataTransfer.effectAllowed='move';
    e.dataTransfer.setData('text/plain',dragFav);
    fav.classList.add('dragging');
    return;
  }
  var head=e.target.closest&&e.target.closest('.cat-head');
  if(!head)return;
  dragSec=head.closest('.cat');
  if(!dragSec||dragSec.id==='cat-fav'){dragSec=null;return;}  // 常用网站锁定首位，不可拖动
  e.dataTransfer.effectAllowed='move';
  e.dataTransfer.setData('text/plain',dragSec.id);
  dragSec.classList.add('dragging');
});
document.addEventListener('dragover',function(e){
  if(dragFav){
    var fav=e.target.closest&&e.target.closest('.fav-item');
    if(!fav||fav.getAttribute('data-url')===dragFav)return;
    e.preventDefault();
    var rect=fav.getBoundingClientRect();
    var before=e.clientX<rect.left+rect.width/2;
    document.querySelectorAll('.fav-item').forEach(function(a){a.classList.remove('drop-before','drop-after');});
    fav.classList.add(before?'drop-before':'drop-after');
    return;
  }
  if(!dragSec)return;
  var sec=e.target.closest&&e.target.closest('.cat');
  if(!sec||sec===dragSec)return;
  e.preventDefault();
  var rect=sec.getBoundingClientRect();
  var before=e.clientY<rect.top+rect.height/2;
  if(sec.id==='cat-fav')before=false;   // 不能插到常用网站前面
  document.querySelectorAll('.cat').forEach(function(s){s.classList.remove('drop-before','drop-after');});
  sec.classList.add(before?'drop-before':'drop-after');
});
document.addEventListener('drop',function(e){
  if(dragFav){
    e.preventDefault();
    var fav=e.target.closest&&e.target.closest('.fav-item');
    if(fav&&fav.getAttribute('data-url')!==dragFav){
      var rect=fav.getBoundingClientRect();
      var before=e.clientX<rect.left+rect.width/2;
      var from=state.favs.indexOf(dragFav),to=state.favs.indexOf(fav.getAttribute('data-url'));
      if(from>=0&&to>=0){
        state.favs.splice(from,1);
        if(from<to)to--;
        state.favs.splice(before?to:to+1,0,dragFav);
        saveData();renderFavs();
      }
    }
    clearDrag();
    return;
  }
  if(!dragSec)return;
  e.preventDefault();
  var sec=e.target.closest&&e.target.closest('.cat');
  if(sec&&sec!==dragSec){
    var rect=sec.getBoundingClientRect();
    var before=e.clientY<rect.top+rect.height/2;
    if(sec.id==='cat-fav')before=false;   // 永远只能落在常用网站之后
    sec.parentNode.insertBefore(dragSec,before?sec:sec.nextSibling);
    saveOrder();
  }
  clearDrag();
});
document.addEventListener('dragend',clearDrag);
function clearDrag(){
  dragSec=null;dragFav=null;
  document.querySelectorAll('.cat').forEach(function(s){s.classList.remove('dragging','drop-before','drop-after');});
  document.querySelectorAll('.fav-item').forEach(function(a){a.classList.remove('dragging','drop-before','drop-after');});
}
function getSite(url){
  if(state.overrides[url])return state.overrides[url];
  var c=state.custom.filter(function(x){return x.url===url;})[0];
  if(c)return c;
  var card=document.querySelector('.card[data-url="'+CSS.escape(url)+'"]');
  return {name:card?card.querySelector('.title').textContent:url,desc:card?card.querySelector('.desc').textContent:''};
}
var editingUrl='',editOriginalCat='';
function openEdit(url){
  editingUrl=url;
  var o=getSite(url);
  document.getElementById('editName').value=o.name||hostOf(url);
  document.getElementById('editUrl').value=url;
  document.getElementById('editDesc').value=o.desc||'';
  var inFav=state.favs.indexOf(url)>=0;
  document.getElementById('btnFavToggle').textContent=inFav?'↩ 移出常用（放回原分类）':'⭐ 加入常用';
  document.getElementById('btnFavToggle').classList.toggle('on',inFav);
  // 填充分类下拉并选中当前分类（排除已删除分类）
  fillCatSelectInto('editCat',false);
  var ec=document.getElementById('editCat');
  var curCat=getSiteCatId(url);
  // 若网站当前分类已被删除（如删分类保留了网站），其归属已变为 cat-other，同步校正
  if(state.catDeleted.indexOf(curCat)>=0||!document.getElementById(curCat))curCat='cat-other';
  editOriginalCat=curCat;
  if(ec.querySelector('option[value="'+curCat+'"]'))ec.value=curCat;
  document.getElementById('editCatName').value='';
  document.getElementById('editCatNameWrap').style.display='none';
  document.getElementById('editModal').classList.add('show');
  setTimeout(function(){document.getElementById('editName').focus();},50);
}
function closeEdit(){document.getElementById('editModal').classList.remove('show');}
var pendingLogo='';
function openSettings(){
  document.getElementById('setSiteName').value=state.siteName||'我的网站导航';
  pendingLogo=state.siteLogo||'';
  var pv=document.getElementById('setLogoPreview');
  pv.src=pendingLogo||document.getElementById('siteLogo').getAttribute('src');
  document.getElementById('settingsModal').classList.add('show');
  setTimeout(function(){document.getElementById('setSiteName').focus();},50);
}
function closeSettings(){document.getElementById('settingsModal').classList.remove('show');}
function onLogoPicked(input){
  var f=input.files&&input.files[0];if(!f)return;
  if(f.size>2*1024*1024){alert('图片太大，请选择 2MB 以内的图片。');input.value='';return;}
  var r=new FileReader();
  r.onload=function(){pendingLogo=r.result;document.getElementById('setLogoPreview').src=pendingLogo;};
  r.readAsDataURL(f);
  input.value='';
}
function clearLogo(){
  pendingLogo='';
  document.getElementById('setLogoPreview').src=document.getElementById('siteLogo').getAttribute('src');
}
function applySiteMeta(){
  var nm=state.siteName||'我的网站导航';
  document.getElementById('siteName').textContent=nm;
  document.title=nm+' · 按用途分类';
  if(state.siteLogo){
    document.getElementById('siteLogo').src=state.siteLogo;
  }
}
function saveSettings(){
  var nm=document.getElementById('setSiteName').value.trim();
  state.siteName=nm||'我的网站导航';
  if(pendingLogo!==state.siteLogo)state.siteLogo=pendingLogo;
  saveData();applySiteMeta();closeSettings();
}
function saveEdit(){
  var name=document.getElementById('editName').value.trim();
  var desc=document.getElementById('editDesc').value.trim();
  var rawUrl=document.getElementById('editUrl').value.trim();
  var newUrl=rawUrl;
  if(newUrl&&!/^https?:\/\//i.test(newUrl))newUrl='https://'+newUrl;
  try{var u=new URL(newUrl);newUrl=u.href;}catch(e){alert('网址无效，请检查后重试。');return;}
  var finalName=name||hostOf(newUrl);
  var oldUrl=editingUrl;
  // 网址变更：迁移所有以旧 url 为键的数据
  if(newUrl!==oldUrl){
    if(state.overrides[oldUrl]){state.overrides[newUrl]=state.overrides[oldUrl];delete state.overrides[oldUrl];}
    state.custom.forEach(function(x){if(x.url===oldUrl)x.url=newUrl;});
    state.favs=state.favs.map(function(u){return u===oldUrl?newUrl:u;});
    state.removed=state.removed.map(function(u){return u===oldUrl?newUrl:u;});
    // 更新卡片 DOM 主键及显示
    var card=document.querySelector('.card[data-url="'+CSS.escape(oldUrl)+'"]');
    if(card){
      card.setAttribute('data-url',newUrl);
      card.setAttribute('href',newUrl);
      card.setAttribute('data-desc',desc);
      card.title=desc||newUrl;
      var dom=card.querySelector('.domain');if(dom)dom.textContent=hostOf(newUrl);
      var fv=card.querySelector('.favicon');
      if(fv){fv.setAttribute('data-letter',hostOf(newUrl).charAt(0).toUpperCase());var img=fv.querySelector('img');if(img)img.src='https://favicon.im/'+hostOf(newUrl);}
    }
  }
  state.overrides[newUrl]={name:finalName,desc:desc};
  state.custom.forEach(function(x){if(x.url===newUrl){x.name=finalName;x.desc=desc;}});
  // 同步卡片的备注与 tooltip（无论网址是否变更）
  var c2=document.querySelector('.card[data-url="'+CSS.escape(newUrl)+'"]');
  if(c2){c2.setAttribute('data-desc',desc);c2.title=desc||newUrl;}
  // 分类变更：新建分类 / 移动网站到所选分类
  var catSel=document.getElementById('editCat');
  var targetCat=catSel?catSel.value:editOriginalCat;
  var catCreated=false;
  if(targetCat==='__new__'){
    var nn=document.getElementById('editCatName').value.trim();
    if(!nn){alert('请填新分类名称');return;}
    targetCat=createCat(nn,'我新建的分类');catCreated=true;
  }
  if(targetCat&&targetCat!=='cat-fav'&&targetCat!==editOriginalCat){
    // 自定义网站：直接改 catId；预设卡片：记入 catMoved 统一处理
    var customFound=false;
    state.custom.forEach(function(x){if(x.url===newUrl){x.catId=targetCat;customFound=true;}});
    if(!customFound&&document.querySelector('.card[data-url="'+CSS.escape(newUrl)+'"]'))state.catMoved[newUrl]=targetCat;
    // 从常用移出（若之前在常用里，改分类后回到所选分类）
    state.favs=state.favs.filter(function(u){return u!==newUrl&&u!==oldUrl;});
  }
  saveData();
  if(catCreated){renderCats();applyOrder();rebuildNav();applyFolds();injectCatOps();}
  // 清空搜索框并重新过滤，避免残留关键词把刚移动的网站藏起来
  var qEl=document.getElementById('q');if(qEl)qEl.value='';
  renderCustom();applyCatState();applyOverrides();renderFavs();refreshCounts();applyFilter();closeEdit();
}
function applyOverrides(){
  document.querySelectorAll('.card[data-url]').forEach(function(c){
    var o=state.overrides[c.getAttribute('data-url')];
    if(!o)return;
    var t=c.querySelector('.title'),d=c.querySelector('.desc');
    if(t)t.textContent=o.name;
    if(d)d.textContent=o.desc;
  });
  document.querySelectorAll('.fav-item[data-url]').forEach(function(a){
    var o=state.overrides[a.getAttribute('data-url')];
    if(o&&o.name)a.querySelector('.fav-name').textContent=o.name;
  });
}
function toggleFavFromEdit(){
  var i=state.favs.indexOf(editingUrl);
  var nm=(state.overrides[editingUrl]||{}).name||getSite(editingUrl).name||hostOf(editingUrl);
  if(i>=0){
    if(!confirm('确定把「'+nm+'」移出常用吗？它会回到原来的分类。'))return;
    state.favs.splice(i,1);
  }else{
    if(!confirm('确定把「'+nm+'」加入常用吗？原位置将不再显示。'))return;
    state.favs.push(editingUrl);
  }
  saveData();renderFavs();refreshCounts();closeEdit();
}
function removeSite(){
  var nm=(state.overrides[editingUrl]||{}).name||getSite(editingUrl).name||hostOf(editingUrl);
  if(!confirm('确定删除「'+nm+'」吗？\n浏览器收藏里的对应网站也会一起删除，此操作不可恢复。'))return;
  var url=editingUrl;
  if(state.removed.indexOf(url)<0)state.removed.push(url);
  state.favs=state.favs.filter(function(u){return u!==url;});
  state.custom=state.custom.filter(function(x){return x.url!==url;});
  delete state.overrides[url];
  deleteBrowserBookmarks([url]);   // 反向同步：删浏览器书签
  saveData();renderFavs();renderCustom();applyFilter();closeEdit();
}
document.addEventListener('click',function(e){
  var ed=e.target.closest('.edit');
  if(ed){e.preventDefault();e.stopPropagation();var host=ed.closest('.card')||ed.closest('.fav-item');openEdit(host.getAttribute('data-url'));return;}
});
// ===== 统一事件委托：替代内联 onclick（MV3 扩展 CSP 禁用内联事件，故用 data-act 分发）=====
document.addEventListener('click',function(e){
  var el=e.target.closest('[data-act]');
  if(!el)return;
  var act=el.getAttribute('data-act');
  var colon=act.indexOf(':');
  var fn=colon>=0?act.slice(0,colon):act;
  var arg=colon>=0?act.slice(colon+1):'';
  switch(fn){
    case 'toggleFold': toggleFold(el.getAttribute('data-cat')||el.closest('.cat').id); break;
    case 'openAdd': openAdd(); break;
    case 'exportData': exportData(); break;
    case 'importFile': document.getElementById('importFile').click(); break;
    case 'toggleTheme': toggleTheme(); break;
    case 'openSettings': openSettings(); break;
    case 'openAddCat': openAddCat(); break;
    case 'toggleFavFromEdit': toggleFavFromEdit(); break;
    case 'removeSite': removeSite(); break;
    case 'closeEdit': closeEdit(); break;
    case 'saveEdit': saveEdit(); break;
    case 'closeAdd': closeAdd(); break;
    case 'addSite': addSite(); break;
    case 'closeAddCat': closeAddCat(); break;
    case 'saveAddCat': saveAddCat(); break;
    case 'closeRenameCat': closeRenameCat(); break;
    case 'saveRenameCat': saveRenameCat(); break;
    case 'confirmDeleteCat': confirmDeleteCat(arg==='true'); break;
    case 'closeDeleteCat': closeDeleteCat(); break;
    case 'setLogoFile': document.getElementById('setLogoFile').click(); break;
    case 'clearLogo': clearLogo(); break;
    case 'closeSettings': closeSettings(); break;
    case 'saveSettings': saveSettings(); break;
  }
});
// change 事件委托：sizeSel、newCat、importFile、setLogoFile
document.addEventListener('change',function(e){
  var t=e.target;
  if(t.id==='sizeSel'){setSize(t.value);return;}
  if(t.id==='newCat'){toggleNewCat();return;}
  if(t.id==='editCat'){var nn=t.value==='__new__';document.getElementById('editCatNameWrap').style.display=nn?'':'none';if(nn)document.getElementById('editCatName').focus();return;}
  if(t.id==='importFile'){onImportFile(t);return;}
  if(t.id==='setLogoFile'){onLogoPicked(t);return;}
});
// 填充分类下拉框：selId=目标 select id；deletedOk=是否列出已删分类（编辑时保留原分类）
function fillCatSelectInto(selId,deletedOk){
  var sel=document.getElementById(selId);if(!sel)return;
  // 实时从 DOM 取所有分类（含用户新建），已删除分类默认排除，避免下拉缺项
  var all=Array.prototype.slice.call(document.querySelectorAll('#content .cat'));
  var opts=all.filter(function(s){
    if(s.id==='cat-fav')return false;
    if(!deletedOk&&s.style.display==='none')return false;
    return true;
  }).map(function(s){return '<option value="'+s.id+'">'+esc(s.querySelector('h2').childNodes[1].textContent.trim())+'</option>';});
  sel.innerHTML=opts.join('')+'<option value="__new__">➕ 新建分类…</option>';
}
function fillCatSelect(){fillCatSelectInto('newCat',false);}
// 找出某个网址当前所属分类 id（普通卡片 / 用户自定义网站）
function getSiteCatId(url){
  var c=state.custom.filter(function(x){return x.url===url;})[0];
  if(c&&c.catId)return c.catId;
  var card=document.querySelector('.card[data-url="'+CSS.escape(url)+'"]');
  var sec=card&&card.closest('.cat');
  return sec?sec.id:'cat-other';
}
function openAdd(){
  fillCatSelect();
  document.getElementById('newCatName').value='';
  toggleNewCat();
  document.getElementById('modal').classList.add('show');
  setTimeout(function(){document.getElementById('newName').focus();},50);
}
function toggleNewCat(){
  var isNew=document.getElementById('newCat').value==='__new__';
  document.getElementById('newCatNameWrap').style.display=isNew?'':'none';
  // 同步聚焦：不能用 setTimeout 延迟，否则用户选完就开始输入会全部丢失
  if(isNew)document.getElementById('newCatName').focus();
}
function closeAdd(){document.getElementById('modal').classList.remove('show');}
function openAddCat(){
  document.getElementById('addCatName').value='';
  document.getElementById('addCatDesc').value='';
  document.getElementById('addCatModal').classList.add('show');
  setTimeout(function(){document.getElementById('addCatName').focus();},50);
}
function closeAddCat(){document.getElementById('addCatModal').classList.remove('show');}
function saveAddCat(){
  var nm=document.getElementById('addCatName').value.trim();
  if(!nm){alert('请填分类名称');return;}
  var ds=document.getElementById('addCatDesc').value.trim();
  createCat(nm,ds);
  saveData();renderCats();applyOrder();rebuildNav();applyFolds();closeAddCat();
}
function createCat(catName,catDesc){
  var id='cat-u'+Date.now()+'_'+Math.floor(Math.random()*1000);
  state.cats.push({id:id,name:catName,emoji:'📁',desc:catDesc||'我新建的分类'});
  return id;
}
// ===== 分类改名 / 删除（支持所有分类：预设 + 用户新建 + 常用）=====
function getCatName(id){
  var sec=document.getElementById(id);
  if(sec){
    var h=sec.querySelector('h2');
    if(h&&h.childNodes[1])return h.childNodes[1].textContent.trim();
  }
  return '';
}
function catSiteCount(id){
  var sec=document.getElementById(id);
  if(!sec)return 0;
  if(id==='cat-fav')return sec.querySelectorAll('.fav-item').length;
  return sec.querySelectorAll('.card').length;
}
var renamingCatId=null;
function openRenameCat(id){
  if(id==='cat-fav'||id==='cat-other')return;  // 常用网站 / 其他待整理 不可改名
  var sec=document.getElementById(id);if(!sec)return;
  renamingCatId=id;
  var nm=getCatName(id);
  var rn=state.catRename[id];
  document.getElementById('renameCatName').value=rn&&rn.name?rn.name:nm;
  var ds='';
  var dp=sec.querySelector('.cat-desc');if(dp)ds=dp.textContent;
  document.getElementById('renameCatDesc').value=rn&&rn.desc?rn.desc:ds;
  document.getElementById('renameCatModal').classList.add('show');
  setTimeout(function(){document.getElementById('renameCatName').focus();document.getElementById('renameCatName').select();},50);
}
function closeRenameCat(){document.getElementById('renameCatModal').classList.remove('show');renamingCatId=null;}
function saveRenameCat(){
  if(!renamingCatId)return;
  var nm=document.getElementById('renameCatName').value.trim();
  if(!nm){alert('请填分类名称');return;}
  var ds=document.getElementById('renameCatDesc').value.trim();
  state.catRename[renamingCatId]={name:nm,desc:ds};
  // 如果是用户新建分类，同步改 state.cats 里的原始名（保持数据一致）
  state.cats.forEach(function(c){if(c.id===renamingCatId){c.name=nm;if(ds)c.desc=ds;}});
  saveData();applyCatState();rebuildNav();closeRenameCat();
}
var deletingCatId=null;
function openDeleteCat(id){
  if(id==='cat-fav'||id==='cat-other')return;  // 常用网站 / 其他待整理 不可删除
  var sec=document.getElementById(id);if(!sec)return;
  deletingCatId=id;
  document.getElementById('delCatName').textContent=getCatName(id);
  document.getElementById('delCatCount').textContent=catSiteCount(id);
  document.getElementById('deleteCatModal').classList.add('show');
}
function closeDeleteCat(){document.getElementById('deleteCatModal').classList.remove('show');deletingCatId=null;}
function confirmDeleteCat(keep){
  if(!deletingCatId)return;
  var id=deletingCatId;
  var sec=document.getElementById(id);
  if(sec){
    if(keep){
      // 保留网站：统一移到「其他 / 待整理」cat-other
      if(id==='cat-fav'){
        // 常用分类的网站是收藏，移到其他分类没意义，直接取消收藏（移除 favs）
        sec.querySelectorAll('.fav-item').forEach(function(a){var u=a.getAttribute('data-url');state.favs=state.favs.filter(function(x){return x!==u;});});
      }else{
        // 预设/用户分类下的卡片：预设卡片是硬编码的，用 overrides 没法跨分类移动，
        // 所以统一记录到 state.catMoved：url -> cat-other；用户自定义网站直接改 catId
        sec.querySelectorAll('.card').forEach(function(card){
          var u=card.getAttribute('data-url');
          if(card.getAttribute('data-custom')==='1'){
            var cid=card.getAttribute('data-id');
            state.custom.forEach(function(o){if(o.id===cid)o.catId='cat-other';});
          }else{
            state.catMoved[u]='cat-other';
          }
        });
      }
    }else{
      // 不保留：全部删除，并反向删除浏览器里对应的真实书签
      var delUrls=[];
      if(id==='cat-fav'){
        sec.querySelectorAll('.fav-item').forEach(function(a){var u=a.getAttribute('data-url');state.favs=state.favs.filter(function(x){return x!==u;});delUrls.push(u);});
      }else{
        sec.querySelectorAll('.card').forEach(function(card){
          var u=card.getAttribute('data-url');
          delUrls.push(u);
          if(card.getAttribute('data-custom')==='1'){
            var cid=card.getAttribute('data-id');
            state.custom=state.custom.filter(function(o){return o.id!==cid;});
          }
          if(state.removed.indexOf(u)<0)state.removed.push(u);
        });
      }
      deleteBrowserBookmarks(delUrls);
    }
  }
  // 记录删除：预设分类和用户分类都记入 catDeleted；用户分类额外从 state.cats 移除
  if(state.catDeleted.indexOf(id)<0)state.catDeleted.push(id);
  state.cats=state.cats.filter(function(c){return c.id!==id;});
  state.order=state.order.filter(function(x){return x!==id;});
  state.collapsed=state.collapsed.filter(function(x){return x!==id;});
  saveData();applyCatState();renderCustom();rebuildNav();refreshCounts();closeDeleteCat();
}
// 应用改名 + 删除 + 网站跨分类移动（预设卡片）
function applyCatState(){
  document.querySelectorAll('#content .cat').forEach(function(sec){
    var id=sec.id;
    // 删除：隐藏已删除分类
    if(state.catDeleted.indexOf(id)>=0){sec.style.display='none';}
    // 改名：应用覆盖名
    var rn=state.catRename[id];
    if(rn&&rn.name){
      var h=sec.querySelector('h2');
      if(h&&h.childNodes[1])h.childNodes[1].textContent=rn.name;
      var dp=sec.querySelector('.cat-desc');
      if(dp&&rn.desc)dp.textContent=rn.desc;
    }
  });
  // 移动预设卡片到指定分类（删除分类保留→cat-other；编辑弹窗改分类→目标分类）
  Object.keys(state.catMoved||{}).forEach(function(u){
    var card=document.querySelector('.card[data-url="'+CSS.escape(u)+'"]');
    var dst=document.getElementById(state.catMoved[u]);
    if(card&&dst){
      var g=dst.querySelector('.grid');if(g&&card.parentNode!==g)g.appendChild(card);
    }
  });
  // 更新顶部导航标签名
  document.querySelectorAll('#nav a').forEach(function(a){
    var href=a.getAttribute('href');if(!href)return;
    var id=href.slice(1);
    if(state.catRename[id]&&state.catRename[id].name)a.textContent=state.catRename[id].name;
  });
  // 卡片移动/删除后重新统计各分类计数
  refreshCounts();
}
// 给所有分类（预设 + 常用）注入改名/删除按钮（用户分类在 renderCats 里已自带）
function injectCatOps(){
  document.querySelectorAll('#content .cat').forEach(function(sec){
    if(sec.getAttribute('data-usercat')==='1')return;  // 用户分类已有按钮
    // 「常用网站」和「其他/待整理」两个分类不允许改名/删除
    if(sec.id==='cat-fav'||sec.id==='cat-other')return;
    var head=sec.querySelector('.cat-head');
    if(!head||head.querySelector('.cat-ops'))return;
    var ops=document.createElement('span');
    ops.className='cat-ops';
    ops.innerHTML=
      '<span class="cat-op" data-act="rename" data-id="'+sec.id+'" title="重命名"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></span>'+
      '<span class="cat-op del" data-act="del" data-id="'+sec.id+'" title="删除分类"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></span>';
    var hint=head.querySelector('.drag-hint');
    head.insertBefore(ops,hint);
    (function(id){
      var rn=ops.querySelector('.cat-op[data-act="rename"]');
      var dl=ops.querySelector('.cat-op[data-act="del"]');
      if(rn)rn.onclick=function(e){e.stopPropagation();openRenameCat(id);};
      if(dl)dl.onclick=function(e){e.stopPropagation();openDeleteCat(id);};
    })(sec.id);
  });
}
function renderCats(){
  document.querySelectorAll('#content .cat[data-usercat="1"]').forEach(function(s){s.remove();});
  state.cats.forEach(function(c){
    var sec=document.createElement('section');
    sec.className='cat';sec.id=c.id;sec.setAttribute('data-usercat','1');
    sec.innerHTML='<div class="cat-head" draggable="true">'+
      '<span class="cat-icon">'+esc(c.emoji||'📁')+'</span>'+
      '<div class="cat-title-wrap"><h2><span class="fold">▾</span> '+esc(c.name)+' <span class="count">0</span></h2><p class="cat-desc">'+esc(c.desc||'我新建的分类')+'</p></div>'+
      '<span class="cat-ops">'+
      '<span class="cat-op" data-act="rename" data-id="'+c.id+'" title="重命名"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></span>'+
      '<span class="cat-op del" data-act="del" data-id="'+c.id+'" title="删除分类"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></span>'+
      '</span>'+
      '<span class="drag-hint" title="按住拖动排序">⠿</span></div>'+
      '<div class="grid"></div>';
    (function(id){sec.querySelector('h2').onclick=function(){toggleFold(id);};})(c.id);
    (function(id){
      var rn=sec.querySelector('.cat-op[data-act="rename"]');
      var dl=sec.querySelector('.cat-op[data-act="del"]');
      if(rn)rn.onclick=function(e){e.stopPropagation();openRenameCat(id);};
      if(dl)dl.onclick=function(e){e.stopPropagation();openDeleteCat(id);};
    })(c.id);
    // 新建分类永远排在页面最下面（empty 占位之前）
    var content=document.getElementById('content');
    var anchor=content.querySelector('.add-cat-btn')||document.getElementById('empty');
    if(anchor)content.insertBefore(sec,anchor);else content.appendChild(sec);
    if(state.order.indexOf(c.id)<0)state.order.push(c.id);
  });
  secs=Array.prototype.slice.call(document.querySelectorAll('#content .cat'));
}
function addSite(){
  var name=document.getElementById('newName').value.trim();
  var url=document.getElementById('newUrl').value.trim();
  var desc=document.getElementById('newDesc').value.trim();
  if(!url){alert('请填网址');return;}
  if(!/^https?:\/\//i.test(url))url='https://'+url;
  try{new URL(url);}catch(e){alert('网址格式不对');return;}
  var catId=document.getElementById('newCat').value||'cat-other';
  if(catId==='__new__'){
    var catName=document.getElementById('newCatName').value.trim();
    if(!catName){alert('请填新分类名称');return;}
    catId=createCat(catName);
  }
  // 用户主动新增：清掉旧状态，否则残留记录会让新卡片被隐藏或挪回老分类
  state.removed=state.removed.filter(function(u){return u!==url;});
  delete state.catMoved[url];   // 旧的"移到某分类"记录会把新卡片从新分类挪走
  state.custom.push({id:'c'+Date.now(),name:name||hostOf(url),url:url,desc:desc,catId:catId});
  // 清空搜索框：否则残留关键词会把刚加的网站和新分类过滤掉，看起来像"没加上"
  var qEl=document.getElementById('q');if(qEl)qEl.value='';
  saveData();renderCats();applyOrder();renderCustom();rebuildNav();applyFolds();applyFilter();closeAdd();
  ['newName','newUrl','newDesc'].forEach(function(id){document.getElementById(id).value='';});
  // 添加后自动滚动到目标分类，让用户立刻看到新网站（新分类在页面最底部，不滚动会以为没加上）
  var targetSec=document.getElementById(catId);
  if(targetSec){
    if(targetSec.classList.contains('folded'))toggleFold(catId);  // 折叠的分类先展开
    // 给刚加的卡片加高亮闪烁，滚动后一眼可见
    var newCard=Array.prototype.find.call(targetSec.querySelectorAll('.card'),function(c){return c.getAttribute('data-url')===url;});
    if(newCard)newCard.classList.add('flash');
    setTimeout(function(){goToCat('#'+catId,false);},60);
  }
}
function parseBookmarkHTML(text){
  var doc=new DOMParser().parseFromString(text,'text/html');
  var out=[];
  function walk(dl,folder){
    if(!dl)return;
    var kids=dl.children;
    for(var i=0;i<kids.length;i++){
      var el=kids[i];
      if((el.tagName||'').toUpperCase()!=='DT')continue;
      var h3=null,a=null,sub=null;
      for(var j=0;j<el.children.length;j++){
        var t=(el.children[j].tagName||'').toUpperCase();
        if(t==='H3')h3=el.children[j];else if(t==='A')a=el.children[j];else if(t==='DL')sub=el.children[j];
      }
      if(h3){
        var nm=(h3.textContent||'').trim()||'未命名分类';
        if(!sub){
          sub=el.nextElementSibling;
          while(sub&&(sub.tagName||'').toUpperCase()!=='DL')sub=sub.nextElementSibling;
        }
        walk(sub,nm);
      }else if(a){
        var href=a.getAttribute('href')||'';
        var title=(a.textContent||'').trim();
        if(/^https?:\/\//i.test(href))out.push({folder:folder||'浏览器书签',name:title,url:href});
      }
    }
  }
  var dl=doc.querySelector('DL');
  if(dl)walk(dl,'');
  return out;
}
function importBookmarks(input){
  var f=input.files[0];if(!f)return;
  var r=new FileReader();
  r.onload=function(){
    var items;
    try{items=parseBookmarkHTML(r.result);}catch(e){alert('书签解析失败：'+e.message);input.value='';return;}
    if(!items.length){alert('没读到书签，请选择 Chrome / Edge 导出的「书签 HTML」文件。');input.value='';return;}
    var have={};
    document.querySelectorAll('.card[data-url]').forEach(function(c){have[c.getAttribute('data-url')]=1;});
    state.custom.forEach(function(x){have[x.url]=1;});
    state.removed.forEach(function(u){have[u]=1;});
    var nameToId={};
    document.querySelectorAll('#content .cat').forEach(function(sec){
      if(sec.id==='cat-fav')return;
      var h=sec.querySelector('h2');
      if(h&&h.childNodes[1])nameToId[h.childNodes[1].textContent.trim()]=sec.id;
    });
    var added=0,dup=0,newCats=0,stamp=Date.now();
    items.forEach(function(it,idx){
      var url=it.url;
      if(have[url]){dup++;return;}
      have[url]=1;
      var cat=nameToId[it.folder];
      if(!cat){
        cat='cat-u'+stamp+'_'+idx;
        state.cats.push({id:cat,name:it.folder,emoji:'📁',desc:'从浏览器书签导入'});
        nameToId[it.folder]=cat;newCats++;
      }
      state.custom.push({id:'bm'+stamp+'_'+idx,name:it.name||hostOf(url),url:url,desc:'从浏览器书签导入',catId:cat});
      added++;
    });
    saveData();renderCats();applyOrder();renderCustom();rebuildNav();applyFolds();applyFilter();
    alert('导入完成：新增 '+added+' 个网站'+(newCats?('，新建 '+newCats+' 个分类'):'')+(dup?('，跳过 '+dup+' 个已存在'):'')+'。');
    input.value='';
  };
  r.readAsText(f);
}
function onImportFile(input){
  var f=input.files[0];if(!f)return;
  if(/\.html?$/i.test(f.name))importBookmarks(input);else importData(input);
}
function exportData(){
  var blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});
  var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='我的网站导航-备份.json';a.click();
}
function importData(input){
  var f=input.files[0];if(!f)return;
  var r=new FileReader();
  r.onload=function(){
    try{
      var p=JSON.parse(r.result);
      state.favs=Array.isArray(p.favs)?p.favs:[];
      state.custom=Array.isArray(p.custom)?p.custom:[];
      state.cats=Array.isArray(p.cats)?p.cats:[];
      state.removed=Array.isArray(p.removed)?p.removed:[];
      state.overrides=p.overrides&&typeof p.overrides==='object'?p.overrides:{};
      state.collapsed=Array.isArray(p.collapsed)?p.collapsed:[];
      state.order=Array.isArray(p.order)?p.order:[];
      state.size=p.size||'s';
      state.synced=Array.isArray(p.synced)?p.synced:[];
      state.topSitesSeen=Array.isArray(p.topSitesSeen)?p.topSitesSeen:[];
      state.folderMap=p.folderMap&&typeof p.folderMap==='object'?p.folderMap:{};
      saveData();renderCats();applyOrder();applyOverrides();applyFolds();
      document.documentElement.setAttribute('data-size',state.size);
      document.getElementById('sizeSel').value=state.size;
      renderFavs();renderCustom();rebuildNav();alert('导入成功');
    }
    catch(e){alert('文件格式不对');}
  };
  r.readAsText(f);input.value='';
}
function toggleTheme(){
  var cur=document.documentElement.getAttribute('data-theme');
  document.documentElement.setAttribute('data-theme',cur==='dark'?'light':'dark');
}
if(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches){document.documentElement.setAttribute('data-theme','dark');}
var secs=Array.prototype.slice.call(document.querySelectorAll('.cat'));
document.getElementById('nav').innerHTML='<a href="#cat-fav">⭐ 常用</a>'+secs.filter(function(s){return s.id!=='cat-fav';}).map(function(s){return '<a href="#'+s.id+'">'+esc(s.querySelector('h2').childNodes[1].textContent.trim())+'</a>';}).join('');
function applyFilter(){
  var q=document.getElementById('q').value.trim().toLowerCase(),any=false;
  secs.forEach(function(sec){
    // 已删除分类始终保持隐藏
    if(state.catDeleted&&state.catDeleted.indexOf(sec.id)>=0){sec.style.display='none';return;}
    var shown=0;
    var items=sec.id==='cat-fav'?sec.querySelectorAll('.fav-item'):sec.querySelectorAll('.card');
    items.forEach(function(card){
      var u=card.getAttribute('data-url');
      if(sec.id!=='cat-fav'&&(state.removed.indexOf(u)>=0||state.favs.indexOf(u)>=0)){card.style.display='none';return;}
      var t=(card.textContent+' '+card.getAttribute('href')+' '+card.title).toLowerCase();
      var m=!q||t.indexOf(q)>=0;card.style.display=m?'':'none';if(m)shown++;
    });
    sec.style.display=(shown||!q)?'':'none';if(shown)any=true;
  });
  document.getElementById('empty').style.display=any?'none':'block';
}
document.getElementById('q').addEventListener('input',applyFilter);
// 顶部标签：定位到分类头部，避开 sticky 头部遮挡，并高亮当前标签
function setActiveNav(href){
  document.querySelectorAll('#nav a').forEach(function(a){
    a.classList.toggle('active',a.getAttribute('href')===href);
  });
}
function goToCat(href,smooth){
  var target=document.querySelector(href);if(!target)return;
  var h=document.querySelector('header').getBoundingClientRect().height;
  var top=target.getBoundingClientRect().top+window.scrollY-h-12;
  window.scrollTo({top:Math.max(0,top),behavior:smooth?'smooth':'auto'});
  setActiveNav(href);
  if(history.replaceState)history.replaceState(null,'',href);
}
document.getElementById('nav').addEventListener('click',function(e){
  var a=e.target.closest&&e.target.closest('a');if(!a)return;
  var href=a.getAttribute('href')||'';if(href.charAt(0)!=='#')return;
  if(!document.querySelector(href))return;
  e.preventDefault();goToCat(href,true);
});
// 滚动时高亮跟随当前分类（用 offsetTop 文档坐标累加，抗浏览器缩放；同步计算，无 rAF 节流）
function updateActiveNav(){
  var hd=document.querySelector('header');
  var h=hd.getBoundingClientRect().height;
  var line=h+8;
  var visible=secs.filter(function(s){return s.style.display!=='none';});
  if(!visible.length)return;
  var cur='#'+visible[0].id;
  // 已滚到底部：直接高亮最后一个可见分类（否则最后几个分类被 sticky 头部挡住永远到不了阈值）
  if(window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-2){
    cur='#'+visible[visible.length-1].id;
  }else{
    for(var i=0;i<visible.length;i++){
      // 用 offsetTop 累积文档坐标（相对 #content 或 body），与 scrollY 同坐标系，抗缩放
      var top=0,node=visible[i],content=document.getElementById('content')||document.body;
      while(node&&node!==content&&node!==document.body){
        top+=node.offsetTop;node=node.offsetParent;
      }
      if(top<=window.scrollY+line)cur='#'+visible[i].id;
    }
  }
  setActiveNav(cur);
}
window.addEventListener('scroll',updateActiveNav,{passive:true});
document.documentElement.setAttribute('data-size',state.size);
document.getElementById('sizeSel').value=state.size;
renderCats();applyOrder();applyOverrides();renderFavs();renderCustom();rebuildNav();applyFolds();injectCatOps();applyCatState();bindIcons(document);applyFilter();applySiteMeta();
// 进入页面保持在顶部（常用本就在最前），默认高亮「常用」
// 禁用浏览器滚动恢复，并清掉上次点标签留下的 hash，避免打开时滚到别的分类
if(history.scrollRestoration)history.scrollRestoration='manual';
if(location.hash)history.replaceState(null,'',location.pathname+location.search);
window.scrollTo(0,0);
setActiveNav('#cat-fav');
// ===== 扩展实时同步：以浏览器真实书签为准，双向同步到「其他 / 待整理」=====
(function(){
  if(!window.chrome||!chrome.bookmarks||!chrome.bookmarks.getTree)return;  // 非扩展环境直接跳过
  // 清理旧版本遗留的「未归类」分类（cat-synced）
  var oldSec=document.getElementById('cat-synced');
  if(oldSec){
    oldSec.remove();
    state.order=state.order.filter(function(x){return x!=='cat-synced';});
    state.collapsed=state.collapsed.filter(function(x){return x!=='cat-synced';});
    secs=Array.prototype.slice.call(document.querySelectorAll('#content .cat'));
  }
  var syncTimer=null;
  function scheduleSync(){
    clearTimeout(syncTimer);
    syncTimer=setTimeout(syncNow,1500);   // 延迟，避开收藏气泡尚未点「完成」的阶段
  }
  // 智能分类：按域名 + 标题关键词，匹配到导航页现有分类；匹配不到返回 null
  // 规则顺序即优先级，越具体越靠前
  var CAT_RULES=[
    ['cat-ai',    ['chatgpt','openai','claude','gemini','deepseek','kling','可灵','即梦','jimeng','midjourney','stable diffusion','通义','文心','豆包','copilot','cursor','ai ','aigc','sora','llm','人工智能']],
    ['cat-learn', ['leetcode','力扣','exercism','coursera','udemy','慕课','mooc','编程','教程','刷题','算法','github.com/learn','freecodecamp','w3school','runoob','菜鸟']],
    ['cat-doc',   ['developer.mozilla','mdn','docs.python','docs.oracle','api','参考手册','官方文档','documentation','devdocs','速查','python.org','numpy','react.dev','vuejs','angular']],
    ['cat-sys',   ['docker','kubernetes','k8s','chromium','linux','nginx','ubuntu','centos','github.com/docker','架构','内核','服务器','部署','云原生']],
    ['cat-news',  ['news','bbc','nhk','cnn','reuters','新闻','资讯','日报','晚报','techcrunch','36kr','少数派','infoq','澎湃','环球']],
    ['cat-media', ['bilibili','b站','youtube','youtu.be','爱奇艺','腾讯视频','优酷','netflix','电视剧','电影','动漫','电子书','小说','读书','z-library','annas']],
    ['cat-game',  ['steam','epicgames','steamcommunity','游戏','game','minecraft','原神','英雄联盟','lol','dota','switch','ps5']],
    ['cat-mac',   ['mac','ios','apple','app store','侧载','快捷指令','限免','macos','iphone','ipad']],
    ['cat-design',['figma','sketch','canva','dribbble','behance','设计','配色','图标','素材','ui','ux','psd','字体']],
    ['cat-tool',  ['tool','工具','生成器','在线','convert','json','regex','正则','二维码','qrcode','在线工具','utilities']],
    ['cat-fun',   ['人格测试','趣味测试','mbti','quiz','互动实验','小玩意','16personalities']],
    ['cat-net',   ['网盘','pan.baidu','aliyundrive','google drive','dropbox','onedrive','网络加速','域名查询','whois','dns查询','cloudflare']],
    ['cat-life',  ['taobao','tmall','jd.com','京东','淘宝','拼多多','pinduoduo','amazon','购物','生活','政务','1688','美团','饿了么','12306']]
  ];
  function guessCat(url,title){
    var u=(url||'').toLowerCase(), t=(title||'').toLowerCase();
    for(var i=0;i<CAT_RULES.length;i++){
      var kw=CAT_RULES[i][1];
      for(var j=0;j<kw.length;j++){
        if(u.indexOf(kw[j])>=0 || t.indexOf(kw[j])>=0)return CAT_RULES[i][0];
      }
    }
    return null;
  }
  // 找同名分类：收藏夹文件夹与已有分类重名时直接复用，避免出现两个同名分类
  function findCatByName(nm){
    var found=null;
    (state.cats||[]).forEach(function(c){if(c.name===nm&&state.catDeleted.indexOf(c.id)<0)found=c.id;});
    document.querySelectorAll('#content .cat').forEach(function(sec){
      if(sec.id==='cat-fav'||sec.id==='cat-other'||state.catDeleted.indexOf(sec.id)>=0)return;
      if(getCatName(sec.id)===nm)found=sec.id;
    });
    return found;
  }
  // 新增分类后统一刷新：新分类必须重新 renderCats 才会出现在 DOM 和顶部导航里
  function refreshUI(){
    renderCats();applyOrder();rebuildNav();applyCatState();renderCustom();applyFolds();bindIcons(document);
    secs=Array.prototype.slice.call(document.querySelectorAll('#content .cat'));
    applyFilter();
  }
  function syncNow(){
    chrome.bookmarks.getTree(function(nodes){
      // 收集：真实书签 url / 所在文件夹 / 所有用户文件夹
      var real={}, realFolder={}, folders=[];
      function walk(ns,fid){
        (ns||[]).forEach(function(n){
          if(!n)return;
          if(n.url){
            if(/^https?:\/\//i.test(n.url)){
              real[n.url]=(n.title||'').trim()||hostOf(n.url);
              realFolder[n.url]=fid||null;
            }
            return;
          }
          if(n.children){
            var isRoot=(n.id==='0'||n.id==='1'||n.id==='2');  // 跳过 Chrome 内置根节点
            var cf=isRoot?fid:n.id;
            if(!isRoot&&(n.title||'').trim())folders.push({id:n.id,name:n.title.trim()});
            walk(n.children,cf);
          }
        });
      }
      walk(nodes,null);
      // 分类是否存在：DOM 或 state.cats（首次导入时新分类还没渲染进 DOM）
      function catExists(id){
        if(!id||state.catDeleted.indexOf(id)>=0)return false;
        if(document.getElementById(id))return true;
        return (state.cats||[]).some(function(c){return c.id===id;});
      }
      // 归类优先级：书签所在文件夹 → 关键词智能匹配 → 其他/待整理
      function catFor(url){
        var fid=realFolder[url], cid=fid&&state.folderMap[fid];
        if(catExists(cid))return cid;
        var g=guessCat(url,real[url]);
        if(catExists(g))return g;
        return 'cat-other';
      }
      var changed=false;
      // 1) 文件夹 → 分类：首次加载把已有文件夹变成初始分类，以后新建文件夹也会自动映射
      if(!state.folderMap||typeof state.folderMap!=='object')state.folderMap={};
      folders.forEach(function(f){
        var cid=state.folderMap[f.id];
        if(catExists(cid))return;                      // 已映射且分类还在
        cid=findCatByName(f.name);                      // 与已有分类同名则复用
        if(!cid){
          cid='cat-bm'+f.id;
          if(document.getElementById(cid))cid+='_'+Date.now()+Math.floor(Math.random()*1000);
          state.cats.push({id:cid,name:f.name,emoji:'📁',desc:'来自浏览器收藏夹文件夹'});
          changed=true;
        }
        state.folderMap[f.id]=cid;
      });
      // 2) 移除：之前从书签同步来的卡片，但真实书签里已不存在（用户取消/删除了收藏）
      state.custom=state.custom.filter(function(x){
        if((x.synced||x.desc==='浏览器收藏自动同步') && x.url && !real[x.url]){
          changed=true;return false;
        }
        return true;
      });
      // 3) 添加：真实书签有，但导航页还没有；用户删除过的不再加回
      var have={};
      document.querySelectorAll('.card[data-url]').forEach(function(c){have[c.getAttribute('data-url')]=1;});
      state.custom.forEach(function(x){if(x.url)have[x.url]=1;});
      state.favs.forEach(function(u){have[u]=1;});
      var added=0;
      Object.keys(real).forEach(function(url){
        if(have[url])return;
        if(state.removed.indexOf(url)>=0)return;
        state.custom.push({
          id:'syn'+Date.now()+'_'+(added++),
          name:real[url],
          url:url,
          desc:'浏览器收藏自动同步',
          catId:catFor(url),
          synced:true
        });
        have[url]=1;changed=true;
      });
      // 4) 已存在的卡片归位：新同步卡片跟随书签所在文件夹；
      //    旧数据（只有 desc 标记、没有 synced）做一次性修正，修正后不再覆盖用户手动调整
      state.custom.forEach(function(x){
        if(!x.url||!real[x.url])return;
        var t=catFor(x.url);
        if(x.synced){
          if(x.catId!==t){x.catId=t;changed=true;}
        }else if(x.desc==='浏览器收藏自动同步'&&!x.folderFixed){
          if(x.catId!==t){x.catId=t;x.folderFixed=true;changed=true;}
        }
      });
      if(changed){saveData();refreshUI();}
    });
  }
  syncNow();  // 打开页面立即对齐一次真实书签
  // 书签新增/删除/改名/移动都重新对齐
  ['onCreated','onRemoved','onChanged','onMoved'].forEach(function(ev){
    if(chrome.bookmarks[ev])chrome.bookmarks[ev].addListener(scheduleSync);
  });
})();
// ===== 扩展同步：把 Chrome 新标签页（Google 首页）的常用网站收录到「常用网站」=====
// chrome.topSites 返回的就是新标签页显示的访问次数最多的网站，不需要用户手动收藏
(function(){
  if(!window.chrome||!chrome.topSites||!chrome.topSites.get)return;  // 非扩展环境直接跳过
  function syncTopSites(){
    chrome.topSites.get(function(sites){
      var changed=false;
      (sites||[]).forEach(function(s){
        var url=s&&s.url;
        if(!url||!/^https?:\/\//i.test(url))return;
        // seen 记录：凡是处理过的 topSite 都记下来，避免用户手动移出/删除后被反复加回
        if(state.topSitesSeen.indexOf(url)>=0)return;
        state.topSitesSeen.push(url);changed=true;
        if(state.removed.indexOf(url)>=0)return;         // 用户删除过的不再加回
        if(state.favs.indexOf(url)>=0)return;            // 已经在常用里
        state.favs.push(url);                            // 收录到「常用网站」
        // 记住 Chrome 给的标题，展示真实名称而不是域名
        if(s.title && !state.overrides[url])state.overrides[url]={name:s.title};
      });
      if(changed){saveData();renderFavs();refreshCounts();}
    });
  }
  syncTopSites();  // 打开页面时收录一次
})();
