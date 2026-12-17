function makeNoise(context, kind) {
  const rate = context.sampleRate;
  const duration = {fire: 12, wind: 16, wood: .16, rug: .14}[kind];
  const buffer = context.createBuffer(1, Math.round(rate * duration), rate);
  const samples = buffer.getChannelData(0);
  let seed = 4451, slow = 0, fast = 0, pop = 0, phase = 0;
  for (let i = 0; i < samples.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const noise = seed / 2147483648 - 1;
    slow += (noise - slow) * .007;
    fast += (noise - fast) * .16;
    if (kind === 'fire') {
      if (seed < 290000) pop = .34 + (seed % 71) * .006;
      samples[i] = slow * .65 + fast * .065 + noise * pop;
      pop *= .993;
    } else if (kind === 'wind') {
      phase += 1 / rate;
      samples[i] = (slow * .52 + fast * .044) * (.68 + .27 * Math.sin(phase * 1.13));
    } else {
      const t = i / rate, end = Math.max(0, 1 - t / duration);
      const footfall = Math.sin(t * Math.PI * 2 * (kind === 'rug' ? 72 : 98));
      const thump = footfall * (kind === 'rug' ? .17 : .24) + fast * (kind === 'rug' ? .11 : .21);
      samples[i] = thump * Math.min(1, t * 380) * end ** 4;
    }
  }
  if (duration > 1) {
    const crossfade = Math.round(rate * .045);
    for (let i = 0; i < crossfade; i++) {
      const level = i / crossfade;
      samples[i] *= level;
      samples[samples.length - 1 - i] *= level;
    }
  }
  return buffer;
}

const sources = [
  { kind: 'fire', x: -.02, z: -3.42, level: .23, rolloff: 1.9 },
  { kind: 'wind', x: 3.60, z: -3.75, level: .15, rolloff: 1.45 },
];

export function createRoomAudio() {
  let context, master, bedGain, player, steps, loops;
  let enabled = false, updateTime = 0, pace = 0, stepCount = 0, ducked = false;
  const quiet = .29;

  function init() {
    const Context = window.AudioContext || window.webkitAudioContext;
    context = new Context();
    master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);
    bedGain = context.createGain();
    bedGain.gain.value = ducked ? quiet * .22 : quiet;
    bedGain.connect(master);
    player = new Audio(new URL('./winter-welcome.mp3', import.meta.url).href);
    player.preload = 'none';
    player.loop = true;
    context.createMediaElementSource(player).connect(bedGain);
    steps = Object.fromEntries(['wood', 'rug'].map(kind => [kind, makeNoise(context, kind)]));
    loops = sources.map(source => {
      const pulse = context.createBufferSource();
      pulse.buffer = makeNoise(context, source.kind);
      pulse.loop = true;
      const gain = context.createGain();
      gain.gain.value = 0;
      const pan = context.createStereoPanner?.();
      if (pan) pulse.connect(gain).connect(pan).connect(master);
      else pulse.connect(gain).connect(master);
      pulse.start();
      return {...source, gain, pan};
    });
  }

  return {
    async toggle() {
      if (enabled) {
        enabled = false;
        master.gain.setTargetAtTime(0, context.currentTime, .08);
        player.pause();
        return false;
      }
      if (!context) init();
      const resume = context.resume();
      const playing = player.play();
      await Promise.all([resume, playing]);
      enabled = true;
      updateTime = 0;
      master.gain.setTargetAtTime(.76, context.currentTime, .12);
      return true;
    },
    setFeatured(value) {
      if (value === ducked) return;
      ducked = value;
      bedGain?.gain.setTargetAtTime(quiet * (value ? .22 : 1), context.currentTime, .38);
    },
    update(camera, walking) {
      if (!enabled || context.currentTime < updateTime) return;
      updateTime = context.currentTime + .08;
      const x = walking ? camera.position.x : 0;
      const z = walking ? camera.position.z : .4;
      const right = walking ? camera.matrixWorld.elements : null;
      for (const loop of loops) {
        const dx = loop.x - x, dz = loop.z - z;
        const d = Math.hypot(dx, dz);
        const level = loop.level / (1 + (d / loop.rolloff) ** 1.56);
        loop.gain.gain.setTargetAtTime(level, context.currentTime, .12);
        if (loop.pan) {
          const direction = walking ? (dx * right[0] + dz * right[2]) / Math.max(.6, d) : dx * .15;
          loop.pan.pan.setTargetAtTime(Math.max(-.65, Math.min(.65, direction * .65)), context.currentTime, .12);
        }
      }
    },
    footstep(distance, x, z) {
      if (!enabled || distance <= 0) return;
      pace += distance;
      if (pace < .58) return;
      pace -= .58;
      const soft = x > -3.19 && x < 1.41 && z > -1.37 && z < 1.11;
      const source = context.createBufferSource();
      source.buffer = steps[soft ? 'rug' : 'wood'];
      source.playbackRate.value = 1 + .032 * Math.sin(++stepCount * 2.14);
      const gain = context.createGain();
      gain.gain.value = soft ? .115 : .13;
      source.connect(gain).connect(master);
      source.onended = () => { source.disconnect(); gain.disconnect(); };
      source.start();
    },
    resetSteps() { pace = 0; },
  };
}
