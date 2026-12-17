const tunes={
  carousel:{
    beat:.53,voice:'bells',
    bars:[
      ['C6 - E6 G6 E6 -','C4 E4 G4'],['D6 - C6 A5 G5 -','F3 A3 C4'],
      ['E6 - G6 A6 G6 -','C4 E4 G4'],['D6 - C6 - G5 -','G3 B3 D4'],
      ['A5 C6 E6 - D6 C6','A3 C4 E4'],['B5 D6 G6 - E6 D6','G3 B3 D4'],
      ['C6 E6 G6 - A6 G6','F3 A3 C4'],['E6 - D6 - C6 -','C4 G4 E4'],
      ['D6 E6 F6 - A6 G6','D4 F4 A4'],['E6 - C6 A5 G5 -','A3 C4 E4'],
      ['C6 D6 E6 G6 E6 D6','C4 E4 G4'],['B5 - D6 - G6 -','G3 B3 D4'],
      ['A6 - G6 E6 F6 -','F3 A3 C4'],['E6 - D6 C6 A5 -','C4 E4 G4'],
      ['C6 E6 D6 - B5 -','G3 B3 D4'],['C6 - - E6 C6 -','C4 G4 E4'],
    ],
  },
  gramophone:{
    beat:.66,voice:'keys',
    bars:[
      ['G4 - A4 C5 B4 -','C3 E4 G4'],['G4 - E4 D4 C4 -','A2 C4 E4'],
      ['F4 - A4 C5 A4 -','F3 A3 C4'],['G4 - F4 E4 D4 -','G2 B3 D4'],
      ['E4 G4 C5 - E5 D5','C3 E4 G4'],['C5 - A4 G4 E4 -','A2 C4 E4'],
      ['F4 A4 C5 - A4 F4','F3 A3 C4'],['E4 - G4 - C5 -','C3 G3 E4'],
      ['E5 D5 C5 B4 A4 -','A2 C4 E4'],['A4 C5 B4 - G4 -','F3 A3 C4'],
      ['D5 - B4 G4 F4 -','G2 B3 D4'],['E4 A4 C5 - E5 -','A2 C4 E4'],
      ['D5 - C5 A4 F4 -','F3 A3 C4'],['G4 A4 G4 E4 D4 -','G2 B3 D4'],
      ['E4 G4 C5 B4 G4 -','C3 E4 G4'],['C5 - G4 E4 C4 -','C3 G3 E4'],
    ],
  },
};

function frequency(note){
  const pitch='C C# D D# E F F# G G# A A# B'.split(' ').indexOf(note.slice(0,-1));
  const midi=(Number(note.at(-1))+1)*12+pitch;
  return 440*2**((midi-69)/12);
}

function note(context,output,tone,time,volume,voice){
  if(tone==='-')return;
  const hz=frequency(tone);
  const partials=voice==='bells'?[[1,1,.95],[2.01,.32,.42],[3.98,.11,.22]]:
    [[1,1,1.5],[2,.24,.78],[3.01,.11,.44],[4.01,.035,.29]];
  for(const [ratio,strength,decay] of partials){
    const source=context.createOscillator();
    const gain=context.createGain();
    source.frequency.value=hz*ratio;
    gain.gain.setValueAtTime(.0001,time);
    gain.gain.exponentialRampToValueAtTime(volume*strength,time+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,time+decay);
    source.connect(gain).connect(output);
    source.start(time);source.stop(time+decay+.02);
  }
}

async function renderTune(id){
  const {beat,voice,bars}=tunes[id];
  const sampleRate=22050;
  const duration=bars.length*3*beat*2+1.7;
  const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  if(!Offline)throw new Error('离线音频合成不可用');
  const context=new Offline(1,Math.ceil(duration*sampleRate),sampleRate);
  const output=context.createBiquadFilter();
  output.type=voice==='bells'?'lowpass':'bandpass';
  output.frequency.value=voice==='bells'?6350:850;
  output.Q.value=voice==='bells'?.3:.50;
  output.connect(context.destination);
  for(let round=0;round<2;round++){
    for(const [bar,[melody,chord]] of bars.entries()){
      const start=(round*bars.length+bar)*3*beat+.07;
      melody.split(' ').forEach((pitch,index)=>{
        note(context,output,pitch,start+index*.5*beat,voice==='bells'?.13:.20,voice);
      });
      chord.split(' ').forEach((pitch,index)=>{
        note(context,output,pitch,start+index*beat,index===0?.10:.064,voice);
      });
    }
  }
  return context.startRendering();
}

export function createMusicDeck(){
  let context=null,session=null,selected=null,revision=0;
  const offsets={carousel:0,gramophone:0};
  const buffers=new Map();

  function stopSession(){
    if(!session)return;
    const time=context.currentTime;
    const {id,source,gain,started}=session;
    offsets[id]+=Math.max(0,time-started);
    gain.gain.cancelScheduledValues(time);
    gain.gain.setTargetAtTime(0,time,.014);
    source.stop(Math.max(started,time)+.06);
    session=null;
  }
  return {
    pause(){
      selected=null;
      revision++;
      stopSession();
    },
    time(id){
      return offsets[id]+(session?.id===id?Math.max(0,context.currentTime-session.started):0);
    },
    async play(id){
      const request=++revision;
      stopSession();
      selected=id;
      try{
        const Audio=window.AudioContext||window.webkitAudioContext;
        context??=new Audio();
        await context.resume();
        if(!buffers.has(id)){
          const score=renderTune(id).catch(error=>{buffers.delete(id);throw error;});
          buffers.set(id,score);
        }
        const buffer=await buffers.get(id);
        if(selected!==id||request!==revision)return false;
        const source=context.createBufferSource();
        const gain=context.createGain();
        source.buffer=buffer;
        source.loop=true;
        source.connect(gain).connect(context.destination);
        source.onended=()=>{source.disconnect();gain.disconnect();};
        const started=context.currentTime+.008;
        gain.gain.setValueAtTime(.0001,started);
        gain.gain.linearRampToValueAtTime(.60,started+.045);
        source.start(started,offsets[id]%buffer.duration);
        session={id,source,gain,started};
        return true;
      }catch(error){
        if(request===revision)selected=null;
        console.warn('音乐无法播放',error);
        return false;
      }
    },
  };
}
