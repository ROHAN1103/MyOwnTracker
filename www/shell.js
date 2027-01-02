// shell.js: the desktop sidebar extras. On wide screens the bottom bar becomes a left sidebar (styles/components.css);
// this adds the app name above it and the tools and Settings below it. They are hidden on phones.
document.body.insertAdjacentHTML('beforeend',`<div id="brand"><i aria-hidden="true">✓</i>Daytrack</div>
<div id="navx" aria-label="Tools"><button data-x="d-money">${svg('savings')}<span class="nl">Expenses</span></button><button data-x="d-timer">${svg('timer')}<span class="nl">Timer</span></button><button data-a="settings">${svg('settings')}<span class="nl">Settings</span></button></div>`);
// Tells the page which view is showing, so wide screens can choose how many cards sit side by side.
const renderShell=render;render=()=>{renderShell();$("#main").dataset.view=tab==="Habits"?sub:tab};
