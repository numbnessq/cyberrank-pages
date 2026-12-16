import {run,type Case,type Shell} from './terminal'
import {useState} from 'react'
import {ChevronLeft,Clock3,Download,FileText,Folder,Grid2X2,HardDrive,List,Search,Star,Terminal} from 'lucide-react'
const downloads=['kedr.txt','journal.txt']
type Mission={c:Case,s:Shell,save:(s:Shell)=>void,finish:()=>void}
export function Files({files,initial,mission}:{files:Record<string,string[]>,initial:string,mission?:Mission}){
 const [category,setCategory]=useState(initial==='downloads'?'downloads':'all')
 const [chosen,setChosen]=useState(initial in files?initial:'')
 const [list,setList]=useState(false),[filter,setFilter]=useState('')
 const [feedback,message]=useState('')
 function select(name:string){
 setChosen(name);message('')
 if(mission&&name==='orders/'+mission.c.job+'.txt'&&mission.s.proof.includes('route')){
 mission.save({...mission.s,proof:[...new Set([...mission.s.proof,'order'])]})
 }
 }
 function pick(row:string){
 if(!mission)return
 const {c,s,save}=mission
 if(row!==c.route){message('Эта строка для машины '+row.split(/\s+/)[1]+'. Найди '+c.car+' во второй колонке.');return}
 save({...s,proof:[...new Set([...s.proof,'route','order'])]})
 setChosen('orders/'+c.job+'.txt');message('')
 }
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
 {mission&&<div className="os-instruction"><strong>Даня · </strong>{mission.s.done?'Рейс принят. Возвращайся к машине.':!mission.s.proof.includes('route')?'Открой rides.log. Найди '+mission.c.car+' во второй колонке и нажми на эту строку.':mission.s.proof.includes('order')?'Сверь маршрут и сумму. Прими заказ в файле '+mission.c.job+'.txt.':'Открой orders/'+mission.c.job+'.txt.'}
 {(!mission.s.proof.includes('route')||chosen!=='orders/'+mission.c.job+'.txt')&&<button onClick={()=>mission.s.done?mission.finish():select(mission.s.proof.includes('route')?'orders/'+mission.c.job+'.txt':'rides.log')}>{mission.s.done?'В путь':mission.s.proof.includes('route')?'Открыть заявку':'Открыть журнал'}</button>}</div>}
 <div className={'os-items'+(list?' list':'')}>
 {names.map(name=><button key={name} onClick={()=>select(name)} aria-pressed={chosen===name}>
 <i className={name.endsWith('.log')?'os-log':''}>{name.endsWith('.log')?<Terminal/>:<FileText/>}<b>{name.endsWith('.log')?'LOG':'TXT'}</b></i>
 <span>{name}</span></button>)}
 {!names.length&&<p>{filter?'Файлы не найдены':'Здесь появятся загрузки из браузера.'}</p>}
 </div>
 {chosen&&<div className="os-preview"><button aria-label="Закрыть просмотр" onClick={()=>setChosen('')}><ChevronLeft/>{chosen}</button>{mission&&chosen==='rides.log'?<div className="os-rides">
 <div><span>Рейс</span><span>Машина</span><span>Маршрут</span><span>₽</span></div>
 {files[chosen].map(row=><button key={row} onClick={()=>pick(row)}>{row.split(/  +/).map((field,i)=><span key={i}>{field}</span>)}</button>)}
 <output>{feedback}</output>
 </div>:<><pre>{files[chosen].join('\n')}</pre>
 {mission&&chosen==='orders/'+mission.c.job+'.txt'&&mission.s.proof.includes('order')&&<button className="os-take" onClick={()=>mission.s.done?mission.finish():mission.save(run(mission.c,mission.s,'take '+mission.c.job,false))}>{mission.s.done?'В путь':'Принять рейс '+mission.c.job}</button>}</>}</div>}
 <footer><Star/> Миша  /  {folders.find(f=>f[0]===category)?.[1]} · {names.length}</footer>
 </section>
 </div>
}
