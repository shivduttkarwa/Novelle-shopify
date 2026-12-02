const PLUGIN_SCRIPTS = { ScrollTrigger: 'gsap-scrolltrigger', SplitText: 'gsap-splittext' };
const scripts = new Map();

export function loadScript(specifier) {
  if (!scripts.has(specifier)) {
    scripts.set(
      specifier,
      new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = import.meta.resolve(specifier);
        script.async = false;
        script.onload = resolve;
        script.onerror = () => reject(new Error(`Could not load ${specifier}`));
        document.head.appendChild(script);
      })
    );
  }
  return scripts.get(specifier);
}

export async function loadGsap(plugins = []) {
  if (!window.gsap) await loadScript('gsap');
  for (const plugin of plugins) {
    if (!window[plugin] && PLUGIN_SCRIPTS[plugin]) await loadScript(PLUGIN_SCRIPTS[plugin]);
  }
  const loaded = plugins.map((plugin) => window[plugin]).filter(Boolean);
  if (loaded.length) window.gsap.registerPlugin(...loaded);
  return window.gsap;
}

export async function loadSwiper() {
  if (!window.Swiper) await loadScript('swiper');
  return window.Swiper;
}

export function motionAllowed() {
  return !document.documentElement.classList.contains('no-motion');
}

export function whenPreloaderOpens(callback) {
  if (window.themePreloader) window.themePreloader.onOpen(callback);
  else callback();
}

export function markIntroDone() {
  if (window.themeIntroDone) return;
  window.themeIntroDone = true;
  document.dispatchEvent(new CustomEvent('theme:intro-done'));
}

export function whenIntroDone(callback) {
  if (window.themeIntroDone || !motionAllowed()) {
    callback();
    return;
  }
  let fired = false;
  const finish = () => {
    if (fired) return;
    fired = true;
    window.clearTimeout(timer);
    document.removeEventListener('theme:intro-done', finish);
    callback();
  };
  const timer = window.setTimeout(finish, 6000);
  document.addEventListener('theme:intro-done', finish);
}

export function whenPreloaderDone(callback) {
  if (window.themePreloader) window.themePreloader.onDone(callback);
  else callback();
}
