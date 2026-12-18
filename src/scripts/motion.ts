/**
 * Site-wide motion: Lenis smooth scrolling driven by GSAP's ticker, plus scroll-linked reveals.
 *
 * Every page load (Astro's ClientRouter fires astro:page-load on the first load and after each
 * navigation) builds the effects inside one gsap.matchMedia; astro:before-swap tears them all down.
 * Under prefers-reduced-motion nothing animates and native scrolling stays. All elements have
 * their finished look in CSS, so the page is complete without this script.
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin);

const root = document.documentElement;
const EASE = 'expo.out';
const SCRAMBLE_CHARS = '01/_<>#ABCDEFGHIJKLMNOPQRSTUVWXYZ';

let lenis: Lenis | null = null;
let mm: gsap.MatchMedia | null = null;
let base: gsap.Context | null = null;
const raf = (time: number) => lenis?.raf(time * 1000);

const $ = <T extends Element = HTMLElement>(sel: string, scope: ParentNode = document) => scope.querySelector<T>(sel);
const $$ = <T extends Element = HTMLElement>(sel: string, scope: ParentNode = document) =>
  Array.from(scope.querySelectorAll<T>(sel));

function startLenis() {
  lenis = new Lenis({ lerp: 0.1, anchors: true, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);
}

function stopLenis() {
  gsap.ticker.remove(raf);
  lenis?.destroy();
  lenis = null;
}

/** Things that help at any motion setting: header state and the reading progress bar. */
function buildBase() {
  base = gsap.context(() => {
    ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate(self) {
        const y = self.scroll();
        root.classList.toggle('scrolled', y > 40);
        root.classList.toggle('header-hidden', self.direction === 1 && y > 160);
      },
    });

    const bar = $('[data-progress]');
    if (bar && $('[data-prose]')) {
      gsap.fromTo(bar, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true } });
    }
  });
}

function scramble(el: HTMLElement, delay = 0) {
  return gsap.to(el, {
    duration: 1.1,
    delay,
    scrambleText: { text: el.textContent ?? '', chars: SCRAMBLE_CHARS, speed: 0.5, revealDelay: 0.25 },
  });
}

function heroIntro() {
  const hero = $('.hero');
  if (!hero) return;
  const tl = gsap.timeline({ defaults: { ease: EASE } });

  const kicker = $('[data-scramble]', hero);
  if (kicker) tl.add(scramble(kicker), 0);

  const title = $('[data-hero-title]', hero);
  if (title) {
    const split = SplitText.create(title, { type: 'lines', mask: 'lines', linesClass: 'hero-line' });
    tl.from(split.lines, { yPercent: 110, duration: 1.2, stagger: 0.1 }, 0.1);
  }
  tl.from($$('[data-hero-fade]', hero), { y: 24, autoAlpha: 0, duration: 1, stagger: 0.1 }, 0.5);

  const stack = $('[data-stack]', hero);
  if (stack) {
    tl.from($$('[data-layer]', stack), { y: -90, autoAlpha: 0, duration: 1.1, stagger: 0.13 }, 0.2);
    tl.from($$('[data-leader]', stack), { scaleX: 0, transformOrigin: '0% 50%', duration: 0.7, stagger: 0.1 }, 0.85);
    tl.from($$('.labels li', stack), { x: -14, autoAlpha: 0, duration: 0.8, stagger: 0.1 }, 0.95);
  }
}

/** Scrubbed: the stack's layers slide apart along the rails as the hero scrolls away. */
function heroExplode() {
  const stack = $('[data-stack]');
  const svg = stack?.querySelector('svg');
  if (!stack || !svg) return;
  const offsets: Record<string, number> = { data: 64, agents: 22, guardrails: -22, output: -70 };
  const scale = () => svg.getBoundingClientRect().width / 790; // viewBox width
  const tl = gsap.timeline({
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.9, invalidateOnRefresh: true },
  });
  for (const [name, off] of Object.entries(offsets)) {
    const layer = $(`[data-explode="${name}"]`, stack);
    const label = $(`[data-label="${name}"]`, stack);
    if (layer) tl.to(layer, { y: off, ease: 'none' }, 0);
    if (label) tl.to(label, { y: () => off * scale(), ease: 'none' }, 0);
  }
}

