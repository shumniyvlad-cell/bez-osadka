import { createGlobe } from './globe.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const TG = 'https://t.me/PribilowaNata';

// ?motion=1 включает движение, даже если в системе стоит «Уменьшить движение»
const q = new URLSearchParams(location.search).get('motion');
try { if (q !== null) localStorage.setItem('motion', q); } catch {}
let saved = q;
try { saved = q ?? localStorage.getItem('motion'); } catch {}
const motion = saved === '1' || (saved !== '0' && !matchMedia('(prefers-reduced-motion: reduce)').matches);
document.documentElement.classList.toggle('motion', motion);

const host = $('#globe');
const state = { phrase: '', force: 6, heard: null, scene: 'hero' };
let globe = null;

const tgLink = (text) => `${TG}?text=${encodeURIComponent(text)}`;
const tidy = (s) => s.replace(/[«»"]/g, '').replace(/\s+/g, ' ').trim();

// короткие слова не остаются в конце строки
const nb = (s) => s.replace(/(^|[\s(«])([а-яё]{1,2}|что|как|или|нет|без|для) (?=\S)/gi, '$1$2\u00a0').replace(/(\d) (?=[а-яё\d])/gi, '$1\u00a0');

function message() {
  let t = `Здравствуйте, Наталия! Хочу прийти на встречу «Без осадка». Моя фраза: «${state.phrase}». Задевает на ${state.force} из 10.`;
  if (state.heard) t += ` За ней слышу: «${state.heard}».`;
  return t;
}

function links() {
  for (const a of $$('[data-tg]')) {
    let t = a.dataset.tg.replace(/\s+/g, ' ');
    if ('tgPhrase' in a.dataset && state.phrase) t += ` Моя фраза: «${state.phrase}», задевает на ${state.force} из 10.`;
    a.href = tgLink(t);
  }
}

function storm() {
  if (!globe) return;
  const f = state.phrase ? state.force / 10 : 0;
  const map = { hero: 0, pick: f * 0.85, 1: 0.55, 2: 0.34, 3: 0.17, 4: 0 };
  globe.setStorm(map[state.scene] ?? 0);
  globe.setDrift(state.scene === '4' ? 0 : 1);
}

let wordsNow = '';
function words(t) { if (globe && t !== wordsNow) { wordsNow = t; globe.setWords(t); } }

function render({ shake = false } = {}) {
  $('#next').hidden = !state.phrase;
  $('#force').style.setProperty('--v', `${state.force * 10}%`);
  $('#forceOut').textContent = state.force;
  const done = state.phrase && state.heard !== null;
  $('#result').hidden = !done;
  if (done) {
    $('#rPhrase').textContent = `«${state.phrase}»`;
    $('#rText').textContent = nb(state.heard
      ? `Задевает вас на ${state.force} из 10. За этими словами вы слышите: «${state.heard}». С этим и можно прийти на встречу.`
      : `Задевает вас на ${state.force} из 10. Что вы слышите за этими словами, пока непонятно. На встрече начнёте как раз с этого.`);
    $('#rSend').href = tgLink(message());
  }
  $('#arrowPhrase').textContent = '«Ты поправилась?»';
  links();
  if (state.phrase) words(state.phrase);
  storm();
  if (shake) globe?.shake(0.35 + state.force * 0.06);
}

const own = $('#own');
$('#chips').addEventListener('change', (e) => {
  state.phrase = tidy(e.target.value); own.value = '';
  render({ shake: true });
});
let timer;
own.addEventListener('input', () => {
  clearTimeout(timer);
  const v = tidy(own.value);
  if (v) $$('#chips input').forEach((i) => { i.checked = false; });
  timer = setTimeout(() => {
    state.phrase = v || tidy($('#chips input:checked')?.value ?? '');
    if (!state.phrase) words('');
    render({ shake: Boolean(v) });
  }, 450);
});
$('#force').addEventListener('input', (e) => { state.force = Number(e.target.value); render(); });
$('#heard').addEventListener('change', (e) => { state.heard = tidy(e.target.value); render(); });
$('#form').addEventListener('submit', (e) => { e.preventDefault(); own.blur(); });

// сцена меняется вместе с прокруткой: метель постепенно укладывается
const scenes = $$('[data-scene]');
function pickScene() {
  const line = innerHeight * (innerWidth <= 860 ? 0.74 : 0.55);
  let cur = 'hero';
  for (const s of scenes) if (s.getBoundingClientRect().top < line) cur = s.dataset.scene;
  if (cur === state.scene) return;
  state.scene = cur;
  if (cur !== 'hero') $('#hint').classList.add('is-off');
  if (['1', '2', '3'].includes(cur) && !state.phrase) words('Ты поправилась?');
  if (cur === 'hero' && !state.phrase) words('');
  storm();
}
let ticking = false;
addEventListener('scroll', () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => { ticking = false; pickScene(); });
}, { passive: true });

links();
host.addEventListener('shaken', () => $('#hint').classList.add('is-off'));

// шрифт нужен до отрисовки табличек внутри шара
const fonts = Promise.all([
  document.fonts.load('700 40px Finlandica', 'ДОМ дней 29'),
  document.fonts.load('600 40px Finlandica', 'до Нового года'),
  document.fonts.load('700 40px "Google Sans"', '31'),
]);
Promise.race([fonts, new Promise((r) => setTimeout(r, 2500))]).catch(() => {}).then(() => {
  globe = createGlobe(host, { motion });
  if (!globe) {
    $('.globe__fallback').hidden = false;
    $('#hint').hidden = true;
    return;
  }
  window.__globe = globe;
  pickScene(); render();
});
