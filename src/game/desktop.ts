let wallpaper=''
let master:HTMLCanvasElement|undefined
// The same full-resolution wallpaper is used for the monitor texture and desktop.
function wallpaperArt(){
 if(master)return master
 const c=document.createElement('canvas')
 c.width=2560;c.height=1440
 const g=c.getContext('2d')!
 g.scale(1.33333333,1.33333333)
 function band(path:string,x:number,y:number,u:number,v:number,colors:string[]){
 const fill=g.createLinearGradient(x,y,u,v)
 colors.forEach((color,i)=>fill.addColorStop(i/(colors.length-1),color))
 g.fillStyle=fill;g.fill(new Path2D(path))
 }
 band('M0 0H1920V1080H0Z',260,700,1510,-180,['#21155b','#6541c4','#fa739c','#ffbe83'])
 band('M-100 -30H1500 C1250 90 1050 103 839 273 S310 550 -100 408Z',120,0,1240,210,['#360e70','#cc2c70','#ff6f56','#ffe29a'])
 band('M-40 224 C375 386 623 446 1018 181 S1630 10 2050 -60 V1050 H-40Z',150,590,1440,60,['#340347','#951970','#fa3151','#ff734d','#ffac67'])
 band('M-50 267 C436 574 687 378 1157 160 S1675 324 2050 128 V1100H-50Z',260,520,1410,240,['#421049','#b81460','#ff3145','#ff8d51','#ffce7e'])
 band('M-50 250 C260 518 443 237 795 395 S1254 864 2010 358 V1120H-50Z',390,285,1040,868,['#ff793d','#fe3554','#db0e53','#64146d','#2d0b59'])
 band('M-20 305 C179 490 428 265 719 411 S1187 940 2030 270 V1100 H-20Z',510,334,1090,906,['#ff9271','#ff464a','#ed1457','#770e70','#311b68'])
 band('M-30 470 C562 280 603 850 1113 638 S1644 174 2000 192 V1100 H-30Z',590,820,1625,200,['#220949','#702893','#bc4b99','#fe706e','#ffa865'])
 band('M-90 499 C492 171 783 893 1243 580 S1713 225 2010 204 V1110H-90Z',1290,662,966,345,['#201453','#432399','#a155dc','#fc89b9'])
 band('M-30 562 C284 201 644 828 1144 664 S1682 377 1970 434 V1110H-30Z',1120,920,971,550,['#08217f','#1038af','#3362e6','#9aaeff'])
 band('M-40 536 C270 391 311 609 704 687 S1497 540 1970 443V1110H-40Z',840,1035,925,640,['#041958','#0c39a0','#224cd6','#427ef5'])
 band('M-20 642 Q407 1016 1123 743 T1950 510 V1110H-20Z',1010,1030,1009,668,['#051440','#0d2471','#1244b6','#3464e9'])
 const pixels=g.getImageData(0,0,c.width,c.height)
 let seed=3185
 for(let i=0;i<pixels.data.length;i+=4){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0
 const n=(seed>>>29)-3
 for(let j=0;j<3;j++)pixels.data[i+j]+=n
 }
 g.putImageData(pixels,0,0)
 master=c
 return c
}
export function desktopArt(home:boolean,screen:boolean,morning=false){
 const base=wallpaperArt()
 if(!screen)return base
 const c=document.createElement('canvas')
 c.width=1920;c.height=1080
 const g=c.getContext('2d')!
 g.drawImage(base,0,0,1920,1080)
 g.fillStyle='#1c102443';g.fillRect(0,0,1920,46)
 g.fillStyle='#fff';g.font='600 21px Arial'
 g.fillText('✦    Finder      Файлы      Браузер      Заметки      Терминал',24,31)
 g.fillText(morning?'Сб     09:12':home?'Пт     22:26':'Пт     21:57',1745,31)
 g.fillStyle='#f8f2ff58';g.beginPath();g.roundRect(688,946,544,115,31);g.fill()
 ;['#6bcaff','#167dfa','#48d96b','#ffd553','#161823','#74bdea'].forEach((a,i)=>{
 g.fillStyle=a;g.beginPath();g.roundRect(706+i*88,961,76,76,19);g.fill()
 g.fillStyle='white';g.font='bold 39px Arial';g.fillText(['◡','◈','●','≡','>','↓'][i],729+i*88,1011)
 })
 g.fillStyle='#71c8fc';g.beginPath();g.roundRect(1801,85,80,59,9);g.fill()
 g.fillStyle='white';g.font='600 20px Arial';g.fillText('Файлы',1808,170)
 return c
}
export function desktopBackground(){
 if(!wallpaper)wallpaper=desktopArt(false,false).toDataURL('image/jpeg',.94)
 return 'url('+wallpaper+')'
}
