;(function(){
  const qs=s=>document.querySelector(s)
  const qsa=s=>Array.from(document.querySelectorAll(s))
  const uid=()=>Math.random().toString(36).slice(2)+Date.now().toString(36)
  const dom={
    themeToggle:qs('#themeToggle'),
    clearAll:qs('#clearAll'),
    newTitle:qs('#newTitle'),
    newDesc:qs('#newDesc'),
    newDue:qs('#newDue'),
    newPriority:qs('#newPriority'),
    newTags:qs('#newTags'),
    addTask:qs('#addTask'),
    searchInput:qs('#searchInput'),
    statusFilter:qs('#statusFilter'),
    priorityFilter:qs('#priorityFilter'),
    sortBy:qs('#sortBy'),
    groupByStatus:qs('#groupByStatus'),
    bulkBar:qs('#bulkBar'),
    selectedCount:qs('#selectedCount'),
    bulkDoing:qs('#bulkDoing'),
    bulkDone:qs('#bulkDone'),
    bulkDelete:qs('#bulkDelete'),
    bulkClear:qs('#bulkClear'),
    board:qs('#board'),
    countAll:qs('#countAll'),
    countTodo:qs('#countTodo'),
    countDoing:qs('#countDoing'),
    countDone:qs('#countDone')
  }
  const storeKey='todo.rich.v1'
  const prefKey='todo.pref.v1'
  const state={tasks:[],pref:{theme:null,sortBy:'order',groupByStatus:false,filters:{status:'all',priority:'all',q:''}},select:new Set(),drag:{id:null},now:Date.now()}
  function load(){
    try{const raw=localStorage.getItem(storeKey);if(raw)state.tasks=JSON.parse(raw)}catch(e){}
    try{const raw=localStorage.getItem(prefKey);if(raw)state.pref=Object.assign(state.pref,JSON.parse(raw))}catch(e){}
    const mapOld={urgent:'iu',high:'in',normal:'nn'}
    state.tasks.forEach(t=>{if(mapOld[t.priority])t.priority=mapOld[t.priority]})
    if(state.pref&&state.pref.filters&&mapOld[state.pref.filters.priority])state.pref.filters.priority=mapOld[state.pref.filters.priority]
    if(state.pref.theme==='light')document.documentElement.setAttribute('data-theme','light')
    if(state.pref.sortBy)dom.sortBy.value=state.pref.sortBy
    if(typeof state.pref.groupByStatus==='boolean')dom.groupByStatus.checked=state.pref.groupByStatus
    dom.statusFilter.value=state.pref.filters.status||'all'
    dom.priorityFilter.value=state.pref.filters.priority||'all'
    dom.searchInput.value=state.pref.filters.q||''
  }
  function persist(){localStorage.setItem(storeKey,JSON.stringify(state.tasks))}
  function persistPref(){localStorage.setItem(prefKey,JSON.stringify(state.pref))}
  function addTask(input){
    const t={
      id:uid(),
      title:(input.title||'').trim(),
      description:(input.description||'').trim(),
      due:input.due||'',
      priority:input.priority||'in',
      tags:(input.tags||[]).map(x=>x.trim()).filter(Boolean),
      status:'todo',
      createdAt:Date.now(),
      completedAt:null,
      order:state.tasks.length?Math.max(...state.tasks.map(x=>x.order||0))+1:1
    }
    if(!t.title)return
    state.tasks.push(t);persist();render()
  }
  function updateTask(id,patch){
    const i=state.tasks.findIndex(x=>x.id===id);if(i<0)return
    const t=state.tasks[i]
    const n=Object.assign({},t,patch)
    state.tasks.splice(i,1,n)
    persist();render()
  }
  function removeTask(id){state.tasks=state.tasks.filter(x=>x.id!==id);state.select.delete(id);persist();render()}
  function clearAll(){state.tasks=[];state.select.clear();persist();render()}
  function toggleTheme(){
    if(document.documentElement.getAttribute('data-theme')==='light'){document.documentElement.removeAttribute('data-theme');state.pref.theme='dark'}
    else{document.documentElement.setAttribute('data-theme','light');state.pref.theme='light'}
    persistPref()
  }
  function parseTags(str){return (str||'').split(',').map(s=>s.trim()).filter(Boolean)}
  function applyFilters(list){
    const f=state.pref.filters
    let arr=list
    if(f.status!=='all')arr=arr.filter(x=>x.status===f.status)
    if(f.priority!=='all')arr=arr.filter(x=>x.priority===f.priority)
    if(f.q){const q=f.q.toLowerCase();arr=arr.filter(x=>x.title.toLowerCase().includes(q)||x.tags.some(t=>t.toLowerCase().includes(q)))}
    return arr
  }
  function cmpPriority(a){return a==='iu'?4:a==='in'?3:a==='ui'?2:1}
  function applySort(list){
    const s=state.pref.sortBy
    const arr=[...list]
    if(s==='created')arr.sort((a,b)=>b.createdAt-a.createdAt)
    else if(s==='due')arr.sort((a,b)=>(a.due||'').localeCompare(b.due||''))
    else if(s==='priority')arr.sort((a,b)=>cmpPriority(b.priority)-cmpPriority(a.priority))
    else if(s==='title')arr.sort((a,b)=>a.title.localeCompare(b.title))
    else arr.sort((a,b)=>(a.order||0)-(b.order||0))
    return arr
  }
  function groupByStatus(list){
    const map={todo:[],doing:[],done:[]}
    list.forEach(x=>{map[x.status].push(x)})
    return map
  }
  function fmtDate(d){if(!d)return'';return d}
  function render(){
    const counts={all:state.tasks.length,todo:0,doing:0,done:0}
    state.tasks.forEach(x=>{counts[x.status]++})
    dom.countAll.textContent=String(counts.all)
    dom.countTodo.textContent=String(counts.todo)
    dom.countDoing.textContent=String(counts.doing)
    dom.countDone.textContent=String(counts.done)
    const list=applySort(applyFilters(state.tasks))
    dom.board.innerHTML=''
    if(dom.groupByStatus.checked){
      const grouped=groupByStatus(list)
      const order=['todo','doing','done']
      const titleMap={todo:'待办',doing:'进行中',done:'已完成'}
      order.forEach(k=>{
        const box=document.createElement('section');box.className='group'
        const h=document.createElement('div');h.className='group-title';h.textContent=titleMap[k]
        box.appendChild(h)
        grouped[k].forEach(t=>box.appendChild(renderCard(t)))
        dom.board.appendChild(box)
      })
    }else{
      list.forEach(t=>dom.board.appendChild(renderCard(t)))
    }
    const selCount=state.select.size
    dom.selectedCount.textContent=String(selCount)
    dom.bulkBar.classList.toggle('hidden',selCount===0)
  }
  function renderCard(t){
    const el=document.createElement('article');el.className='card';el.dataset.id=t.id;el.draggable=true
    const drag=document.createElement('div');drag.className='drag';drag.textContent='⠿'
    const left=document.createElement('div');left.className='list-select'
    const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.className='check';checkbox.checked=state.select.has(t.id)
    const titleWrap=document.createElement('div')
    const title=document.createElement('div');title.className='title';title.textContent=t.title
    const desc=document.createElement('div');desc.className='desc';desc.textContent=t.description||'';if(!t.description)desc.classList.add('hidden')
    const meta=document.createElement('div');meta.className='meta'
    if(t.due){const b=document.createElement('span');b.className='badge';const today=new Date().toISOString().slice(0,10);if(t.due<today&&t.status!=='done')b.classList.add('danger');else if(t.due===today)b.classList.add('warn');b.textContent='到期 '+fmtDate(t.due);meta.appendChild(b)}
    const p=document.createElement('span');p.className='badge';if(t.priority==='iu')p.classList.add('danger');else if(t.priority==='ui')p.classList.add('warn');else if(t.priority==='in')p.classList.add('ok');p.textContent=t.priority==='iu'?'重要紧急':t.priority==='in'?'重要不紧急':t.priority==='ui'?'紧急不重要':'不重要不紧急';meta.appendChild(p)
    if(t.tags&&t.tags.length){const tags=document.createElement('div');tags.className='tags';t.tags.forEach(x=>{const tg=document.createElement('span');tg.className='tag';tg.textContent=x;tags.appendChild(tg)});meta.appendChild(tags)}
    titleWrap.appendChild(title);titleWrap.appendChild(desc);titleWrap.appendChild(meta)
    left.appendChild(checkbox)
    el.appendChild(drag);el.appendChild(left);el.appendChild(titleWrap)
    const actions=document.createElement('div');actions.className='actions'
    const status=document.createElement('select');status.className='status'
    ;[['todo','待办'],['doing','进行中'],['done','完成']].forEach(([v,l])=>{const o=document.createElement('option');o.value=v;o.textContent=l;status.appendChild(o)})
    status.value=t.status
    const edit=document.createElement('button');edit.className='text-btn';edit.textContent='编辑'
    const del=document.createElement('button');del.className='text-btn dangerous';del.textContent='删除'
    actions.appendChild(status);actions.appendChild(edit);actions.appendChild(del)
    el.appendChild(actions)
    checkbox.addEventListener('change',e=>{if(e.target.checked)state.select.add(t.id);else state.select.delete(t.id);render()})
    status.addEventListener('change',e=>{
      const v=e.target.value
      const patch={status:v}
      if(v==='done'&&!t.completedAt)patch.completedAt=Date.now()
      if(v!=='done')patch.completedAt=null
      updateTask(t.id,patch)
    })
    del.addEventListener('click',()=>removeTask(t.id))
    edit.addEventListener('click',()=>openEditor(t))
    el.addEventListener('dragstart',e=>{state.drag.id=t.id;el.classList.add('ghost')})
    el.addEventListener('dragend',e=>{state.drag.id=null;el.classList.remove('ghost')})
    el.addEventListener('dragover',e=>{e.preventDefault();el.classList.add('ghost')})
    el.addEventListener('dragleave',e=>{el.classList.remove('ghost')})
    el.addEventListener('drop',e=>{
      e.preventDefault()
      el.classList.remove('ghost')
      const fromId=state.drag.id
      if(!fromId||fromId===t.id)return
      const arr=applySort(applyFilters(state.tasks))
      const fromIndex=arr.findIndex(x=>x.id===fromId)
      const toIndex=arr.findIndex(x=>x.id===t.id)
      if(fromIndex<0||toIndex<0)return
      if(state.pref.sortBy!=='order'){state.pref.sortBy='order';dom.sortBy.value='order';persistPref()}
      const ords=arr.map(x=>x.order||0)
      ords.sort((a,b)=>a-b)
      const base=ords[0]||0
      arr.forEach((x,i)=>{x.order=base+i+1})
      const moving=arr.splice(fromIndex,1)[0]
      arr.splice(toIndex,0,moving)
      arr.forEach((x,i)=>{const idx=state.tasks.findIndex(y=>y.id===x.id);if(idx>=0)state.tasks[idx].order=base+i+1})
      persist();render()
    })
    return el
  }
  function openEditor(t){
    const root=document.createElement('div')
    root.style.position='fixed'
    root.style.inset='0'
    root.style.background='rgba(0,0,0,.4)'
    root.style.display='grid'
    root.style.placeItems='center'
    const panel=document.createElement('div')
    panel.style.width='min(600px,92vw)'
    panel.style.background='var(--panel)'
    panel.style.border='1px solid var(--border)'
    panel.style.borderRadius='14px'
    panel.style.padding='16px'
    panel.style.boxShadow='var(--shadow)'
    const title=document.createElement('input');title.type='text';title.value=t.title;title.style.width='100%';title.style.height='40px';title.style.borderRadius='12px';title.style.border='1px solid var(--border)';title.style.background='var(--panel-2)';title.style.color='var(--text)';title.style.padding='0 12px'
    const desc=document.createElement('textarea');desc.value=t.description||'';desc.rows=4;desc.style.width='100%';desc.style.borderRadius='12px';desc.style.border='1px solid var(--border)';desc.style.background='var(--panel-2)';desc.style.color='var(--text)';desc.style.padding='10px 12px';desc.style.marginTop='8px'
    const row=document.createElement('div');row.style.display='grid';row.style.gridTemplateColumns='1fr 1fr 1fr';row.style.gap='8px';row.style.marginTop='8px'
    const due=document.createElement('input');due.type='date';due.value=t.due||''
    const pr=document.createElement('select');[['in','重要不紧急'],['iu','重要紧急'],['ui','紧急不重要'],['nn','不重要不紧急']].forEach(([v,l])=>{const o=document.createElement('option');o.value=v;o.textContent=l;pr.appendChild(o)});pr.value=t.priority
    const tags=document.createElement('input');tags.type='text';tags.placeholder='标签，逗号分隔';tags.value=(t.tags||[]).join(',')
    ;[due,pr,tags].forEach(x=>{x.style.height='40px';x.style.borderRadius='12px';x.style.border='1px solid var(--border)';x.style.background='var(--panel-2)';x.style.color='var(--text)';x.style.padding='0 12px'})
    row.appendChild(due);row.appendChild(pr);row.appendChild(tags)
    const actions=document.createElement('div');actions.style.display='flex';actions.style.justifyContent='flex-end';actions.style.gap='8px';actions.style.marginTop='12px'
    const cancel=document.createElement('button');cancel.className='text-btn';cancel.textContent='取消'
    const save=document.createElement('button');save.className='primary';save.textContent='保存'
    actions.appendChild(cancel);actions.appendChild(save)
    panel.appendChild(title);panel.appendChild(desc);panel.appendChild(row);panel.appendChild(actions)
    root.appendChild(panel);document.body.appendChild(root)
    function close(){root.remove()}
    cancel.addEventListener('click',close)
    root.addEventListener('click',e=>{if(e.target===root)close()})
    save.addEventListener('click',()=>{
      const patch={title:title.value.trim(),description:desc.value.trim(),due:due.value,priority:pr.value,tags:parseTags(tags.value)}
      if(!patch.title){close();return}
      updateTask(t.id,patch);close()
    })
  }
  dom.addTask.addEventListener('click',()=>{
    addTask({title:dom.newTitle.value,description:dom.newDesc.value,due:dom.newDue.value,priority:dom.newPriority.value,tags:parseTags(dom.newTags.value)})
    dom.newTitle.value='';dom.newDesc.value='';dom.newDue.value='';dom.newPriority.value='in';dom.newTags.value=''
    dom.newTitle.focus()
  })
  dom.newTitle.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();dom.addTask.click()}})
  dom.searchInput.addEventListener('input',e=>{state.pref.filters.q=e.target.value.trim();persistPref();render()})
  dom.statusFilter.addEventListener('change',e=>{state.pref.filters.status=e.target.value;persistPref();render()})
  dom.priorityFilter.addEventListener('change',e=>{state.pref.filters.priority=e.target.value;persistPref();render()})
  dom.sortBy.addEventListener('change',e=>{state.pref.sortBy=e.target.value;persistPref();render()})
  dom.groupByStatus.addEventListener('change',e=>{state.pref.groupByStatus=e.target.checked;persistPref();render()})
  dom.bulkDoing.addEventListener('click',()=>{state.select.forEach(id=>updateTask(id,{status:'doing'}));state.select.clear();render()})
  dom.bulkDone.addEventListener('click',()=>{state.select.forEach(id=>updateTask(id,{status:'done',completedAt:Date.now()}));state.select.clear();render()})
  dom.bulkDelete.addEventListener('click',()=>{state.select.forEach(id=>removeTask(id));state.select.clear();render()})
  dom.bulkClear.addEventListener('click',()=>{state.select.clear();render()})
  dom.themeToggle.addEventListener('click',toggleTheme)
  dom.clearAll.addEventListener('click',()=>{if(state.tasks.length===0)return;clearAll()})
  document.addEventListener('keydown',e=>{
    if(e.key==='/'&&document.activeElement.tagName!=='INPUT'&&document.activeElement.tagName!=='TEXTAREA'){e.preventDefault();dom.searchInput.focus()}
    if(e.key.toLowerCase()==='n'&&document.activeElement.tagName!=='INPUT'&&document.activeElement.tagName!=='TEXTAREA'){e.preventDefault();dom.newTitle.focus()}
    if(e.key.toLowerCase()==='d'&&document.activeElement.tagName!=='INPUT'&&document.activeElement.tagName!=='TEXTAREA'){e.preventDefault();toggleTheme()}
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='a'){e.preventDefault();applySort(applyFilters(state.tasks)).forEach(t=>state.select.add(t.id));render()}
  })
  load();render()
  if(state.tasks.length===0){
    addTask({title:'欢迎使用待办清单',description:'开始添加你的第一条任务',priority:'in',tags:['开始']})
    addTask({title:'支持搜索、筛选、排序与分组',priority:'nn'})
    addTask({title:'拖拽卡片进行排序',priority:'iu'})
  }
})()