function marquee() {
  const wrap = $('[data-marquee]');
  const track = $('[data-marquee-track]');
  if (!wrap || !track) return;
  const loop = gsap.to(track, { xPercent: -50, ease: 'none', duration: 45, repeat: -1 });
  let hovering = false;
  ScrollTrigger.create({
    trigger: wrap,
    start: 'top bottom',
    end: 'bottom top',
    onUpdate(self) {
      if (hovering) return;
      const boost = 1 + Math.min(Math.abs(self.getVelocity()) / 220, 6);
      gsap.timeline({ overwrite: true })
        .to(loop, { timeScale: boost, duration: 0.2, ease: 'power2.out' })
        .to(loop, { timeScale: 1, duration: 1.2, ease: 'power2.inOut' });
    },
  });
  const pause = () => { hovering = true; gsap.to(loop, { timeScale: 0, duration: 0.5, overwrite: true }); };
  const play = () => { hovering = false; gsap.to(loop, { timeScale: 1, duration: 0.8, overwrite: true }); };
  wrap.addEventListener('mouseenter', pause);
  wrap.addEventListener('mouseleave', play);
  return () => {
    wrap.removeEventListener('mouseenter', pause);
    wrap.removeEventListener('mouseleave', play);
  };
}

function seal() {
  const el = $('[data-seal]');
  const ring = el && $('[data-seal-ring]', el);
  const core = el && $('[data-seal-core]', el);
  if (!el || !ring || !core) return;
  el.classList.add('is-live');
  gsap.set([ring, core], { transformOrigin: '50% 50%' });
  const spin = gsap.to(ring, { rotation: 360, ease: 'none', duration: 30, repeat: -1 });
  // Stamp in: drops onto the section rule with a slight overshoot.
  gsap.from(el, {
    scale: 0.4, rotation: -120, autoAlpha: 0, duration: 1.3, ease: 'back.out(1.6)',
    scrollTrigger: { trigger: el, start: 'top 90%', once: true },
  });
  ScrollTrigger.create({
    trigger: el, start: 'top bottom', end: 'bottom top',
    onUpdate(self) {
      const v = self.getVelocity();
      const boost = Math.sign(v || 1) * (1 + Math.min(Math.abs(v) / 120, 12));
      gsap.timeline({ overwrite: true })
        .to(spin, { timeScale: boost, duration: 0.2, ease: 'power2.out' })
        .to(spin, { timeScale: 1, duration: 1.4, ease: 'power2.inOut' });
    },
  });
  const on = () => { gsap.to(spin, { timeScale: 6, duration: 0.6, overwrite: true }); gsap.to(core, { scale: 1.08, duration: 0.5, ease: 'back.out(3)' }); };
  const off = () => { gsap.to(spin, { timeScale: 1, duration: 1.2, overwrite: true }); gsap.to(core, { scale: 1, duration: 0.6, ease: 'power3.out' }); };
  el.addEventListener('mouseenter', on);
  el.addEventListener('mouseleave', off);
  return () => {
    el.classList.remove('is-live');
    el.removeEventListener('mouseenter', on);
    el.removeEventListener('mouseleave', off);
  };
}

function sectionHeads() {
  for (const head of $$('.section-head')) {
    const tl = gsap.timeline({ scrollTrigger: { trigger: head, start: 'top 88%' } });
    tl.fromTo(head, { '--rule': 0 }, { '--rule': 1, duration: 1.3, ease: 'expo.inOut' });
    const label = $('[data-scramble]', head);
    if (label) tl.add(scramble(label), 0.1);
  }
  for (const el of $$('[data-scramble]').filter((e) => !e.closest('.hero, .section-head'))) {
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => scramble(el) });
  }
}

