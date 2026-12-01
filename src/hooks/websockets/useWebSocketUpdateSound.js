import { useCallback, useEffect, useRef } from 'react';

export const useWebSocketUpdateSound = () => {
    const audioContext = useRef(null);
    const nextSoundAt = useRef(0);

    useEffect(() => {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;

        const unlockSound = () => {
            audioContext.current ??= new AudioContext();
            if (audioContext.current.state !== 'running') {
                void audioContext.current.resume().catch(() => {});
            }
        };

        window.addEventListener('click', unlockSound, true);
        window.addEventListener('keydown', unlockSound, true);

        return () => {
            window.removeEventListener('click', unlockSound, true);
            window.removeEventListener('keydown', unlockSound, true);
            const context = audioContext.current;
            audioContext.current = null;
            nextSoundAt.current = 0;
            if (context) void context.close().catch(() => {});
        };
    }, []);

    return useCallback(() => {
        const context = audioContext.current;
        if (context?.state !== 'running') return;

        const now = context.currentTime;
        if (now < nextSoundAt.current) return;
        nextSoundAt.current = now + 0.8;

        const tone = context.createOscillator();
        const volume = context.createGain();
        tone.frequency.setValueAtTime(660, now);
        tone.frequency.setValueAtTime(880, now + 0.09);
        volume.gain.setValueAtTime(0.001, now);
        volume.gain.exponentialRampToValueAtTime(0.09, now + 0.025);
        volume.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
        tone.connect(volume);
        volume.connect(context.destination);
        tone.onended = () => {
            tone.disconnect();
            volume.disconnect();
        };
        tone.start(now);
        tone.stop(now + 0.23);
    }, []);
};
