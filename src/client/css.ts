/** The panel's own look: always the same, whatever the app looks like. */
export const panelCss = /* css */ `
:host{all:initial;position:fixed;inset:auto 16px 16px auto;margin:0;padding:0;border:0;background:none;overflow:visible;z-index:2147483647;color-scheme:dark;font:13px/1.4 ui-sans-serif,system-ui,sans-serif;color:#ededed}
*{box-sizing:border-box}
button,select{font:inherit;color:inherit}
.opener{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;border:1px solid #3a3a3a;background:#0f0f0f;box-shadow:0 4px 16px #0005;cursor:pointer}
.opener svg{width:18px;height:18px}
.opener[data-touched]{border-color:#7dd3fc;color:#7dd3fc}
.panel{display:flex;flex-direction:column;width:288px;max-height:min(640px,calc(100vh - 32px));border-radius:12px;border:1px solid #2e2e2e;background:#0f0f0f;box-shadow:0 12px 40px #0007;overflow:hidden}
header{display:flex;align-items:center;gap:4px;padding:8px 8px 8px 14px;border-bottom:1px solid #262626}
header strong{flex:1;font-weight:600}
.body{overflow:auto;padding:4px 14px 14px;scrollbar-width:thin}
h2{margin:12px 0 6px;font-size:12px;font-weight:500;color:#a1a1a1}
h2 small{font-size:12px;color:#7a7a7a}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.grid button{display:flex;align-items:center;gap:6px;min-width:0;height:30px;padding:0 9px;border-radius:7px;border:1px solid #2e2e2e;background:#1a1a1a;text-transform:capitalize;cursor:pointer;white-space:nowrap;overflow:hidden}
.grid button:hover{background:#242424}
.grid button[aria-pressed=true]{border-color:#ededed;background:#2b2b2b}
.grid i{flex:none;width:10px;height:10px;border-radius:50%;box-shadow:0 0 0 1px #fff3}
.plain{height:28px;padding:0 8px;border:0;border-radius:6px;background:none;cursor:pointer}
.plain:hover{background:#242424}
button:disabled{opacity:.4;cursor:default}
button:focus-visible,select:focus-visible{outline:2px solid #7dd3fc;outline-offset:1px}
select{width:100%;height:32px;padding:0 8px;border-radius:7px;border:1px solid #2e2e2e;background:#1a1a1a}
footer{padding:10px 14px;border-top:1px solid #262626;font-size:12px;color:#a1a1a1}
`
