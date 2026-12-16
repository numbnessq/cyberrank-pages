import {useEffect,useRef,useState} from 'react'
import {ArrowRight,ChevronLeft,MessageCircle,Navigation2,Volume2,VolumeX,X} from 'lucide-react'
import {scenes,steps,driving,title} from './story'
import {engine,type HUD} from './engine'
import {soundtrack} from './audio'
import {makeCase,startShell,type Shell} from './terminal'
import './game.css'
import {Desktop} from './Workspace'

const key='cyberrank.night.v1'
type Save={seed:number,step:number,line:number,shell:Shell,pc:boolean}
function fresh():Save{return {seed:Math.floor(Math.random()*1e8),step:0,line:0,pc:false,shell:startShell()}}
function load(){
 try{
 const s:Save=JSON.parse(localStorage.getItem(key)||'null')
 if(s&&Number.isInteger(s.step)&&s.step>=0&&s.step<=steps.length&&Array.isArray(s.shell?.lines))return s
 }catch{ /* Storage may be disabled in private mode. */ }
 return fresh()
}
export default function Game(){
 const [game,setGame]=useState(load),[menu,setMenu]=useState(true),[journal,setJournal]=useState(false)
 const [audio]=useState(soundtrack),[mute,setMute]=useState(false)
 const [error,setError]=useState(false),[saving,setSaving]=useState(true)
 const [sitting,setSitting]=useState(false),[confirm,setConfirm]=useState(false)
 const [hud,setHud]=useState<HUD>({step:-1,near:false,dist:0,angle:0,speed:0,place:''})
 const canvas=useRef<HTMLCanvasElement>(null),world=useRef<ReturnType<typeof engine>|null>(null)
 const {step,line,pc,shell}=game,c=makeCase(game.seed)
 const script=scenes(c.car,c.job,c.next,80000)
 const dialogue=script[step]?.[line]
 const done=step===steps.length,interlude=step===10&&!dialogue,extra=step===11
 const paused=!!dialogue||done||interlude||menu||pc||sitting||journal
 const drive=driving(step)
 useEffect(()=>{
 try{world.current=engine(canvas.current!,setHud,audio.play,c.car,()=>setGame(g=>g.step===5?{...g,step:6,line:0}:g))}
 catch(e){console.error(e);setError(true)}
 return ()=>world.current?.dispose()
 },[audio,c.car])
 useEffect(()=>()=>{void audio.close()},[audio])
 useEffect(()=>{world.current?.state(step,paused,menu,pc);if(paused)audio.play('stop')},[step,paused,menu,pc,audio,c.car])
 useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(game))}catch{setSaving(false)}},[game])
 const next=()=>setGame(g=>({...g,step:g.step+1,line:0,pc:false,shell:startShell()}))
 const start=()=>{audio.init();audio.mute(mute);setMenu(false)}
 function action(){
 if(journal||sitting)return
 if(menu){start();if(interlude)next();return}
 if(pc)return
 if(interlude){next();return}
 if(done)return
 if(dialogue){
 audio.play('key')
 setGame(g=>({...g,line:g.line+1}))
 return
 }
 if(step===5){setGame(g=>g.step===5?{...g,step:6,line:0}:g);return}
 if(!world.current?.near())return
 audio.play('accept')
 if(step===0||step===6||extra){
 setSitting(true)
 world.current.sitDown(()=>{setSitting(false);setGame(g=>({...g,pc:true}))})
 }else next()
 }
 const end=done&&!!dialogue
 useEffect(()=>{
 function down(e:KeyboardEvent){
 if(pc&&!menu)return
 if(e.code==='Escape'&&!menu&&!sitting){setJournal(j=>!j);return}
 if(e.target instanceof HTMLButtonElement&&e.code==='Enter')return
 if(['KeyE','Enter','Space'].includes(e.code)&&(!drive||e.code!=='Space'||paused)){
 e.preventDefault()
 if(!e.repeat){if(end&&!menu&&!journal)setGame(g=>({...g,line:g.line+1}));else action()}
 }else if(!paused){world.current?.keys.add(e.code);if(e.code.startsWith('Arrow'))e.preventDefault()}
 }
 function up(e:KeyboardEvent){world.current?.keys.delete(e.code)}
 window.addEventListener('keydown',down);window.addEventListener('keyup',up)
 return ()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up)}
 })
 const back=<a href="#studio" className="nt-back"><ChevronLeft size={17}/>CyberRank</a>
 const sound=<button aria-label="Звук" onClick={()=>{audio.mute(!mute);setMute(!mute)}}>{mute?<VolumeX/>:<Volume2/>}</button>
 const pad=(key:string,name:string)=><button onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);world.current?.keys.add(key)}} onLostPointerCapture={()=>world.current?.keys.delete(key)}>{name}</button>
 const restart=<button className="nt-restart" onClick={()=>{if(!confirm){setConfirm(true);return}setGame(fresh());setConfirm(false);setJournal(false);start()}}>{confirm?'Стереть этот рейс и начать заново':'Новая игра'}</button>
 const finished=done&&!dialogue
 return <div className={'nt'+(menu||finished||interlude?' nt-cover':'')} aria-label={title} data-step={step}>
 <canvas ref={canvas}/>
 <div className="nt-grain"/>
 {error?<div className="nt-poster"><p>Для города нужен WebGL 2. Проверь аппаратное ускорение браузера.</p>{back}</div>:<>
 {(!pc||menu)&&!sitting&&<div className="nt-top">{back}<div>{!saving&&<small>Без сохранения</small>}{!menu&&<button aria-label="Журнал" onClick={()=>setJournal(!journal)}><MessageCircle/></button>}{sound}</div></div>}
 {menu||finished||interlude?<div className="nt-poster">
 <small>ЛИТЕЙНАЯ  /  {finished?'10:30':interlude?'04:06':extra?'09:12':'21:57'}  •  {finished?'ФИНАЛ':interlude?'ПОСЛЕ ДОПРОСА':extra?'АЛИБИ':'КРИМИНАЛЬНАЯ ИСТОРИЯ'}</small>
 <h1>НОЧНОЙ<br/><i>ТАРИФ</i></h1>
 <p>{finished?'Конец истории. Подмена доказана. Оригинал из «Кедра» и выписка из журнала переданы следователю.':interlude?'Конец смены. Два рейса восстановлены, деньги переданы в дежурную часть.':'Девять минут за рулём. Сорок тысяч на троих. Только Грач ещё ни разу не платил вперёд.'}</p>
 {interlude&&!menu?<button className="nt-next" onClick={next}>Следующее утро · Алиби <ArrowRight/></button>:!finished&&<button className="nt-next" onClick={()=>{start();if(interlude)next()}}>{interlude?'Продолжить · Алиби':step||line||pc?'Продолжить':'Выйти на смену'} <ArrowRight size={20}/></button>}
 {(step>0||line>0||pc)&&restart}
 </div>:pc?<Desktop extra={extra} home={step===6||extra} c={c} s={shell} save={s=>setGame(g=>({...g,shell:s}))} leave={()=>setGame(g=>({...g,pc:false}))} finish={next}/>:dialogue?
 <button className="nt-dialog" onClick={()=>end?setGame(g=>({...g,line:g.line+1})):action()}>
 <b>{dialogue[0]}</b><span>{dialogue[1]}</span><small>{line+1} / {script[step].length}  ДАЛЬШЕ ↵</small>
 </button>:step===5?<div className="nt-film"><span>{hud.step===5?hud.place:'Домой'}</span><button onClick={action}>Пропустить <ArrowRight size={16}/></button></div>:!sitting&&<>
 <div className="nt-task"><small>{String(step+1).padStart(2,'0')} / {steps[step][0]}</small><div>{steps[step][1]}</div></div>
 <div className="nt-compass"><Navigation2 style={{transform:'rotate('+hud.angle+'deg)'}} fill="currentColor" size={23}/>{hud.dist} м</div>
 <div className="nt-footer">
 <div className="nt-place">{drive?<><strong>{hud.speed}</strong> км/ч</>:hud.place}</div>
 {hud.step===step&&hud.near&&<button className="nt-act" onClick={action}><kbd>E</kbd>{steps[step][2]}</button>}
 <small>{drive?'W газ  S назад  A D руль  Пробел тормоз':'WASD шаг  Shift бег  Обзор мышью с зажатой кнопкой или ← →'}</small>
 </div>
 <div className="nt-pad">{pad('KeyW','↑')}{pad('KeyA','←')}{pad('KeyS','↓')}{pad('KeyD','→')}</div>
 </>}
 {journal&&<div className="nt-journal"><button className="nt-close" onClick={()=>setJournal(false)}>Вернуться <X size={16}/></button>
 <h2>За смену</h2>{script.slice(0,step+1).map((scene,i)=><section key={i}><b>{steps[i]?.[0]||'Эпилог'}</b>{scene.slice(0,i===step?line+1:undefined).map(([name,text],k)=><p key={k}><strong>{name}</strong> {text}</p>)}</section>)}{restart}</div>}
 </>}
 </div>
}
