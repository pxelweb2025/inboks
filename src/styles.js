export const CSS = `
:root{color-scheme:light;--ink:#0F1A2A;--ink2:#2A3442;--muted:#4A5565;--line:#E3E7EC;--bg:#FFFFFF;--soft:#F5F7F9;--accent:#0B6E69;--accent2:#2BB3A8;--r:14px;
  --surface:#FFFFFF;--header:rgba(255,255,255,.96);--solid:#0F1A2A;--on-solid:#FFFFFF;--date-bg:#E8EEFB;--date-fg:#1F3A8A;--corp-bg:#FDF0E1;--corp-fg:#7A3E00;
  --ok-bg:#E3F4EF;--ok-fg:#065F46;--foot:#0F1A2A;--dot:#C9D2DE;--shadow:rgba(15,26,42,.08)}
:root[data-theme="dark"]{color-scheme:dark;--ink:#E8EDF3;--ink2:#C3CCD8;--muted:#9AA6B5;--line:#263241;--bg:#0B121B;--soft:#152030;--accent:#3CC4B8;--accent2:#5FD0C6;
  --surface:#111A26;--header:rgba(11,18,27,.94);--solid:#E8EDF3;--on-solid:#0B121B;--date-bg:#1C2A44;--date-fg:#BCCBF5;--corp-bg:#3A2A14;--corp-fg:#F3C58A;
  --ok-bg:#12332B;--ok-fg:#7EE0C0;--foot:#060B11;--dot:#3A4656;--shadow:rgba(0,0,0,.45)}
.theme .sun,:root[data-theme="dark"] .theme .moon{display:none}
:root[data-theme="dark"] .theme .sun{display:block}
:root[data-theme="dark"] .logo svg{border-radius:9px;box-shadow:0 0 0 1px #2E3B4C}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
a{color:inherit;text-decoration:none}
a:hover{color:var(--accent)}
a:focus-visible,button:focus-visible,input:focus-visible{outline:3px solid var(--accent2);outline-offset:2px}
h1,h2,h3{font-family:"Space Grotesk",Inter,system-ui,sans-serif;letter-spacing:-.01em;margin:0}
.wrap{max-width:1240px;margin:0 auto;padding:0 24px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}

/* Header */
.top{position:sticky;top:0;z-index:20;background:var(--header);backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}
.bar{display:flex;align-items:center;gap:20px;padding:14px 0}
.logo{font-family:"Space Grotesk",sans-serif;font-weight:700;font-size:26px;letter-spacing:-.03em;display:inline-flex;align-items:center;gap:10px}
.logo svg{flex:none}
.logo .wm span{color:var(--accent)}
.tag{font-size:20px;font-weight:700;letter-spacing:-.01em;color:var(--ink);white-space:nowrap}
@media (max-width:1180px){.tag{font-size:16px}.bar{gap:14px}}
@media (max-width:960px){.tag{display:none}}
.grow{flex:1}
.search{display:flex;align-items:center;gap:8px;height:44px;padding:0 16px;border:1px solid var(--line);border-radius:999px;background:var(--soft);flex:0 1 320px;min-width:150px}
.search input{border:0;background:transparent;font:inherit;font-size:14px;flex:1;min-width:0;outline:none;color:var(--ink)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:44px;padding:0 20px;border-radius:999px;font-weight:600;font-size:14px;border:1px solid var(--ink);background:var(--bg);color:var(--ink);cursor:pointer;font-family:inherit}
.btn.dark{background:var(--solid);color:var(--on-solid);border-color:var(--solid)}
.btn.dark:hover{color:var(--on-solid);opacity:.9}
.btn.accent{background:var(--accent);border-color:var(--accent);color:var(--on-solid)}
.icon{width:44px;height:44px;padding:0;border:1px solid var(--line);background:var(--bg);border-radius:999px;display:inline-grid;place-items:center;cursor:pointer;color:var(--ink)}
.icon[aria-pressed="true"]{background:var(--solid);color:var(--on-solid);border-color:var(--solid)}
.chips{display:flex;gap:8px;overflow-x:auto;padding:0 0 14px;scrollbar-width:none}
.chips::-webkit-scrollbar{display:none}
@media (min-width:721px){.chips{flex-wrap:wrap;overflow:visible;gap:5px}.chip{padding:0 10px;font-size:13px;height:34px}}
.chip{display:inline-flex;align-items:center;height:36px;padding:0 16px;border-radius:999px;font-size:14px;font-weight:500;white-space:nowrap;border:1px solid var(--line);background:var(--soft)}
.chip.on{background:var(--solid);color:var(--on-solid);border-color:var(--solid)}

/* Sections */
main{padding:28px 0 64px}
.head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:0 0 18px}
.head h1{font-size:32px;line-height:1.12;letter-spacing:-.02em}
.head h2{font-size:26px}
.meta{font-size:13px;color:var(--muted)}
.more{font-size:14px;font-weight:600;color:var(--accent)}
.intro{max-width:760px;color:var(--ink2);font-size:17px;margin:-6px 0 24px}
section{margin-bottom:48px}

/* Lead + side */
.lead-row{display:flex;flex-wrap:wrap;gap:24px;align-items:flex-start}
.lead{flex:999 1 560px;min-width:0;border:1px solid var(--line);border-radius:18px;overflow:hidden;display:flex;flex-direction:column}
.lead .cover{color:#fff;padding:24px 30px;display:flex;flex-direction:column;justify-content:space-between;gap:16px;min-height:150px}
.lead h2{font-size:clamp(22px,2.4vw,32px);line-height:1.15;letter-spacing:-.02em;max-width:760px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.lead .body{padding:16px 30px 20px;display:flex;flex-direction:column;gap:14px}
.lead p{margin:0;font-size:16px;color:var(--ink2);max-width:700px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:3em}
.lead[hidden]{display:none}
.toast{position:fixed;left:50%;bottom:24px;transform:translate(-50%,20px);background:var(--solid);color:var(--on-solid);padding:12px 18px;border-radius:12px;font-size:14px;max-width:calc(100% - 32px);opacity:0;pointer-events:none;transition:opacity .2s,transform .2s;z-index:50;overflow-wrap:anywhere}
.toast.on{opacity:1;transform:translate(-50%,0)}
@media (max-width:720px){.toast{bottom:96px}}
.slide img.art{opacity:.45;object-position:70% 20%}
.lead img.art{object-position:right center}
.cpebox{border:1px solid var(--line);border-radius:16px;padding:20px 22px;margin:8px 0 28px;background:var(--bg2,transparent)}
.cpebox h2{font-size:19px;margin:0 0 10px}
.cpebox ul{margin:0 0 10px;padding-left:20px;line-height:1.55}
.cpebox li{margin:4px 0}
.cpebox .note{font-size:14px;color:var(--ink2);margin:0}
.tgroup{margin:28px 0}
.tgroup h2{font-size:21px;margin:0 0 4px}
.tlist{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:14px;margin-top:12px}
.titem{border:1px solid var(--line);border-radius:14px;padding:16px 18px;display:flex;flex-direction:column;gap:6px}
.titem .trow{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}
.titem h3{font-size:16px;line-height:1.35;margin:0}
.titem h3 a{color:var(--ink)}
.titem .by{font-size:13px;color:var(--ink2)}
.titem p{margin:2px 0 4px;font-size:14.5px;line-height:1.5}
.titem .tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:auto}
.titem .tags span{font-size:12.5px;border:1px solid var(--line);border-radius:999px;padding:3px 9px;color:var(--ink2)}
.cpe{flex:none;font-size:12px;font-weight:600;border-radius:999px;padding:4px 9px;border:1px solid var(--line);color:var(--ink2);white-space:nowrap}
.cpe.ok{background:#E7F6EC;border-color:#B7E2C4;color:#166534}
:root[data-theme="dark"] .cpe.ok{background:#12301D;border-color:#1F5130;color:#86EFAC}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .cpe.ok{background:#12301D;border-color:#1F5130;color:#86EFAC}}
@media (max-width:720px){.tlist{grid-template-columns:1fr}.titem .trow{flex-direction:column}}
.crumbs{font-size:14px;color:var(--ink2);margin:0 0 14px}
.crumbs a{color:var(--ink2)}
.story{max-width:860px}
.story .cover{min-height:260px;justify-content:space-between}
.story .cover.has-pic{min-height:320px}
.story h1{font-size:clamp(26px,3.2vw,38px);line-height:1.15;letter-spacing:-.02em;color:#fff;margin:0}
.story .body p{display:block;-webkit-line-clamp:unset;min-height:0;font-size:17px;line-height:1.6}
.story .body p.note{font-size:13px;color:var(--ink2)}
@media (max-width:720px){.story .cover,.story .cover.has-pic{min-height:240px;padding:20px}.story .body{padding:16px 20px 20px}.story .btn.dark{flex:1 1 100%;height:auto;min-height:48px;padding:12px 18px;text-align:center}}
.lead-rot{flex:999 1 560px;min-width:0;display:flex;flex-direction:column;gap:10px}
.lead-rot .lead{flex:none}
.dots{display:flex;justify-content:center;gap:2px}
.dot{width:28px;height:28px;padding:0;border:0;background:transparent;cursor:pointer;display:grid;place-items:center}
.dot::before{content:'';width:9px;height:9px;border-radius:50%;background:var(--dot);transition:background .2s,transform .2s}
.dot[aria-current="true"]::before{background:var(--ink);transform:scale(1.2)}
.pill{font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;background:rgba(255,255,255,.18);padding:5px 11px;border-radius:999px}
.row{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.side{flex:1 1 260px;max-width:330px;min-width:0;display:flex;flex-direction:column;gap:16px}
.box.kd{padding:16px 18px}
.box.kd h2{font-size:17px}
.kd .date{gap:10px;margin-top:10px}
.kd .date .d{flex-basis:46px;border-radius:8px;padding:4px 0}
.kd .date .d b{font-size:18px}
.kd .date .d small{font-size:10px}
.kd .date .t{font-size:13px;line-height:1.35}
.kd .more{font-size:13px}
.box{border:1px solid var(--line);border-radius:18px;padding:22px}
.box h2{font-size:20px}
.box.dark{background:#0F1A2A;color:#fff;border-color:#0F1A2A}
.box.dark p{color:#C9D2DE}
.date{display:flex;gap:14px;align-items:flex-start;margin-top:14px}
.date .d{flex:0 0 60px;text-align:center;border-radius:10px;background:var(--date-bg);color:var(--date-fg);padding:6px 0}
.date .d b{display:block;font-family:"Space Grotesk",sans-serif;font-size:24px;line-height:1.1}
.date .d small{font-size:12px;font-weight:600}
.date .t{font-size:14px;line-height:1.45}

/* Cards */
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:20px}
.card{border:1px solid var(--line);border-radius:var(--r);overflow:hidden;display:flex;flex-direction:column;background:var(--surface);transition:box-shadow .15s}
.card:hover{box-shadow:0 6px 24px var(--shadow)}
.card .cover{color:#fff;height:64px;padding:12px 16px;display:flex;justify-content:space-between;align-items:flex-start}
.card .cat{font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase}
.card .mk{font-family:"Space Grotesk",sans-serif;font-size:30px;font-weight:700;opacity:.35;line-height:1}
.thumb{position:relative;height:160px;overflow:hidden}
.thumb .ph{width:100%;height:100%;object-fit:cover;display:block}
.tcat{position:absolute;left:12px;bottom:12px;font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#fff;background:rgba(15,26,42,.78);padding:4px 9px;border-radius:999px}
.has-pic{position:relative;overflow:hidden}
.has-pic>img.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.has-pic::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(15,26,42,.45) 0%,rgba(15,26,42,.55) 40%,rgba(15,26,42,.88) 100%)}
.has-pic>*:not(img){position:relative;z-index:1}
.lead .cover.has-pic{min-height:230px}
.card .in{padding:16px 18px 18px;display:flex;flex-direction:column;gap:8px;flex:1}
.card h3{font-size:18px;line-height:1.28}
.card p{margin:0;font-size:14px;color:var(--ink2)}
.card .foot{margin-top:auto;padding-top:8px;display:flex;justify-content:space-between;align-items:center}
.corp{display:inline-block;font-size:11px;font-weight:600;color:var(--corp-fg);background:var(--corp-bg);border-radius:6px;padding:2px 8px;margin-left:6px}
.save{width:40px;height:40px}

.list{display:flex;flex-direction:column;border-top:1px solid var(--line)}
.li{display:flex;gap:16px;padding:16px 0;border-bottom:1px solid var(--line);align-items:flex-start}
.li .dot{flex:0 0 10px;height:10px;border-radius:3px;margin-top:8px}
.li h3{font-size:18px;line-height:1.3}
.li p{margin:4px 0 0;font-size:14px;color:var(--ink2)}

.vids{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px}
.vid{border:1px solid var(--line);border-radius:var(--r);padding:14px;display:flex;gap:14px;align-items:center}
.vid .pl{flex:0 0 52px;height:52px;border-radius:12px;background:var(--ink);display:grid;place-items:center}

.pager{display:flex;gap:12px;justify-content:center;margin-top:28px}
.empty{padding:40px;text-align:center;color:var(--muted);border:1px dashed var(--line);border-radius:var(--r)}
table.src{width:100%;border-collapse:collapse;font-size:14px}
table.src th,table.src td{text-align:left;padding:10px 8px;border-bottom:1px solid var(--line);vertical-align:top}
.st{font-size:12px;font-weight:600;border-radius:6px;padding:2px 8px;white-space:nowrap}
.st.ok{background:var(--ok-bg);color:var(--ok-fg)}.st.wait{background:var(--soft);color:var(--muted)}.st.off{background:var(--corp-bg);color:var(--corp-fg)}
.tablewrap{overflow-x:auto}
.prose{max-width:720px;font-size:17px;color:var(--ink2)}
.prose h2{font-size:24px;color:var(--ink);margin:28px 0 8px}

footer{background:var(--foot);color:#C9D2DE;font-size:14px}
footer .wrap{padding-top:40px;padding-bottom:40px;display:flex;flex-wrap:wrap;gap:28px;justify-content:space-between}
footer a{color:#fff}
footer nav{display:flex;gap:24px;flex-wrap:wrap}

/* Get the app */
.getapp{display:inline-flex;align-items:center;gap:8px;height:44px;padding:0 16px 0 14px;border:1px solid var(--line);background:var(--bg);color:var(--ink);border-radius:999px;font-family:inherit;font-weight:600;font-size:14px;cursor:pointer;white-space:nowrap}
.getapp:hover{border-color:var(--ink)}
.getapp[hidden],.appdlg [hidden]{display:none}
.appdlg{border:0;border-radius:20px;padding:24px;max-width:440px;width:calc(100% - 32px);background:var(--bg);color:var(--ink);box-shadow:0 20px 60px rgba(0,0,0,.3)}
.appdlg::backdrop{background:rgba(15,26,42,.55)}
.appdlg .dl-head{display:flex;gap:14px;align-items:center;margin-bottom:16px}
.appdlg .dl-head svg{flex:none;border-radius:12px}
.appdlg h2{font-size:19px;margin:0 0 4px}
.appdlg .dl-head p{margin:0;font-size:14px;color:var(--ink2)}
.appdlg .steps{list-style:none;padding:0;margin:0 0 18px;display:grid;gap:12px}
.appdlg .steps li{display:flex;gap:12px;align-items:flex-start;font-size:15px;line-height:1.45}
.appdlg .si{flex:none;width:36px;height:36px;border-radius:10px;border:1px solid var(--line);display:grid;place-items:center;color:var(--ink)}
.appdlg .si svg{border-radius:6px}
.appdlg kbd{font-family:inherit;font-weight:600;font-size:13px;border:1px solid var(--line);border-bottom-width:2px;border-radius:6px;padding:2px 6px}

/* Phone */
.swipe,.tabbar{display:none}
@media (max-width:720px){
  .wrap{padding:0 16px}
  .tag,.search,.bar .btn{display:none}
  .getapp{width:44px;padding:0;justify-content:center}
  .getapp span{display:none}
  .appdlg{padding:20px;align-self:end;margin-bottom:16px}
  .bar{padding:12px 0}
  .head h1{font-size:24px}
  main{padding:18px 0 96px}
  .lead .cover,.lead .body{padding-left:22px;padding-right:22px}
  .home .lead-row,.home .latest{display:none}
  .home>.head .meta{display:none}
  .home>.head{margin-bottom:12px}
  /* fills the space between the heading and the bottom menu */
  .swipe{display:block;height:calc(100svh - 262px);min-height:270px;overflow-y:auto;scroll-snap-type:y mandatory;margin:0 -4px 12px;scrollbar-width:none}
  .swipe::-webkit-scrollbar{display:none}
  .slide{scroll-snap-align:start;height:100%;padding:4px 4px 12px}
  .slide article{height:100%;border-radius:20px;color:#fff;padding:18px 18px 16px;display:flex;flex-direction:column;justify-content:space-between;gap:14px}
  .slide .s-top,.slide .s-bot{flex:none}
  /* The text area takes the space that is left and trims long text, so the Read button always stays on the card */
  .slide .mid{flex:1 1 auto;min-height:0;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-start;gap:10px;padding-top:6px}
  .slide h2{font-size:clamp(21px,6.2vw,28px);line-height:1.15;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden;flex:none}
  .slide h2 a{color:#fff}
  .slide p{margin:0;font-size:15px;color:rgba(255,255,255,.88);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;flex:0 1 auto;min-height:0}
  .slide .read{flex:1;height:48px;background:#fff;color:#0F1A2A;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;font-weight:600}
  .slide .icon{background:transparent;color:#fff;border-color:rgba(255,255,255,.5);width:48px;height:48px}
  .hint{text-align:center;font-size:12px;color:var(--muted);margin-bottom:24px}
  .tabbar{display:grid;grid-template-columns:repeat(4,1fr);position:fixed;bottom:0;left:0;right:0;z-index:30;background:var(--surface);border-top:1px solid var(--line);padding:4px 8px calc(8px + env(safe-area-inset-bottom))}
  .tabbar a{display:flex;flex-direction:column;align-items:center;gap:3px;padding:8px 0;font-size:11px;color:var(--muted)}
  .tabbar a.on{color:var(--accent);font-weight:600}
}
@media (max-width:720px) and (max-height:700px){.slide h2{-webkit-line-clamp:3}.slide p{-webkit-line-clamp:2}}
@media (max-width:720px) and (max-height:600px){.slide p{display:none}}
@media (prefers-reduced-motion:reduce){*{scroll-behavior:auto!important;transition:none!important}}
`;
