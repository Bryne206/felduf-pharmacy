// White launch screen with the Felduf icon, shown when the installed app is
// opened from the home screen. It is plain HTML plus a tiny inline script (no
// React), so it is on screen from the very first paint, before the page
// hydrates. The <head> script in layout.tsx decides whether to show it by
// adding the "app-splash" class to <html>.
//
// Timing: it stays at least MIN_MS so it doesn't just flicker, leaves as soon
// as the page has loaded after that, and never stays longer than 4 seconds in
// total (including the fade).
const MIN_MS = 1800;
const MAX_MS = 3600; // + 400ms fade = 4s at most
const FADE_MS = 400;

export const splashHeadScript = `(function(){try{var d=document.documentElement,s=window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true||/[?&]source=app(&|$)/.test(location.search);if(s&&!sessionStorage.getItem('felSplash')){sessionStorage.setItem('felSplash','1');d.classList.add('app-splash');window.__felSplashAt=Date.now()}}catch(e){}})();`;

const hideScript = `(function(){var d=document.documentElement;if(!d.classList.contains('app-splash'))return;var t0=window.__felSplashAt||Date.now(),done=false;function hide(){if(done)return;done=true;d.classList.add('app-splash-out');setTimeout(function(){d.classList.remove('app-splash','app-splash-out')},${FADE_MS})}function later(){setTimeout(hide,Math.max(0,${MIN_MS}-(Date.now()-t0)))}if(document.readyState==='complete')later();else window.addEventListener('load',later,{once:true});setTimeout(hide,Math.max(0,${MAX_MS}-(Date.now()-t0)))})();`;

export default function AppSplash() {
  return (
    <>
      <div id="app-splash" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/app/icon-512.png" alt="" width={512} height={512} fetchPriority="high" />
      </div>
      <script dangerouslySetInnerHTML={{ __html: hideScript }} />
    </>
  );
}
