import {alibi,evidence} from './alibi.ts'
export function makeCase(seed:number){
 const car='K'+(100+seed%899), job='R'+(3100+seed%3900), next='R'+(1000+seed%1900), client='C'+(100+seed%790)
 const route=job+'  '+car+'  Мойка-24 → Север  40000'
 const order=[job+'  Заявка от диспетчера','Клиент: Грач / '+client,'Маршрут: Мойка-24 → Север','Выдача: шкаф 24, жёлтый','Мест: 1   Вес: —   Страховка: —','Оплата водителю: 40000 ₽']
 const receipt=job+'  ACCEPT  '+client+'  Миша  Мойка-24 → Север'
 const first=next+'  ACCEPT  '+client+'  Лёха  Мойка-24 → Север'
 const prior='Вт 22:41  '+next+'  CANCEL  '+client
 const cancel='Пт 22:18  '+job+'  CANCEL  '+client
 const before=['R0857  ACCEPT  C092  Лёха  Порт → Банк',first,'R0871  ACCEPT  C022  Миша  Рынок → Маяк',receipt,'R0880  ACCEPT  C022  Олег  Дом 5 → Маяк']
 const cafe:Files={'rides.log':['R0909  T531  Маяк → Парк  550',route,'R0943  A231  Рынок → Порт  1200','R0973  K009  Клуб → Дом 3  370'],'orders/R0909.txt':['Пироги, 6 коробок'],'orders/R0943.txt':['Склад, ключи'],'orders/R0973.txt':['Пакет документов'],['orders/'+job+'.txt']:order}
 const home:Files={'backup.txt':before,'live.txt':before.filter(x=>x!==receipt),'events.log':['Вт 18:02  R0857  DONE  C092',prior,'Чт 13:06  R0871  DONE  C022','Пт 22:01  '+job+'  CREATE  '+client,cancel,'Пт 22:20  R0880  DONE  C022']}
 return {car,job,next,client,cafe,home,route,order,receipt,first,prior,cancel}
}
type Files=Record<string,string[]>
export type Case=ReturnType<typeof makeCase>
export type Shell={app?:string,memo?:string,cwd:string,proof:string[],lines:string[],history:string[],done:boolean}
export function startShell():Shell{return {cwd:'',proof:[],lines:['Терминал  ·  локальная копия','help — команды    ↑ — история    Tab — дополнение'],history:[],done:false}}
export const prompt=(s:Shell)=>'misha:~'+(s.cwd?'/'+s.cwd:'')+' $ '
function path(cwd:string,arg:string){
 const parts:string[]=[]
 for(const item of ((arg.startsWith('/')?'':cwd+'/')+arg).split('/')){
 if(item==='..')parts.pop()
 else if(item&&item!=='.')parts.push(item)
 }
 return parts.join('/')
}
export function entries(files:Files,dir:string){
 const prefix=dir?dir+'/':''
 return [...new Set(Object.keys(files).filter(x=>x.startsWith(prefix)).map(x=>x.slice(prefix.length).replace(/\/.*/,'/')))]
}
export function complete(files:Files,cwd:string,text:string){
 const i=text.lastIndexOf(' ')+1,t=text.slice(i), p=t.slice(0,t.lastIndexOf('/')+1)
 const match=entries(files,path(cwd,p)).map(x=>p+x).filter(x=>x.startsWith(t))
 return match.length===1?text.slice(0,i)+match[0]:text
}
export function guidance(c:Case,s:Shell,home:boolean){
 const has=(id:string)=>s.proof.includes(id)
 if(!home){
 if(!has('route'))return ['Введи grep '+c.car+' rides.log и нажми Enter. grep найдёт строку с номером машины. Слева будет код рейса.','ls покажет файлы. cat rides.log выведет все рейсы. Для поиска одной строки набери grep '+c.car+' rides.log']
 if(!has('order'))return ['Теперь введи cat '+(s.cwd?'':'orders/')+c.job+'.txt. Команда cat покажет заявку.','ls orders покажет файлы. Набери cat orders/НОМЕР.txt, подставив номер из первой колонки.']
 return ['Сверь цену и адрес выдачи. Набери take '+c.job+' и нажми Enter, чтобы принять рейс.','Если ты открыл папку orders, команды службы тоже работают из неё. Введи номер с латинской R.']
 }
 if(!has('diff'))return ['Сопоставь копию до отмены backup.txt и текущий список live.txt. Какая строка исчезла?', 'diff backup.txt live.txt сравнит файлы. Минус слева означает, что во втором файле строки уже нет. После ACCEPT идёт код клиента.']
 if(!has('first'))return ['Найди в backup.txt все рейсы того же клиента. Кто вёз первый?', 'grep КОД backup.txt оставит строки с нужным кодом. Возьми код с латинской C из разницы файлов.']
 if(!has('prior')||!has('cancel'))return ['Проверь в events.log, чем закончились оба рейса.','grep КОД events.log | grep CANCEL — первая команда найдёт клиента, вторая оставит только отмены. Пробелы вокруг | необязательны.']
 return ['Собери отчёт для дежурного. Введи report КЛИЕНТ РАННИЙ_РЕЙС СЕГОДНЯШНИЙ_РЕЙС.','Три значения через пробел. Сначала код с C, затем номера с R за вторник и пятницу. Посмотри даты в events.log.']
}
export function run(c:Case,s:Shell,input:string,home:boolean,extra=false):Shell{
 const cmd=input.trim()
 if(!cmd||s.done)return s
 const files=extra?evidence(c,s):home?c.home:c.cafe
 const out={...s,lines:[...s.lines,prompt(s)+cmd],history:[...s.history,cmd].slice(-60)}
 let data:string[]=[]
 const proof=new Set(s.proof)
 const read=(name:string)=>{
 const f=files[path(s.cwd,name)]
 if(!Array.isArray(f))throw Error('Нет файла «'+name+'». Набери ls для списка.')
 return f
 }
 const fail=(reason:string):never=>{throw Error(reason)}
 const stages=cmd.split('|')
 try{
 for(const [i,part] of stages.entries()){
 const [op,...a]=part.trim().split(/\s+/)
 const [x,y]=a
 if(stages.length>1&&!(i?['head','tail','grep','wc']:['cat','grep','diff']).includes(op))fail('Для конвейера попробуй cat файл | grep слово')
 switch(op){
 case 'clear':out.lines=[];break
 case 'help':data=['pwd · текущая папка     ls [папка] · список','cd папка · перейти     cd .. · выше','cat файл · прочитать   grep текст файл · найти','diff файл1 файл2 · разница строк','cat файл | grep слово · передача строк','head файл · начало     tail файл · конец','wc -l файл · число строк     clear · очистить',extra?'Рабочая папка перевозчика · ls покажет загруженные файлы':home?'report клиент рейс рейс · собрать отчёт':'take рейс · принять заказ'];break
 case 'pwd':data=['/'+s.cwd];break
 case 'ls':data=entries(files,path(s.cwd,x||'.'));if(!data.length)fail('Нет такой папки');break
 case 'cd':out.cwd=path(s.cwd,x||'/');if(!entries(files,out.cwd).length){out.cwd=s.cwd;fail('Нет такой папки')}break
 case 'cat':if(!a.length)fail('cat файл');data=a.flatMap(read);break
 case 'grep':{
 if(a.length!==(i?1:2))fail('grep слово файл   или   cat файл | grep слово')
 data=(i?data:read(y)).filter(v=>v.includes(x));if(!data.length)fail('Совпадений нет. Проверь регистр и раскладку.');break}
 case 'head':case 'tail':data=(i?data:read(x)).slice(...(op==='head'?[0,10]:[-10]));break
 case 'wc':if(x!=='-l')fail('wc -l файл');data=[String((i?data:read(y)).length)];break
 case 'diff':{
 if(a.length!==2)fail('diff файл1 файл2')
 const left=read(x),right=read(y)
 data=[...left.filter(v=>!right.includes(v)).map(v=>'- '+v),...right.filter(v=>!left.includes(v)).map(v=>'+ '+v)]
 break}
 case 'take':case 'report':{
 if(extra)fail('Это другая смена. Загрузи документы из реестра и сравни их командой diff.')
 if(home!==(op==='report'))fail('Эта команда недоступна на данном компьютере.')
 const need=home?['diff','first','prior','cancel']:['route','order']
 if(!need.every(v=>proof.has(v)))fail('Сначала собери данные. '+guidance(c,s,home)[0])
 if(a.join(' ')!==(home?[c.client,c.next,c.job].join(' '):c.job))fail(home?'Проверь код и порядок рейсов по датам отмен.':'Проверь номер рейса своей машины.')
 data=home?['ОТЧЁТ · сохранён',c.first,c.prior,c.receipt,c.cancel]:['Рейс '+c.job+' принят. Мойка-24 · жёлтый шкаф.']
 out.done=true;break}
 default:fail('Неизвестная команда. Список — help.')
 }
 }
 if(extra){
 const a=alibi(c)
 if(data.some(x=>x.slice(2)===a.sent[2])&&data.some(x=>x.slice(2)===a.original[2]))proof.add('compared')
 if(data.includes(a.log)){
 if(proof.has('compared')){out.done=true;data.push('Обе копии и выписка сохранены. Поговорить с Даней.')}
 else data.push('Теперь сравни даты в накладных командой diff и проверь журнал ещё раз.')
 }
 }
 if(data.includes(c.route))proof.add('route')
 if(c.order.every(x=>data.includes(x)))proof.add('order')
 if(data.some(x=>x==='- '+c.receipt||x==='+ '+c.receipt))proof.add('diff')
 for(const k of ['first','prior','cancel'] as const)if(data.includes(c[k]))proof.add(k)
 out.proof=[...proof];out.lines.push(...data)
 }catch(e){out.lines.push('! '+(e as Error).message)}
 out.lines=out.lines.slice(-180)
 return out
}