function projectRows() {
  for (const row of $$('[data-row]')) {
    const clip = $('[data-cover-clip]', row);
    const img = $('[data-cover-img]', row);
    const text = $('[data-row-text]', row);
    const count = $<HTMLElement>('[data-count]', row);
    const from = row.classList.contains('flip') ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)';
    const tl = gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 78%' } });
    if (clip) tl.fromTo(clip, { clipPath: from }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'expo.inOut' }, 0);
    if (img) {
      // Anchored top-left so app chrome (logos, nav) stays in frame; 8% overscan feeds the parallax.
      const origin = row.classList.contains('contain') ? '50% 50%' : '0% 0%';
      tl.fromTo(img, { scale: 1.3, transformOrigin: origin }, { scale: 1.08, duration: 1.8, ease: EASE }, 0.1);
      gsap.fromTo(img, { yPercent: 0 }, {
        yPercent: -5, ease: 'none',
        scrollTrigger: { trigger: row, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    }
    // clearProps matters: a leftover transform on the title would make it the containing block
    // for the stretched link's ::after, shrinking the row's click area to the title.
    if (text) tl.from(Array.from(text.children), { y: 30, autoAlpha: 0, duration: 1, ease: 'power3.out', stagger: 0.07, clearProps: 'transform,opacity,visibility' }, 0.3);
    if (count) {
      const target = Number(count.dataset.count) || 0;
      const n = { v: 0 };
      tl.to(n, {
        v: target, duration: 0.9, ease: 'power2.out',
        onUpdate: () => { count.textContent = String(Math.round(n.v)).padStart(2, '0'); },
      }, 0.35);
    }
  }
}

/** A round "View case study" label that trails the pointer over project covers. */
function coverCursor() {
  const label = $('[data-cursor]');
  if (!label) return;
  root.classList.add('has-cursor');
  gsap.set(label, { xPercent: -50, yPercent: -50, scale: 0, autoAlpha: 0 });
  const xTo = gsap.quickTo(label, 'x', { duration: 0.55, ease: 'power3' });
  const yTo = gsap.quickTo(label, 'y', { duration: 0.55, ease: 'power3' });
  let shown = false;
  const show = (on: boolean) => {
    if (on === shown) return;
    shown = on;
    gsap.to(label, { scale: on ? 1 : 0, autoAlpha: on ? 1 : 0, duration: on ? 0.5 : 0.3, ease: on ? 'back.out(1.6)' : 'power2.in', overwrite: 'auto' });
  };
  const covers = $$('[data-cover]');
  const onMove = (e: PointerEvent) => {
    xTo(e.clientX);
    yTo(e.clientY);
    show(covers.some((c) => {
      const r = c.getBoundingClientRect();
      return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    }));
  };
  const hide = () => show(false);
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('scroll', hide, { passive: true });
  return () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('scroll', hide);
    root.classList.remove('has-cursor');
  };
}

/** Buttons lean a little toward the pointer. */
function magnetic() {
  const offs: (() => void)[] = [];
  for (const el of $$('[data-magnetic]')) {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3' });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      xTo(gsap.utils.clamp(-10, 10, (e.clientX - (r.left + r.width / 2)) * 0.3));
      yTo(gsap.utils.clamp(-8, 8, (e.clientY - (r.top + r.height / 2)) * 0.3));
    };
    const leave = () => gsap.to(el, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1, 0.4)' });
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    offs.push(() => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    });
  }
  return () => offs.forEach((off) => off());
}

/** Count a metric up from zero, keeping prefix and suffix ("~", "%", "s", "/18"). */
function countUp(el: HTMLElement, tl: gsap.core.Timeline, at: number) {
  const original = el.textContent ?? '';
  const m = original.match(/^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/);
  if (!m) return;
  const [, pre, num, post] = m;
  const target = Number(num.replace(/,/g, ''));
  const decimals = num.includes('.') ? num.split('.')[1].length : 0;
  const commas = num.includes(',');
  const n = { v: 0 };
  tl.to(n, {
    v: target, duration: 1.4, ease: 'power3.out',
    onUpdate: () => {
      const v = commas ? Math.round(n.v).toLocaleString('en-US') : n.v.toFixed(decimals);
      el.textContent = pre + v + post;
    },
    onComplete: () => { el.textContent = original; },
  }, at);
}

