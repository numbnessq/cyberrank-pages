import {useEffect,useRef,useState} from 'react'
import {ArrowRight,BatteryFull,ChevronRight,Command,Download,Folder,MessageCircle,Minus,MoveDiagonal2,Wifi,X} from 'lucide-react'
import {complete,guidance,prompt,run,type Shell,type Case} from './terminal'
import {desktopBackground} from './desktop'
import {Browser} from './Browser'
import {Files} from './Files'
import {advice,alibi,evidence} from './alibi'
import './os.css'

const apps=[['files','Файлы'],['web','Браузер'],['chat','Сообщения'],['notes','Заметки'],['shell','Терминал'],['downloads','Загрузки']] as const
function AppIcon({id}:{id:string}){
 return <i className={'os-icon ic-'+id} aria-hidden="true">{
 id==='files'?<svg viewBox="0 0 64 64"><path fill="#f3f8ff" d="M37 0Q24 19 24 35H34L37 64H64V0Z"/><path d="M14 15v7m33-7v7M9 41Q31 56 54 40" stroke="#1b2b48" strokeWidth="3" fill="none" strokeLinecap="round"/></svg>:
 id==='web'?<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="#1485ee"/><circle cx="32" cy="32" r="25" stroke="#fff" strokeWidth="5" strokeDasharray=".85 2.42" fill="none" opacity=".8"/><g transform="rotate(42 32 32)"><path d="M32 6L38 32H26Z" fill="#ff363d"/><path d="M32 58L38 32H26Z" fill="#fff"/><path d="M32 6L38 32 32 58Z" fill="#112340" opacity=".21"/></g></svg>:id==='chat'?<MessageCircle fill="white" strokeWidth={0}/>:id==='shell'?<><ChevronRight/><em/></>:id==='downloads'?<Download/>:<i/>}</i>
}
export function Desktop({home,c,s,save,leave,finish,extra}:{extra:boolean,home:boolean,c:Case,s:Shell,save:(s:Shell)=>void,leave:()=>void,finish:()=>void}){
 const [active,setActive]=useState(s.done?'shell':s.app??(s.history.length?'shell':''))
 const [initial,choose]=useState(''),[max,maximize]=useState(false),[revision,reset]=useState(0)
 const open=(name:string)=>{choose('');setActive(name);save({...s,app:name});setHelp(false);move({x:0,y:0})}
 const [offset,move]=useState({x:0,y:0})
 const drag=useRef<{x:number,y:number}|null>(null)
 const [help,setHelp]=useState(false)
 const [value,setValue]=useState(''),[idx,setIdx]=useState(0)
 const input=useRef<HTMLInputElement>(null)
 const files=extra?evidence(c,s):home?c.home:c.cafe
 useEffect(()=>{if(active==='shell'){input.current?.focus();input.current?.scrollIntoView({block:'nearest'})}},[active,s])
 const [goal,hint]=extra?advice(c,s):guidance(c,s,home)

 const current=apps.find(a=>a[0]===active)?.[1]||'Finder'
 const note=s.done?'Результат сохранён в терминале.':!home&&!s.proof.includes('route')?'Твоя машина — '+c.car+'. Открой «Файлы» → rides.log и нажми на строку с этим номером. Потом проверь заказ.':goal
 const clock=extra?'Сб 09:12':home?'Пт 22:26':'Пт 21:57'
 const openFiles=(file:string)=>{open('files');choose(file)}
 const zoom=()=>{move({x:0,y:0});maximize(!max)}
 const exit=()=>{if(active==='web')reset(revision+1);open('')}
 return <div className="nt-desktop os" style={{backgroundImage:desktopBackground()}}>
 <div className="os-menubar">
 <button aria-label="Рабочий стол" onClick={()=>open('')}><Command size={17}/><b>{current}</b></button>
 {apps.slice(0,5).map(([id,name])=><button key={id} onClick={()=>open(id)}>{name}</button>)}
 <div/><Wifi size={16}/><BatteryFull size={21}/><span>{clock}</span>
 <button onClick={leave}>Встать <X size={14}/></button>
 </div>
 {!active&&<>
 <button className="os-widget" onClick={()=>open('chat')}><AppIcon id="chat"/><span><b>Даня</b><small>сейчас</small><br/>{note}</span></button>
 <div className="os-space"><button onClick={()=>openFiles('')}><Folder fill="#78cef8"/>Документы</button>
 <button onClick={()=>open('notes')}><AppIcon id="notes"/>Смена</button></div>
 </>}
 <div className={'os-panel app-'+active+(max?' full':'')} style={{transform:'translate('+offset.x+'px,'+offset.y+'px)'}} hidden={!active}>
 <div className="os-title" onDoubleClick={zoom} onPointerDown={e=>{
 if(max||innerWidth<801||(e.target as HTMLElement).closest('button'))return
 drag.current={x:e.clientX-offset.x,y:e.clientY-offset.y};e.currentTarget.setPointerCapture(e.pointerId)
 }} onPointerMove={e=>{if(!drag.current)return
 const x=e.clientX-drag.current.x,y=e.clientY-drag.current.y
 move({x:Math.min(innerWidth*.29,Math.max(-innerWidth*.09,x)),y:Math.min(innerHeight*.34,Math.max(-15,y))})
 }} onLostPointerCapture={()=>drag.current=null}>
 <div><button aria-label="Закрыть" onClick={exit}><X/></button><button aria-label="Свернуть" onClick={()=>open('')}><Minus/></button>
 <button aria-label={max?'Восстановить':'Развернуть'} onClick={zoom}><MoveDiagonal2/></button></div>
 <strong>{active==='shell'?'Миша — Терминал':current}</strong>
 </div>
 <Browser key={revision} active={active==='web'} extra={extra} c={c} s={s} save={save} open={open}/>
 {active==='files'&&<Files key={initial} files={files} initial={initial} mission={home?undefined:{c,s,save,finish}}/>}
 {active==='notes'&&<div className="os-notes"><small>{extra?'Суббота':'Пятница'} · {clock.slice(-5)}</small><h2>Смена · {c.car}</h2><p>{extra?'Копия Грача — '+alibi(c).id+', фонд «Второй хлеб». Ищи реестр «Кедра» в Shodan. Доступ через наш профиль перевозчика. Вчерашний заказ сняли в 22:18.':home?'Сумка у меня. Дочь узнала синий шнурок. Заказ '+c.job+' пропал после выдачи. Для заявления нужны данные заказчика и журнал отмен.':'Грач обещает 40 000. Из мойки в клуб. Даня говорит, рейс уже в системе. Проверить машину и условия до выезда.'}</p>
 <textarea placeholder="Мои записи…" aria-label="Мои записи" value={s.memo||''} maxLength={4000} onChange={e=>save({...s,memo:e.target.value})}/></div>}
 {active==='chat'&&<div className="os-chat"><header><i>Д</i> Даня</header><p>{note}</p>
 {!s.done&&(!help?<button onClick={()=>setHelp(true)}>Как это сделать?</button>:<><p className="me">Как это сделать?</p><p>{hint}</p></>)}</div>}
 {active==='shell'&&<div className="nt-shell" onClick={()=>input.current?.focus()}>
 {s.lines.map((l,i)=><div key={i} className={l.startsWith('misha:')?'typed':l.startsWith('!')?'bad':''}>{l}</div>)}
 {s.done?<button className="nt-next" onClick={finish}>{extra?'Поговорить с Даней':home?'Взять отчёт':'В путь'} <ArrowRight/></button>:<form onSubmit={e=>{e.preventDefault();save(run(c,s,value,home,extra));setValue('');setIdx(0);setHelp(false)}}>
 <label htmlFor="nt-cmd">{prompt(s)}</label>
 <input spellCheck={false} autoCorrect="off" autoCapitalize="off" autoComplete="off" id="nt-cmd" ref={input} aria-label="Команда" value={value}
 onChange={e=>setValue(e.target.value)} onKeyDown={e=>{
 if(e.key==='Tab'){e.preventDefault();setValue(complete(files,s.cwd,value))}
 if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();const n=Math.min(s.history.length,Math.max(0,idx+(e.key==='ArrowUp'?1:-1)));setIdx(n);setValue(s.history[s.history.length-n]||'')}
 }}/><button aria-label="Выполнить">↵</button>
 </form>}
 </div>}
 {active==='shell'&&!s.done&&<div className="os-hint"><b>Даня</b><span>{help?hint:goal}</span><button onClick={()=>setHelp(!help)}>{help?'Назад':'Подсказка'}</button></div>}
 </div>
 <div className="nt-switch os-dock">
 {apps.map(([id,name])=><button key={id} className={id==='shell'?'nt-launch':id==='web'?'nt-browser':''} aria-label={name} aria-pressed={active===id} onClick={()=>id==='downloads'?openFiles('downloads'):open(active===id?'':id)}><AppIcon id={id}/><span>{name}</span></button>)}
 </div>
 </div>
}
