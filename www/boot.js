// boot.js: runs before the page paints so the chosen theme is applied immediately (no flash of the wrong colours).
// settings.js stores "<theme id>:<light|dark>" in localStorage each time the theme changes.
(function(){try{var r=document.documentElement,s=(localStorage.getItem('daytrack.theme')||'').split(':'),light=matchMedia('(prefers-color-scheme: light)').matches;
 if(s[0]&&s[0]!=='system'){r.dataset.theme=s[0];r.dataset.mode=s[1]||'dark'}else if(s[0]==='system'){r.dataset.theme=light?'sage':'midnight';r.dataset.mode=light?'light':'dark'}}catch(e){}})();
