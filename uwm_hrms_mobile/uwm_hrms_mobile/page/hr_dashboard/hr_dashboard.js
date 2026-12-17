/* HR Dashboard — DUX design system page.
   One place for HR: approvals, attention items, birthdays, holidays and every HRMS page.
   Data: uwm_hrms_mobile.hr_dashboard (get_overview / get_holiday_recipients / send_wishes / mark_notifications_read).
   Approvals reuse the existing, permission-checked endpoints in uwm_hrms_mobile.api and face_approval, so every
   approval rule is exactly the one the mobile app applies. The UI lives in a Shadow DOM so Frappe's global
   styles cannot leak in and the DUX tokens cannot leak out. */

frappe.pages["hr-dashboard"].on_page_load = function (wrapper) {
	const page = frappe.ui.make_app_page({ parent: wrapper, title: __("HR Dashboard"), single_column: true });
	wrapper.jew_hr_dashboard = jewHrDashboardBuild(page);
};
frappe.pages["hr-dashboard"].on_page_show = function (wrapper) {
	if (wrapper.jew_hr_dashboard) wrapper.jew_hr_dashboard.onShow();
};

function jewHrDashboardBuild(page) {
	"use strict";
	const CSS = "\n/* ===== DUX Digitech design tokens (from the DUX Digitech Design System) ===== */\n:host{display:block;\n  --iris:#0F8A52; --iris-soft:#34C77B; --iris-deep:#0B5D3B; --iris-tint:rgba(15,138,82,.10);\n  --cyan:#0B8F6A; --cyan-soft:#12A57C; --cyan-tint:rgba(11,143,106,.12);\n  --brand-grad:linear-gradient(90deg,var(--iris) 0%,#16A862 55%,var(--cyan) 100%);\n  --canvas:#F2F6F3; --surface-1:#FFFFFF; --surface-2:#FFFFFF; --surface-3:#EEF4F0;\n  --card-bg:#FFFFFF; --pill-bg:#F4F8F5; --th-bg:#F8FBF9; --meta-bg:#F8FBF9; --hdr-bg:rgba(255,255,255,.82);\n  --hairline:#E2EAE5; --hairline-2:#D5E0D9;\n  --fg-1:#10231A; --fg-2:#5B6B63; --fg-3:#93A39A; --fg-4:#AFBDB5;\n  --ok:#15916A; --ok-bg:rgba(21,145,106,.10); --pending:#B0741A; --pending-bg:rgba(176,116,26,.11); --err:#C8475E; --err-bg:rgba(200,71,94,.09);\n  --row-hover:rgba(15,138,82,.045); --avatar-bg:#EEF7F1; --scrollthumb:#CFDCD4;\n  --ambient:radial-gradient(120% 64% at 50% -16%,rgba(15,138,82,.06),transparent 60%),radial-gradient(80% 50% at 88% 6%,rgba(11,143,106,.045),transparent 55%);\n  --bg-app:var(--canvas); --bg-surface:var(--surface-1); --bg-card:var(--card-bg); --bg-sunken:var(--surface-3);\n  --text-primary:var(--fg-1); --text-secondary:var(--fg-2); --text-muted:var(--fg-3); --text-faint:var(--fg-4);\n  --border-subtle:var(--hairline); --border-strong:var(--hairline-2); --text-on-brand:#fff;\n  --mark-light-display:block; --mark-white-display:none;\n  --font-ui:'Geist','Geist Variable',system-ui,-apple-system,'Segoe UI',sans-serif;\n  --font-mono:'JetBrains Mono',ui-monospace,'SF Mono',Menlo,monospace;\n  --r-sm:8px; --r-md:12px; --r-lg:16px; --r-xl:22px; --r-pill:999px;\n  --shadow-card:0 6px 26px rgba(6,48,31,.07); --shadow-pop:0 10px 34px rgba(6,48,31,.10);\n  --inset-hi:inset 0 1px 0 rgba(255,255,255,.6); --shadow-brand:0 6px 18px rgba(52,199,123,.40);\n  --spring:cubic-bezier(.22,1,.36,1); --ease:cubic-bezier(.4,0,.2,1);\n}\n:host([data-theme=\"dark\"]){\n  --iris:#34C77B; --iris-soft:#5BE3A4; --iris-deep:#16A862; --iris-tint:rgba(52,199,123,.14);\n  --cyan:#5BE3A4; --cyan-soft:#8BF0C4; --cyan-tint:rgba(91,227,164,.14);\n  --canvas:#07130D; --surface-1:#0B1A12; --surface-2:#0E1F16; --surface-3:#13291D;\n  --card-bg:linear-gradient(180deg,#0E1F16,#0D1C14); --pill-bg:#13291D; --th-bg:#0C1B13; --meta-bg:rgba(255,255,255,.008); --hdr-bg:rgba(11,26,18,.80);\n  --hairline:#1A3326; --hairline-2:#21402F;\n  --fg-1:#E3EFE8; --fg-2:#9DB5A8; --fg-3:#6E8A7C; --fg-4:#4A6356;\n  --ok:#34D39A; --ok-bg:rgba(52,211,154,.10); --pending:#E0A85C; --pending-bg:rgba(224,168,92,.11); --err:#E8738A; --err-bg:rgba(232,115,138,.10);\n  --row-hover:rgba(52,199,123,.06); --avatar-bg:rgba(255,255,255,.035); --scrollthumb:#21402F;\n  --ambient:radial-gradient(120% 70% at 50% -12%,rgba(52,199,123,.16),transparent 60%),radial-gradient(90% 60% at 88% 8%,rgba(91,227,164,.07),transparent 55%);\n  --shadow-card:0 18px 50px rgba(0,0,0,.42); --shadow-pop:0 14px 40px rgba(0,0,0,.40); --inset-hi:inset 0 1px 0 rgba(255,255,255,.045);\n  --mark-light-display:none; --mark-white-display:block;\n}\n\n/* ===== page ===== */\n*{box-sizing:border-box}\n.app{position:relative;font-family:var(--font-ui);font-size:14.5px;line-height:1.6;background:var(--bg-app);color:var(--text-primary);-webkit-font-smoothing:antialiased;min-height:70vh}\n.app::before{content:\"\";position:absolute;inset:0;pointer-events:none;background:var(--ambient);z-index:0}\n::-webkit-scrollbar{width:10px;height:10px}\n::-webkit-scrollbar-thumb{background:var(--scrollthumb);border-radius:999px;border:3px solid var(--canvas)}\n.mono{font-family:var(--font-mono);font-variant-numeric:tabular-nums}\n.num{color:var(--cyan);font-family:var(--font-mono);font-variant-numeric:tabular-nums;font-weight:600}\n.eyebrow{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted);font-weight:600}\ni.ic{display:inline-block;line-height:0}\ni.ic svg{display:block}\n\nheader.hdr{position:relative;z-index:20;background:var(--hdr-bg);backdrop-filter:blur(16px) saturate(130%);-webkit-backdrop-filter:blur(16px) saturate(130%);border-bottom:1px solid var(--border-subtle)}\n.hdr .in{max-width:1240px;margin:0 auto;padding:12px 22px;display:flex;align-items:center;gap:12px;flex-wrap:wrap}\n.avatar{position:relative;display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:var(--avatar-bg);border:1px solid var(--border-strong);box-shadow:var(--inset-hi);overflow:hidden;flex:0 0 auto}\n.avatar img{width:62%;height:auto;object-fit:contain}\n.avatar .w{position:absolute;display:var(--mark-white-display)} .avatar .l{display:var(--mark-light-display)}\n.avatar::after{content:\"\";position:absolute;inset:0;border-radius:inherit;padding:1px;background:var(--brand-grad);opacity:.45;pointer-events:none;-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude}\n.vr{width:1px;height:24px;background:var(--border-strong)}\n.brand b{font-size:16px;font-weight:600;letter-spacing:-.02em} .brand small{font-size:12px;color:var(--text-muted);font-weight:450;margin-left:7px}\n.sp{flex:1}\n.search{display:flex;align-items:center;gap:9px;padding:0 13px;height:38px;border-radius:var(--r-md);background:var(--bg-surface);border:1px solid var(--border-strong);box-shadow:var(--inset-hi);min-width:280px;transition:border-color .25s var(--ease),box-shadow .25s var(--ease);color:var(--text-muted)}\n.search:focus-within{border-color:var(--iris);box-shadow:0 0 0 3px var(--iris-tint);color:var(--iris)}\n.search input{flex:1;border:none;outline:none;background:transparent;font:inherit;font-size:13px;color:var(--text-primary);min-width:0}\n.ibtn{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:var(--bg-surface);border:1px solid var(--border-strong);color:var(--text-secondary);cursor:pointer;transition:all .25s var(--spring)}\n.ibtn:hover{transform:translateY(-1px);color:var(--iris);border-color:var(--iris)}\n\n.btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:30px;padding:6px 12px;font:inherit;font-size:12px;font-weight:500;line-height:1;border-radius:var(--r-pill);border:1px solid transparent;cursor:pointer;white-space:nowrap;transition:all .25s var(--spring);color:var(--text-primary);background:var(--bg-surface);border-color:var(--border-strong);box-shadow:var(--inset-hi)}\n.btn:hover{transform:translateY(-1px);border-color:var(--iris);color:var(--iris)}\n.btn.md{height:36px;padding:8px 15px;font-size:13px}\n.btn.primary{color:#fff;background:linear-gradient(150deg,var(--iris),var(--iris-deep));border-color:transparent;box-shadow:var(--shadow-brand),inset 0 1px 0 rgba(255,255,255,.22)}\n.btn.primary:hover{color:#fff;border-color:transparent;filter:brightness(1.06)}\n.btn.ai i{color:var(--iris)}\n.btn.danger{color:var(--err);background:var(--err-bg);border-color:var(--err-bg);box-shadow:none}\n.btn.danger:hover{color:var(--err);border-color:var(--err)}\n.btn.ghost{background:transparent;border-color:transparent;box-shadow:none;color:var(--text-secondary)}\n.btn.ghost:hover{color:var(--iris);border-color:transparent}\n.btn:disabled{opacity:.45;cursor:not-allowed;transform:none!important}\n\nmain{position:relative;z-index:2;max-width:1240px;margin:0 auto;padding:22px 22px 70px}\n.demo{display:flex;align-items:center;gap:9px;background:var(--pending-bg);color:var(--pending);border-radius:var(--r-md);padding:9px 14px;font-size:12.5px;margin-bottom:22px}\n.hello h1{margin:4px 0 8px;font-size:26px;font-weight:600;letter-spacing:-.025em;line-height:1.2}\n.hello h1 em{font-style:normal;background:var(--brand-grad);-webkit-background-clip:text;background-clip:text;color:transparent}\n.hello p{margin:0 0 22px;color:var(--text-secondary);max-width:62ch}\n\n.card{position:relative;background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:var(--r-lg);box-shadow:var(--shadow-card),var(--inset-hi);overflow:hidden}\n.card.accent::before{content:\"\";position:absolute;left:0;right:0;top:0;height:2px;background:var(--brand-grad);opacity:.6}\n.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:18px}\n.kpi{display:flex;align-items:center;gap:14px;padding:16px 18px;cursor:pointer;transition:all .25s var(--spring)}\n.kpi:hover{transform:translateY(-2px);border-color:var(--iris)}\n.tile{width:40px;height:40px;border-radius:11px;display:grid;place-items:center;flex:0 0 auto}\n.t-iris{color:var(--iris);background:var(--iris-tint)} .t-cyan{color:var(--cyan);background:var(--cyan-tint)}\n.t-pending{color:var(--pending);background:var(--pending-bg)} .t-ok{color:var(--ok);background:var(--ok-bg)}\n.t-err{color:var(--err);background:var(--err-bg)} .t-mut{color:var(--text-secondary);background:var(--bg-sunken)}\n.kpi .v{font-family:var(--font-mono);font-variant-numeric:tabular-nums;font-size:26px;font-weight:600;line-height:1.1;color:var(--cyan);letter-spacing:-.02em}\n.kpi .l{font-size:12.5px;color:var(--text-secondary);margin-top:2px}\n\n.layout{display:grid;grid-template-columns:1.25fr 1fr;gap:18px;align-items:start}\n.col{display:grid;gap:18px}\n.ch{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:16px 18px 12px;flex-wrap:wrap}\n.ch h2{margin:0;font-size:16px;font-weight:600;letter-spacing:-.02em;display:flex;align-items:center;gap:9px}\n.badge{display:inline-flex;align-items:center;gap:5px;font-size:10.5px;font-weight:600;line-height:1;padding:4px 9px;border-radius:var(--r-pill);color:var(--text-secondary);background:var(--bg-sunken)}\n.badge.iris{color:var(--iris);background:var(--iris-tint)} .badge.cyan{color:var(--cyan);background:var(--cyan-tint)}\n.badge.mono{font-family:var(--font-mono);font-variant-numeric:tabular-nums}\n.tag{display:inline-flex;align-items:center;gap:6px;font-size:10.5px;font-weight:500;line-height:1;padding:3px 9px;border-radius:var(--r-pill);white-space:nowrap}\n.tag::before{content:\"\";width:5px;height:5px;border-radius:50%;background:currentColor}\n.tag.pending{color:var(--pending);background:var(--pending-bg)} .tag.ok{color:var(--ok);background:var(--ok-bg)}\n.tag.err{color:var(--err);background:var(--err-bg)} .tag.draft{color:var(--text-secondary);background:var(--bg-sunken)}\n.chips{display:flex;gap:7px;flex-wrap:wrap;padding:0 18px 12px}\n.chip{font:inherit;font-size:12px;font-weight:500;padding:6px 12px;border-radius:var(--r-sm);cursor:pointer;background:var(--pill-bg);border:1px solid var(--border-strong);color:var(--text-secondary);transition:all .25s var(--spring);display:inline-flex;gap:6px;align-items:center}\n.chip:hover{border-color:var(--iris);color:var(--iris)}\n.chip.on{background:var(--iris-tint);border-color:var(--iris);color:var(--iris)}\n.chip .n{font-family:var(--font-mono);font-variant-numeric:tabular-nums;font-size:11px}\n.list{border-top:1px solid var(--border-subtle)}\n.item{display:flex;align-items:center;gap:13px;padding:12px 18px;border-bottom:1px solid var(--border-subtle);transition:background .18s var(--ease)}\n.item:last-child{border-bottom:0}\n.item:hover{background:var(--row-hover)}\n.item .t{flex:1;min-width:0}\n.item .t b{font-weight:500;display:flex;gap:8px;align-items:center;flex-wrap:wrap}\n.item .t span.s{display:flex;gap:8px;align-items:center;flex-wrap:wrap;color:var(--text-secondary);font-size:12.5px;margin-top:2px}\n.acts{display:flex;gap:7px}\n.empty{padding:34px 18px;text-align:center;color:var(--text-secondary);font-size:14px}\n.empty .tile{margin:0 auto 12px;width:48px;height:48px;border-radius:14px}\n\n.filterbar{position:relative;padding:14px 18px 13px;border-top:1px solid var(--border-subtle)}\n.filterbar::before{content:\"\";position:absolute;left:0;right:0;top:0;height:2px;background:var(--brand-grad);opacity:.6}\n.filterbar .eyebrow{display:flex;align-items:center;gap:7px;margin-bottom:11px}\n.pills{display:flex;flex-wrap:wrap;gap:8px;align-items:center}\n.pill{display:inline-flex;align-items:center;gap:7px;padding:6px 11px 6px 9px;border-radius:var(--r-sm);font-size:12.5px;background:var(--pill-bg);border:1px solid var(--border-strong)}\n.pill .pt{width:22px;height:22px;border-radius:6px;display:grid;place-items:center}\n.pill .k{color:var(--text-muted)} .pill .vv{font-weight:500}\nselect{appearance:none;-webkit-appearance:none;font:inherit;font-size:12.5px;font-weight:500;color:var(--text-primary);background:var(--pill-bg) url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238A93A3' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\") no-repeat right 8px center/14px;border:1px solid var(--border-strong);border-radius:var(--r-sm);padding:7px 28px 7px 11px;cursor:pointer;transition:border-color .25s var(--ease)}\nselect:hover,select:focus{border-color:var(--iris);outline:none}\n.meta{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 18px;border-top:1px solid var(--border-subtle);border-bottom:1px solid var(--border-subtle);background:var(--meta-bg);font-size:12.5px;color:var(--text-secondary);flex-wrap:wrap}\n.meta b{color:var(--text-primary);font-family:var(--font-mono);font-weight:600}\n.who{max-height:230px;overflow:auto}\n.who label{display:flex;align-items:center;gap:12px;padding:10px 18px;border-bottom:1px solid var(--border-subtle);cursor:pointer;transition:background .18s var(--ease)}\n.who label:hover{background:var(--row-hover)}\n.who label:last-child{border-bottom:0}\n.who input{width:16px;height:16px;accent-color:var(--iris);flex:0 0 auto}\n.who .n{flex:1;min-width:0} .who .n b{font-weight:500;display:block} .who .n small{color:var(--text-muted);font-size:12px}\n.composer{margin:14px 18px 6px;position:relative;border-radius:var(--r-xl);background:var(--bg-surface);border:1px solid var(--border-strong);box-shadow:var(--shadow-pop),var(--inset-hi);padding:11px 12px 11px 16px;display:flex;gap:10px;align-items:flex-start;transition:border-color .45s var(--ease)}\n.composer:focus-within{border-color:transparent}\n.composer:focus-within::before{content:\"\";position:absolute;inset:-1px;border-radius:inherit;padding:1px;background:var(--brand-grad);opacity:.9;pointer-events:none;-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude}\n.composer .lead{margin-top:7px;color:var(--iris)}\n.composer textarea{flex:1;resize:vertical;min-height:84px;border:none;outline:none;background:transparent;font:inherit;font-size:14px;line-height:1.55;color:var(--text-primary);padding:6px 0}\n.tools{display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:8px 18px 4px}\n.sendrow{display:flex;gap:8px;flex-wrap:wrap;padding:8px 18px 18px}\n.think{margin:14px 18px 6px;position:relative;overflow:hidden;padding:15px 17px;border-radius:var(--r-md);background:var(--surface-2);border:1px solid var(--border-subtle);box-shadow:var(--shadow-card);display:none}\n.think.on{display:block}\n.think::before{content:\"\";position:absolute;top:0;left:0;right:0;height:2px;background:var(--brand-grad);opacity:.85}\n.shim{background:linear-gradient(90deg,var(--fg-3) 30%,var(--fg-1) 50%,var(--fg-3) 70%);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:duxShim 2.2s linear infinite;font-weight:500;font-size:13.5px}\n@keyframes duxShim{to{background-position:-200% 0}}\n.think small{display:block;color:var(--text-muted);font-size:12px;margin-top:5px}\n.mods{display:grid;grid-template-columns:repeat(5,1fr);border-top:1px solid var(--border-subtle)}\n.mod{display:flex;flex-direction:column;gap:6px;padding:16px 18px;border-right:1px solid var(--border-subtle);border-bottom:1px solid var(--border-subtle);cursor:pointer;transition:background .18s var(--ease);position:relative;min-height:150px}\n.mod:hover{background:var(--row-hover)}\n.mod .top{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}\n.mod .go{width:24px;height:24px;border-radius:7px;display:grid;place-items:center;color:var(--text-muted);background:var(--bg-sunken);transition:all .25s var(--spring)}\n.mod:hover .go{color:var(--iris);background:var(--iris-tint);transform:translateX(2px)}\n.mod b{font-weight:600;letter-spacing:-.01em;font-size:14px}\n.mod p{margin:0;color:var(--text-secondary);font-size:12.5px;line-height:1.5}\n.mod .cat{font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted);font-weight:600;margin-top:auto;padding-top:6px}\n.mods-empty{grid-column:1/-1;padding:30px 18px;text-align:center;color:var(--text-secondary)}\n.imgsec{padding:12px 18px 0}\n.imgsec .eyebrow{display:flex;align-items:center;gap:7px;margin-bottom:10px}\n.thumbs{display:flex;gap:9px;flex-wrap:wrap}\n.layout{align-items:stretch!important}\n.col{display:flex!important;flex-direction:column;gap:18px}\n.col>.card:last-child{flex:1;display:flex;flex-direction:column}\n.col>.card:last-child .composer{flex:1}\n.col>.card:last-child .composer textarea{height:100%;min-height:84px;resize:none}\n.thumb{width:96px;height:64px;border-radius:var(--r-md);border:1px solid var(--border-strong);overflow:hidden;cursor:pointer;position:relative;background:var(--pill-bg);display:grid;place-items:center;color:var(--text-secondary);font-size:11px;font-weight:500;text-align:center;transition:all .25s var(--spring);padding:0;font-family:inherit}\n.thumb img{width:100%;height:100%;object-fit:cover;display:block}\n.thumb:hover{transform:translateY(-2px);border-color:var(--iris)}\n.thumb.on{border-color:var(--iris);box-shadow:0 0 0 3px var(--iris-tint)}\n.thumb.add{flex-direction:column;gap:4px;border-style:dashed}\n.thumb.add i{color:var(--iris)}\n.imgprev{display:flex;gap:14px;align-items:flex-start;margin-top:12px;padding:12px;border-radius:var(--r-md);background:var(--pill-bg);border:1px solid var(--border-subtle);flex-wrap:wrap}\n.imgprev[hidden]{display:none}\n.imgprev img{width:200px;max-width:100%;aspect-ratio:3/2;object-fit:cover;border-radius:var(--r-sm);border:1px solid var(--border-strong);box-shadow:var(--shadow-card)}\n.imgmeta{display:flex;flex-direction:column;gap:6px;align-items:flex-start;flex:1;min-width:150px}\n.imgmeta b{font-weight:500}.imgmeta span{color:var(--text-muted);font-size:12px}\n.tgls{display:flex;gap:18px;flex-wrap:wrap;margin-top:12px;font-size:13px;color:var(--text-secondary)}\n.tgls label{display:flex;align-items:center;gap:8px;cursor:pointer}.tgls input{accent-color:var(--iris);width:15px;height:15px}\n.hint{margin-top:10px;font-size:12px;color:var(--text-muted);line-height:1.5}\n.hol{display:flex;align-items:center;gap:14px;padding:12px 18px;border-bottom:1px solid var(--border-subtle);transition:background .18s var(--ease)}\n.hol{cursor:pointer}.hol:hover{background:var(--row-hover)}.hol.sel{background:var(--iris-tint);box-shadow:inset 0 0 0 1px var(--iris)}\n.hol:last-child{border-bottom:0}\n.date{width:48px;text-align:center;border-radius:12px;background:var(--iris-tint);color:var(--iris);padding:6px 0;line-height:1.1}\n.date b{display:block;font-family:var(--font-mono);font-size:17px;font-weight:600}\n.date small{font-size:10px;text-transform:uppercase;letter-spacing:.08em;font-weight:600}\n.hol .t{flex:1} .hol .t b{font-weight:500}\n.toast{position:fixed;left:50%;bottom:26px;transform:translateX(-50%) translateY(30px);display:flex;align-items:center;gap:10px;background:var(--surface-1);color:var(--text-primary);border:1px solid var(--border-strong);padding:11px 16px;border-radius:var(--r-md);box-shadow:var(--shadow-pop),var(--inset-hi);opacity:0;pointer-events:none;transition:all .35s var(--spring);width:max-content;max-width:calc(100vw - 24px);z-index:50;font-size:13px}\n.toast.show{opacity:1;transform:translateX(-50%) translateY(0)}\n.toast .ok{color:var(--ok)}\n@media(max-width:1200px){.mods{grid-template-columns:repeat(3,1fr)}}\n@media(max-width:1000px){.layout{grid-template-columns:1fr}.kpis{grid-template-columns:repeat(2,1fr)}.mods{grid-template-columns:repeat(2,1fr)}}\n@media(max-width:560px){.mods{grid-template-columns:1fr}.kpis{grid-template-columns:1fr}.search{min-width:0;flex:1 1 100%;order:10}.item{flex-wrap:wrap}.acts{width:100%;justify-content:flex-end}}\n@media(prefers-reduced-motion:reduce){.shim{animation:none}*{transition:none!important}}\n\n[hidden]{display:none!important}\n#notifList{max-height:640px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}\n#apprList{max-height:640px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}\n.layout{align-items:start!important}\n.col>.card:last-child{flex:none}\n.col>.card:last-child .composer{flex:none}\n.col>.card:last-child .composer textarea{height:120px;min-height:84px;resize:vertical}\na.btn{text-decoration:none}\n.topicrow{padding:12px 18px 10px}\n.search.topic{min-width:0;width:100%}\n.mdl{position:fixed;inset:0;z-index:60;background:rgba(7,19,13,.5);display:grid;place-items:center;padding:16px}\n.mdl .box{width:min(560px,100%);max-height:86vh;overflow:auto;background:var(--surface-1);border:1px solid var(--border-strong);border-radius:var(--r-lg);box-shadow:var(--shadow-pop);position:relative}\n.mdl .box::before{content:\"\";position:absolute;left:0;right:0;top:0;height:2px;background:var(--brand-grad);opacity:.7}\n.mdl h3{margin:0;padding:16px 18px 6px;font-size:16px;font-weight:600;letter-spacing:-.02em}\n.mdl .sub{padding:0 18px 10px;color:var(--text-secondary);font-size:12.5px}\n.wrow{display:flex;align-items:center;gap:8px;padding:10px 18px;border-top:1px solid var(--border-subtle);flex-wrap:wrap}\n.wrow .wn{flex:1;min-width:140px;font-weight:500}\n.wrow a.btn{text-decoration:none}\n.mdl .mf{display:flex;justify-content:flex-end;gap:8px;padding:12px 18px;border-top:1px solid var(--border-subtle)}\n";
	const HTML = "<header class=\"hdr\"><div class=\"in\">\n  <span class=\"avatar\" style=\"background:linear-gradient(150deg,#06301F,#0E6B43 55%,#1DB46A);display:grid;place-items:center\"><svg viewBox=\"0 0 512 512\" width=\"22\" height=\"22\" aria-label=\"UWM HRMS\"><path d=\"M392 120c-178 0-276 92-268 236v36h36c150 4 236-92 232-272z\" fill=\"#FFFFFF\"/><path d=\"M120 404l60-60\" stroke=\"#FFFFFF\" stroke-width=\"26\" stroke-linecap=\"round\"/><path d=\"M196 282l46 46 92-104\" fill=\"none\" stroke=\"#0F8A52\" stroke-width=\"34\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg></span>\n  <span class=\"vr\"></span>\n  <div class=\"brand\"><b>HR Dashboard</b><small>UWM HRMS</small></div>\n  <div class=\"sp\"></div>\n  <label class=\"search\"><i class=\"ic\" data-ic=\"search\" data-s=\"16\"></i><input placeholder=\"Search HRMS modules\"></label>\n  <button class=\"ibtn\" id=\"theme\" title=\"Toggle theme\"><i class=\"ic\" data-ic=\"moon\" data-s=\"16\"></i></button>\n  <button class=\"btn md\" id=\"refresh\"><i class=\"ic\" data-ic=\"refresh\" data-s=\"15\"></i> Refresh</button>\n</div></header>\n\n<main>\n\n  <div class=\"hello\">\n    <div class=\"eyebrow mono\" id=\"today\"></div>\n    <h1>Welcome, <span id=\"me\">HR Team</span>. Here is your day <em>at a glance</em></h1>\n    <p>Approvals, notifications, birthdays and holidays are all in one place. Every action below is a single click.</p>\n  </div>\n\n  <div class=\"kpis\">\n    <div class=\"card kpi\" data-go=\"appr\"><span class=\"tile t-pending\"><i class=\"ic\" data-ic=\"check\" data-s=\"20\"></i></span><div><div class=\"v\" id=\"kA\">0</div><div class=\"l\">Pending approvals</div></div></div>\n    <div class=\"card kpi\" data-go=\"notif\"><span class=\"tile t-err\"><i class=\"ic\" data-ic=\"bell\" data-s=\"20\"></i></span><div><div class=\"v\" id=\"kN\">0</div><div class=\"l\">New notifications</div></div></div>\n    <div class=\"card kpi\" data-go=\"bday\"><span class=\"tile t-iris\"><i class=\"ic\" data-ic=\"gift\" data-s=\"20\"></i></span><div><div class=\"v\" id=\"kB\">0</div><div class=\"l\">Birthdays today</div></div></div>\n    <div class=\"card kpi\" data-go=\"hol\"><span class=\"tile t-cyan\"><i class=\"ic\" data-ic=\"calendar\" data-s=\"20\"></i></span><div><div class=\"v\" id=\"kHv\">0</div><div class=\"l\" id=\"kHl\">Next holiday</div></div></div>\n  </div>\n\n  <div class=\"layout\">\n    <div class=\"col\">\n      <section class=\"card accent\" id=\"appr\">\n        <div class=\"ch\"><h2>Approvals <span class=\"badge iris mono\" id=\"cA\">0</span></h2><div style=\"display:flex;gap:12px;align-items:center;flex-wrap:wrap\"><select id=\"aMonth\" aria-label=\"Month\"></select><span class=\"eyebrow\" id=\"apprNote\"></span></div></div>\n        <div class=\"chips\" id=\"tabs\"></div>\n        <div class=\"list\" id=\"apprList\"></div>\n      </section>\n\n      <section class=\"card accent\" id=\"hol\">\n        <div class=\"ch\"><h2>Holidays <span class=\"badge cyan mono\" id=\"cH\">0</span></h2><span class=\"eyebrow\">Pick a holiday</span></div>\n        <div class=\"list\" id=\"holList\"></div>\n        <div class=\"filterbar\">\n          <div class=\"eyebrow\"><i class=\"ic\" data-ic=\"filter\" data-s=\"13\"></i> Sending to</div>\n          <div class=\"pills\"><select id=\"hBranch\" aria-label=\"Branch\"><option value=\"\">All branches</option></select><span class=\"pill\" id=\"hCountPill\"></span></div>\n        </div>\n        <div class=\"topicrow\" hidden><label class=\"search topic\"><i class=\"ic\" data-ic=\"search\" data-s=\"16\"></i><input id=\"hTopic\" placeholder='Type a topic'></label></div>\n        <div class=\"chips\" id=\"hTopics\" hidden></div>\n        <div id=\"hReqBox\" hidden><div class=\"eyebrow\" style=\"padding:4px 18px 8px\">Recent requests · choose one to use its message</div><div class=\"list\" id=\"hReqList\"></div></div>\n        <div class=\"think\" id=\"hThink\"><span class=\"shim\">Preparing your notice…</span><small>From the holiday name and date. You can edit it before sending.</small></div>\n        <div class=\"composer\"><span class=\"lead\"><i class=\"ic\" data-ic=\"sparkle\" data-s=\"18\"></i></span><textarea id=\"hMsg\" placeholder=\"The holiday notice will appear here. Pick a holiday above, or press Suggest notice. You can edit it before sending.\"></textarea></div>\n        <div class=\"imgsec\">\n          <div class=\"eyebrow\"><i class=\"ic\" data-ic=\"image\" data-s=\"13\"></i> Image</div>\n          <div class=\"thumbs\" id=\"hThumbs\"></div>\n          <input type=\"file\" id=\"hFile\" accept=\"image/png,image/jpeg,image/webp\" hidden>\n          <div class=\"imgprev\" id=\"hPrev\" hidden>\n            <img id=\"hPrevImg\" alt=\"Festival image preview\">\n            <div class=\"imgmeta\"><b id=\"hPrevName\">Festival image</b><span id=\"hPrevHint\"></span><button class=\"btn danger\" id=\"hPrevDel\"><i class=\"ic\" data-ic=\"close\" data-s=\"13\"></i> Remove image</button></div>\n          </div>\n          <div class=\"tgls\">\n            <label><input type=\"checkbox\" id=\"hImgMail\" checked> Include in email</label>\n            <label><input type=\"checkbox\" id=\"hImgWa\" checked> Include in WhatsApp group</label>\n          </div>\n          <div class=\"hint\">The image is chosen automatically from the holiday you pick (Holi, Diwali, Republic Day and so on). You can always change it, upload your own, or remove it.</div>\n        </div>\n        <div class=\"sendrow\"><button class=\"btn md ai\" id=\"hAI\"><i class=\"ic\" data-ic=\"sparkle\" data-s=\"14\"></i> Suggest notice</button><button class=\"btn primary md\" id=\"hMail\"><i class=\"ic\" data-ic=\"mail\" data-s=\"15\"></i> Email selected</button><button class=\"btn md\" id=\"hWa\"><i class=\"ic\" data-ic=\"message\" data-s=\"15\"></i> WhatsApp group</button></div>\n      </section>\n    </div>\n    <div class=\"col\">\n      <section class=\"card accent\" id=\"notif\">\n        <div class=\"ch\"><h2>Notifications <span class=\"badge iris mono\" id=\"cN\">0</span></h2><button class=\"btn\" id=\"readAll\"><i class=\"ic\" data-ic=\"check\" data-s=\"13\"></i> Mark all as read</button></div>\n        <div class=\"list\" id=\"notifList\"></div>\n      </section>\n      <section class=\"card accent\" id=\"bday\">\n        <div class=\"ch\"><h2>Birthdays <span class=\"badge iris mono\" id=\"cB\">0</span></h2></div>\n        <div class=\"filterbar\">\n          <div class=\"eyebrow\"><i class=\"ic\" data-ic=\"filter\" data-s=\"13\"></i> Sending to</div>\n          <div class=\"pills\" id=\"bPills\"></div>\n          <div class=\"pills\" style=\"margin-top:12px\">\n            <select id=\"bBranch\" aria-label=\"Branch\"><option value=\"\">All branches</option></select>\n            <select id=\"bCo\" aria-label=\"Company\"><option value=\"\">All companies</option></select>\n          </div>\n        </div>\n        <div class=\"hint\" id=\"bUp\" style=\"margin:0;padding:10px 18px 12px\" hidden></div>\n        <div class=\"meta\"><span id=\"bSum\"></span><span class=\"eyebrow\">Tick to include</span></div>\n        <div class=\"who\" id=\"bWho\"></div>\n        <div class=\"tools\">\n          <select id=\"bLang\" aria-label=\"Language\"><option>English</option><option>Hindi</option></select>\n          <select id=\"bTone\" aria-label=\"Tone\"><option>Warm</option><option>Formal</option></select>\n          <button class=\"btn md ai\" id=\"bAI\"><i class=\"ic\" data-ic=\"sparkle\" data-s=\"14\"></i> Suggest message</button>\n        </div>\n        <div class=\"think\" id=\"bThink\"><span class=\"shim\">Preparing your message…</span><small>From a ready-made template. You can edit it before sending.</small></div>\n        <div class=\"composer\"><span class=\"lead\"><i class=\"ic\" data-ic=\"sparkle\" data-s=\"18\"></i></span><textarea id=\"bMsg\" placeholder=\"Press Suggest message. The name and department of the person are filled in automatically. You can edit it before sending.\"></textarea></div>\n        <div class=\"hint\" id=\"bNote\" style=\"margin:0;padding:6px 18px 0\" hidden></div>\n        <div class=\"imgsec\">\n          <div class=\"eyebrow\"><i class=\"ic\" data-ic=\"image\" data-s=\"13\"></i> Image (optional)</div>\n          <div class=\"thumbs\" id=\"bThumbs\"></div>\n          <input type=\"file\" id=\"bFile\" accept=\"image/png,image/jpeg,image/webp\" hidden>\n          <div class=\"imgprev\" id=\"bPrev\" hidden>\n            <img id=\"bPrevImg\" alt=\"Birthday card preview\">\n            <div class=\"imgmeta\"><b id=\"bPrevName\">Birthday card</b><span id=\"bPrevHint\">Preview for the first selected employee</span><button class=\"btn danger\" id=\"bPrevDel\"><i class=\"ic\" data-ic=\"close\" data-s=\"13\"></i> Remove image</button></div>\n          </div>\n          <div class=\"tgls\">\n            <label><input type=\"checkbox\" id=\"bImgMail\" checked> Include in email</label>\n            <label><input type=\"checkbox\" id=\"bImgWa\" checked> Include in WhatsApp</label>\n          </div>\n          <div class=\"hint\" id=\"bWaHint\">WhatsApp cannot attach a picture from a link. The image is saved so HR can attach it in the chat.</div>\n        </div>\n        <div class=\"sendrow\"><button class=\"btn primary md\" id=\"bMail\"><i class=\"ic\" data-ic=\"mail\" data-s=\"15\"></i> Email selected</button><button class=\"btn md\" id=\"bWa\"><i class=\"ic\" data-ic=\"message\" data-s=\"15\"></i> WhatsApp</button></div>\n      </section>\n    </div>\n  </div>\n\n  <section class=\"card accent\" id=\"mods\" style=\"margin-top:18px\">\n    <div class=\"ch\"><h2>HRMS modules <span class=\"badge cyan mono\" id=\"cM\">0</span></h2><span class=\"eyebrow\">Every HRMS page, one click away</span></div>\n    <div class=\"chips\" id=\"mTabs\"></div>\n    <div class=\"mods\" id=\"mGrid\"></div>\n  </section>\n</main>\n<div class=\"toast\" id=\"toast\"><span class=\"ok\"><i class=\"ic\" data-ic=\"check\" data-s=\"16\"></i></span><span id=\"toastTxt\"></span></div>\n\n\n<div class=\"mdl\" id=\"waMdl\" hidden><div class=\"box\" role=\"dialog\" aria-label=\"Send on WhatsApp\">\n  <h3>Send on WhatsApp</h3>\n  <div class=\"sub\">Each button opens a chat with the message already typed. Press send in WhatsApp. <span id=\"waHint\"></span></div>\n  <div id=\"waList\"></div>\n  <div class=\"mf\"><button class=\"btn md\" id=\"waClose\">Close</button></div>\n</div></div>\n";
	const OV = "uwm_hrms_mobile.hr_dashboard.";
	const AP = "uwm_hrms_mobile.api.";

	// ---- shell: hide Frappe's own page header, mount the Shadow DOM host
	try { page.wrapper.find(".page-head").hide(); } catch (e) { /* ignore */ }
	if (!document.getElementById("jew-hr-dashboard-fonts")) {
		const l = document.createElement("link");
		l.id = "jew-hr-dashboard-fonts"; l.rel = "stylesheet";
		l.href = "https://fonts.googleapis.com/css2?family=Geist:wght@300;400;450;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap";
		document.head.appendChild(l);
	}
	const host = document.createElement("div");
	host.className = "jew-hr-dashboard-host";
	host.style.cssText = "display:block";
	jQuery(host).appendTo(page.main);
	const root = host.attachShadow({ mode: "open" });
	const st = document.createElement("style"); st.textContent = CSS; root.appendChild(st);
	const app = document.createElement("div"); app.className = "app"; app.innerHTML = HTML; root.appendChild(app);
	const $ = function (i) { return root.getElementById(i); };
	const esc = function (s) { return frappe.utils.escape_html(s == null ? "" : String(s)); };

	var P={
 filter:'<path d="M3 5h18l-7 8v6l-4-2v-4z"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 building:'<path d="M5 21V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v16"/><path d="M15 9h3a1 1 0 0 1 1 1v11"/><path d="M9 8h2M9 12h2M9 16h2"/><path d="M3 21h18"/>',
 calendar:'<rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
 sparkle:'<path d="M12 3l1.6 4.8L18 9.4l-4.4 1.6L12 16l-1.6-5L6 9.4l4.4-1.6z"/><path d="M19 14l.7 2.1L22 17l-2.3.9L19 20l-.7-2.1L16 17l2.3-.9z"/>',
 moon:'<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/>',
 layers:'<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
 refresh:'<path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 4v4h-4"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 20v-4h4"/>',
 check:'<path d="M4 12.5 9 17.5 20 6.5"/>',
 close:'<path d="M6 6l12 12M18 6 6 18"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
 truck:'<path d="M3 7h11v8H3z"/><path d="M14 9h4l3 3v3h-7"/><circle cx="7" cy="17" r="1.6"/><circle cx="17" cy="17" r="1.6"/>',
 bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 21h4"/>',
 gift:'<rect x="3.5" y="9" width="17" height="4" rx="1"/><path d="M5 13v7h14v-7"/><path d="M12 9v11"/><path d="M12 9c-1.5-4-5.5-4-5.5-1.5S10 9 12 9zM12 9c1.5-4 5.5-4 5.5-1.5S14 9 12 9z"/>',
 mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>',
 message:'<path d="M4 5h16v11H9l-5 4z"/>',
 alert:'<path d="M12 4 3 20h18z"/><path d="M12 10v4M12 17v.5"/>',
 pin:'<path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
 face:'<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="11" r="3"/><path d="M7.5 17a5 5 0 0 1 9 0"/>',
 edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
 car:'<path d="M5 16V11l2-5h10l2 5v5z"/><path d="M5 11h14"/><circle cx="8" cy="16.5" r="1.4"/><circle cx="16" cy="16.5" r="1.4"/>',
 cancel:'<circle cx="12" cy="12" r="9"/><path d="m6 6 12 12"/>',
 image:'<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5"/>',
 upload:'<path d="M12 16V5"/><path d="m7 9 5-5 5 5"/><path d="M5 20h14"/>',
 chevron:'<path d="m9 6 6 6-6 6"/>',
 rupee:'<path d="M7 5h10M7 9h10M16 5c0 4-3.5 5-6.5 5L16 19"/><path d="M7 9h3"/>',
 chart:'<path d="M5 20V10M12 20V4M19 20v-7"/>',
 shield:'<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z"/><path d="m9 12 2 2 4-4"/>',
 star:'<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.5 9.7l5.9-.9z"/>',
 idcard:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="11" r="2"/><path d="M5.5 16a3 3 0 0 1 6 0M14 10h4M14 14h3"/>',
 percent:'<path d="M18 6 6 18"/><circle cx="7.5" cy="7.5" r="2"/><circle cx="16.5" cy="16.5" r="2"/>',
 sliders:'<path d="M5 4v16M12 4v16M19 4v16"/><path d="M3 9h4M10 14h4M17 8h4"/>',
 grid:'<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
 folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
 receipt:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>'
};
function ic(n,s){return '<svg viewBox="0 0 24 24" width="'+s+'" height="'+s+'" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(P[n]||P.sparkle)+'</svg>'}
	function paintAll(el) { (el || app).querySelectorAll("i.ic[data-ic]").forEach(function (e) { e.innerHTML = ic(e.getAttribute("data-ic"), +e.getAttribute("data-s") || 16); }); }
	function paint(el) { paintAll(el); }

	var TOPIC_GLYPH = {};
	var STYLES=[{k:"Iris",a:"#0F8A52",b:"#16A862"},{k:"Teal",a:"#0B8F6A",b:"#16A862"},{k:"Night",a:"#0D1C14",b:"#34C77B"}];
var img={mode:"none",style:0,upload:null};
function firstName(){var c=BDAY.filter(function(b){return sel[b.id]})[0];return c?c.n:"Rohan Mehta"}
function makeCard(i,name,w,h){
  var c=document.createElement("canvas");c.width=w;c.height=h;var x=c.getContext("2d"),s=STYLES[i];
  var g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,s.a);g.addColorStop(1,s.b);x.fillStyle=g;x.fillRect(0,0,w,h);
  x.fillStyle="rgba(255,255,255,.10)";x.beginPath();x.arc(w*.88,h*.18,h*.42,0,7);x.fill();
  x.fillStyle="rgba(255,255,255,.07)";x.beginPath();x.arc(w*.08,h*1.02,h*.55,0,7);x.fill();
  x.fillStyle="#fff";x.textAlign="center";
  x.font="500 "+Math.round(h*.085)+"px Geist, system-ui, sans-serif";x.globalAlpha=.85;x.fillText("WISHING YOU A",w/2,h*.34);x.globalAlpha=1;
  x.font="600 "+Math.round(h*.17)+"px Geist, system-ui, sans-serif";x.fillText("Happy Birthday",w/2,h*.54);
  var fs=Math.round(h*.105);x.font="500 "+fs+"px Geist, system-ui, sans-serif";
  while(x.measureText(name).width>w*.84&&fs>10){fs-=2;x.font="500 "+fs+"px Geist, system-ui, sans-serif"}
  x.fillText(name,w/2,h*.74);
  return c.toDataURL("image/png");
}
var FEST={
 holi:{re:/holi/i,label:"Holi",g:["#E8398A","#F7931E","#34C77B"],tc:"#fff",title:"Happy Holi",sub:"Wishing you a colourful festival"},
 diwali:{re:/diwali|deepawali|dipawali/i,label:"Diwali",g:["#161A4B","#0B5D3B","#E0A85C"],tc:"#fff",title:"Happy Diwali",sub:"May your days be bright and joyful"},
 christmas:{re:/christmas|xmas/i,label:"Christmas",g:["#0E6B4A","#15916A","#C8475E"],tc:"#fff",title:"Merry Christmas",sub:"Warm wishes to you and your family"},
 newyear:{re:/new year/i,label:"New Year",g:["#0D1C14","#0B5D3B","#5BE3A4"],tc:"#fff",title:"Happy New Year",sub:"Here is to a great year ahead"},
 sankranti:{re:/sankranti|pongal|lohri/i,label:"Makar Sankranti",g:["#16A862","#34C77B","#F7931E"],tc:"#fff",title:"Happy Makar Sankranti",sub:"May your spirits fly high"},
 eid:{re:/\beid\b|ramzan|ramadan/i,label:"Eid",g:["#0B5D4F","#0B8F6A","#16A862"],tc:"#fff",title:"Eid Mubarak",sub:"Wishing you peace and happiness"},
 republic:{re:/republic day|independence day/i,label:"National day",g:["#FF9933","#FFFFFF","#138808"],tc:"#10231A",title:"Happy Republic Day",sub:"Proud to be part of this nation"},
 other:{re:/$^/,label:"Holiday notice",g:["#0F8A52","#16A862","#0B8F6A"],tc:"#fff",title:"Holiday notice",sub:"Please note the holiday"}
};
function festKey(text){for(var k in FEST){if(k!=="other"&&!(typeof TOPICS!=="undefined"&&TOPICS[k])&&FEST[k].re.test(text||""))return k}return "other"}
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function festCard(key,w,h,line){
  var T=FEST[key]||FEST.other,c=document.createElement("canvas");c.width=w;c.height=h;var x=c.getContext("2d"),r=rng(key.length*97+7);
  var g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,T.g[0]);g.addColorStop(.55,T.g[1]);g.addColorStop(1,T.g[2]);x.fillStyle=g;x.fillRect(0,0,w,h);
  var i,px,py,rr;
  if(key==="holi"){var pal=["#FFD23F","#3BCEAC","#EE4266","#0EAD69","#540D6E","#FFFFFF","#16A862"];for(i=0;i<16;i++){x.globalAlpha=.5;x.fillStyle=pal[i%pal.length];x.beginPath();x.arc(r()*w,r()*h,h*(.05+r()*.12),0,7);x.fill()}x.globalAlpha=1}
  else if(key==="diwali"){for(i=0;i<26;i++){x.globalAlpha=.5;x.fillStyle="#FFE9A8";x.beginPath();x.arc(r()*w,r()*h*.6,1+r()*2.2,0,7);x.fill()}x.globalAlpha=1;
    for(i=0;i<7;i++){px=w*(i+.5)/7;py=h*.9;x.fillStyle="#E0A85C";x.beginPath();x.ellipse(px,py,w*.035,h*.03,0,0,Math.PI);x.fill();x.fillStyle="#FFB347";x.beginPath();x.moveTo(px,py-h*.1);x.quadraticCurveTo(px+w*.022,py-h*.045,px,py-h*.012);x.quadraticCurveTo(px-w*.022,py-h*.045,px,py-h*.1);x.fill()}}
  else if(key==="christmas"){for(i=0;i<30;i++){x.globalAlpha=.55;x.fillStyle="#fff";x.beginPath();x.arc(r()*w,r()*h,1+r()*2.4,0,7);x.fill()}x.globalAlpha=1;
    for(i=0;i<4;i++){px=w*(.12+i*.26);x.fillStyle="rgba(8,60,40,.55)";for(var t=0;t<3;t++){x.beginPath();x.moveTo(px,h*(.64+t*.09));x.lineTo(px-w*(.05+t*.012),h*(.74+t*.09));x.lineTo(px+w*(.05+t*.012),h*(.74+t*.09));x.fill()}}}
  else if(key==="newyear"){var cs=[[.18,.22],[.82,.2],[.5,.12]];cs.forEach(function(p,n){x.strokeStyle=n%2?"#5BE3A4":"#FFE9A8";x.globalAlpha=.7;x.lineWidth=2;for(var a=0;a<14;a++){var an=a/14*6.283;x.beginPath();x.moveTo(w*p[0]+Math.cos(an)*h*.04,h*p[1]+Math.sin(an)*h*.04);x.lineTo(w*p[0]+Math.cos(an)*h*.13,h*p[1]+Math.sin(an)*h*.13);x.stroke()}});x.globalAlpha=1}
  else if(key==="sankranti"){var kc=["#EE4266","#FFD23F","#fff"];for(i=0;i<3;i++){px=w*(.16+i*.34);py=h*(.18+(i%2)*.1);var s=h*.09;x.fillStyle=kc[i];x.globalAlpha=.9;x.beginPath();x.moveTo(px,py-s);x.lineTo(px+s*.75,py);x.lineTo(px,py+s*1.2);x.lineTo(px-s*.75,py);x.closePath();x.fill();x.globalAlpha=.8;x.strokeStyle="#fff";x.lineWidth=1.5;x.beginPath();x.moveTo(px,py+s*1.2);x.bezierCurveTo(px+s,py+s*2,px-s,py+s*2.6,px+s*.4,py+s*3.4);x.stroke()}x.globalAlpha=1}
  else if(key==="eid"){x.fillStyle="#FFE9A8";x.beginPath();x.arc(w*.82,h*.24,h*.13,0,7);x.fill();x.fillStyle=T.g[1];x.beginPath();x.arc(w*.86,h*.21,h*.12,0,7);x.fill();for(i=0;i<20;i++){x.globalAlpha=.55;x.fillStyle="#fff";x.beginPath();x.arc(r()*w*.7,r()*h*.6,1+r()*2,0,7);x.fill()}x.globalAlpha=1}
  else if(TOPIC_GLYPH[key]){TOPIC_GLYPH[key](x,w,h)}
  else if(key==="republic"){x.strokeStyle="#000080";x.lineWidth=2;x.beginPath();x.arc(w/2,h*.2,h*.09,0,7);x.stroke();for(i=0;i<12;i++){var an2=i/12*6.283;x.beginPath();x.moveTo(w/2,h*.2);x.lineTo(w/2+Math.cos(an2)*h*.09,h*.2+Math.sin(an2)*h*.09);x.stroke()}}
  else{x.fillStyle="rgba(255,255,255,.10)";x.beginPath();x.arc(w*.86,h*.18,h*.4,0,7);x.fill();x.beginPath();x.arc(w*.08,h*1.02,h*.5,0,7);x.fill()}
  x.fillStyle=T.tc;x.textAlign="center";
  var title=key==="other"&&line?line:T.title;var fs=Math.round(h*.15);x.font="600 "+fs+"px Geist, system-ui, sans-serif";
  while(x.measureText(title).width>w*.88&&fs>10){fs-=2;x.font="600 "+fs+"px Geist, system-ui, sans-serif"}
  x.fillText(title,w/2,h*.58);
  x.globalAlpha=.9;x.font="500 "+Math.round(h*.065)+"px Geist, system-ui, sans-serif";x.fillText(key==="other"?"The office will remain closed":(TOPICS[key]&&TOPICS[key].req&&line?line:T.sub),w/2,h*.72);x.globalAlpha=1;
  return c.toDataURL("image/png");
}

	// ---- notice topics: type "leave", "late coming" ... and the card + a suggested message follow
	var TOPICS = {
		onduty: { re: /on[\s-]?duty|\bod\b/i, label: "On Duty", g: ["#0E6B8F", "#16A862", "#34C77B"], title: "On Duty", sub: "Submit your request in advance",
			msg: "*On Duty Reminder*\nIf you will be working outside your normal place of work, please submit an On Duty request in the HRMS app before the day starts. Mention the dates, the time and the reason.\n\nRequests are approved by your Department Head and then HR.\n\nThank you.\nHR Team" },
		regular: { re: /regulari[sz]|missed punch|missing (mark|punch|check)|forgot.*punch/i, label: "Regularization", g: ["#0F8A52", "#34C77B", "#0B8F6A"], title: "Attendance regularization", sub: "Fix a missed punch in the app",
			msg: "*Attendance Regularization*\nIf you missed a punch or your attendance is not correct, please submit a regularization request in the HRMS app on the same day, with the reason.\n\nRequests that are not submitted cannot be corrected later.\n\nThank you.\nHR Team" },
		late: { re: /late[\s-]?(coming|arriv|entry)|\blate\b/i, label: "Late coming", g: ["#B0741A", "#E0A85C", "#C8475E"], title: "Late coming", sub: "Please reach on time",
			msg: "*Late Coming Reminder*\nPlease reach your workplace on time. If you will be late, submit a Late Coming request in the HRMS app before your shift starts, with the reason and the time you will arrive.\n\nLate arrivals without a request are marked as per company policy.\n\nThank you.\nHR Team" },
		early: { re: /early[\s-]?(going|leav|exit|depart)|\bearly\b/i, label: "Early going", g: ["#C8475E", "#E8738A", "#34C77B"], title: "Early going", sub: "Please inform before leaving",
			msg: "*Early Going Reminder*\nIf you need to leave before your shift ends, please submit an Early Going request in the HRMS app and get it approved before you leave, with the reason and the time.\n\nLeaving early without an approved request is marked as per company policy.\n\nThank you.\nHR Team" },
		leave: { re: /\bleaves?\b|chh?utti/i, label: "Leave", g: ["#0B8F6A", "#16A862", "#0F8A52"], title: "Leave notice", sub: "Apply in the HRMS app",
			msg: "*Leave Notice*\nPlease apply for leave in the HRMS app before you take it. Choose the leave type, the dates and write the reason.\n\nYour leave is approved by your Department Head and then HR. Please do not stay away from work until you receive the approval.\n\nThank you.\nHR Team" },
		salary: { re: /salary|payroll|pay\s?slip|wages?/i, label: "Salary", g: ["#15916A", "#0B8F6A", "#16A862"], title: "Salary update", sub: "Check your attendance before month end",
			msg: "*Salary Update*\nSalary is processed on the basis of final attendance. Please check your attendance and clear any pending leave, late and early requests before the month end.\n\nFor any difference, contact HR within the month.\n\nThank you.\nHR Team" },
		meeting: { re: /meeting|training|briefing/i, label: "Meeting", g: ["#0D1C14", "#0B5D3B", "#34C77B"], title: "Meeting notice", sub: "Please be on time",
			msg: "*Meeting Notice*\nA meeting will be held on [date] at [time] at [place]. Everyone concerned is requested to attend on time.\n\nThank you.\nHR Team" },
		attend: { re: /attendance|punch|check[\s-]?in/i, label: "Attendance", g: ["#0F8A52", "#16A862", "#5BE3A4"], title: "Attendance reminder", sub: "Mark your attendance every day",
			msg: "*Attendance Reminder*\nPlease mark your attendance in the HRMS app every day, at your assigned location, when you start and when you finish work.\n\nAttendance that is not marked cannot be counted.\n\nThank you.\nHR Team" }
	};
	// Leave, late coming, early going, On Duty and regularization are posted in the WhatsApp group in the app's own
	// format (the same text the app creates). Without a request chosen, the same lines are given with [blanks] to fill.
	function groupFormat(title, rows) {
		return "*" + title + "*\nEmployee: [name] ([employee ID])\nDepartment: [department]\n" + rows.join("\n") + "\nApplied on: [dd/mm/yyyy, hh:mm AM/PM]";
	}
	var REQ = {
		leave: ["Leave Application", ["Leave type: [leave type]", "Dates: [dd/mm/yyyy to dd/mm/yyyy] ([number] days)", "Reason: [reason]"]],
		late: ["Late Coming Request", ["Date: [dd/mm/yyyy]", "Expected time: [hh:mm AM/PM]", "Reason: [reason]"]],
		early: ["Early Going Request", ["Date: [dd/mm/yyyy]", "Expected time: [hh:mm AM/PM]", "Reason: [reason]"]],
		onduty: ["On Duty Request", ["Dates: [dd/mm/yyyy to dd/mm/yyyy] ([number] days)", "Time: [from - to]", "Reason: [reason]"]],
		regular: ["Attendance Regularization", ["Date: [dd/mm/yyyy]", "Issue: [issue]", "Reason: [reason]"]]
	};
	Object.keys(REQ).forEach(function (k) { TOPICS[k].req = true; TOPICS[k].title = REQ[k][0]; TOPICS[k].sub = "Posted in the WhatsApp group"; TOPICS[k].msg = groupFormat(REQ[k][0], REQ[k][1]); });
	Object.keys(TOPICS).forEach(function (k) { var t = TOPICS[k]; FEST[k] = { re: t.re, label: t.label, g: t.g, tc: "#fff", title: t.title, sub: t.sub }; });
	// a thin-stroke symbol above the title, in the same line style as the DUX icons
	function stroke(x, w, h) { x.strokeStyle = "#fff"; x.fillStyle = "#fff"; x.globalAlpha = .92; x.lineWidth = Math.max(2, h * .014); x.lineCap = "round"; x.lineJoin = "round"; }
	function clockGlyph(x, w, h) { var cx = w / 2, cy = h * .27, r = h * .11; stroke(x, w, h); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); x.beginPath(); x.moveTo(cx, cy - r * .55); x.lineTo(cx, cy); x.lineTo(cx + r * .45, cy + r * .3); x.stroke(); x.globalAlpha = 1; }
	TOPIC_GLYPH.leave = function (x, w, h) { var cx = w / 2, cy = h * .27, s = h * .12; stroke(x, w, h); x.strokeRect(cx - s * 1.15, cy - s, s * 2.3, s * 2); x.beginPath(); x.moveTo(cx - s * 1.15, cy - s * .35); x.lineTo(cx + s * 1.15, cy - s * .35); x.moveTo(cx - s * .6, cy - s * 1.35); x.lineTo(cx - s * .6, cy - s * .7); x.moveTo(cx + s * .6, cy - s * 1.35); x.lineTo(cx + s * .6, cy - s * .7); x.stroke(); x.globalAlpha = 1; };
	TOPIC_GLYPH.late = clockGlyph;
	TOPIC_GLYPH.early = function (x, w, h) { clockGlyph(x, w, h); stroke(x, w, h); var cx = w / 2 + h * .17, cy = h * .27; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + h * .08, cy); x.moveTo(cx + h * .05, cy - h * .03); x.lineTo(cx + h * .08, cy); x.lineTo(cx + h * .05, cy + h * .03); x.stroke(); x.globalAlpha = 1; };
	TOPIC_GLYPH.onduty = function (x, w, h) { var cx = w / 2, cy = h * .26, r = h * .09; stroke(x, w, h); x.beginPath(); x.arc(cx, cy - r * .2, r, Math.PI * .85, Math.PI * .15); x.lineTo(cx, cy + r * 1.7); x.closePath(); x.stroke(); x.beginPath(); x.arc(cx, cy - r * .2, r * .35, 0, 7); x.stroke(); x.globalAlpha = 1; };
	TOPIC_GLYPH.regular = function (x, w, h) { var cx = w / 2, cy = h * .27, s = h * .11; stroke(x, w, h); x.beginPath(); x.moveTo(cx - s, cy + s); x.lineTo(cx - s * .9, cy + s * .35); x.lineTo(cx + s * .7, cy - s * 1.1); x.lineTo(cx + s * 1.1, cy - s * .7); x.lineTo(cx - s * .45, cy + s * .9); x.closePath(); x.stroke(); x.globalAlpha = 1; };
	TOPIC_GLYPH.attend = function (x, w, h) { var cx = w / 2, cy = h * .27, r = h * .11; stroke(x, w, h); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); x.beginPath(); x.moveTo(cx - r * .45, cy); x.lineTo(cx - r * .1, cy + r * .4); x.lineTo(cx + r * .5, cy - r * .35); x.stroke(); x.globalAlpha = 1; };
	TOPIC_GLYPH.salary = function (x, w, h) { stroke(x, w, h); x.font = "600 " + Math.round(h * .22) + "px Geist, system-ui, sans-serif"; x.textAlign = "center"; x.fillText("₹", w / 2, h * .34); x.globalAlpha = 1; };
	TOPIC_GLYPH.meeting = function (x, w, h) { var cy = h * .25, r = h * .045; stroke(x, w, h); [-1, 0, 1].forEach(function (i) { var cx = w / 2 + i * h * .13; x.beginPath(); x.arc(cx, cy - r, r, 0, 7); x.stroke(); x.beginPath(); x.arc(cx, cy + r * 2.9, r * 1.9, Math.PI, 0); x.stroke(); }); x.globalAlpha = 1; };

	var MODS=[
 {n:"Employee",d:"View and manage employee master details and HR information.",ic:"user",c:"People"},
 {n:"HRMS Dashboard",d:"A centralized view of employee information, attendance, leave, payroll and other HR activities.",ic:"layers",c:"People"},
 {n:"Employee Checkin",d:"Access the Employee Check-in portal to record and manage attendance check-ins.",ic:"folder",c:"Attendance"},
 {n:"Attendance Regularization",d:"Submit and manage regularization requests for missed punches or incorrect attendance.",ic:"grid",c:"Attendance"},
 {n:"Attendance Request",d:"Submit Work From Home or On Duty attendance requests for approval.",ic:"idcard",c:"Attendance"},
 {n:"Early and Late Leave",d:"Apply for early departure or late arrival requests.",ic:"clock",c:"Attendance"},
 {n:"Festival Exemption Time",d:"Manage special attendance timing exemptions for festivals and special occasions.",ic:"star",c:"Attendance"},
 {n:"Leave Details",d:"View and manage employee leave applications, balances and approval details.",ic:"edit",c:"Leave"},
 {n:"Leave Applications",d:"Submit and track employee leave applications through the approval process.",ic:"user",c:"Leave"},
 {n:"Salary Detail and Slip",d:"View salary details and download employee salary slips.",ic:"receipt",c:"Payroll"},
 {n:"Salary Advance",d:"Request and track employee salary advances, recovered through payroll.",ic:"rupee",c:"Payroll"},
 {n:"Attendance Based Salary Sheet",d:"View salary calculations based on employee attendance and payable days.",ic:"sliders",c:"Payroll"},
 {n:"Monthly Leave and Salary Report",d:"View the monthly summary of employee leave and salary details.",ic:"idcard",c:"Reports"},
 {n:"Daily Attendance Summary Report",d:"View a daily summary of attendance, including present, absent, leave and status details.",ic:"percent",c:"Reports"},
 {n:"Monthly Attendance Register",d:"View daily check-in and check-out timing.",ic:"chart",c:"Reports"},
 {n:"Punch Audit",d:"Review each attendance punch with its photo, device, IP address and phone clock.",ic:"shield",c:"Attendance",u:"/desk/punch-audit"}
];

	// ---- helpers
	function toast(m) { $("toastTxt").textContent = m; const t = $("toast"); t.classList.add("show"); clearTimeout(toast.h); toast.h = setTimeout(function () { t.classList.remove("show"); }, 3600); }
	function call(method, args, silent) {
		return new Promise(function (resolve) {
			frappe.call({ method: method, args: args || {}, freeze: false, silent: !!silent,
				callback: function (r) { resolve(r.message === undefined ? {} : r.message); },
				error: function () { resolve(null); } });
		});
	}
	function dmy(d) { if (!d) return ""; const x = new Date(String(d).substring(0, 10) + "T00:00:00"); return isNaN(x) ? String(d) : x.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); }
	function dm(d) { const x = new Date(String(d).substring(0, 10) + "T00:00:00"); return x.toLocaleDateString("en-GB", { day: "numeric", month: "long" }); }
	function plural(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }
	function inDays(n) { return n === 0 ? "today" : n === 1 ? "tomorrow" : "in " + n + " days"; }
	function download(src, name) { const a = document.createElement("a"); a.href = src; a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
	function firstOf(n) { return (String(n || "").split(/\s+/)[0]) || n; }

	// ---- theme (follows the desk, with a local override)
	let localTheme = null;
	try { localTheme = localStorage.getItem("hrd-theme"); } catch (e) { /* ignore */ }
	function applyTheme() {
		const t = localTheme || (document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");
		host.setAttribute("data-theme", t);
		$("theme").innerHTML = '<i class="ic" data-ic="' + (t === "dark" ? "sun" : "moon") + '" data-s="16"></i>'; paint($("theme"));
	}
	new MutationObserver(function () { if (!localTheme) applyTheme(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
	$("theme").onclick = function () { localTheme = host.getAttribute("data-theme") === "dark" ? "light" : "dark"; try { localStorage.setItem("hrd-theme", localTheme); } catch (e) { /* ignore */ } applyTheme(); };

	// ============================== state ==============================
	var D = { me: "", birthdays: [], upcoming_birthdays: [], placeholder_dobs: 0, holidays: [], holiday_list_ends: "", branches: [], alerts: [], unread_ids: [], modules: [] };
	var APPR = [], NOTIF = [], BDAY = [], HOL = [], tab = "All";

	// ============================== approvals ==============================
	var TYPES = ["All", "Leave", "On Duty", "Late/Early", "Regularization", "Cancellation", "Face"];
	var TYPE_IC = { "Leave": "calendar", "On Duty": "car", "Late/Early": "clock", "Regularization": "edit", "Cancellation": "cancel", "Face": "face" };
	function loadApprovals() {
		return Promise.all([
			call(AP + "get_pending_leaves", {}, true), call(AP + "get_regularizations", { status: "Pending" }, true),
			call(AP + "get_pending_on_duty", {}, true), call(AP + "get_pending_late_early_hr", {}, true),
			call(AP + "get_pending_late_early", {}, true), call(AP + "get_pending_cancellations", {}, true),
			call("uwm_hrms_mobile.face_approval.get_pending_face_approvals", {}, true),
			call(OV + "get_waiting_requests", {}, true)
		]).then(function (r) {
			var out = [], seen = {};
			function add(o) { var k = o.kind + "|" + o.name; if (!seen[k]) { seen[k] = 1; out.push(o); } }
			// Only requests that are waiting at the HR stage are listed (not the Department Head or MD stage)
			var w = r[7] || {};
			var odFinal = {}; (w.on_duty || []).forEach(function (x) { odFinal[x.name] = 1; });
			((r[0] || {}).leaves || []).filter(function (x) { return /Pending (HR|Admin) Approval/.test(x.approval_status || x.uwm_hrms_approval_status || ""); }).forEach(function (x) {
				add({ kind: "leave", type: "Leave", name: x.name, date: x.from_date, who: x.employee_name || x.employee, stage: x.approval_status || x.status || "Pending",
					what: (x.half_day ? "Half day " : plural(+x.total_leave_days || 0, "day") + " ") + (x.leave_type || "leave") + ", " + dmy(x.from_date) + (x.to_date && x.to_date !== x.from_date ? " to " + dmy(x.to_date) : "") });
			});
			((r[1] || {}).regularizations || []).forEach(function (x) {
				add({ kind: "reg", type: "Regularization", issue: x.issue_type || "Regularization", name: x.name, date: x.attendance_date, who: x.employee_name || x.employee, stage: "Pending", what: (x.issue_type || "Regularization") + " on " + dmy(x.attendance_date) });
			});
			((r[2] || {}).requests || []).filter(function (x) { return odFinal[x.name]; }).forEach(function (x) {
				add({ kind: "od", type: "On Duty", name: x.name, date: x.from_date, who: x.employee_name || x.employee, stage: "Pending",
					what: "On Duty " + dmy(x.from_date) + (x.to_date && x.to_date !== x.from_date ? " to " + dmy(x.to_date) : "") + (x.explanation ? ": " + String(x.explanation).substring(0, 70) : "") });
			});
			((r[3] || {}).applications || []).forEach(function (x) {
				add({ kind: "le", type: "Late/Early", name: x.name, date: x.application_date, who: x.employee_name || x.employee, stage: x.status || "Pending",
					what: (x.application_type || "Late/Early") + " on " + dmy(x.application_date) + (x.expected_time ? ", expected " + String(x.expected_time).substring(0, 5) : "") });
			});
			((r[5] || {}).leaves || []).forEach(function (x) {
				add({ kind: "cxl-leave", type: "Cancellation", name: x.name, date: x.jew_cancel_from_date || x.from_date, who: x.employee_name || x.employee, stage: "HR approval",
					what: "Cancel " + (x.leave_type || "leave") + ", " + dmy(x.jew_cancel_from_date || x.from_date) + (x.jew_cancel_to_date && x.jew_cancel_to_date !== (x.jew_cancel_from_date || x.from_date) ? " to " + dmy(x.jew_cancel_to_date) : "") });
			});
			((r[5] || {}).late_early || []).forEach(function (x) {
				add({ kind: "cxl-le", type: "Cancellation", name: x.name, date: x.application_date, who: x.employee_name || x.employee, stage: "HR approval", what: "Cancel " + (x.application_type || "Late/Early") + " on " + dmy(x.application_date) });
			});
			((r[6] || {}).requests || []).forEach(function (x) {
				add({ kind: "face", type: "Face", name: x.name, date: String(x.registered_on || "").substring(0, 10), who: x.employee_name || x.employee, stage: "Approval", what: x.had_face ? "Updated face registration" : "New face registration" });
			});
			// pending leave and late/early that are not this user's turn: shown for information, with who they wait for
			(w.leaves || []).forEach(function (x) {
				add({ kind: "leave", type: "Leave", name: x.name, date: x.from_date, who: x.employee_name || x.employee, view: true, waiting: x.waiting_for || x.uwm_hrms_approval_status, url: "/desk/leave-application/" + encodeURIComponent(x.name),
					what: (x.half_day ? "Half day " : plural(+x.total_leave_days || 0, "day") + " ") + (x.leave_type || "leave") + ", " + dmy(x.from_date) + (x.to_date && x.to_date !== x.from_date ? " to " + dmy(x.to_date) : "") });
			});
			(w.late_early || []).forEach(function (x) {
				add({ kind: "le", type: "Late/Early", name: x.name, date: x.application_date, who: x.employee_name || x.employee, view: true, waiting: x.waiting_for || x.status, url: "/desk/jew-late-early-application/" + encodeURIComponent(x.name),
					what: (x.application_type || "Late/Early") + " on " + dmy(x.application_date) + (x.expected_time ? ", expected " + String(x.expected_time).substring(0, 5) : "") });
			});
			(w.on_duty || []).forEach(function (x) {
				add({ kind: "od", type: "On Duty", name: x.name, date: x.from_date, who: x.employee_name || x.employee, view: true, waiting: x.waiting_for || "final approval", url: "/desk/attendance-request/" + encodeURIComponent(x.name),
					what: "On Duty " + dmy(x.from_date) + (x.to_date && x.to_date !== x.from_date ? " to " + dmy(x.to_date) : "") + (x.explanation ? ": " + String(x.explanation).substring(0, 70) : "") });
			});
			out.sort(function (a, b) { return (a.view ? 1 : 0) - (b.view ? 1 : 0); });
			APPR = out; drawAppr();
		});
	}
	// ---- month filter: the current month by default, any other month (or all) from the picker
	var apprMonth = null;
	function curMonth() { return String((D && D.today) || new Date().toISOString()).substring(0, 7); }
	function monthLabel(k) { return new Date(k + "-01T00:00:00").toLocaleDateString("en-GB", { month: "long", year: "numeric" }); }
	function inMonth(a) { return apprMonth === "all" || !a.date || String(a.date).substring(0, 7) === apprMonth; }
	function drawMonths() {
		if (apprMonth === null) apprMonth = curMonth();
		var ks = {}; ks[curMonth()] = 1; if (apprMonth !== "all") ks[apprMonth] = 1;
		APPR.forEach(function (a) { if (a.date) ks[String(a.date).substring(0, 7)] = 1; });
		var opts = Object.keys(ks).sort().reverse().map(function (k) { return '<option value="' + k + '"' + (apprMonth === k ? " selected" : "") + ">" + monthLabel(k) + (k === curMonth() ? " (this month)" : "") + "</option>"; });
		$("aMonth").innerHTML = opts.join("") + '<option value="all"' + (apprMonth === "all" ? " selected" : "") + ">All months</option>";
	}
	$("aMonth").onchange = function () { apprMonth = this.value; drawAppr(); };
	// "View" on an alert such as "Early Going: 6 pending": only that kind of request, across all months (the alert counts all months)
	var apprIssue = "";
	function issueOk(a) { return !apprIssue || (a.kind === "reg" && a.issue === apprIssue); }
	function drawAppr() {
		drawMonths();
		var mbase = APPR.filter(inMonth), base = mbase.filter(issueOk);
		$("tabs").innerHTML = TYPES.map(function (x) { var c = x === "All" ? base.length : base.filter(function (a) { return a.type === x; }).length; if (x !== "All" && !c && x !== tab) return ""; return '<button class="chip ' + (x === tab ? "on" : "") + '" data-t="' + x + '">' + x + ' <span class="n">' + c + "</span></button>"; }).join("")
			+ (apprIssue ? '<button class="chip on" data-clear="1" title="Show all approvals">Showing: ' + esc(apprIssue) + " &#10005;</button>" : "");
		var list = base.filter(function (a) { return tab === "All" || a.type === tab; });
		$("apprList").innerHTML = list.length ? list.map(function (a) {
			var acts = a.view ? '<div class="acts"><a class="btn" target="_blank" rel="noopener" href="' + esc(a.url) + '">Open</a></div>'
				: '<div class="acts"><button class="btn primary" data-a="ok" data-k="' + a.kind + '" data-id="' + esc(a.name) + '"><i class="ic" data-ic="check" data-s="13"></i> Approve</button><button class="btn danger" data-a="no" data-k="' + a.kind + '" data-id="' + esc(a.name) + '">Reject</button></div>';
			return '<div class="item"><span class="tile ' + (a.view ? "t-mut" : "t-iris") + '"><i class="ic" data-ic="' + TYPE_IC[a.type] + '" data-s="18"></i></span><div class="t"><b>' + esc(a.who) + ' <span class="badge iris">' + a.type + '</span></b><span class="s">' + esc(a.what) + ' <span class="tag ' + (a.view ? "draft" : "pending") + '">' + (a.view ? "Waiting for " + esc(a.waiting) : esc(a.stage)) + "</span></span></div>" + acts + "</div>";
		}).join("") : '<div class="empty"><span class="tile t-ok"><i class="ic" data-ic="check" data-s="22"></i></span>No approvals are pending' + (apprMonth === "all" ? "" : " for " + monthLabel(apprMonth)) + ". You are all caught up.</div>";
		var mine = base.filter(function (a) { return !a.view; }).length, hidden = APPR.length - mbase.length;
		$("cA").textContent = mbase.length; $("kA").textContent = mbase.length;
		$("apprNote").textContent = "HR stage · " + mine + " for your decision · " + (base.length - mine) + " with the HR approver" + (hidden ? " · " + hidden + " in other months" : "");
		paint($("tabs")); paint($("apprList"));
	}
	$("tabs").onclick = function (e) {
		if (e.target.closest("[data-clear]")) { apprIssue = ""; tab = "All"; drawAppr(); return; }
		var b = e.target.closest("[data-t]"); if (b) { tab = b.getAttribute("data-t"); apprIssue = ""; drawAppr(); }
	};
	function doAct(a, ok, remarks, extra) {
		var m, args = { name: a.name }, r = remarks || "";
		switch (a.kind) {
			case "leave": m = AP + (ok ? "approve_leave" : "reject_leave"); args.remarks = r; break;
			case "od": m = AP + "decide_on_duty"; args.action = ok ? "Approved" : "Rejected"; args.remarks = r; break;
			case "le": m = AP + "decide_late_early"; args.decision = ok ? "Approved" : "Rejected"; args.remarks = r; break;
			case "reg": m = AP + "decide_regularization"; args.action = ok ? extra : "Rejected"; args.remarks = r; break;
			case "cxl-leave": m = AP + "decide_leave_cancellation"; args.action = ok ? "approve" : "reject"; args.remarks = r; break;
			case "cxl-le": m = AP + "decide_late_early_cancellation"; args.action = ok ? "approve" : "reject"; args.remarks = r; break;
			case "face": m = "uwm_hrms_mobile.face_approval.decide_face_approval"; args.decision = ok ? "Approved" : "Rejected"; args.remarks = r; break;
			default: return Promise.resolve(false);
		}
		return call(m, args).then(function (res) {
			if (!res || res.ok === false || res.success === false) {
				if (res) frappe.msgprint({ title: __("Not done"), message: esc(res.message || "The request could not be completed."), indicator: "red" });
				return false;
			}
			toast((ok ? "Approved: " : "Rejected: ") + a.who);
			return loadApprovals().then(function () { return loadOverview(true); }).then(function () { return true; });
		});
	}
	$("apprList").onclick = function (e) {
		var b = e.target.closest("[data-a]"); if (!b) return;
		var a = APPR.filter(function (x) { return x.kind === b.getAttribute("data-k") && x.name === b.getAttribute("data-id"); })[0]; if (!a) return;
		var ok = b.getAttribute("data-a") === "ok";
		if (!ok) {
			frappe.prompt([{ fieldname: "remarks", fieldtype: "Small Text", label: __("Reason for rejection"), reqd: 1 }],
				function (v) { doAct(a, false, v.remarks); }, __("Reject: {0}", [a.who]), __("Reject"));
		} else if (a.kind === "reg") {
			frappe.prompt([
				{ fieldname: "action", fieldtype: "Select", label: __("Decision"), reqd: 1, default: "Approved as Present", options: ["Approved as Present", "Approved as Check-Out", "Checked In", "Marked Half Day", "Marked Late Coming", "Marked Early Going"].join("\n") },
				{ fieldname: "remarks", fieldtype: "Small Text", label: __("Remarks (optional)") }],
				function (v) { doAct(a, true, v.remarks, v.action); }, __("Approve: {0}", [a.who]), __("Approve"));
		} else {
			frappe.confirm(__("Approve this request from {0}?", [esc(a.who)]) + "<br><span style='color:#93A39A'>" + esc(a.what) + "</span>", function () { doAct(a, true); });
		}
	};

	// ============================== notifications / attention ==============================
	function drawNotif() {
		$("notifList").innerHTML = NOTIF.length ? NOTIF.map(function (n, i) {
			return '<div class="item"><span class="tile t-' + n.tone + '"><i class="ic" data-ic="' + n.icon + '" data-s="18"></i></span><div class="t"><b>' + esc(n.title) + '</b><span class="s">' + esc(n.sub) + '</span></div><div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">' + (n.id ? "" : '<button class="btn" data-n="' + i + '">View</button>') + '<button class="btn" data-r="' + i + '">Mark read</button></div></div>';
		}).join("") : '<div class="empty"><span class="tile t-ok"><i class="ic" data-ic="check" data-s="22"></i></span>Nothing needs your attention right now.</div>';
		$("cN").textContent = NOTIF.length; $("kN").textContent = NOTIF.length; paint($("notifList"));
		$("readAll").hidden = !NOTIF.length;
	}
	// Alerts (pending counts) are worked out live, so "read" is remembered in this browser by the alert text.
	// The text carries the count, so when the count changes the alert comes back.
	var RKEY = "hr_dash_read_alerts_" + (frappe.session && frappe.session.user || "");
	function readSet() { try { return JSON.parse(localStorage.getItem(RKEY) || "[]"); } catch (e) { return []; } }
	function saveSet(a) { try { localStorage.setItem(RKEY, JSON.stringify(a.slice(-200))); } catch (e) {} }
	function hideAlerts(list) { var s = readSet(); list.forEach(function (n) { if (s.indexOf(n.title) < 0) s.push(n.title); }); saveSet(s); }
	function visibleAlerts(all) {
		var s = readSet(), titles = all.filter(function (n) { return !n.id; }).map(function (n) { return n.title; });
		saveSet(s.filter(function (t) { return titles.indexOf(t) >= 0; }));
		return all.filter(function (n) { return n.id || s.indexOf(n.title) < 0; });
	}
	$("notifList").onclick = function (e) {
		var v = e.target.closest("[data-n]"), r = e.target.closest("[data-r]");
		if (v) { var a = NOTIF[+v.getAttribute("data-n")]; if (a && a.go) { tab = a.go; apprMonth = "all"; apprIssue = a.go === "Regularization" ? String(a.title || "").replace(/:\s*\d+\s*pending\s*$/i, "") : ""; drawAppr(); $("apprList").scrollTop = 0; $("appr").scrollIntoView({ behavior: "smooth", block: "start" }); toast("Showing " + (apprIssue || a.go) + " approvals from all months."); } return; }
		if (!r) return;
		var n = NOTIF[+r.getAttribute("data-r")]; if (!n) return;
		if (n.id) {
			call(OV + "mark_notifications_read", { ids: [n.id] }).then(function () { NOTIF = NOTIF.filter(function (x) { return x !== n; }); drawNotif(); });
		} else { hideAlerts([n]); NOTIF = NOTIF.filter(function (x) { return x !== n; }); drawNotif(); }
	};
	$("readAll").onclick = function () {
		var ids = NOTIF.filter(function (n) { return n.id; }).map(function (n) { return n.id; });
		hideAlerts(NOTIF.filter(function (n) { return !n.id; }));
		(ids.length ? call(OV + "mark_notifications_read", { ids: ids }) : Promise.resolve()).then(function () { NOTIF = []; drawNotif(); toast("Marked as read"); });
	};

	// ============================== birthdays ==============================
	var sel = {};
	// Birthday wishes are posted in this WhatsApp group (given by HR on 7-Dec-2026). Holiday notices use the company group from the server.
	var BDAY_GROUP = "https://chat.whatsapp.com/BciPfiG8NcZITDdiDcXtjo";
	function uniq(k) { var s = []; BDAY.forEach(function (b) { if (b[k] && s.indexOf(b[k]) < 0) s.push(b[k]); }); return s; }
	function fillSelect(el, label, vals) { el.innerHTML = ""; el.add(new Option(label, "")); vals.forEach(function (x) { el.add(new Option(x, x)); }); }
	function pill(icon, tint, k, v, num) { return '<span class="pill"><span class="pt t-' + tint + '"><i class="ic" data-ic="' + icon + '" data-s="13"></i></span><span class="k">' + k + ':</span><span class="vv' + (num ? " num" : "") + '">' + esc(v) + "</span></span>"; }
	function chosen() { return BDAY.filter(function (b) { return sel[b.id]; }); }
	function drawB() {
		$("bWho").innerHTML = BDAY.length ? BDAY.map(function (b) {
			return '<label><input type="checkbox" data-b="' + esc(b.id) + '" ' + (sel[b.id] ? "checked" : "") + '><span class="n"><b>' + esc(b.name) + "</b><small>" + esc([b.designation, b.branch, b.company].filter(Boolean).join(" · ")) + "</small></span>" + (b.email ? "" : '<span class="tag err">no email</span>') + (b.mobile ? "" : '<span class="tag err">no mobile</span>') + "</label>";
		}).join("") : '<div class="empty"><span class="tile t-iris"><i class="ic" data-ic="gift" data-s="22"></i></span>No birthdays today.</div>';
		var ch = chosen(), m = ch.filter(function (b) { return b.email; }).length, w = ch.filter(function (b) { return b.mobile; }).length;
		$("bSum").innerHTML = "<b>" + ch.length + "</b> selected · <b>" + m + "</b> will get an email · <b>" + w + "</b> a WhatsApp message";
		var br = $("bBranch").value, co = $("bCo").value;
		$("bPills").innerHTML = pill("building", "iris", "Branch", br || "All") + pill("layers", "iris", "Company", co || "All") + pill("user", "cyan", "Selected", ch.length, true);
		$("cB").textContent = BDAY.length; $("kB").textContent = BDAY.length;
		$("bMail").disabled = !m; $("bWa").disabled = !(w || (BDAY_GROUP && ch.length)); paint($("bWho")); paint($("bPills"));
			if (bTpl) showB();
	}
	function drawBUp() {
		var up = D.upcoming_birthdays || [], t = "";
		if (up.length) t += "<b>Coming up:</b> " + up.slice(0, 6).map(function (p) { return esc(p.name) + " (" + inDays(p.in_days) + ")"; }).join(", ") + (up.length > 6 ? " and " + (up.length - 6) + " more" : "") + ". ";
		if (D.placeholder_dobs) t += plural(D.placeholder_dobs, "employee") + " have 1 January as their date of birth. This looks like a default value, so they are not listed here.";
		$("bUp").innerHTML = t; $("bUp").hidden = !t;
	}
	function applyFilter() { var b = $("bBranch").value, c = $("bCo").value; BDAY.forEach(function (x) { sel[x.id] = (!b || x.branch === b) && (!c || x.company === c); }); drawB(); drawImg(); }
	$("bBranch").onchange = applyFilter; $("bCo").onchange = applyFilter;
	$("bWho").onchange = function (e) { var id = e.target.getAttribute("data-b"); if (id) { sel[id] = e.target.checked; drawB(); if (img.mode === "card") drawImg(); } };
	var MSG = {
		"English|Warm": "Happy Birthday, {full_name} ({department})! Your hard work makes our family stronger. We wish you a year full of joy and good health.",
		"English|Formal": "Happy Birthday, {full_name} ({department}). On behalf of the company, we wish you good health and continued success.",
		"Hindi|Warm": "जन्मदिन की हार्दिक शुभकामनाएँ {full_name} जी ({department})! आपकी मेहनत हमारे परिवार की ताकत है।",
		"Hindi|Formal": "जन्मदिन की शुभकामनाएँ {full_name} ({department})। कंपनी की ओर से आपके उज्जवल भविष्य की कामना।"
	};
	// The message box shows the real name and department of the first selected person, so HR never sees a {placeholder}.
	// Underneath, the text is kept as a template ({full_name}, {department}) and filled in again for each person when it is sent.
	var bTpl = "", bShown = null;
	function renderB(tpl, b) {
		return String(tpl).replace(/\{full_name\}/g, b.name).replace(/\{name\}/g, firstOf(b.name)).replace(/\{department\}/g, b.department || "")
			.replace(/\s*\(\s*\)/g, "").replace(/[ \t]{2,}/g, " ");
	}
	function showB() {
		var c = chosen(), p = c[0] || { name: "Name", department: "" };
		bShown = c[0] || null; $("bMsg").value = renderB(bTpl, p);
		$("bNote").hidden = c.length < 2; $("bNote").textContent = c.length < 2 ? "" : "Shown for " + p.name + ". Each person's own name and department are filled in when it is sent.";
	}
	$("bMsg").addEventListener("input", function () {
		var t = this.value;
		if (bShown) { t = t.split(bShown.name).join("{full_name}"); if (bShown.department) t = t.split("(" + bShown.department + ")").join("({department})"); }
		bTpl = t;
	});
	function msgFor(b) { return renderB(bTpl || $("bMsg").value, b); }
	function loadDepartments() {
		var ids = BDAY.map(function (b) { return b.id; }); if (!ids.length) return;
		call("frappe.client.get_list", { doctype: "Employee", filters: JSON.stringify([["name", "in", ids]]), fields: JSON.stringify(["name", "department"]), limit_page_length: 0 }, true).then(function (rows) {
			if (!Array.isArray(rows)) return;
			var m = {}; rows.forEach(function (r) { var d = String(r.department || "").trim(), i = d.lastIndexOf(" - "); if (i > 0 && d.length - i - 3 <= 8) d = d.slice(0, i); m[r.name] = d; });
			BDAY.forEach(function (b) { b.department = m[b.id] || ""; });
			if (bTpl) showB();
		});
	}
	function fillMsg(thinkId, boxId, text, msg) { var th = $(thinkId); th.classList.add("on"); setTimeout(function () { th.classList.remove("on"); bTpl = text; showB(); toast(msg); }, 450); }
	$("bAI").onclick = function () { fillMsg("bThink", "bMsg", MSG[$("bLang").value + "|" + $("bTone").value], "Message suggested with the name and department filled in. You can edit it before sending."); };
	var img = { mode: "none", style: 0, upload: null };
	function firstName() { var c = chosen()[0]; return c ? c.name : "Name"; }
	function curSrc() { return img.mode === "card" ? makeCard(img.style, firstName(), 600, 400) : img.mode === "upload" ? img.upload : ""; }
	function drawImg() {
		var t = '<button class="thumb ' + (img.mode === "none" ? "on" : "") + '" data-i="none">No image</button>';
		STYLES.forEach(function (s, i) { t += '<button class="thumb ' + (img.mode === "card" && img.style === i ? "on" : "") + '" data-i="' + i + '" title="Card: ' + s.k + '"><img alt="' + s.k + ' card" src="' + makeCard(i, "Name", 300, 200) + '"></button>'; });
		if (img.upload) t += '<button class="thumb ' + (img.mode === "upload" ? "on" : "") + '" data-i="upload" title="Your image"><img alt="Your image" src="' + img.upload + '"></button>';
		t += '<button class="thumb add" data-i="add"><i class="ic" data-ic="upload" data-s="18"></i>Upload</button>';
		$("bThumbs").innerHTML = t; paint($("bThumbs"));
		var src = curSrc(); $("bPrev").hidden = !src;
		if (src) { $("bPrevImg").src = src; $("bPrevName").textContent = img.mode === "card" ? "Birthday card: " + STYLES[img.style].k : "Your own image"; $("bPrevHint").textContent = img.mode === "card" ? "Preview for " + firstName() + ". Each person's own name is printed on their card." : "This same image is sent to everyone selected."; }
		$("bImgMail").disabled = $("bImgWa").disabled = !src;
	}
	$("bThumbs").onclick = function (e) {
		var b = e.target.closest("[data-i]"); if (!b) return; var v = b.getAttribute("data-i");
		if (v === "add") { $("bFile").click(); return; }
		if (v === "none") img.mode = "none"; else if (v === "upload") img.mode = "upload"; else { img.mode = "card"; img.style = +v; }
		drawImg();
	};
	$("bFile").onchange = function () {
		var f = this.files[0]; if (!f) return;
		if (f.size > 5 * 1024 * 1024) { toast("This image is larger than 5 MB. Please choose a smaller one."); return; }
		var r = new FileReader(); r.onload = function () { img.upload = r.result; img.mode = "upload"; drawImg(); toast("Image added"); }; r.readAsDataURL(f);
	};
	$("bPrevDel").onclick = function () { img.mode = "none"; drawImg(); };
	function withImg(k) { return img.mode !== "none" && $(k).checked; }
	function personImg(b) { return img.mode === "card" ? makeCard(img.style, b.name, 600, 400) : img.mode === "upload" ? img.upload : ""; }
	$("bMail").onclick = function () {
		var msg = $("bMsg").value.trim(); if (!msg) { toast("Write or suggest a message first."); return; }
		var to = chosen().filter(function (b) { return b.email; }); if (!to.length) return;
		var withPic = withImg("bImgMail");
		frappe.confirm(__("Send this birthday email to {0} now? It cannot be recalled.", [plural(to.length, "person")]) + (withPic ? "<br><span style='color:#93A39A'>Each email carries the birthday image.</span>" : ""), function () {
			// one request per person, so each email carries that person's own name and department
			var queued = 0, failed = 0;
			to.reduce(function (p, b) {
				return p.then(function () {
					return call(OV + "send_wishes", { kind: "birthday", subject: "Happy Birthday, {name}!", message: msgFor(b), items: JSON.stringify([{ id: b.id, image: withPic && img.mode === "card" ? personImg(b) : "" }]), image: withPic && img.mode === "upload" ? img.upload : "" })
						.then(function (r) { if (r && r.sent !== undefined) queued += r.sent; else failed++; });
				});
			}, Promise.resolve()).then(function () { toast("Queued " + plural(queued, "email") + (failed ? ". " + plural(failed, "email") + " could not be queued." : ". They go out within a minute.")); });
		});
	};
	$("bWa").onclick = function () {
		var msg = $("bMsg").value.trim(); if (!msg) { toast("Write or suggest a message first."); return; }
		var to = chosen().filter(function (b) { return b.mobile; }); if (!to.length && !(BDAY_GROUP && chosen().length)) return;
		var withPic = withImg("bImgWa"), box = $("waList"); box.innerHTML = "";
		var all = chosen(), grp = BDAY_GROUP;
		if (grp && all.length) {
			var gtext = "*Birthday Wishes*\nToday we wish a very happy birthday to:\n" + all.map(function (b) { return "- " + b.name + (b.department || b.branch ? " (" + [b.department, b.branch].filter(Boolean).join(", ") + ")" : ""); }).join("\n") + "\n\nMay the year ahead bring good health, joy and success.\nRegards,\nHR Team";
			var grow = document.createElement("div"); grow.className = "wrow";
			var gn = document.createElement("span"); gn.className = "wn"; gn.textContent = "Birthday group: " + plural(all.length, "birthday"); grow.appendChild(gn);
			var gb = document.createElement("button"); gb.className = "btn primary"; gb.textContent = "Copy and open group";
			gb.onclick = function () {
				function go() { window.open(grp, "_blank", "noopener"); }
				if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(gtext).then(function () { toast("Message copied. Paste it in the group and tap Send."); go(); }, function () { toast("The message could not be copied."); go(); }); else go();
			};
			grow.appendChild(gb);
			if (withPic) { var gs = personImg(all[0]); if (gs) { var gd = document.createElement("a"); gd.className = "btn"; gd.textContent = "Save image"; gd.href = gs; gd.download = "birthday.png"; grow.appendChild(gd); } }
			box.appendChild(grow);
		}
		to.forEach(function (b) {
			var row = document.createElement("div"); row.className = "wrow";
			var nm = document.createElement("span"); nm.className = "wn"; nm.textContent = b.name; row.appendChild(nm);
			var a = document.createElement("a"); a.className = "btn primary"; a.target = "_blank"; a.rel = "noopener"; a.textContent = "Open WhatsApp";
			a.href = "https://wa.me/" + b.mobile + "?text=" + encodeURIComponent("*Happy Birthday!*\n" + msgFor(b) + "\nRegards,\nHR Team"); row.appendChild(a);
			if (withPic) { var s = personImg(b); if (s) { var d = document.createElement("a"); d.className = "btn"; d.textContent = "Save image"; d.href = s; d.download = "birthday-" + b.id + ".png"; row.appendChild(d); } }
			box.appendChild(row);
		});
		$("waHint").textContent = withPic ? "WhatsApp cannot attach a picture from a link. Save the image first, then attach it in the chat." : "";
		$("waMdl").hidden = false;
	};
	$("waClose").onclick = function () { $("waMdl").hidden = true; };
	$("waMdl").onclick = function (e) { if (e.target === $("waMdl")) $("waMdl").hidden = true; };

	// ============================== holidays ==============================
	var hf = { mode: "card", theme: "other", manual: false, upload: null, sel: 0, who: "" };
	function hLine() { return HOL[hf.sel] ? HOL[hf.sel].n : ""; }
	function isReq() { return !!(TOPICS[hf.theme] && TOPICS[hf.theme].req); }
	function hSrc() { return hf.mode === "card" ? (TOPICS[hf.theme] || HOL.length ? festCard(hf.theme, 600, 400, TOPICS[hf.theme] ? hf.who : hLine()) : "") : hf.mode === "upload" ? hf.upload : ""; }
	function drawHolImg() {
		var t = '<button class="thumb ' + (hf.mode === "none" ? "on" : "") + '" data-f="none">No image</button>';
		Object.keys(FEST).forEach(function (k) { if (k === "other" || TOPICS[k]) return; t += '<button class="thumb ' + (hf.mode === "card" && hf.theme === k ? "on" : "") + '" data-f="' + k + '" title="' + FEST[k].label + '"><img alt="' + FEST[k].label + '" src="' + festCard(k, 300, 200) + '"></button>'; });
		if (hf.upload) t += '<button class="thumb ' + (hf.mode === "upload" ? "on" : "") + '" data-f="upload" title="Your image"><img alt="Your image" src="' + hf.upload + '"></button>';
		t += '<button class="thumb add" data-f="add"><i class="ic" data-ic="upload" data-s="18"></i>Upload</button>';
		$("hThumbs").innerHTML = t; paint($("hThumbs"));
		var src = hSrc(); $("hPrev").hidden = !src;
		if (src) { $("hPrevImg").src = src; $("hPrevName").textContent = hf.mode === "card" ? (TOPICS[hf.theme] ? "Notice card: " : "Festival card: ") + FEST[hf.theme].label : "Your own image";
			$("hPrevHint").textContent = hf.mode === "upload" ? "This same image is sent to everyone selected." : hf.manual ? "Chosen by HR." : "Chosen automatically for " + (hf.theme === "other" ? hLine() : FEST[hf.theme].label) + "."; }
		$("hImgMail").disabled = $("hImgWa").disabled = !src;
		// leave / late / early / On Duty / regularization details are for the WhatsApp group only, never a mass email
		$("hMail").disabled = isReq(); $("hMail").title = isReq() ? "Requests are shared in the WhatsApp group only" : "";
	}
	function drawHol() {
		$("holList").innerHTML = HOL.length ? HOL.map(function (h, i) { return '<div class="hol' + (i === hf.sel ? " sel" : "") + '" data-h="' + i + '"><div class="date"><b>' + h.d + "</b><small>" + h.m + '</small></div><div class="t"><b>' + esc(h.n) + '</b></div><span class="badge cyan mono">' + h.x + "</span></div>"; }).join("")
			: '<div class="empty"><span class="tile t-cyan"><i class="ic" data-ic="calendar" data-s="22"></i></span>No upcoming holiday is listed.' + (D.holiday_list_ends ? "<br><small>The Holiday List ends on " + dmy(D.holiday_list_ends) + ". Create the next year's list to see holidays here.</small>" : "") + "</div>";
		$("cH").textContent = HOL.length; paint($("holList"));
	}
	function pickHoliday(i) { hf.sel = i; hf.manual = false; if (hf.mode !== "upload") hf.mode = "card"; hf.theme = festKey(HOL[i].n); drawHol(); drawHolImg(); }
	$("holList").onclick = function (e) { var r = e.target.closest("[data-h]"); if (r) pickHoliday(+r.getAttribute("data-h")); };
	$("hThumbs").onclick = function (e) {
		var b = e.target.closest("[data-f]"); if (!b) return; var v = b.getAttribute("data-f");
		if (v === "add") { $("hFile").click(); return; }
		hf.manual = true; if (v === "none") hf.mode = "none"; else if (v === "upload") hf.mode = "upload"; else { hf.mode = "card"; hf.theme = v; }
		drawHolImg();
		// choosing a festival image also suggests the matching notice (asks first if HR has typed their own text)
		if (v !== "none" && v !== "upload" && FEST[v]) {
			var box = $("hMsg");
			var fill = function () { box.value = suggestFor(v); msgAuto = true; drawHolImg(); toast("Notice suggested for " + FEST[v].label + ". You can edit it before sending."); };
			if (box.value.trim() && !msgAuto) frappe.confirm(__("Replace your message with a suggested notice for {0}?", [FEST[v].label]), fill); else fill();
		}
	};
	$("hFile").onchange = function () {
		var f = this.files[0]; if (!f) return;
		if (f.size > 5 * 1024 * 1024) { toast("This image is larger than 5 MB. Please choose a smaller one."); return; }
		var r = new FileReader(); r.onload = function () { hf.upload = r.result; hf.mode = "upload"; hf.manual = true; drawHolImg(); toast("Image added"); }; r.readAsDataURL(f);
	};
	$("hPrevDel").onclick = function () { hf.mode = "none"; hf.manual = true; drawHolImg(); };
	var msgAuto = false;   // true while the text in the box is a suggestion HR has not edited
	$("hMsg").addEventListener("input", function () { msgAuto = false; var k = festKey(this.value); if (k === "other" || hf.manual || hf.mode === "upload") return; if (hf.mode !== "card" || hf.theme !== k) { hf.mode = "card"; hf.theme = k; drawHolImg(); } });
	// ---- topic: what HR typed or tapped decides the card and the suggested text
	var TOPIC_CHIPS = [["holiday", "Holiday"], ["leave", "Leave"], ["late", "Late coming"], ["early", "Early going"], ["onduty", "On Duty"], ["regular", "Regularization"], ["attend", "Attendance"], ["salary", "Salary"], ["meeting", "Meeting"]];
	var curTopic = "";
	function drawTopics() {
		$("hTopics").innerHTML = TOPIC_CHIPS.map(function (c) { return '<button class="chip ' + (curTopic === c[0] ? "on" : "") + '" data-tp="' + c[0] + '">' + c[1] + "</button>"; }).join("");
	}
	function suggestFor(key, text) {
		if (TOPICS[key]) return TOPICS[key].msg;
		var i = -1; HOL.forEach(function (h, n) { if (i < 0 && festKey(h.n) === key) i = n; });
		if (i < 0 && key !== "other") { var nm = FEST[key].label; return "Dear colleagues,\n\nOn the occasion of " + nm + ", we wish you and your family happiness and good health.\n\nRegards,\nHR Team"; }
		if (i >= 0) { hf.sel = i; drawHol(); return holNotice(i); }
		return "";
	}
	var reqKey = "";
	function showRequests(key) {
		var box = $("hReqBox");
		if (!(TOPICS[key] && TOPICS[key].req)) { box.hidden = true; reqKey = ""; return; }
		if (reqKey === key && !box.hidden) return;
		reqKey = key; box.hidden = false; $("hReqList").innerHTML = '<div class="empty">Loading…</div>';
		call(OV + "get_recent_requests", { kind: key }, true).then(function (r) {
			var items = (r && r.items) || [];
			$("hReqList").innerHTML = items.length ? items.map(function (it) {
				var tone = /approved/i.test(it.status) ? "ok" : /reject|cancel/i.test(it.status) ? "err" : "pending";
				return '<div class="item"><div class="t"><b>' + esc(it.employee_name) + '</b><span class="s">' + esc(it.summary) + ' <span class="tag ' + tone + '">' + esc(it.status) + '</span></span></div><button class="btn primary" data-rq="' + esc(it.name) + '" data-k="' + key + '">Use</button></div>';
			}).join("") : '<div class="empty">There are no recent requests of this type.</div>';
		});
	}
	$("hReqList").onclick = function (e) {
		var b = e.target.closest("[data-rq]"); if (!b) return; var key = b.getAttribute("data-k");
		call(OV + "get_request_message", { kind: key, name: b.getAttribute("data-rq") }).then(function (r) {
			if (!r || !r.text) return;
			$("hMsg").value = r.text; msgAuto = true; hf.who = r.employee_name;
			if (!hf.manual && hf.mode !== "upload") { hf.mode = "card"; hf.theme = key; }
			drawHolImg(); toast("Message ready. It is the same text the app posts in the group.");
		});
	};
	function applyTopic(key, force) {
		if (key === "other") return;
		if (hf.theme !== key) hf.who = "";
		showRequests(key);
		if (!hf.manual && hf.mode !== "upload") { hf.mode = "card"; hf.theme = key; }
		var box = $("hMsg"), s = suggestFor(key);
		if (s && (force || !box.value.trim() || msgAuto)) { box.value = s; msgAuto = true; }
		drawHolImg();
	}
	$("hTopic").addEventListener("input", function () {
		var v = this.value.trim(), k = festKey(v); clearTimeout(applyTopic.h);
		applyTopic.h = setTimeout(function () { curTopic = ""; if (k !== "other") curTopic = TOPICS[k] ? k : "holiday"; drawTopics(); applyTopic(k, false); }, 300);
	});
	$("hTopics").onclick = function (e) {
		var b = e.target.closest("[data-tp]"); if (!b) return; var t = b.getAttribute("data-tp");
		curTopic = t; drawTopics(); $("hTopic").value = "";
		if (t === "holiday") { showRequests("holiday"); hf.who = ""; if (!HOL.length) { toast("There is no upcoming holiday listed."); return; } hf.manual = false; pickHoliday(hf.sel); var box = $("hMsg"); if (!box.value.trim() || msgAuto) { box.value = holNotice(hf.sel); msgAuto = true; } }
		else { hf.manual = false; applyTopic(t, true); }
	};
	var hCnt = 0;
	function hCount() {
		call(OV + "get_holiday_recipients", { branch: $("hBranch").value }, true).then(function (r) {
			hCnt = (r && r.count) || 0;
			$("hCountPill").innerHTML = '<span class="pt t-cyan" style="width:22px;height:22px;border-radius:6px;display:grid;place-items:center"><i class="ic" data-ic="user" data-s="13"></i></span><span class="k">Will receive the email:</span><span class="vv num">' + hCnt + "</span>"; paint($("hCountPill"));
		});
	}
	$("hBranch").onchange = hCount;
	function holNotice(i) { var h = HOL[i]; return "Dear colleagues,\n\nPlease note that the office will remain closed on " + h.full + " on account of " + h.n + ". Regular working hours will resume on the next working day.\n\nWe wish everyone a happy " + h.n + "."; }
	$("hAI").onclick = function () {
		// the topic box wins, then whatever is already typed in the notice, then the selected holiday
		var k = festKey($("hTopic").value.trim());
		if (k === "other") k = festKey($("hMsg").value.trim());
		if (k === "other" && HOL.length) k = festKey(hLine());
		if (k === "other" && !HOL.length) { toast("Type a topic first, for example leave, late coming or Holi."); return; }
		curTopic = TOPICS[k] ? k : "holiday"; drawTopics();
		if (hf.theme !== k) hf.who = "";
		showRequests(k);
		var s = suggestFor(k); if (!s) { toast("Type a topic first, for example leave, late coming or Holi."); return; }
		var th = $("hThink"); th.classList.add("on");
		setTimeout(function () { th.classList.remove("on"); $("hMsg").value = s; msgAuto = true; if (!hf.manual && hf.mode !== "upload") { hf.mode = "card"; hf.theme = k; } drawHolImg(); toast("Notice suggested. You can edit it first."); }, 450);
	};
	function hWith(k) { return hSrc() && $(k).checked; }
	function hSubject() {
		var t = hf.theme;
		if (TOPICS[t]) return TOPICS[t].title;
		if (t === "other") return hLine() ? "Holiday notice: " + hLine() : "Notice";
		return "Holiday notice: " + (hLine() && festKey(hLine()) === t ? hLine() : FEST[t].label);
	}
	function hReady(msg) {
		if (!msg) { toast("Write or suggest a notice first."); return false; }
		if (/\[[^\]]+\]/.test(msg)) { toast("The notice still has a [placeholder]. Please replace it with the real detail."); return false; }
		return true;
	}
	$("hMail").onclick = function () {
		if (isReq()) { toast("Requests are shared in the WhatsApp group only."); return; }
		var msg = $("hMsg").value.trim(); if (!hReady(msg)) return;
		var br = $("hBranch").value, withPic = hWith("hImgMail");
		if (!hCnt) { toast("No one in this selection has an email address."); return; }
		frappe.confirm(__("Send this notice by email to {0}{1}? It cannot be recalled.", [plural(hCnt, "person"), br ? " in " + esc(br) : ""]), function () {
			call(OV + "send_wishes", { kind: "holiday", subject: hSubject(), message: msg, branch: br, image: withPic ? hSrc() : "" })
				.then(function (r) { if (r && r.sent !== undefined) toast("Queued for " + plural(r.sent, "person") + ". It goes out within a few minutes."); });
		});
	};
	$("hWa").onclick = function () {
		var msg = $("hMsg").value.trim(); if (!hReady(msg)) return;
		var withPic = hWith("hImgWa"), grp = D.whatsapp_group_url || "";
		if (withPic) download(hSrc(), "notice.png");
		function open() { window.open(grp || ("https://wa.me/?text=" + encodeURIComponent(msg)), "_blank", "noopener"); }
		if (grp && navigator.clipboard && navigator.clipboard.writeText) {
			navigator.clipboard.writeText(msg).then(function () { toast("Message copied. Paste it in the WhatsApp group" + (withPic ? " and attach the saved image." : ".")); open(); }, function () { toast("The message could not be copied. Select it and copy it by hand."); open(); });
		} else { open(); }
	};

	// ============================== HRMS modules ==============================
	var META = {}; MODS.forEach(function (m) { META[m.n.toLowerCase()] = m; });
	META["team attendance report"] = { d: "Month-wise and year-wise attendance of your team: in, out, leave, half day and on duty. Export to Excel.", ic: "chart", c: "Attendance" };
	var mTab = "All", mQ = "", LIST = [];
	function buildMods() {
		var src = (D.modules && D.modules.length) ? D.modules : MODS.map(function (m) { return { title: m.n, description: m.d, url: m.u || "" }; });
		LIST = src.map(function (l) { var t = (l.title || "").trim(), m = META[t.toLowerCase()] || {}; return { n: t, d: m.d || l.description || "", ic: m.ic || "layers", c: m.c || "Other", u: l.url || "" }; });
	}
	function drawMods() {
		var order = ["People", "Attendance", "Leave", "Payroll", "Reports", "Other"], have = order.filter(function (c) { return LIST.some(function (m) { return m.c === c; }); }), cats = ["All"].concat(have);
		$("mTabs").innerHTML = cats.map(function (x) { var c = x === "All" ? LIST.length : LIST.filter(function (m) { return m.c === x; }).length; return '<button class="chip ' + (x === mTab ? "on" : "") + '" data-m="' + x + '">' + x + ' <span class="n">' + c + "</span></button>"; }).join("");
		var q = mQ.toLowerCase();
		var list = LIST.filter(function (m) { return (mTab === "All" || m.c === mTab) && (!q || (m.n + " " + m.d + " " + m.c).toLowerCase().indexOf(q) > -1); });
		$("mGrid").innerHTML = list.length ? list.map(function (m) { return '<div class="mod" data-u="' + esc(m.u) + '"><div class="top"><span class="tile t-cyan"><i class="ic" data-ic="' + m.ic + '" data-s="18"></i></span><span class="go"><i class="ic" data-ic="chevron" data-s="14"></i></span></div><b>' + esc(m.n) + "</b><p>" + esc(m.d) + '</p><span class="cat">' + m.c + "</span></div>"; }).join("") : '<div class="mods-empty">No HRMS module matches "' + esc(mQ) + '".</div>';
		$("cM").textContent = list.length; paint($("mTabs")); paint($("mGrid"));
	}
	$("mTabs").onclick = function (e) { var b = e.target.closest("[data-m]"); if (b) { mTab = b.getAttribute("data-m"); drawMods(); } };
	$("mGrid").onclick = function (e) { var m = e.target.closest("[data-u]"); if (m && m.getAttribute("data-u")) window.location.href = m.getAttribute("data-u"); };
	app.querySelector(".search input").oninput = function () { mQ = this.value.trim(); drawMods(); if (mQ) $("mods").scrollIntoView({ behavior: "smooth", block: "start" }); };
	app.querySelectorAll(".kpi").forEach(function (k) { k.onclick = function () { var el = $(k.getAttribute("data-go")); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }; });

	// ============================== load ==============================
	var firstLoad = true;
	function loadOverview(quiet) {
		return call(OV + "get_overview", {}, quiet).then(function (r) {
			if (!r || !r.today) return;
			D = r;
			$("me").textContent = firstOf(D.me) || "HR Team";
			$("today").textContent = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
			NOTIF = visibleAlerts(D.alerts || []);
			BDAY = (D.birthdays || []);
			var keep = {}; BDAY.forEach(function (b) { keep[b.id] = (b.id in sel) ? sel[b.id] : !!b.email; }); sel = keep;
			loadDepartments(); fillSelect($("bBranch"), "All branches", uniq("branch")); fillSelect($("bCo"), "All companies", uniq("company"));
			fillSelect($("hBranch"), "All branches", (D.branches || []).map(function (b) { return b.name; }));
			HOL = (D.holidays || []).map(function (h) { var d = new Date(h.date + "T00:00:00"); return { d: ("0" + d.getDate()).slice(-2), m: d.toLocaleDateString("en-GB", { month: "short" }), n: h.name, full: dm(h.date), x: inDays(h.in_days), days: h.in_days }; });
			if (hf.sel >= HOL.length) hf.sel = 0;
			if (firstLoad || !hf.manual) { hf.theme = HOL.length ? festKey(HOL[hf.sel].n) : "other"; }
			var nh = HOL[0];
			$("kHv").innerHTML = nh ? nh.days + ' <span style="font-size:14px;font-weight:500">' + (nh.days === 1 ? "day" : "days") + "</span>" : "None";
			$("kHl").textContent = nh ? "Next holiday: " + nh.n + ", " + nh.d + " " + nh.m : "No upcoming holiday listed";
			buildMods(); drawMods(); drawNotif(); drawB(); drawBUp(); drawImg(); drawHol(); drawHolImg(); hCount();
			firstLoad = false;
		});
	}
	function loadAll() { return Promise.all([loadOverview(), loadApprovals()]); }
	$("refresh").onclick = function () { loadAll().then(function () { toast("Refreshed"); }); };
	applyTheme(); paintAll(); drawTopics(); buildMods(); drawMods(); drawAppr(); drawNotif(); drawB(); drawImg(); drawHol(); drawHolImg();
	loadAll();
	return { onShow: function () { applyTheme(); if (!firstLoad) loadAll(); } };
}
