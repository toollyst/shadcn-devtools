/** The panel's own look: always the same, whatever the app looks like. */
export const panelCss = /* css */ `
:host{all:initial;position:fixed;inset:auto 16px 16px auto;margin:0;padding:0;border:0;background:none;overflow:visible;z-index:2147483647;color-scheme:dark;font:13px/1.4 ui-sans-serif,system-ui,sans-serif;color:#ededed}
:host([data-side=left]){inset:auto auto 16px 16px}
*{box-sizing:border-box}
button,select,input{font:inherit;color:inherit}
button{cursor:pointer}
svg{width:16px;height:16px;flex:none}
.opener{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;border:1px solid #3a3a3a;background:#0f0f0f;box-shadow:0 4px 16px #0005}
.opener[data-touched]{border-color:#7dd3fc;color:#7dd3fc}
.panel{display:flex;flex-direction:column;width:304px;height:min(680px,calc(100vh - 32px));border-radius:12px;border:1px solid #2e2e2e;background:#0f0f0f;box-shadow:0 12px 40px #0007;overflow:hidden}
header{display:flex;align-items:center;gap:2px;padding:6px 8px}
.tools{display:flex;flex:1}
.tool,.lock{display:grid;place-items:center;width:28px;height:28px;padding:0;border:0;border-radius:6px;background:none;color:#c4c4c4}
.plain{height:28px;padding:0 8px;border:0;border-radius:6px;background:none}
.tool:hover,.plain:hover,.lock:hover{background:#242424}
nav{display:grid;grid-template-columns:repeat(3,1fr);margin:0 12px;padding:3px;border-radius:9px;background:#1d1d1d}
nav button{height:26px;border:0;border-radius:6px;background:none;color:#b0b0b0}
nav button[aria-pressed=true]{background:#383838;color:#fff}
.body{flex:1;overflow:auto;padding:2px 12px 14px;scrollbar-width:thin;scrollbar-color:#3a3a3a transparent}
.head{display:flex;align-items:center;justify-content:space-between;min-height:24px;margin:12px 0 4px}
h2{margin:0;font-size:12px;font-weight:500;color:#a8a8a8}
h2 small{font-size:12px;color:#858585}
h3{margin:10px 0 6px;font-size:12px;font-weight:500;color:#858585}
a{color:inherit}
.more{margin-top:6px;width:100%;height:30px;border:1px dashed #3a3a3a;border-radius:7px;background:none;color:#c4c4c4}
.more:hover{background:#1a1a1a}
.more+.grid{margin-top:6px}
.grid span{overflow:hidden;text-overflow:ellipsis}
.grid i+i{margin-left:-9px}
.named button{text-transform:none!important}
.lock{width:24px;height:24px;color:#6f6f6f}
.lock svg{width:13px;height:13px}
.lock[aria-pressed=true]{color:#7dd3fc}
[hidden]{display:none!important}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.two{grid-template-columns:repeat(2,1fr)}
.grid button{display:flex;align-items:center;gap:6px;min-width:0;height:30px;padding:0 9px;border-radius:7px;border:1px solid #2e2e2e;background:#1a1a1a;text-transform:capitalize;white-space:nowrap;overflow:hidden}
.two button{text-transform:none}
.grid button:hover{background:#242424}
.grid button[aria-pressed=true]{border-color:#ededed;background:#2b2b2b}
i{flex:none;width:10px;height:10px;border-radius:50%;box-shadow:0 0 0 1px #fff3}
button:disabled{opacity:.4;cursor:default}
button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid #7dd3fc;outline-offset:1px}
select,input[type=text]{width:100%;min-width:0;height:32px;padding:0 8px;border-radius:7px;border:1px solid #2e2e2e;background:#1a1a1a}
input::placeholder{color:#858585}
.token{display:flex;align-items:center}
.token>button:first-child{display:flex;flex:1;align-items:center;gap:9px;height:28px;padding:0 6px;border:0;border-radius:6px;background:none;text-align:left}
.token>button:first-child:hover,.token>button[aria-expanded=true]{background:#1f1f1f}
.token i{width:16px;height:16px;border-radius:5px}
.edit{margin:4px 0 8px;padding:8px 10px;border-radius:8px;background:#191919}
.slide{display:grid;grid-template-columns:62px 1fr 52px;align-items:center;gap:8px;height:28px}
.slide span{color:#c4c4c4}
.slide output{text-align:right;font-variant-numeric:tabular-nums;color:#a8a8a8}
input[type=range]{width:100%;margin:0;accent-color:#ededed}
.edit input[type=text]{margin-top:6px}
.note{margin:6px 0;font-size:12px;color:#a8a8a8}
.copy{display:flex;gap:6px;margin-bottom:6px}
.copy code{flex:1;min-width:0;height:32px;padding:0 9px;border-radius:7px;background:#1a1a1a;font:12px/32px ui-monospace,Menlo,monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.copy button,.wide,.pair button{height:32px;padding:0 12px;border-radius:7px;border:1px solid #2e2e2e;background:#262626}
.copy button:hover,.wide:hover:enabled,.pair button:hover{background:#303030}
.wide{width:100%}
.pair{display:grid;grid-template-columns:1fr 2fr;gap:6px}
.pair .main{background:#ededed;border-color:#ededed;color:#0f0f0f}
.pair .main:hover:enabled{background:#fff}
.plan{margin:8px 0;padding:8px 10px;border-radius:8px;background:#191919}
.plan strong{font-weight:500}
.plan ul{max-height:132px;overflow:auto;margin:4px 0 8px;padding:0;list-style:none;font:12px/1.6 ui-monospace,Menlo,monospace;color:#c4c4c4;overflow-wrap:anywhere;scrollbar-width:thin}
footer{padding:9px 14px;border-top:1px solid #262626;font-size:12px;color:#a8a8a8}
`
