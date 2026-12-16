import {useState} from 'react'
import {ArrowLeft,ArrowRight,RotateCw,Search,Plus,X,Globe2,LockKeyhole,Download,FileText,History,PanelTop,ShieldCheck,Check,BookOpen} from 'lucide-react'
import {alibi} from './alibi'
import type {Case,Shell} from './terminal'
import './browser.css'

// Addresses only identify local React views. No requests, embedded sites or external navigation.
const directory=[
 ['Второй хлеб','Городская пекарня','Выпуск продукции • Ежедневная сводка','Пекарня № 2'],
 ['Второй хлеб','Кедр • Реестр перевозчиков','Архив накладных • Кабинет партнёра','Военная база «Кедр»'],
 ['Второй хлеб','Приём пожертвований','Отчёты фонда • Городская программа','Фонд помощи'],
 ['Маяк','Кафе на Литейной','Меню • Расписание','Кафе «Маяк»'],
]
const norm=(s:string)=>s.toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]+/g,' ').trim()
const title=(p:string)=>p==='new'?'Новая вкладка':p==='home'?'Shodan':p.startsWith('q:')?'Shodan · '+p.slice(2):p.startsWith('item:')?directory[+p.slice(5)][1]:p==='unknown'?'Нет страницы':'Кедр · Перевозки'
function address(p:string){
 if(p==='new'||p==='unknown')return ''
 if(p==='home')return 'shodan.io'
 if(p.startsWith('q:'))return 'shodan.io/search?q='+p.slice(2)
 if(p.startsWith('item:'))return 'shodan.io/archive/'+p.slice(5)
 return 'kedr.example/'+p
}
function Brand(){return <span className="sh-logo"><i/><b>Shodan</b></span>}
// Static stippled illustration for the fictional offline search page.
function Atlas(){
 const clouds=[[19,25,15,12],[12,17,10,5],[21,37,8,7],[26,47,5,7],[33,60,8,9],[32,71,5,11],[30,82,2,7],[40,11,6,9],[50,29,8,9],[52,50,9,13],[56,64,5,12],[60,42,6,5],[68,47,4,9],[73,26,22,12],[78,40,9,9],[85,70,7,6],[92,79,2,3],[79,56,7,2]]
 const paths=['','','','']
 let seed=417
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(const [x,y,w,h] of clouds)for(let i=0;i<w*h*4;i++){
 const a=rnd()*Math.PI*2,r=rnd()**.68
 const px=x+w*Math.cos(a)*r,py=y+h*Math.sin(a)*r
 paths[Math.min(3,Math.floor(r*2+rnd()*2))]+='M'+(px*6).toFixed(1)+' '+(py*2.9).toFixed(1)+'h1.4'
 }
 return <svg viewBox="0 0 600 275" aria-hidden="true">{paths.map((d,i)=><path key={i} d={d} stroke={['#d53524','#ec7133','#ffc226','#32a879'][i]} strokeWidth="1.55"/>)}</svg>
}
const atlas=<Atlas/>
function tab(page='new'){return {pages:[page],index:0}}
export function Browser({c,s,extra,save,open,active}:{active:boolean,c:Case,s:Shell,extra:boolean,save:(s:Shell)=>void,open:(name:string)=>void}){
 const [tabs,setTabs]=useState(()=>[tab(extra&&s.proof.includes('partner')?'docs':'new')])
 const [current,select]=useState(0),[number,setNumber]=useState(''),[lookup,setLookup]=useState('')
 const [reload,setReload]=useState(0)
 const t=tabs[current],page=t.pages[t.index],shodan=page==='home'||page.includes(':')
 const query=page.startsWith('q:')?page.slice(2):''
 const results=directory.map((fields,i)=>({fields,i})).filter(({fields})=>norm(query)&&norm(query).split(' ').every(w=>norm(fields.join(' ')).includes(w)))
 const rec=alibi(c)
 function replace(next:typeof t){setTabs(tabs.map((v,i)=>i===current?next:v))}
 function go(p:string){if(page!==p)replace({pages:[...t.pages.slice(0,t.index+1),p].slice(-30),index:Math.min(t.index+1,29)})}
 function newTab(p='new'){if(tabs.length>=6){go(p);return}setTabs([...tabs,tab(p)]);select(tabs.length)}
 function close(i:number){
 if(tabs.length===1){setTabs([tab()]);open('');return}
 setTabs(tabs.filter((_,k)=>k!==i));select(current>i?current-1:Math.min(current,tabs.length-2))
 }
 const mark=(id:string)=>{if(!s.proof.includes(id))save({...s,proof:[...s.proof,id]})}
 function navigate(raw:string){
 const input=raw.trim().replace(/^https?:\/\/(www\.)?/i,'').replace(/\/$/,'')
 if(/^(www\.)?(shodan(\.io)?|шодан)$/i.test(input))go('home')
 else if(input.startsWith('shodan.io/search?q='))go('q:'+input.slice(19))
 else if(/^shodan\.io\/archive\/[0-3]$/.test(input))go('item:'+input.slice(-1))
 else if(s.proof.includes('partner')&&/^kedr\.example(\/(docs|audit))?$/.test(input))go(input.endsWith('audit')?'audit':'docs')
 else if(input.includes('.')||input.includes('/'))go('unknown')
 else if(input)go('q:'+input)
 }
 const lookupId=norm(lookup).replace(/ /g,'').replace(/^k/,'к')
 const match=lookupId===norm(rec.id).replace(' ','')||lookupId===rec.id.slice(2)
 const audit=page==='audit'
 const download=(id:string,file:string)=><button className="kd-btn" onClick={()=>s.proof.includes(id)?open('files'):mark(id)}>{s.proof.includes(id)?<><Check/>В файлах · {file}</>:<><Download/>Скачать {file}</>}</button>
 return <div className={active?"nt-web open":"nt-web"}>
 <div className="wb-tabs">{tabs.map((v,i)=><div key={i} className={current===i?'on':''}><button onClick={()=>select(i)}><Globe2/><span>{title(v.pages[v.index])}</span></button><button aria-label={'Закрыть вкладку '+(i+1)} onClick={()=>close(i)}><X/></button></div>)}
 <button aria-label="Новая вкладка" disabled={tabs.length===6} onClick={()=>newTab()}><Plus/></button></div>
 <div className="wb-nav"><button aria-label="Назад" disabled={!t.index} onClick={()=>replace({...t,index:t.index-1})}><ArrowLeft/></button>
 <button aria-label="Вперёд" disabled={t.index===t.pages.length-1} onClick={()=>replace({...t,index:t.index+1})}><ArrowRight/></button>
 <button aria-label="Обновить" onClick={()=>setReload(reload+1)}><RotateCw/></button>
 <form key={current+page+reload} onSubmit={e=>{e.preventDefault();navigate(String(new FormData(e.currentTarget).get('address')))}}><LockKeyhole/><input aria-label="Адрес" spellCheck={false} onFocus={e=>e.target.select()} autoComplete="off" name="address" placeholder="Поиск или адрес" defaultValue={address(page)} maxLength={100}/></form>
 <button className="wb-fav" onClick={()=>go('home')}><i/>Shodan</button></div>
 <div className="wb-view" key={current+page+reload}>
 {page==='new'||page==='unknown'?<div className="wb-start">
 <Globe2/><h2>{page==='new'?'Новая вкладка':'Страница вне игровой сети'}</h2>
 <form onSubmit={e=>{e.preventDefault();navigate(String(new FormData(e.currentTarget).get('search')))}}><Search/><input placeholder="Найти или ввести адрес" name="search" aria-label="Поиск в браузере" maxLength={100}/></form>
 <div><button onClick={()=>go('home')}><i/>Shodan</button><button onClick={()=>open('files')}><Download/>Загрузки</button><button onClick={()=>open('notes')}><BookOpen/>Заметки</button></div>
 <small>Локальная сеть игры · Все записи вымышлены</small></div>
 :shodan?<div className="sh">
 <div className="sh-strip">Shodan │ Maps │ Images │ Monitor │ Developer</div>
 <div className="sh-nav"><button onClick={()=>go('home')}><Brand/></button>
 <button onClick={()=>go('q:хлеб')}>Explore</button>
 <form onSubmit={e=>{e.preventDefault();const q=String(new FormData(e.currentTarget).get('q')).trim();if(q)go('q:'+q)}}>
 <input aria-label="Поиск Shodan" placeholder="Search..." name="q" defaultValue={query} maxLength={64} required/><button aria-label="Найти"><Search/></button></form>
 <span>Offline</span></div>
 {page==='home'?<div className="sh-home"><div><h2><span>Поисковая система<br/>для интернета вещей</span></h2>
 <p>Посмотри, какие сведения о сервисах сохранились в индексе. Снимки могут отличаться от текущего состояния.</p>
 <button onClick={()=>go('q:хлеб')}>Обзор индекса</button></div>{atlas}</div>
 :query?<div className="sh-list"><aside><small>TOTAL RESULTS</small><strong>{results.length}</strong><hr/>Сохранённые записи<p>Литейная  {results.length}</p><small>ИГРОВАЯ КОПИЯ</small></aside>
 <div><h2>Search Results</h2>{!results.length&&<p>Совпадений нет. Проверь название фонда в заметках Дани.</p>}
 {results.map(({fields:f,i})=><article key={i}><button onClick={()=>go('item:'+i)}>{f[1]}</button><p>{f[3]} · {f[0]}</p><pre>{f[2]}</pre></article>)}</div></div>
 :<div className="sh-detail"><small>SHODAN  /  ARCHIVE</small><h2>{directory[+page.slice(5)][1]}</h2><p>{directory[+page.slice(5)][3]} · {directory[+page.slice(5)][0]}</p>
 <pre>{directory[+page.slice(5)][2]}</pre>
 {page==='item:1'&&extra?<button onClick={()=>newTab('login')}>Открыть кабинет перевозчика ↗</button>:<p>{page==='item:1'?'Кабинет доступен в главе «Алиби».':'Сохранена только общедоступная сводка.'}</p>}
 <button onClick={()=>go('q:Второй хлеб')}>Все записи фонда</button></div>}
 </div>:<div className="kd">
 <div className="kd-head"><ShieldCheck/><b>КЕДР</b> Военная база / Логистика <small>Учебная копия</small></div>
 {page==='login'?<div className="kd-login"><small>ПАРТНЁРСКИЙ ДОСТУП</small><h2>Вход в реестр</h2><p>Михаил · Служба доставки</p><p>Профиль сохранён на этом компьютере. Доступны документы вашей компании и история их выдачи.</p>
 <button className="kd-btn" onClick={()=>{mark('partner');go('docs')}}>Войти как перевозчик <ArrowRight/></button></div>
 :<><div className="kd-tools"><button aria-pressed={!audit} onClick={()=>go('docs')}><FileText/>Накладные</button><button aria-pressed={audit} onClick={()=>go('audit')}><History/>Журнал выдачи</button></div>
 <div className="kd-body"><small>МИХАИЛ / ПЕРЕВОЗЧИК / ЧТЕНИЕ</small><h2>{audit?'Журнал выдачи':'Реестр накладных'}</h2>
 {audit?<><p>История документов перевозчика за неделю</p><article><b>{rec.id} · Второй хлеб</b><p>Ср 11:08  Приёмка груза</p><p>Пт 22:18  Выдача копии</p>{download('audit','journal.txt')}</article></>:<>
 <p>Номер на копии Грача можно посмотреть в приложении «Файлы».</p>
 <form onSubmit={e=>{e.preventDefault();setLookup(number)}}><input placeholder="Номер накладной" aria-label="Номер накладной" required value={number} maxLength={18} onChange={e=>{setNumber(e.target.value);setLookup('')}}/><button className="kd-btn"><Search/>Найти</button></form>
 {lookup&&(match?<article><b>{rec.id} · Второй хлеб</b><p>{rec.original[1]}</p><p>Принято · {rec.original[2]}</p>{download('original','kedr.txt')}</article>:<p>Документ не найден. Проверь номер в grach.txt.</p>)}</>}
 {s.proof.includes('original')&&<button className="kd-term" onClick={()=>open('shell')}><PanelTop/>Открыть терминал</button>}</div></>}
 </div>}
 </div></div>
}