function caseStudy() {
  const title = $('[data-case-title]');
  if (!title) return;
  const split = SplitText.create(title, { type: 'chars', mask: 'chars' });
  const intro = gsap.timeline({ defaults: { ease: EASE } });
  intro.from(split.chars, { yPercent: 110, duration: 1, stagger: 0.035 }, 0.15);
  intro.from($$('[data-case-fade]'), { y: 20, autoAlpha: 0, duration: 0.9, stagger: 0.1 }, 0.4);

  const metrics = $('[data-metrics]');
  if (metrics) {
    const tl = gsap.timeline({ scrollTrigger: { trigger: metrics, start: 'top 88%' } });
    tl.from(Array.from(metrics.children), { y: 24, autoAlpha: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08 }, 0);
    $$('[data-countup]', metrics).forEach((dd, i) => countUp(dd, tl, 0.1 + i * 0.08));
  }

  const pipe = $('[data-pipeline]');
  if (pipe) {
    const tl = gsap.timeline({ scrollTrigger: { trigger: pipe, start: 'top 90%' } });
    tl.from($$('span, i', pipe), { y: 10, autoAlpha: 0, duration: 0.5, ease: 'power3.out', stagger: 0.06 });
    const hot = $('.hot', pipe);
    if (hot) tl.fromTo(hot, { scale: 1 }, { scale: 1.08, duration: 0.25, yoyo: true, repeat: 1, ease: 'power2.inOut' }, '>-0.1');
  }

  for (const el of $$('[data-prose] h2, [data-prose] table')) {
    gsap.from(el, { y: 26, autoAlpha: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
  }
  const side = $('[data-side]');
  if (side) gsap.from(side, { x: 20, autoAlpha: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: side, start: 'top 85%' } });
}

function contactAndFooter() {
  const heading = $('[data-words]');
  if (heading) {
    const split = SplitText.create(heading, { type: 'words', mask: 'words' });
    gsap.from(split.words, {
      yPercent: 110, duration: 1, ease: EASE, stagger: 0.05,
      scrollTrigger: { trigger: heading, start: 'top 85%' },
    });
  }
  for (const list of $$('[data-stagger]')) {
    gsap.from(Array.from(list.children), {
      y: 30, autoAlpha: 0, duration: 0.9, ease: 'power3.out', stagger: 0.1,
      scrollTrigger: { trigger: list, start: 'top 85%' },
    });
  }
  const word = $('[data-wordmark]');
  if (word) {
    gsap.fromTo(word, { '--fill': '0%' }, {
      '--fill': '100%', ease: 'none',
      scrollTrigger: { trigger: word, start: 'top bottom', end: 'bottom 80%', scrub: true },
    });
  }
}

function init() {
  buildBase();
  mm = gsap.matchMedia();
  mm.add(
    {
      motion: '(prefers-reduced-motion: no-preference)',
      fine: '(pointer: fine)',
      wide: '(min-width: 721px)',
    },
    (ctx) => {
      const { motion, fine, wide } = ctx.conditions as Record<string, boolean>;
      if (!motion) return;
      const cleanups: (void | (() => void))[] = [];
      if (fine) {
        startLenis();
        cleanups.push(coverCursor(), magnetic());
      }
      heroIntro();
      if (wide) heroExplode();
      cleanups.push(marquee(), seal());
      sectionHeads();
      projectRows();
      caseStudy();
      contactAndFooter();
      return () => {
        cleanups.forEach((fn) => fn?.());
        stopLenis();
      };
    },
  );
  root.classList.remove('motion-pending');
  // Webfonts can change line heights after load; re-measure once they settle.
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}

function teardown() {
  mm?.revert();
  base?.revert();
  mm = null;
  base = null;
  stopLenis();
  ScrollTrigger.getAll().forEach((t) => t.kill());
  root.classList.remove('scrolled', 'header-hidden', 'has-cursor');
}

document.addEventListener('astro:page-load', () => {
  // SplitText measures lines, so wait for the webfonts on the very first load.
  const fonts = document.fonts?.ready ?? Promise.resolve();
  fonts.then(init);
});
document.addEventListener('astro:before-swap', teardown);
