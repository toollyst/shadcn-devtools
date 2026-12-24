/** The panel's own look: always the same, whatever the app looks like. */
export const panelCss = /* css */ `
:host{all:initial;position:fixed;inset:auto 16px 16px auto;margin:0;padding:0;border:0;background:none;overflow:visible;z-index:2147483647;color-scheme:dark;
  --ground:#171717;--raised:#212121;--out:cubic-bezier(.23,1,.32,1);--text:#fafafa;--soft:#a3a3a3;--line:#ffffff17;--faint:#ffffff0d;--strong:#ffffff1f;--ring:#a3a3a3;--mark:#7dd3fc;
  font:13px/18px ui-sans-serif,system-ui,sans-serif;color:var(--text);-webkit-font-smoothing:antialiased;user-select:none;-webkit-user-select:none}
:host([data-side=left]){inset:auto auto 16px 16px}
*{box-sizing:border-box}
button,input{font:inherit;color:inherit}
button{margin:0;padding:0;border:0;background:none;cursor:pointer;text-align:left}
button:disabled{opacity:.4;cursor:default}
svg{width:16px;height:16px;flex:none}
i{font-style:normal}
a{color:inherit;text-underline-offset:2px}
h2{margin:0;padding:0 8px;font-size:12px;line-height:24px;font-weight:500;color:var(--soft)}
/* What belongs together, by name. */
.fold .name{font-weight:500;color:var(--text)}
.inside{overflow:hidden}
small{font-size:11px;color:var(--soft)}
[hidden]{visibility:hidden}
:focus-visible{outline:1px solid var(--ring);outline-offset:-1px}
:host([data-mouse]) :focus-visible{outline:0}

.opener{display:grid;place-items:center;width:40px;height:40px;border:1px solid #333;border-radius:12px;background:var(--ground)}
.opener:hover{background:var(--raised)}
.opener svg{transition:transform .16s var(--out)}
.opener:active svg{transform:scale(.88)}
.opener[data-touched]{color:var(--mark)}
.panel{display:flex;flex-direction:column;width:min(340px,calc(100vw - 32px));max-height:min(486px,calc(100vh - 32px));max-height:min(486px,calc(100dvh - 32px));border:1px solid #333;border-radius:14px;background:var(--ground);overflow:hidden}

.leaving{pointer-events:none}
.panel.leaving{position:absolute;bottom:0;right:0}
:host([data-side=left]) .panel.leaving{right:auto;left:0}
header{display:flex;flex:none;border-bottom:1px solid transparent;transition:border-color .15s;align-items:center;height:44px;padding:0 8px 0 16px}
[data-scrolled] header{border-color:var(--line)}
.title{flex:1;font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase}
/* Only once it takes a while. */
[data-waiting]{animation:wait .7s ease-in-out .3s infinite alternate}
@keyframes wait{to{opacity:.4}}
.tool{display:grid;place-items:center;flex:none;width:28px;height:28px;border-radius:8px;color:var(--soft)}
.tool:hover:enabled,.tool[aria-expanded=true]{background:var(--faint);color:var(--text)}
.tool svg path{vector-effect:non-scaling-stroke;stroke-width:1.4}
.tool[data-fly=menu] svg path{stroke-width:2.2}

nav{display:flex;padding:0 16px;border-bottom:1px solid var(--line)}
nav button{height:36px}
nav button{display:flex;align-items:center;gap:8px;color:var(--text);font-weight:500}

/* The scrollbars are our own, over the content: they take no room. */
.body,.list,ul{overscroll-behavior:contain;scrollbar-width:none}
.body::-webkit-scrollbar,.list::-webkit-scrollbar,ul::-webkit-scrollbar{display:none}
.bar{position:absolute;top:0;left:0;z-index:4;width:10px;opacity:0;pointer-events:none;transition:opacity .2s}
.bar::after{content:"";position:absolute;inset:0 2px 0 auto;width:4px;border-radius:3px;background:#ffffff40;transition:width .12s,background-color .12s}
.bar[data-on=true]{opacity:1;pointer-events:auto;transition-duration:.08s}
.bar:hover::after,.bar[data-held]::after{width:6px;background:#ffffff73}
.body{flex:0 1 auto;min-height:0;overflow:auto;padding:0 0 2px}
.group{padding:4px 8px}
.group+.group{border-top:1px solid var(--line)}
.fold[aria-expanded=true] svg{transform:rotate(180deg)}
.fold{position:relative;display:flex;align-items:center;gap:6px;width:100%;height:32px;padding:0 8px;border-radius:8px;color:var(--soft)}
.fold:hover{background:var(--faint)}
.row+h2{margin-top:6px}
.fold svg{width:14px;height:14px;margin-left:auto;transition:transform .16s var(--out)}
.segments{display:flex;padding:2px;border-radius:9px;background:var(--faint)}
.segments button{flex:1;height:26px;border-radius:7px;color:var(--soft);text-align:center}
.segments button:hover{color:var(--text)}
.segments button[aria-pressed=true]{background:var(--strong);color:var(--text)}

.row,.slide{border-radius:8px}
.row{position:relative;display:flex;align-items:center;gap:8px;height:32px;padding:0 8px;pointer-events:none}
.open{position:absolute;inset:0;border-radius:8px;pointer-events:auto}
.row:hover .open,.open[aria-expanded=true]{background:var(--faint)}
.open:focus-visible{outline:0;background:var(--strong)}
:host([data-mouse]) .open:focus-visible{background:none}
:host([data-mouse]) .row:hover .open,:host([data-mouse]) .open[aria-expanded=true]{background:var(--faint)}
.row>:not(.open,.chips){position:relative}
.name{flex:none;color:var(--soft)}
/* Values begin at one line, and so do the options of the list that opens over them. */
.label{width:116px}
.label~.value{text-align:left}
.strong{color:var(--text)}
.value{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;text-align:right;color:var(--text)}
/* What is not as the template has it. */
[data-changed]>.name::after{content:"";display:inline-block;width:4px;height:4px;margin-left:6px;border-radius:50%;background:var(--mark);vertical-align:2.5px}
.end{position:relative;display:grid;align-items:center;justify-items:end;flex:none;width:26px;height:24px}
/* What can be done to a row: only signs, no boxes, and what they do said beside them, where nothing else stands. */
.acts{display:flex;align-items:center;flex:none;width:0;overflow:hidden;opacity:0;transition:opacity .12s}
.row:hover .acts,.slide:hover .acts,.acts:focus-within,.acts:has([aria-pressed=true]){width:auto;opacity:1}
.acts:has([aria-pressed=true]) .back{opacity:0}
.row:hover .acts .back,.slide:hover .acts .back,.acts .back:focus-visible{opacity:1}
.acts::before{margin-right:4px;font-size:12px;color:var(--soft);pointer-events:none}
.acts:has(.lock:hover)::before{content:"Lock"}
.acts:has(.lock[aria-pressed=true]:hover)::before{content:"Unlock"}
.acts:has(.back:hover)::before{content:"Reset"}
.mini{display:grid;place-items:center;flex:none;width:22px;height:24px;color:#737373;pointer-events:auto}
.mini svg{width:13px;height:13px}
.mini:hover,.mini:focus-visible,.lock[aria-pressed=true]{color:var(--text)}
.more{color:#737373}
.row:hover .more,.open[aria-expanded=true]~.end .more{color:var(--text)}
.more svg{display:block;width:14px;height:14px}
.value small{margin-left:6px}
.mark{display:block;flex:none;width:16px;height:16px;margin-right:1px}
.glyph{display:grid;place-items:center;flex:none;width:18px}
.dot{display:block;width:14px;height:14px;border-radius:50%;outline:1px solid #ffffff2b;outline-offset:-1px}
.chips{display:flex;gap:5px;pointer-events:auto}
.chip{display:grid;place-items:center;flex:none;width:30px;height:22px;border-radius:6px;outline:1px solid #ffffff30;outline-offset:-1px;font-size:11px;font-weight:600}
:host(:not([data-mouse])) .chip:focus-visible,.chip:hover{outline:2px solid #ffffff80;outline-offset:1px}
.chip[aria-expanded=true]{outline:2px solid var(--text);outline-offset:1px}
.chip::after{grid-area:1/1;place-self:start end;margin:-2px -2px 0 0;width:6px;height:6px;border-radius:50%;box-shadow:0 0 0 1.5px var(--ground);background:var(--mark)}
.chip[data-changed]:not([aria-expanded=true])::after{content:""}
:host(:not([data-mouse])) .row>.name:has(~.chips .chip:focus-visible),.row>.name:has(~.chips .chip:hover,~.chips [aria-expanded=true]){visibility:hidden}
.chip .said{position:absolute;left:8px;width:116px;margin:0;padding:0;background:none;color:var(--text);font-size:13px;font-weight:400;text-align:left;visibility:hidden;pointer-events:none}
:host(:not([data-mouse])) .chip:focus-visible .said,.chip:hover .said,.chips:not(:has(.chip:hover)) [aria-expanded=true] .said{visibility:visible}

.fly{position:absolute;right:9px;z-index:2;display:flex;flex-direction:column;border:1px solid #3a3a3a;border-radius:10px;overflow:hidden;background:var(--raised)}
.fly.menu{width:200px}
.fly .paste{padding:2px 8px 8px}
.fly .paste input,.fly .paste button{height:28px}
.fly.picker{width:219px}
.fly.choices{width:219px;max-height:280px;border-radius:8px}
.fly.styles{max-height:360px}
.fly[data-from=above]{flex-direction:column-reverse}
.head{display:flex;align-items:center;gap:6px;flex:none;height:31px;padding:0 7px 0 9px;border-bottom:1px solid var(--line)}
[data-from=above]>.head{border-bottom:0;border-top:1px solid var(--line)}
.head .tick{color:var(--soft)}
.head .tick .dot{width:13px;height:13px}
.head input{flex:1;min-width:0;height:100%;padding:0;border:0;outline:0;background:none;user-select:text;-webkit-user-select:text}
.head input::placeholder{color:var(--text);font-family:var(--face,inherit)}
.list{min-height:0;overflow:auto;padding:4px;scroll-padding:26px 0 4px}
.list:focus-visible{outline:0}
.list h2{position:sticky;top:-4px;z-index:1;margin:0 -4px;padding:0 9px;background:var(--raised);font-size:11px;line-height:22px}
.list button{display:flex;align-items:center;gap:6px;width:100%;height:28px;padding:0 3px 0 5px;border-radius:7px}
.list button[data-active],.menu .list button:hover,.menu .list button:focus-visible{background:var(--strong)}
.list .name{color:var(--text)}
.list .note{padding:8px}
.tick{flex:none;width:13px;height:13px}
.tick svg{display:block;width:13px;height:13px}
.menu .list button{height:auto;min-height:27px}
.menu .list .name{padding-left:3px;white-space:normal}
.said-as{display:flex;align-items:baseline;gap:6px;flex:1;min-width:0}
.said-as .name{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.said-as small{flex:none}
.bands{margin-right:2px;display:flex;flex:none;overflow:hidden;border-radius:3px}
.bands i{width:12px;height:13px}

/* In one line like all the others: the name, the value, and the slider to its right. */
.slide{position:relative;display:grid;grid-template-columns:116px 66px minmax(0,1fr);align-items:center;column-gap:8px;height:32px;padding:0 8px;color:var(--soft)}
.slide>.name{grid-area:1/1}
.slide .acts{grid-area:1/1;justify-self:end}
.slide .acts::before{content:none!important}
.slide .mini{width:18px}
/* Nothing can be pointed at on a touch screen: there, what was changed has its way back in sight. */
@media (hover:none){.acts{width:auto;opacity:1}.acts .lock:not([aria-pressed=true]){display:none}.acts .back{opacity:1!important}}
.num{justify-self:start;width:70px;color:var(--text);height:20px;margin-left:-4px;padding:0 4px;border:0;border-radius:5px;background:none;font-variant-numeric:tabular-nums;cursor:text}
@supports (field-sizing:content){.num{field-sizing:content;width:auto;min-width:24px}}
.num:hover:enabled{background:var(--faint)}
.num:focus{outline:1px solid var(--ring);background:var(--faint);user-select:text;-webkit-user-select:text}
:host([data-mouse]) .num:focus{outline:1px solid var(--ring)}
.slide [type=range]{appearance:none;width:100%;height:20px;margin:0;background:none;cursor:pointer}
.slide[data-off]{opacity:.4}
.slide[data-off] .num{grid-column:2/-1;width:100%}
.slide[data-off] [type=range]{display:none}
.slide [type=range]:focus-visible{outline:0}
.slide [type=range]::-webkit-slider-runnable-track{height:4px;border-radius:2px;background:linear-gradient(to right,var(--text) var(--share),var(--strong) var(--share))}
.slide [type=range]::-moz-range-track{height:4px;border-radius:2px;background:linear-gradient(to right,var(--text) var(--share),var(--strong) var(--share))}
.slide [type=range]::-webkit-slider-thumb{appearance:none;width:14px;height:14px;margin-top:-5px;border:0;border-radius:50%;background:#fff;box-shadow:0 0 0 3px var(--ground)}
.slide [type=range]::-webkit-slider-thumb{transition:transform .12s var(--out)}
.slide [type=range]:hover::-webkit-slider-thumb{transform:scale(1.12)}
.slide [type=range]:active::-webkit-slider-thumb{transform:scale(1.25)}
.slide [type=range]::-moz-range-thumb{width:14px;height:14px;border:0;border-radius:50%;background:#fff;box-shadow:0 0 0 3px var(--ground)}
.slide [type=range]:focus-visible::-webkit-slider-thumb{box-shadow:0 0 0 2px var(--ground),0 0 0 4px var(--ring)}
.slide [type=range]:focus-visible::-moz-range-thumb{box-shadow:0 0 0 2px var(--ground),0 0 0 4px var(--ring)}

.fly .picker{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;padding:8px}
.field{position:relative;height:104px;border-radius:8px;cursor:crosshair;touch-action:none}
.field canvas{display:block;border-radius:8px;width:100%;height:100%}
.field i{position:absolute;width:14px;height:14px;margin:-7px;border-radius:50%;box-shadow:0 0 0 2px #fff,0 0 0 3px #0006;pointer-events:none}
.picker .slide{display:block;height:auto;padding:0}
.picker .slide>:not([type=range]){display:none}
.picker .slide [type=range]{display:block;height:16px}
.hue [type=range]::-webkit-slider-runnable-track{height:10px;border-radius:5px;background:linear-gradient(to right in oklch longer hue,oklch(.7 .16 0),oklch(.7 .16 360))}
.hue [type=range]::-moz-range-track{height:10px;border-radius:5px;background:linear-gradient(to right in oklch longer hue,oklch(.7 .16 0),oklch(.7 .16 360))}
.alpha [type=range]::-webkit-slider-runnable-track{height:10px;border-radius:5px;background:linear-gradient(to right,transparent,var(--now)),repeating-conic-gradient(#666 0 25%,#999 0 50%) 0/8px 8px}
.alpha [type=range]::-moz-range-track{height:10px;border-radius:5px;background:linear-gradient(to right,transparent,var(--now)),repeating-conic-gradient(#666 0 25%,#999 0 50%) 0/8px 8px}
.tint [type=range]::-webkit-slider-runnable-track{height:10px;border-radius:5px;background:linear-gradient(to right,#8a8a8a,var(--now))}
.tint [type=range]::-moz-range-track{height:10px;border-radius:5px;background:linear-gradient(to right,#8a8a8a,var(--now))}
.hue [type=range]::-webkit-slider-thumb,.alpha [type=range]::-webkit-slider-thumb,.tint [type=range]::-webkit-slider-thumb{margin-top:-2px;box-shadow:0 0 0 2px var(--raised)}

.paste,.copy{display:flex;align-items:center;gap:6px}
.paste input{flex:1;min-width:0;height:32px;padding:0 10px;border:0;border-radius:8px;background:var(--faint);font-size:12px}
.paste input::placeholder{color:#8f8f8f}
.paste button,.copy button{flex:none;height:32px;padding:0 10px;border-radius:8px;background:var(--faint)}
.wide{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:32px;border-radius:8px;background:var(--faint)}
.paste button:hover,.copy button:hover:enabled,.wide:hover{background:var(--strong)}
.copy{padding:0 8px 6px}
.copy button{display:flex;align-items:center;justify-content:center;gap:4px;min-width:72px}
.copy button svg{width:13px;height:13px}
.copy .name{width:70px}
.copy .value{text-align:left}
.copy code{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
code{font:12px/18px ui-monospace,Menlo,monospace}
code,ul{user-select:text;-webkit-user-select:text}
.note{margin:0;padding:2px 8px 6px;font-size:12px;color:var(--soft);overflow-wrap:anywhere}
.picker .note{padding:0}
.said{margin:8px 16px;padding:8px 12px;border-radius:8px;background:var(--faint)}
.record{padding:2px 8px 8px}
.record .note{padding:0 0 8px}
ul{max-height:210px;overflow:auto;margin:0 0 8px;padding:0 8px;list-style:none;font:12px/20px ui-monospace,Menlo,monospace;overflow-wrap:anywhere}

footer{display:flex;flex:none;gap:6px;padding:10px 12px;border-top:1px solid var(--line)}
footer button{height:34px;padding:0 14px;border-radius:9px;text-align:center}
/* One height, one corner, one ground: three buttons that belong together. */
footer .tools{display:flex;gap:6px}
footer .tool{display:grid;width:34px;height:34px;padding:0;border-radius:9px;background:var(--faint);color:var(--text)}
footer .tool:hover:enabled{background:var(--strong)}
footer .quiet{background:var(--faint)}
.quiet:hover:enabled{background:var(--strong)}
.main{flex:1;background:var(--text);color:#171717;font-weight:500}
.main:hover:enabled{background:#e5e5e5}
.main,.wide,.paste button,.copy button{transition:transform .14s var(--out),background-color .14s}
.main:active:enabled,.wide:active,.paste button:active,.copy button:active:enabled{transform:scale(.98)}
.tool svg,.mini svg{transition:transform .14s var(--out)}
.tool:active:enabled svg,.mini:active svg{transform:scale(.86)}
/* Nothing to use yet: it steps forward with the first change. */
.main[data-idle]{background:var(--faint);color:var(--text)}
.main[data-idle]:hover{background:var(--strong)}
.tip{position:absolute;z-index:3;padding:3px 7px;border:1px solid #3a3a3a;border-radius:6px;background:var(--raised);font-size:12px;white-space:nowrap;pointer-events:none}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`
