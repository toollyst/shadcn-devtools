/** The panel's own look: always the same, whatever the app looks like. */
export const panelCss = /* css */ `
:host{all:initial;position:fixed;inset:auto 16px 16px auto;margin:0;padding:0;border:0;background:none;overflow:visible;z-index:2147483647;color-scheme:dark;
  --ground:#171717;--text:#fafafa;--soft:#a3a3a3;--line:#ffffff17;--faint:#ffffff0d;--strong:#ffffff1f;--ring:#7dd3fc;
  font:13px/18px ui-sans-serif,system-ui,sans-serif;color:var(--text);-webkit-font-smoothing:antialiased}
:host([data-side=left]){inset:auto auto 16px 16px}
*{box-sizing:border-box}
button,input{font:inherit;color:inherit}
button{margin:0;padding:0;border:0;background:none;cursor:pointer;text-align:left}
button:disabled{opacity:.4;cursor:default}
svg{width:16px;height:16px;flex:none}
i{font-style:normal}
a{color:inherit;text-underline-offset:2px}
h2{margin:0;padding:0 8px;font-size:12px;line-height:24px;font-weight:500;color:var(--soft)}
small{font-size:11px;color:var(--soft)}
[hidden]{visibility:hidden}
:focus-visible{outline:2px solid var(--ring);outline-offset:-2px}

.opener{display:grid;place-items:center;width:40px;height:40px;border-radius:12px;background:var(--ground);box-shadow:0 0 0 1px var(--line),0 0 0 1px #0003,0 6px 20px #0004;transition:transform .12s}
.opener:active{transform:scale(.95)}
.opener[data-touched]{color:var(--ring)}
.panel,.fly{background:var(--ground);box-shadow:0 0 0 1px #0002,inset 0 0 0 1px var(--line),0 16px 48px #0005,0 2px 8px #0003}
.panel{display:flex;flex-direction:column;width:320px;height:min(600px,calc(100vh - 32px));border-radius:16px;overflow:hidden}

header{display:flex;align-items:center;padding:10px 10px 6px 12px}
header .tool{width:26px}
.combo{display:flex;align-items:center;gap:8px;flex:1;min-width:0;height:40px;margin-right:6px;padding:0 10px;border-radius:10px;background:var(--faint);box-shadow:inset 0 0 0 1px var(--line)}
.combo:hover,.combo[aria-expanded=true]{background:var(--strong)}
.combo svg{width:14px;height:14px;color:var(--soft)}
.combo strong{font-weight:600}
.two{flex:1;min-width:0}
.two>*{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;line-height:16px}
.two small{line-height:14px}
[data-waiting]{animation:wait 1s ease-in-out infinite alternate}
@keyframes wait{to{opacity:.4}}
.tool{display:grid;place-items:center;flex:none;width:28px;height:28px;border-radius:8px;color:var(--soft)}
.tool:hover:enabled,.tool[aria-expanded=true]{background:var(--faint);color:var(--text)}
.tool svg path{vector-effect:non-scaling-stroke}

nav{display:flex;padding:0 16px;border-bottom:1px solid var(--line)}
nav button{height:36px}
.title button{display:flex;align-items:center;gap:8px;color:var(--text);font-weight:500}

.body{flex:1;min-height:0;overflow:auto;padding:4px 0;scrollbar-width:thin;scrollbar-color:#ffffff2b transparent}
.group{padding:6px 8px}
.group+.group{border-top:1px solid var(--line)}
.fold[aria-expanded=true] svg{transform:rotate(180deg)}
.fold{display:flex;align-items:center;gap:6px;width:100%;height:32px;padding:0 8px;border-radius:8px;color:var(--soft)}
.fold:hover{background:var(--faint);color:var(--text)}
.fold svg{width:14px;height:14px;margin-left:auto}
.fold i{width:5px;height:5px;border-radius:50%;background:var(--text)}
.segments{display:flex;padding:2px;border-radius:9px;background:var(--faint)}
.segments button{flex:1;height:26px;border-radius:7px;color:var(--soft);text-align:center}
.segments button:hover{color:var(--text)}
.segments button[aria-pressed=true]{background:var(--strong);color:var(--text)}

.row{position:relative;display:flex;align-items:center;gap:8px;height:32px;padding:0 8px;pointer-events:none}
.open{position:absolute;inset:0;border-radius:8px;pointer-events:auto}
.open:hover,.open[aria-expanded=true]{background:var(--faint)}
.row>:not(.open){position:relative}
.name{flex:none;color:var(--soft)}
.strong{color:var(--text)}
.value{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;text-align:right;color:var(--soft)}
[data-changed] .value,[data-changed] .chip+.name{color:var(--text)}
.end{position:relative;display:grid;align-items:center;justify-items:end;flex:none;width:26px;height:24px}
.mini{display:grid;place-items:center;flex:none;width:20px;height:20px;border-radius:6px;color:var(--soft);pointer-events:auto}
.mini svg{width:13px;height:13px}
.mini:hover{color:var(--text);background:var(--strong)}
.lock{margin-left:-4px;opacity:0}
.row:hover .lock,.slide:hover .lock,.lock:focus-visible,.lock[aria-pressed=true]{opacity:1}
.end .back{position:absolute;inset:0;width:auto;height:auto;opacity:0;background:#292929}
.row:hover .back,.end .back:focus-visible{opacity:1}
.glyph{display:grid;place-items:center;flex:none;width:18px}
.dot{display:block;width:14px;height:14px;border-radius:50%;box-shadow:inset 0 0 0 1px #ffffff2b}
.aa{font-size:14px}
.text{height:24px;padding:0 6px;margin:0 -2px;border-radius:6px;color:var(--soft)}
.text:hover{color:var(--text);background:var(--faint)}
.line{display:flex;align-items:center;gap:4px;height:30px;padding:0 12px 0 16px;font-size:12px;color:var(--soft)}
.line>span{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.line .text{flex:none}
.line .tool{width:26px;height:26px}
.line .tool svg{width:15px;height:15px}
.chip{display:grid;place-items:center;flex:none;width:32px;height:22px;border-radius:6px;box-shadow:inset 0 0 0 1px #8884;font-size:12px;font-weight:500}
.ratio{font-size:12px;font-variant-numeric:tabular-nums;color:var(--soft)}
.ratio[data-low]{color:#fbbf24}

.fly{position:absolute;right:12px;z-index:2;width:184px;max-height:240px;border-radius:10px;overflow:hidden;background:#212121;box-shadow:0 0 0 1px #ffffff1f,0 8px 24px #0009}
.fly.menu{width:200px}
.fly .paste{padding:2px 8px 8px}
.fly .paste input,.fly .paste button{height:28px}
.fly.picker{width:208px;max-height:none}
.fly{display:flex;flex-direction:column}
.fly.styles{width:296px;max-height:340px}
.fly.themes{width:216px;max-height:280px}
.find{display:flex;align-items:center;gap:7px;flex:none;height:32px;padding:0 11px;border-bottom:1px solid var(--line);color:var(--soft)}
.find svg{width:13px;height:13px}
.find input{flex:1;min-width:0;height:100%;padding:0;border:0;outline:0;background:none;color:var(--text)}
.find input::placeholder{color:#8f8f8f}
.list{min-height:0;overflow:auto;padding:4px;scrollbar-width:thin;scrollbar-color:#ffffff2b transparent}
.list h2{padding:0 8px;font-size:11px;line-height:22px}
.list button{display:flex;align-items:center;gap:6px;width:100%;height:27px;padding:0 8px 0 5px;border-radius:7px}
.list button:hover{background:var(--faint)}
.list .name{color:var(--text)}
.tick{flex:none;width:13px;height:13px}
.tick svg{display:block;width:13px;height:13px}
.menu .list .name{padding-left:3px}
.styles .list button{height:38px;padding-right:4px}
.list img{flex:none;width:135px;height:30px;border-radius:6px;box-shadow:0 0 0 1px var(--line)}
.bands{display:flex;flex:none;overflow:hidden;border-radius:4px;box-shadow:0 0 0 1px var(--line)}
.bands i{width:12px;height:13px}

.slide{display:grid;grid-template-columns:auto 1fr auto auto;align-items:center;column-gap:6px;padding:5px 8px 5px;color:var(--soft)}
.slide output{grid-column:4;line-height:20px;font-variant-numeric:tabular-nums;color:var(--text)}
.slide input{grid-column:1/-1;appearance:none;width:100%;height:20px;margin:0;background:none;cursor:pointer}
.slide[data-off]{opacity:.4}
.slide input:focus-visible{outline:0}
.slide input::-webkit-slider-runnable-track{height:4px;border-radius:2px;background:linear-gradient(to right,var(--text) var(--share),var(--strong) var(--share))}
.slide input::-moz-range-track{height:4px;border-radius:2px;background:linear-gradient(to right,var(--text) var(--share),var(--strong) var(--share))}
.slide input::-webkit-slider-thumb{appearance:none;width:14px;height:14px;margin-top:-5px;border:0;border-radius:50%;background:#fff;box-shadow:0 0 0 3px var(--ground)}
.slide input::-moz-range-thumb{width:14px;height:14px;border:0;border-radius:50%;background:#fff;box-shadow:0 0 0 3px var(--ground)}
.slide input:focus-visible::-webkit-slider-thumb{box-shadow:0 0 0 2px var(--ground),0 0 0 4px var(--ring)}
.slide input:focus-visible::-moz-range-thumb{box-shadow:0 0 0 2px var(--ground),0 0 0 4px var(--ring)}

.fly .picker{display:grid;gap:6px;padding:8px}
.field{position:relative;height:104px;border-radius:8px;cursor:crosshair;touch-action:none}
.field canvas{display:block;border-radius:8px;width:100%;height:100%}
.field i{position:absolute;width:14px;height:14px;margin:-7px;border-radius:50%;box-shadow:0 0 0 2px #fff,0 0 0 3px #0006;pointer-events:none}
.picker .slide{display:block;padding:0}
.picker .slide>:not(input){display:none}
.picker .slide input{display:block;height:16px}
.picker .paste input,.picker .paste button{height:28px}
.picker .paste button{padding:0 7px}
.hue input::-webkit-slider-runnable-track{height:10px;border-radius:5px;background:linear-gradient(to right in oklch longer hue,oklch(.7 .16 0),oklch(.7 .16 360))}
.hue input::-moz-range-track{height:10px;border-radius:5px;background:linear-gradient(to right in oklch longer hue,oklch(.7 .16 0),oklch(.7 .16 360))}
.alpha input::-webkit-slider-runnable-track{height:10px;border-radius:5px;background:linear-gradient(to right,transparent,var(--now)),repeating-conic-gradient(#666 0 25%,#999 0 50%) 0/8px 8px}
.alpha input::-moz-range-track{height:10px;border-radius:5px;background:linear-gradient(to right,transparent,var(--now)),repeating-conic-gradient(#666 0 25%,#999 0 50%) 0/8px 8px}
.hue input::-webkit-slider-thumb,.alpha input::-webkit-slider-thumb{margin-top:-2px;box-shadow:0 0 0 1px #0006,0 1px 3px #0008}

.paste,.copy{display:flex;align-items:center;gap:6px}
.paste input{flex:1;min-width:0;height:32px;padding:0 10px;border:0;border-radius:8px;background:var(--faint);font-size:12px}
.paste input::placeholder{color:#8f8f8f}
.paste button,.copy button{flex:none;height:32px;padding:0 10px;border-radius:8px;background:var(--faint)}
.wide{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:32px;border-radius:8px;background:var(--faint)}
.paste button:hover,.copy button:hover:enabled,.wide:hover{background:var(--strong)}
.copy{padding:0 8px 6px}
.copy .name{width:66px}
.copy .value{text-align:left}
.copy code{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
code{font:12px/18px ui-monospace,Menlo,monospace}
.note{margin:0;padding:2px 8px 6px;font-size:12px;color:var(--soft);overflow-wrap:anywhere}
.picker .note{padding:0}
.said{margin:8px 16px;padding:8px 12px;border-radius:8px;background:var(--faint)}
.record{padding:2px 8px 8px}
.record .note{padding:0 0 8px}
ul{max-height:210px;overflow:auto;margin:0 0 8px;padding:0 8px;list-style:none;font:12px/20px ui-monospace,Menlo,monospace;overflow-wrap:anywhere;scrollbar-width:thin;scrollbar-color:#ffffff2b transparent}

footer{display:flex;gap:8px;padding:12px 16px;border-top:1px solid var(--line)}
footer button{height:34px;padding:0 14px;border-radius:9px;text-align:center}
.quiet:hover:enabled{background:var(--faint)}
.main{flex:1;background:var(--text);color:#171717;font-weight:500}
.main:hover:enabled{background:#e5e5e5}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`
