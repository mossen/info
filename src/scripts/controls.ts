import { refresh, setPaused } from './engine';
import { state } from './scenes';

/** The slider and the button beside the demo wall. */
export function bindControls() {
  const angle = document.querySelector<HTMLInputElement>('#angle');
  const value = document.querySelector<HTMLElement>('#angle-value');
  const rogue = document.querySelector<HTMLButtonElement>('#rogue');
  const note = document.querySelector<HTMLElement>('#rogue-note');

  const readAngle = () => {
    if (!angle) return;
    state.angle = +angle.value;
    const text = `${angle.value}°`;
    if (value) value.textContent = text;
    angle.setAttribute('aria-valuetext', text);
    refresh('demo');
  };
  angle?.addEventListener('input', readAngle);
  // Browsers restore form values on reload and on going back.
  readAngle();
  state.demoTh = state.angle;
  addEventListener('pageshow', readAngle);

  rogue?.addEventListener('click', () => {
    const on = (state.rogue = !state.rogue);
    rogue.textContent = on ? 'Put the tile back in line' : 'Let one tile break the rule';
    if (note) {
      note.textContent = on
        ? 'One tile changed its angle without telling anyone. Its neighbours did nothing wrong, and every join around it is broken.'
        : 'Move the angle and the whole wall changes together. Nothing comes apart.';
    }
    refresh('demo');
  });

  const pause = document.querySelector<HTMLButtonElement>('#pause');
  let paused = false;
  pause?.addEventListener('click', () => {
    paused = !paused;
    pause.textContent = paused ? 'Play motion' : 'Pause motion';
    setPaused(paused);
  });

  // The phone menu closes once a link has been chosen.
  const menu = document.querySelector<HTMLDetailsElement>('.nav-menu');
  menu?.addEventListener('click', (e) => {
    if ((e.target as Element).closest('a')) menu.open = false;
  });
  const closeUnlessInside = (e: Event) => {
    if (menu && !menu.contains((e as FocusEvent).relatedTarget as Node ?? e.target as Node)) menu.open = false;
  };
  document.addEventListener('pointerdown', closeUnlessInside);
  menu?.addEventListener('focusout', (e) => { if (e.relatedTarget) closeUnlessInside(e); });
  menu?.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary')?.focus();
    }
  });
}
