export function playGentleChime(soundName = 'Melodi Pagi') {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const presets: Record<string, number[]> = {
      'Melodi Pagi': [523.25, 659.25, 783.99],
      'Lonceng Lembut': [440, 554.37, 659.25],
      'Kicau Pagi': [659.25, 880, 1046.5],
      'Nada Energik': [587.33, 739.99, 880, 1174.66],
    };

    const notes = presets[soundName] || presets['Melodi Pagi'];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);

      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.45);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.48);
    });
  } catch {
    // Ignore audio context restriction errors gracefully
  }
}

export function triggerHaptic(enabled: boolean) {
  if (!enabled) return;
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(15);
    } catch {
      // Ignore unsupported environments
    }
  }
}
