import {useState} from 'react'
import {ChevronLeft,Clock3,Download,FileText,Folder,Grid2X2,HardDrive,List,Search,Star,Terminal} from 'lucide-react'
const downloads=['kedr.txt','journal.txt']
export function Files({files,initial}:{files:Record<string,string[]>,initial:string}){
 const [category,setCategory]=useState(initial==='downloads'?'downloads':'all')
 const [chosen,setChosen]=useState(initial in files?initial:'')
 const [list,setList]=useState(false),[filter,setFilter]=useState('')
 const names=Object.keys(files).filter(name=>(category!=='downloads'||downloads.includes(name))&&name.toLowerCase().includes(filter.toLowerCase()))
 if(category==='recent')names.reverse()
 const folders=[['all','Документы',Folder],['recent','Недавние',Clock3],['downloads','Загрузки',Download]] as const
 return <div className="os-files">
 <aside><small>Избранное</small>{folders.map(([id,name,Icon])=>
 <button key={id} aria-pressed={category===id} onClick={()=>{setCategory(id);setChosen('');setFilter('')}}><Icon/>{name}</button>)}
 <small>Расположение</small><span><HardDrive/>Мой компьютер</span></aside>
 <section>
 <div className="os-finder-bar"><strong>{folders.find(f=>f[0]===category)?.[1]}</strong>
 <button onClick={()=>setList(!list)} aria-label={list?'Значки':'Список'}>{list?<Grid2X2/>:<List/>}</button>
 <label><Search/><input placeholder="Поиск" aria-label="Поиск файлов" value={filter} onChange={e=>{setFilter(e.target.value);setChosen('')}}/></label></div>
 <div className={'os-items'+(list?' list':'')}>
 {names.map(name=><button key={name} onClick={()=>setChosen(name)} aria-pressed={chosen===name}>
 <i className={name.endsWith('.log')?'os-log':''}>{name.endsWith('.log')?<Terminal/>:<FileText/>}<b>{name.endsWith('.log')?'LOG':'TXT'}</b></i>
 <span>{name}</span></button>)}
 {!names.length&&<p>{filter?'Файлы не найдены':'Здесь появятся загрузки из браузера.'}</p>}
 </div>
 {chosen&&<div className="os-preview"><button aria-label="Закрыть просмотр" onClick={()=>setChosen('')}><ChevronLeft/>{chosen}</button><pre>{files[chosen].join('\n')}</pre></div>}
 <footer><Star/> Миша  /  {folders.find(f=>f[0]===category)?.[1]} · {names.length}</footer>
 </section>
 </div>
}
