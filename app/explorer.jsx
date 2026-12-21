"use client"
import React,{useEffect,useRef,useState} from 'react'
import {FileText,FilePlus2,Folder,FolderOpen,FolderPlus,FolderInput,ChevronRight,ChevronsDownUp,ChevronsUpDown,Search,Ellipsis,Trash2,BookOpen,ArchiveRestore,X,PenLine,Download,Upload,Files,ArrowUpRight,LockKeyhole} from 'lucide-react'

const plain=id=>String(id||'').replace(/^doc\//,'')
const title=s=>String(s||'').replace(/\s+/g,' ').trim()
const lower=s=>title(s).toLowerCase()
const folder=id=>/^folder-\d+$/.test(id)
const dragKey='application/x-bestplorer-file'
function ancestors(d,id) {
  const out=[],seen=new Set([id])
  while(id){
    id=d['parent-'+id]
    if(!folder(id)||!d[id]||seen.has(id))break
    out.push(id);seen.add(id)
  }
  return out
}
export function isTrashed(s,key){
  const d=s?.decisions||{},id=plain(key)
  return [id,...ancestors(d,id)].some(k=>d['trash-'+k]==='1')
}
function Modal({label,close,children}){
  const ref=useRef(null)
  useEffect(()=>{
    const dialog=ref.current
    dialog.showModal()
    dialog.querySelector('input,select')?.focus()
    return ()=>dialog.close()
  },[])
  return <dialog ref={ref} className="ex-popup" aria-label={label} onCancel={close}
    onClick={e=>{if(e.target===ref.current)close()}}>
    <div>
      <div className="ex-heading"><strong>{label}</strong><Tool label="Close" icon={X} onClick={close}/></div>
      {children}
    </div>
  </dialog>
}
function Tool({label,icon:Icon,...props}){
  return <button type="button" className="ex-tool" title={label} aria-label={label} {...props}><Icon/></button>
}
function download(entry){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([entry.body||''],{type:'text/markdown;charset=utf-8'}))
  a.download='Note '+entry.name.replace(/[\\/:*?"<>|]/g,'-')+'.md'
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function forest(s,docs){
  const d=s.decisions
  const items=[
    ...Object.keys(d).filter(k=>folder(k)&&title(d[k])).map(id=>({id,name:d[id],folder:true})),
    ...docs.map(doc=>({id:plain(doc.id),name:doc.t,body:doc.body,url:doc.id,folder:false}))
  ]
  const by=new Map(items.map(item=>[item.id,item]))
  const children=new Map()
  const trash=[]
  for(const item of items){
    item.path=ancestors(d,item.id)
    // Imported malformed cycles are displayed at the root so they can be repaired.
    item.parent=d['parent-'+(item.path.at(-1)||item.id)]===item.id?'':item.path[0]||''
    item.trashed=isTrashed(s,item.id)
    if(d['trash-'+item.id]==='1')trash.push(item)
    if(item.trashed)continue
    if(!children.has(item.parent))children.set(item.parent,[])
    children.get(item.parent).push(item)
  }
  for(const entries of children.values())entries.sort((a,b)=>Number(b.folder)-Number(a.folder)||a.name.localeCompare(b.name,undefined,{numeric:true}))
  return {items,by,children,trash}
}

export function Explorer({s,update,docs=[],pages=[],go,openNote,compact=false,route,renameNote}){
  const d=s.decisions
  const {items,by,children,trash}=forest(s,docs)
  const [collapsed,fold]=useState({}),[query,filter]=useState(''),[modal,show]=useState(null)
  const [val,setVal]=useState(''),[hover,highlight]=useState(null),[message,tell]=useState('')
  const importer=useRef(null),destination=useRef(''),latest=useRef()
  latest.current={s,docs,pages,go,update}
  const current=plain(route), currentPath=by.get(current)?.path.join('/')||''
  const folders=items.filter(x=>x.folder&&!x.trashed)
  const words=lower(query).split(' ').filter(Boolean)
  const matches=t=>words.every(word=>t.toLowerCase().includes(word))
  const keep=new Set()
  for(const item of items)if(!item.trashed&&matches(item.name+' '+(item.body||''))){
    keep.add(item.id)
    item.path.forEach(id=>keep.add(id))
  }
  const refs=pages.filter(p=>!p.id.startsWith('doc/')&&!['explorer','settings','notes','bookmarks'].includes(p.id)&&matches(p.t))
  const menuItem=by.get(modal?.id)
  function notify(msg){tell(msg)}
  useEffect(()=>{if(message){const timer=setTimeout(()=>tell(''),3800);return ()=>clearTimeout(timer)}},[message])
  useEffect(()=>{
    if(currentPath)expand(currentPath.split('/'))
  },[current,currentPath])
  function expand(ids){fold(prev=>({...prev,...Object.fromEntries(ids.map(id=>[id,false]))}))}
  function toggle(id){fold(prev=>({...prev,[id]:!prev[id]}))}
  function close(){show(null);setVal('')}
  function ask(action,id=''){
    const item=by.get(id)
    setVal(action==='rename'?item.name:action==='move'?item.parent:'')
    show({action,id})
  }
  const siblings=(parent,id,name)=>(children.get(parent)||[]).some(x=>x.id!==id&&x.folder&&lower(x.name)===lower(name))
  function available(parent,id,name){
    let next=name,n=1
    while(siblings(parent,id,next))next=name.slice(0,81)+' ('+(++n)+')'
    return next
  }
  function commit(decisions,info){
    if(JSON.stringify({...s,decisions}).length>590000){close();notify('Workspace full. Back up your files before continuing.');return}
    update({decisions});close();notify(info)
  }
  function createOrRename(e){
    e.preventDefault()
    const editing=modal.action==='rename',parent=editing?menuItem.parent:modal.id
    const name=title(val)
    if(!name||siblings(parent,editing?modal.id:'',name))return
    let id=editing?modal.id:'folder-'+Date.now()
    if(!editing&&d[id])return
    const next={...d,[id]:name}
    if(parent)next['parent-'+id]=parent
    expand([parent,...ancestors(next,id)]);filter('')
    commit(next,editing?'Folder renamed':'Folder created')
  }
  function canMove(x,parent){
    const target=by.get(parent)
    return !!x&&!x.trashed&&x.id!==parent&&x.parent!==parent&&(!parent||
      (target?.folder&&!target.trashed&&!target.path.includes(x.id)))
  }
  function move(x,parent){
    if(!canMove(x,parent))return notify('Choose a different folder outside this item.')
    const next={...d}
    if(parent)next['parent-'+x.id]=parent
    else delete next['parent-'+x.id]
    if(x.folder)next[x.id]=available(parent,x.id,x.name)
    expand([parent,...ancestors(next,x.id)]);filter('')
    commit(next,'Moved to '+(by.get(parent)?.name||'My files'))
  }
  function bin(item,restore=false){
    const next={...d},key='trash-'+item.id
    if(restore){
      delete next[key]
      const parent=isTrashed(s,item.parent)?'':item.parent
      if(!parent)delete next['parent-'+item.id]
      if(item.folder)next[item.id]=available(parent,item.id,item.name)
      expand([parent,...ancestors(next,item.id)])
    }else{
      next[key]='1'
      fold(prev=>({...prev,showtrash:true}))
    }
    filter('')
    commit(next,restore?'Restored to My files':'Moved to Trash')
    if(!restore&&(item.id===current||by.get(current)?.path.includes(item.id)))go('explorer')
  }
  function dropZone(id){
    const valid=e=>Array.from(e.dataTransfer.types).includes(dragKey)
    return {
      onDragOver:e=>{if(valid(e)){e.preventDefault();e.dataTransfer.dropEffect='move';highlight(id)}},
      onDragLeave:e=>{if(!e.currentTarget.contains(e.relatedTarget))highlight(null)},
      onDrop:e=>{if(!valid(e))return;e.preventDefault();e.stopPropagation();highlight(null);move(by.get(e.dataTransfer.getData(dragKey)),id)}
    }
  }
  function requestImport(parent=''){destination.current=parent;close();importer.current.click()}
  async function importNote(e){
    const file=e.target.files[0];e.target.value=''
    if(!file)return
    if(!/\.(md|markdown)$/i.test(file.name)||file.size>96000)return notify('Choose a Markdown file up to 24,000 characters.')
    try{
      const body=await file.text()
      if(body.length>24000||body.includes('\0'))return notify('Use a text note up to 24,000 characters.')
      const {s:now,docs:notes,pages:all,go:navigate,update:write}=latest.current
      const taken=new Set([...notes,...all].flatMap(p=>[lower(p.t),lower(p.id)]))
      const stem=title(file.name.replace(/\.[^.]+$/,'').replace(/[\[\]|]/g,'')).slice(0,81)||'Imported note'
      let name=stem,n=1
      while(taken.has(lower(name)))name=stem+' ('+(++n)+')'
      const id='note-'+Date.now(),parent=destination.current
      if(now.decisions[id])return notify('Please retry importing this file.')
      const patch={decisions:{...now.decisions,[id]:name},notes:{...now.notes,[id]:body}}
      if(parent&&now.decisions[parent]&&!isTrashed(now,parent))patch.decisions['parent-'+id]=parent
      if(JSON.stringify({...now,...patch}).length>590000)return notify('There is not enough room for this note.')
      write(patch);filter('');navigate('doc/'+id)
    }catch{notify('Could not read that Markdown file.')}
  }
  function row(item,depth=0){
    if(!keep.has(item.id))return null
    const entries=children.get(item.id)||[]
    const open=words.length>0||!collapsed[item.id]
    const Icon=item.folder?(open?FolderOpen:Folder):FileText
    const name=item.name
    return <React.Fragment key={item.id}>
      <div className="ex-row" data-drop={hover===item.id} data-current={current===item.id}
        style={{'--indent':Math.min(depth,compact?4:9)*(compact?11:16)+'px'}}
        draggable onDragStart={e=>{e.dataTransfer.setData(dragKey,item.id);e.dataTransfer.effectAllowed='move'}}
        onDragEnd={()=>highlight(null)} {...(item.folder?dropZone(item.id):{})}
        onContextMenu={e=>{e.preventDefault();ask('options',item.id)}}>
        <button className="ex-main" type="button" title={name} aria-expanded={item.folder?open:undefined}
          aria-current={current===item.id?'page':undefined} onClick={()=>item.folder?toggle(item.id):go(item.url)}>
          {item.folder?<ChevronRight className="ex-caret"/>:<span className="ex-spacer"/>}
          <Icon/><span className="ex-name">{name}</span>
          {!compact&&<small>{item.folder?entries.length+' item'+(entries.length===1?'':'s'):'Markdown'}</small>}
        </button>
        <Tool label={'Options for '+name} icon={Ellipsis} onClick={()=>ask('options',item.id)}/>
      </div>
      {item.folder&&open&&entries.map(x=>row(x,depth+1))}
    </React.Fragment>
  }
  const action=modal?.action,folderName=action==='rename',parent=folderName?menuItem?.parent:modal?.id
  const duplicate=['new','rename'].includes(action)&&siblings(parent,folderName?menuItem?.id:'',val)
  const choices=menuItem?folders.filter(x=>canMove(menuItem,x.id)):[]
  const count=items.filter(x=>!x.folder&&!x.trashed).length
  const visibleTrash=trash.filter(x=>matches(x.name))
  const libraryOpen=words.length>0||!!collapsed.library
  const trashOpen=words.length>0||!!collapsed.showtrash
  return <div className={'bp-explorer'+(compact?' ex-compact':'')}>
    <div className="ex-heading">
      {compact?<button type="button" className="ex-open" onClick={()=>go('explorer')} title="Open Files">Files<ArrowUpRight/></button>:<h1>Files</h1>}
      <Tool label="Import Markdown" icon={Upload} onClick={()=>requestImport()}/>
      <Tool label="New folder" icon={FolderPlus} onClick={()=>ask('new')}/>
      <button className="ex-tool" type="button" aria-label="New note" title="New note" onClick={()=>openNote('')}><FilePlus2/>{!compact&&'New note'}</button>
    </div>
    <input type="file" hidden ref={importer} accept=".md,.markdown" onChange={importNote}/>
    <label className="ex-search"><Search/><input type="search" aria-label="Filter files" placeholder={compact?'Filter files':'Search files and note contents'} value={query} onChange={e=>filter(e.target.value)}/></label>
    <div className="ex-status" role="status">{message}</div>
    <div className="ex-scroll">
      <div className="ex-section" data-drop={hover===''} {...dropZone('')}>
        <Files/>My files <small>{count}</small>
        {folders.length>0&&<Tool label={folders.every(f=>collapsed[f.id])?'Expand all folders':'Collapse all folders'}
          icon={folders.every(f=>collapsed[f.id])?ChevronsUpDown:ChevronsDownUp} onClick={()=>{
            const shallFold=!folders.every(f=>collapsed[f.id])
            fold({...collapsed,...Object.fromEntries(folders.map(x=>[x.id,shallFold]))});filter('')
          }}/>}
      </div>
      {(children.get('')||[]).map(x=>row(x))}
      {!keep.size&&<div className="ex-empty">{words.length?'No matching files.':<><button type="button" onClick={()=>openNote('')}>Create a note</button> or <button type="button" onClick={()=>ask('new')}>add a folder</button>.</>}</div>}
      <button type="button" className="ex-section" aria-expanded={libraryOpen} onClick={()=>{if(words.length)filter('');fold({...collapsed,library:!libraryOpen})}}>
        <BookOpen/>Handbook <LockKeyhole className="ex-lock" aria-label="Read only"/><ChevronRight className="ex-caret"/>
      </button>
      {libraryOpen&&refs.map(p=><button type="button" className="ex-ref" title={p.t} key={p.id} onClick={()=>go(p.id)}><FileText/><span className="ex-name">{p.t}</span></button>)}
      {libraryOpen&&!refs.length&&<div className="ex-empty">No matching pages.</div>}
      <button type="button" className="ex-section" aria-expanded={trashOpen} onClick={()=>{if(words.length)filter('');fold({...collapsed,showtrash:!trashOpen})}}>
        <Trash2/>Trash <small>{trash.length}</small><ChevronRight className="ex-caret"/>
      </button>
      {trashOpen&&visibleTrash.map(x=><div key={x.id} className="ex-row ex-deleted">{x.folder?<Folder/>:<FileText/>}<span className="ex-name" title={x.name}>{x.name}</span><Tool label={'Restore '+x.name} icon={ArchiveRestore} onClick={()=>bin(x,true)}/></div>)}
      {trashOpen&&!visibleTrash.length&&<div className="ex-empty">{words.length?'No matches in Trash.':'Trash is empty.'}</div>}
    </div>
    {modal&&(menuItem||action==='new')&&<Modal key={action} label={({options:menuItem?.name,new:'New folder',rename:'Rename folder',move:'Move to',trash:'Move to Trash?'})[action]} close={close}>
      {action==='options'&&<>
        {menuItem.folder?<><button onClick={()=>{close();expand([menuItem.id]);openNote(menuItem.id)}}><FilePlus2/>New note</button>
          <button onClick={()=>ask('new',menuItem.id)}><FolderPlus/>New folder</button>
          <button onClick={()=>requestImport(menuItem.id)}><Upload/>Import Markdown</button></>:
          <button onClick={()=>{download(menuItem);close()}}><Download/>Download Markdown</button>}
        <button onClick={()=>{if(menuItem.folder)ask('rename',menuItem.id);else{close();renameNote(menuItem.url)}}}><PenLine/>Rename</button>
        <button disabled={!menuItem.parent&&!choices.length} onClick={()=>ask('move',menuItem.id)}><FolderInput/>Move to…</button>
        <button className="ex-danger" onClick={()=>ask('trash',menuItem.id)}><Trash2/>Move to Trash</button>
      </>}
      {['new','rename'].includes(action)&&<form onSubmit={createOrRename}>
        <label>Folder name<input required maxLength={90} autoFocus value={val} onChange={e=>setVal(e.target.value)}/></label>
        {duplicate&&<small role="alert">That folder already exists here.</small>}
        <button disabled={!title(val)||duplicate}>{folderName?'Save name':'Create folder'}</button>
      </form>}
      {action==='move'&&<form onSubmit={e=>{e.preventDefault();move(menuItem,val)}}>
        <label>Destination<select value={val} onChange={e=>setVal(e.target.value)}>
          <option value={menuItem.parent} disabled>Choose a folder</option>
          {menuItem.parent&&<option value="">My files</option>}
          {choices.map(x=><option key={x.id} value={x.id}>{[...x.path].reverse().map(k=>d[k]).concat(x.name).join(' / ')}</option>)}
        </select></label>
        <button disabled={!canMove(menuItem,val)}>Move</button>
      </form>}
      {action==='trash'&&<><p>You can restore <strong>{menuItem.name}</strong>{menuItem.folder?' and its contents':''} from Trash.</p>
        <button className="ex-danger" onClick={()=>bin(menuItem)}><Trash2/>Move to Trash</button></>}
    </Modal>}
  </div>
}
