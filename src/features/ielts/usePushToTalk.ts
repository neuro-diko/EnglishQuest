import {useCallback, useEffect, useRef, useState, type RefObject, type PointerEvent} from 'react';

type Microphone = {setMicMuted(muted: boolean): void};

export function usePushToTalk(enabled: boolean, session: RefObject<Microphone | null>) {
  const [talking, setTalking] = useState(false);
  const held = useRef<'space' | 'pointer' | null>(null);

  const release = useCallback(() => {
    if (!held.current) return;
    held.current = null;
    session.current?.setMicMuted(true);
    setTalking(false);
  }, [session]);

  const press = useCallback((source: 'space' | 'pointer') => {
    if (!enabled || held.current || !session.current) return;
    session.current.setMicMuted(false);
    held.current = source;
    setTalking(true);
  }, [enabled, session]);

  useEffect(() => {
    if (!enabled) return;
    const keydown = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || event.defaultPrevented || event.isComposing ||
          event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const target = event.target;
      if (target instanceof HTMLElement &&
          target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], button:not([data-push-to-talk]), a')) return;
      event.preventDefault();
      if (!event.repeat) press('space');
    };
    const keyup = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || held.current !== 'space') return;
      event.preventDefault();
      release();
    };
    const visibility = () => { if (document.hidden) release(); };
    window.addEventListener('keydown', keydown);
    window.addEventListener('keyup', keyup);
    window.addEventListener('blur', release);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('keyup', keyup);
      window.removeEventListener('blur', release);
      document.removeEventListener('visibilitychange', visibility);
      release();
    };
  }, [enabled, press, release]);

  const releasePointer = () => { if (held.current === 'pointer') release(); };
  return {
    talking,
    release,
    button: {
      'data-push-to-talk': true,
      onPointerDown(event: PointerEvent<HTMLButtonElement>) {
        if (!event.isPrimary || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        press('pointer');
      },
      onPointerUp: releasePointer,
      onPointerCancel: releasePointer,
      onLostPointerCapture: releasePointer,
    },
  };
}
