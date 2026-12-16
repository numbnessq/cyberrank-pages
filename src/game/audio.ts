export function soundtrack(){
 let ac:AudioContext|undefined,bus:GainNode|undefined,motor:OscillatorNode|undefined,volume:GainNode|undefined
 function init(){
 if(ac||!window.AudioContext)return
 ac=new AudioContext()
 bus=ac.createGain();bus.gain.value=.45;bus.connect(ac.destination)
 volume=ac.createGain();volume.gain.value=0;volume.connect(bus)
 motor=ac.createOscillator();motor.type='triangle';motor.connect(volume);motor.start()
 const buffer=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate)
 const data=buffer.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*.09-.045
 const rain=ac.createBufferSource(),filter=ac.createBiquadFilter()
 rain.loop=true;rain.buffer=buffer;filter.frequency.value=1800;rain.connect(filter);filter.connect(bus);rain.start()
 }
 function play(kind:string,speed=0){
 if(!ac||!bus||!volume||!motor)return
 const t=ac.currentTime
 if(kind==='engine'||kind==='stop'){
 motor.frequency.setTargetAtTime(46+speed*5.7,t,.12)
 volume.gain.setTargetAtTime(kind==='stop'?0:.16,t,.05);return
 }
 const osc=ac.createOscillator(),gain=ac.createGain()
 const freq=kind==='wood'?160:kind==='step'?100:kind==='key'?640:480
 osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(freq*.41,t+.12)
 gain.gain.setValueAtTime(.001,t);gain.gain.linearRampToValueAtTime(kind==='key'?.054:.15,t+.007)
 gain.gain.exponentialRampToValueAtTime(.001,t+.13)
 osc.connect(gain);gain.connect(bus);osc.start();osc.stop(t+.14)
 }
 return {init,play,mute:(off:boolean)=>{if(bus)bus.gain.value=off?0:.45},close:()=>ac?.close()}
}
