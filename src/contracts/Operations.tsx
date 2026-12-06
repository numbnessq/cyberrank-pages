import { useState } from "react";
import { contracts, type Contract } from "./content";
import { replay, type Campaign, type Action } from "./engine";
import "./operations.css";

type Props={campaign:Campaign; id?:string; act:(id:string,a:Action)=>Promise<void>};
export function Operations(props:Props){
  const c=contracts.find(item=>item.id===props.id);
  if(c) return <Desk key={c.id} c={c} actions={props.campaign[c.id]??[]} act={props.act}/>;
  const resolved=contracts.filter(m=>replay(m,props.campaign[m.id]).done);
  return <section className="ops"><header><small>Operations Center</small><h1>Дежурная смена</h1><p>Три обращения ждут расследования. Выберите рабочее место смены.</p></header>
    <p>{resolved.length} / {contracts.length} закрыто · {resolved.length*50} XP · {resolved.reduce((n,m)=>n+m.level*20,0)} CyberCredits</p>
    {contracts.map(m=><a className="dispatch" key={m.id} href={"#contracts/"+m.id}><small>{m.district} · Сложность {m.level}/3</small><h2>{m.title}</h2><p>{m.dispatch}</p><strong>{resolved.includes(m)?"Открыть разбор":props.campaign[m.id]?.length?"Вернуться к делу":"Принять контракт"} →</strong></a>)}
  </section>;
}
function Desk({c,actions,act}:{c:Contract;actions:Action[];act:Props["act"]}){
  const s=replay(c,actions);
  const [cmd,setCmd]=useState("");
  const [draft,setDraft]=useState(c.editable?s.fs.files[c.editable]:"");
  const [note,setNote]=useState(s.note);
  const send=(kind:Action["kind"],value="")=>act(c.id,{kind,value});
  const commands=c.id==="relay"?["ip route","getent hosts status.ops.test","curl -I http://status.ops.test/"]: [];
  return <article className="ops"><a href="#contracts">← Дежурная смена</a>
    <header><small>{c.district} / Контракт {c.level}</small><h1>{c.title}</h1><p>{c.client}</p></header>
    <p>{c.dispatch}</p><h2>Задача смены</h2><p>{c.goal}</p>
    {s.done?<section className="panel"><h2>Контракт закрыт</h2><p>{c.debrief}</p><p>{c.skill} · {s.hints? `С опорой на подсказки (${s.hints}/5)`:"Самостоятельное решение"} · Проверок до зачёта: {s.failures}</p><p>50 XP · {c.level*20} CyberCredits</p>{s.note&&<blockquote>{s.note}</blockquote>}<a href="#contracts">К следующим контрактам →</a></section>:
    <div className="ops-grid"><section><h2>Рабочая станция</h2><small>Локальная браузерная симуляция</small>
    <h3>Файлы смены</h3><div className="filelist">{Object.keys(s.fs.files).map(path=><button key={path} onClick={()=>send("read",path)}>{path}</button>)}</div>
    <h3>Терминал</h3><p>Список команд файловой системы — help.</p>
    {commands.map(command=><button key={command} onClick={()=>send("command",command)}>{command}</button>)}
    {c.id==="portal"&&<button onClick={()=>send("matrix")}>Проверить матрицу HTTP</button>}
    <form onSubmit={e=>{e.preventDefault();if(cmd.trim()){void send("command",cmd);setCmd("");}}}><label>{s.fs.cwd} $<input aria-label="Команда" value={cmd} maxLength={1024} onChange={e=>setCmd(e.target.value)} autoComplete="off"/></label><button>Выполнить</button></form>
    <pre role="status">{s.text||"Консоль готова."}</pre>
    {c.editable&&<><label>Редактор · {c.editable}<textarea value={draft} maxLength={4096} onChange={e=>setDraft(e.target.value)}/></label><button onClick={()=>send("edit",draft)}>Записать файл</button></>}
    </section><aside><h2>Журнал расследования</h2>
    <label>Наблюдения<textarea value={note} maxLength={4096} onChange={e=>setNote(e.target.value)}/></label><button onClick={()=>send("note",note)}>Сохранить заметку</button>
    <fieldset><legend>{c.question}</legend>{c.reasons.map((r,i)=><label key={r}><input type="radio" name="reason" checked={s.reason===String(i)} onChange={()=>send("reason",String(i))}/>{r}</label>)}</fieldset>
    <button className="primary" onClick={()=>send("check")}>Сдать контракт</button>
    <h3>Локальный наставник</h3>{c.hints.slice(0,s.hints).map(h=><p key={h}>{h}</p>)}{s.hints<5&&<button onClick={()=>send("hint")}>Подсказка {s.hints+1}/5</button>}</aside></div>}
    <details><summary>Досье навыка · {c.skill}</summary><p>Для старта: {c.prerequisite}.</p><p>{c.theory}</p><a href={"#"+c.lesson}>Открыть тему Академии</a> · <a href={c.reference} target="_blank" rel="noreferrer">Первоисточник</a></details>
  </article>;
}
