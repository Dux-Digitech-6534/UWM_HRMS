/* Department Head Dashboard — DUX design system page.
   For a Department Head: the requests waiting for his decision (leave, late / early, On Duty, regularization), his team today,
   team leave, blocked punches, birthdays, holidays, his decisions this month and which people have no face or location set up.
   Data: uwm_hrms_mobile.dh_dashboard (get_dh_overview / get_dh_insights), read only.
   Every action uses the existing, permission-checked uwm_hrms_mobile.api functions (approve_leave, reject_leave, decide_late_early,
   decide_on_duty, decide_regularization, change_employee_attendance, hod_cancel_leave), so the rules are exactly the ones the
   mobile app applies. The UI lives in a Shadow DOM so Frappe's global styles cannot leak in and the DUX tokens cannot leak out.
   A System Manager can preview any Department Head's dashboard (read only). */

frappe.pages["dh-dashboard"].on_page_load = function (wrapper) {
	const page = frappe.ui.make_app_page({ parent: wrapper, title: __("Department Head Dashboard"), single_column: true });
	wrapper.jew_dh_dashboard = jewDhDashboardBuild(page);
};
frappe.pages["dh-dashboard"].on_page_show = function (wrapper) {
	if (wrapper.jew_dh_dashboard) wrapper.jew_dh_dashboard.onShow();
};

function jewDhDashboardBuild(page) {
	"use strict";
	const CSS = "\n\n/* ===== DUX Digitech design tokens (from the DUX Digitech Design System) ===== */\n:host{display:block;\n  --iris:#0F8A52; --iris-soft:#34C77B; --iris-deep:#0B5D3B; --iris-tint:rgba(15,138,82,.10);\n  --cyan:#0B8F6A; --cyan-soft:#12A57C; --cyan-tint:rgba(11,143,106,.12);\n  --brand-grad:linear-gradient(90deg,var(--iris) 0%,#16A862 55%,var(--cyan) 100%);\n  --canvas:#F2F6F3; --surface-1:#FFFFFF; --surface-2:#FFFFFF; --surface-3:#EEF4F0;\n  --card-bg:#FFFFFF; --pill-bg:#F4F8F5; --th-bg:#F8FBF9; --meta-bg:#F8FBF9; --hdr-bg:rgba(255,255,255,.82);\n  --hairline:#E2EAE5; --hairline-2:#D5E0D9;\n  --fg-1:#10231A; --fg-2:#5B6B63; --fg-3:#93A39A; --fg-4:#AFBDB5;\n  --ok:#15916A; --ok-bg:rgba(21,145,106,.10); --pending:#B0741A; --pending-bg:rgba(176,116,26,.11); --err:#C8475E; --err-bg:rgba(200,71,94,.09);\n  --row-hover:rgba(15,138,82,.045); --avatar-bg:#EEF7F1; --scrollthumb:#CFDCD4;\n  --ambient:radial-gradient(120% 64% at 50% -16%,rgba(15,138,82,.06),transparent 60%),radial-gradient(80% 50% at 88% 6%,rgba(11,143,106,.045),transparent 55%);\n  --bg-app:var(--canvas); --bg-surface:var(--surface-1); --bg-card:var(--card-bg); --bg-sunken:var(--surface-3);\n  --text-primary:var(--fg-1); --text-secondary:var(--fg-2); --text-muted:var(--fg-3); --text-faint:var(--fg-4);\n  --border-subtle:var(--hairline); --border-strong:var(--hairline-2); --text-on-brand:#fff;\n  --mark-light-display:block; --mark-white-display:none;\n  --font-ui:'Geist','Geist Variable',system-ui,-apple-system,'Segoe UI',sans-serif;\n  --font-mono:'JetBrains Mono',ui-monospace,'SF Mono',Menlo,monospace;\n  --r-sm:8px; --r-md:12px; --r-lg:16px; --r-xl:22px; --r-pill:999px;\n  --shadow-card:0 6px 26px rgba(6,48,31,.07); --shadow-pop:0 10px 34px rgba(6,48,31,.10);\n  --inset-hi:inset 0 1px 0 rgba(255,255,255,.6); --shadow-brand:0 6px 18px rgba(52,199,123,.40);\n  --spring:cubic-bezier(.22,1,.36,1); --ease:cubic-bezier(.4,0,.2,1);\n}\n:host([data-theme=\"dark\"]){\n  --iris:#34C77B; --iris-soft:#5BE3A4; --iris-deep:#16A862; --iris-tint:rgba(52,199,123,.14);\n  --cyan:#5BE3A4; --cyan-soft:#8BF0C4; --cyan-tint:rgba(91,227,164,.14);\n  --canvas:#07130D; --surface-1:#0B1A12; --surface-2:#0E1F16; --surface-3:#13291D;\n  --card-bg:linear-gradient(180deg,#0E1F16,#0D1C14); --pill-bg:#13291D; --th-bg:#0C1B13; --meta-bg:rgba(255,255,255,.008); --hdr-bg:rgba(11,26,18,.80);\n  --hairline:#1A3326; --hairline-2:#21402F;\n  --fg-1:#E3EFE8; --fg-2:#9DB5A8; --fg-3:#6E8A7C; --fg-4:#4A6356;\n  --ok:#34D39A; --ok-bg:rgba(52,211,154,.10); --pending:#E0A85C; --pending-bg:rgba(224,168,92,.11); --err:#E8738A; --err-bg:rgba(232,115,138,.10);\n  --row-hover:rgba(52,199,123,.06); --avatar-bg:rgba(255,255,255,.035); --scrollthumb:#21402F;\n  --ambient:radial-gradient(120% 70% at 50% -12%,rgba(52,199,123,.16),transparent 60%),radial-gradient(90% 60% at 88% 8%,rgba(91,227,164,.07),transparent 55%);\n  --shadow-card:0 18px 50px rgba(0,0,0,.42); --shadow-pop:0 14px 40px rgba(0,0,0,.40); --inset-hi:inset 0 1px 0 rgba(255,255,255,.045);\n  --mark-light-display:none; --mark-white-display:block;\n}\n\n/* ===== page ===== */\n*{box-sizing:border-box}\n.app{position:relative;font-family:var(--font-ui);font-size:14.5px;line-height:1.6;background:var(--bg-app);color:var(--text-primary);-webkit-font-smoothing:antialiased;min-height:70vh}\n.app::before{content:\"\";position:absolute;inset:0;pointer-events:none;background:var(--ambient);z-index:0}\n::-webkit-scrollbar{width:10px;height:10px}\n::-webkit-scrollbar-thumb{background:var(--scrollthumb);border-radius:999px;border:3px solid var(--canvas)}\n.mono{font-family:var(--font-mono);font-variant-numeric:tabular-nums}\n.num{color:var(--cyan);font-family:var(--font-mono);font-variant-numeric:tabular-nums;font-weight:600}\n.eyebrow{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted);font-weight:600}\ni.ic{display:inline-block;line-height:0}\ni.ic svg{display:block}\n\nheader.hdr{position:relative;z-index:20;background:var(--hdr-bg);backdrop-filter:blur(16px) saturate(130%);-webkit-backdrop-filter:blur(16px) saturate(130%);border-bottom:1px solid var(--border-subtle)}\n.hdr .in{max-width:1240px;margin:0 auto;padding:12px 22px;display:flex;align-items:center;gap:12px;flex-wrap:wrap}\n.avatar{position:relative;display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:var(--avatar-bg);border:1px solid var(--border-strong);box-shadow:var(--inset-hi);overflow:hidden;flex:0 0 auto}\n.avatar img{width:62%;height:auto;object-fit:contain}\n.avatar .w{position:absolute;display:var(--mark-white-display)} .avatar .l{display:var(--mark-light-display)}\n.avatar::after{content:\"\";position:absolute;inset:0;border-radius:inherit;padding:1px;background:var(--brand-grad);opacity:.45;pointer-events:none;-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude}\n.vr{width:1px;height:24px;background:var(--border-strong)}\n.brand b{font-size:16px;font-weight:600;letter-spacing:-.02em} .brand small{font-size:12px;color:var(--text-muted);font-weight:450;margin-left:7px}\n.sp{flex:1}\n.search{display:flex;align-items:center;gap:9px;padding:0 13px;height:38px;border-radius:var(--r-md);background:var(--bg-surface);border:1px solid var(--border-strong);box-shadow:var(--inset-hi);min-width:280px;transition:border-color .25s var(--ease),box-shadow .25s var(--ease);color:var(--text-muted)}\n.search:focus-within{border-color:var(--iris);box-shadow:0 0 0 3px var(--iris-tint);color:var(--iris)}\n.search input{flex:1;border:none;outline:none;background:transparent;font:inherit;font-size:13px;color:var(--text-primary);min-width:0}\n.ibtn{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:var(--bg-surface);border:1px solid var(--border-strong);color:var(--text-secondary);cursor:pointer;transition:all .25s var(--spring)}\n.ibtn:hover{transform:translateY(-1px);color:var(--iris);border-color:var(--iris)}\n\n.btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:30px;padding:6px 12px;font:inherit;font-size:12px;font-weight:500;line-height:1;border-radius:var(--r-pill);border:1px solid transparent;cursor:pointer;white-space:nowrap;transition:all .25s var(--spring);color:var(--text-primary);background:var(--bg-surface);border-color:var(--border-strong);box-shadow:var(--inset-hi)}\n.btn:hover{transform:translateY(-1px);border-color:var(--iris);color:var(--iris)}\n.btn.md{height:36px;padding:8px 15px;font-size:13px}\n.btn.primary{color:#fff;background:linear-gradient(150deg,var(--iris),var(--iris-deep));border-color:transparent;box-shadow:var(--shadow-brand),inset 0 1px 0 rgba(255,255,255,.22)}\n.btn.primary:hover{color:#fff;border-color:transparent;filter:brightness(1.06)}\n.btn.ai i{color:var(--iris)}\n.btn.danger{color:var(--err);background:var(--err-bg);border-color:var(--err-bg);box-shadow:none}\n.btn.danger:hover{color:var(--err);border-color:var(--err)}\n.btn.ghost{background:transparent;border-color:transparent;box-shadow:none;color:var(--text-secondary)}\n.btn.ghost:hover{color:var(--iris);border-color:transparent}\n.btn:disabled{opacity:.45;cursor:not-allowed;transform:none!important}\n\nmain{position:relative;z-index:2;max-width:1240px;margin:0 auto;padding:22px 22px 70px}\n.demo{display:flex;align-items:center;gap:9px;background:var(--pending-bg);color:var(--pending);border-radius:var(--r-md);padding:9px 14px;font-size:12.5px;margin-bottom:22px}\n.hello h1{margin:4px 0 8px;font-size:26px;font-weight:600;letter-spacing:-.025em;line-height:1.2}\n.hello h1 em{font-style:normal;background:var(--brand-grad);-webkit-background-clip:text;background-clip:text;color:transparent}\n.hello p{margin:0 0 22px;color:var(--text-secondary);max-width:62ch}\n\n.card{position:relative;background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:var(--r-lg);box-shadow:var(--shadow-card),var(--inset-hi);overflow:hidden}\n.card.accent::before{content:\"\";position:absolute;left:0;right:0;top:0;height:2px;background:var(--brand-grad);opacity:.6}\n.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:18px}\n.kpi{display:flex;align-items:center;gap:14px;padding:16px 18px;cursor:pointer;transition:all .25s var(--spring)}\n.kpi:hover{transform:translateY(-2px);border-color:var(--iris)}\n.tile{width:40px;height:40px;border-radius:11px;display:grid;place-items:center;flex:0 0 auto}\n.t-iris{color:var(--iris);background:var(--iris-tint)} .t-cyan{color:var(--cyan);background:var(--cyan-tint)}\n.t-pending{color:var(--pending);background:var(--pending-bg)} .t-ok{color:var(--ok);background:var(--ok-bg)}\n.t-err{color:var(--err);background:var(--err-bg)} .t-mut{color:var(--text-secondary);background:var(--bg-sunken)}\n.kpi .v{font-family:var(--font-mono);font-variant-numeric:tabular-nums;font-size:26px;font-weight:600;line-height:1.1;color:var(--cyan);letter-spacing:-.02em}\n.kpi .l{font-size:12.5px;color:var(--text-secondary);margin-top:2px}\n\n.layout{display:grid;grid-template-columns:1.25fr 1fr;gap:18px;align-items:start}\n.col{display:grid;gap:18px}\n.ch{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:16px 18px 12px;flex-wrap:wrap}\n.ch h2{margin:0;font-size:16px;font-weight:600;letter-spacing:-.02em;display:flex;align-items:center;gap:9px}\n.badge{display:inline-flex;align-items:center;gap:5px;font-size:10.5px;font-weight:600;line-height:1;padding:4px 9px;border-radius:var(--r-pill);color:var(--text-secondary);background:var(--bg-sunken)}\n.badge.iris{color:var(--iris);background:var(--iris-tint)} .badge.cyan{color:var(--cyan);background:var(--cyan-tint)}\n.badge.mono{font-family:var(--font-mono);font-variant-numeric:tabular-nums}\n.tag{display:inline-flex;align-items:center;gap:6px;font-size:10.5px;font-weight:500;line-height:1;padding:3px 9px;border-radius:var(--r-pill);white-space:nowrap}\n.tag::before{content:\"\";width:5px;height:5px;border-radius:50%;background:currentColor}\n.tag.pending{color:var(--pending);background:var(--pending-bg)} .tag.ok{color:var(--ok);background:var(--ok-bg)}\n.tag.err{color:var(--err);background:var(--err-bg)} .tag.draft{color:var(--text-secondary);background:var(--bg-sunken)}\n.chips{display:flex;gap:7px;flex-wrap:wrap;padding:0 18px 12px}\n.chip{font:inherit;font-size:12px;font-weight:500;padding:6px 12px;border-radius:var(--r-sm);cursor:pointer;background:var(--pill-bg);border:1px solid var(--border-strong);color:var(--text-secondary);transition:all .25s var(--spring);display:inline-flex;gap:6px;align-items:center}\n.chip:hover{border-color:var(--iris);color:var(--iris)}\n.chip.on{background:var(--iris-tint);border-color:var(--iris);color:var(--iris)}\n.chip .n{font-family:var(--font-mono);font-variant-numeric:tabular-nums;font-size:11px}\n.list{border-top:1px solid var(--border-subtle)}\n.item{display:flex;align-items:center;gap:13px;padding:12px 18px;border-bottom:1px solid var(--border-subtle);transition:background .18s var(--ease)}\n.item:last-child{border-bottom:0}\n.item:hover{background:var(--row-hover)}\n.item .t{flex:1;min-width:0}\n.item .t b{font-weight:500;display:flex;gap:8px;align-items:center;flex-wrap:wrap}\n.item .t span.s{display:flex;gap:8px;align-items:center;flex-wrap:wrap;color:var(--text-secondary);font-size:12.5px;margin-top:2px}\n.acts{display:flex;gap:7px}\n.empty{padding:34px 18px;text-align:center;color:var(--text-secondary);font-size:14px}\n.empty .tile{margin:0 auto 12px;width:48px;height:48px;border-radius:14px}\n\n.filterbar{position:relative;padding:14px 18px 13px;border-top:1px solid var(--border-subtle)}\n.filterbar::before{content:\"\";position:absolute;left:0;right:0;top:0;height:2px;background:var(--brand-grad);opacity:.6}\n.filterbar .eyebrow{display:flex;align-items:center;gap:7px;margin-bottom:11px}\n.pills{display:flex;flex-wrap:wrap;gap:8px;align-items:center}\n.pill{display:inline-flex;align-items:center;gap:7px;padding:6px 11px 6px 9px;border-radius:var(--r-sm);font-size:12.5px;background:var(--pill-bg);border:1px solid var(--border-strong)}\n.pill .pt{width:22px;height:22px;border-radius:6px;display:grid;place-items:center}\n.pill .k{color:var(--text-muted)} .pill .vv{font-weight:500}\nselect{appearance:none;-webkit-appearance:none;font:inherit;font-size:12.5px;font-weight:500;color:var(--text-primary);background:var(--pill-bg) url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238A93A3' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\") no-repeat right 8px center/14px;border:1px solid var(--border-strong);border-radius:var(--r-sm);padding:7px 28px 7px 11px;cursor:pointer;transition:border-color .25s var(--ease)}\nselect:hover,select:focus{border-color:var(--iris);outline:none}\n.meta{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 18px;border-top:1px solid var(--border-subtle);border-bottom:1px solid var(--border-subtle);background:var(--meta-bg);font-size:12.5px;color:var(--text-secondary);flex-wrap:wrap}\n.meta b{color:var(--text-primary);font-family:var(--font-mono);font-weight:600}\n.who{max-height:230px;overflow:auto}\n.who label{display:flex;align-items:center;gap:12px;padding:10px 18px;border-bottom:1px solid var(--border-subtle);cursor:pointer;transition:background .18s var(--ease)}\n.who label:hover{background:var(--row-hover)}\n.who label:last-child{border-bottom:0}\n.who input{width:16px;height:16px;accent-color:var(--iris);flex:0 0 auto}\n.who .n{flex:1;min-width:0} .who .n b{font-weight:500;display:block} .who .n small{color:var(--text-muted);font-size:12px}\n.composer{margin:14px 18px 6px;position:relative;border-radius:var(--r-xl);background:var(--bg-surface);border:1px solid var(--border-strong);box-shadow:var(--shadow-pop),var(--inset-hi);padding:11px 12px 11px 16px;display:flex;gap:10px;align-items:flex-start;transition:border-color .45s var(--ease)}\n.composer:focus-within{border-color:transparent}\n.composer:focus-within::before{content:\"\";position:absolute;inset:-1px;border-radius:inherit;padding:1px;background:var(--brand-grad);opacity:.9;pointer-events:none;-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude}\n.composer .lead{margin-top:7px;color:var(--iris)}\n.composer textarea{flex:1;resize:vertical;min-height:84px;border:none;outline:none;background:transparent;font:inherit;font-size:14px;line-height:1.55;color:var(--text-primary);padding:6px 0}\n.tools{display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:8px 18px 4px}\n.sendrow{display:flex;gap:8px;flex-wrap:wrap;padding:8px 18px 18px}\n.think{margin:14px 18px 6px;position:relative;overflow:hidden;padding:15px 17px;border-radius:var(--r-md);background:var(--surface-2);border:1px solid var(--border-subtle);box-shadow:var(--shadow-card);display:none}\n.think.on{display:block}\n.think::before{content:\"\";position:absolute;top:0;left:0;right:0;height:2px;background:var(--brand-grad);opacity:.85}\n.shim{background:linear-gradient(90deg,var(--fg-3) 30%,var(--fg-1) 50%,var(--fg-3) 70%);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:duxShim 2.2s linear infinite;font-weight:500;font-size:13.5px}\n@keyframes duxShim{to{background-position:-200% 0}}\n.think small{display:block;color:var(--text-muted);font-size:12px;margin-top:5px}\n.mods{display:grid;grid-template-columns:repeat(5,1fr);border-top:1px solid var(--border-subtle)}\n.mod{display:flex;flex-direction:column;gap:6px;padding:16px 18px;border-right:1px solid var(--border-subtle);border-bottom:1px solid var(--border-subtle);cursor:pointer;transition:background .18s var(--ease);position:relative;min-height:150px}\n.mod:hover{background:var(--row-hover)}\n.mod .top{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}\n.mod .go{width:24px;height:24px;border-radius:7px;display:grid;place-items:center;color:var(--text-muted);background:var(--bg-sunken);transition:all .25s var(--spring)}\n.mod:hover .go{color:var(--iris);background:var(--iris-tint);transform:translateX(2px)}\n.mod b{font-weight:600;letter-spacing:-.01em;font-size:14px}\n.mod p{margin:0;color:var(--text-secondary);font-size:12.5px;line-height:1.5}\n.mod .cat{font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted);font-weight:600;margin-top:auto;padding-top:6px}\n.mods-empty{grid-column:1/-1;padding:30px 18px;text-align:center;color:var(--text-secondary)}\n.imgsec{padding:12px 18px 0}\n.imgsec .eyebrow{display:flex;align-items:center;gap:7px;margin-bottom:10px}\n.thumbs{display:flex;gap:9px;flex-wrap:wrap}\n.layout{align-items:stretch!important}\n.col{display:flex!important;flex-direction:column;gap:18px}\n.col>.card:last-child{flex:1;display:flex;flex-direction:column}\n.col>.card:last-child .composer{flex:1}\n.col>.card:last-child .composer textarea{height:100%;min-height:84px;resize:none}\n.thumb{width:96px;height:64px;border-radius:var(--r-md);border:1px solid var(--border-strong);overflow:hidden;cursor:pointer;position:relative;background:var(--pill-bg);display:grid;place-items:center;color:var(--text-secondary);font-size:11px;font-weight:500;text-align:center;transition:all .25s var(--spring);padding:0;font-family:inherit}\n.thumb img{width:100%;height:100%;object-fit:cover;display:block}\n.thumb:hover{transform:translateY(-2px);border-color:var(--iris)}\n.thumb.on{border-color:var(--iris);box-shadow:0 0 0 3px var(--iris-tint)}\n.thumb.add{flex-direction:column;gap:4px;border-style:dashed}\n.thumb.add i{color:var(--iris)}\n.imgprev{display:flex;gap:14px;align-items:flex-start;margin-top:12px;padding:12px;border-radius:var(--r-md);background:var(--pill-bg);border:1px solid var(--border-subtle);flex-wrap:wrap}\n.imgprev[hidden]{display:none}\n.imgprev img{width:200px;max-width:100%;aspect-ratio:3/2;object-fit:cover;border-radius:var(--r-sm);border:1px solid var(--border-strong);box-shadow:var(--shadow-card)}\n.imgmeta{display:flex;flex-direction:column;gap:6px;align-items:flex-start;flex:1;min-width:150px}\n.imgmeta b{font-weight:500}.imgmeta span{color:var(--text-muted);font-size:12px}\n.tgls{display:flex;gap:18px;flex-wrap:wrap;margin-top:12px;font-size:13px;color:var(--text-secondary)}\n.tgls label{display:flex;align-items:center;gap:8px;cursor:pointer}.tgls input{accent-color:var(--iris);width:15px;height:15px}\n.hint{margin-top:10px;font-size:12px;color:var(--text-muted);line-height:1.5}\n.hol{display:flex;align-items:center;gap:14px;padding:12px 18px;border-bottom:1px solid var(--border-subtle);transition:background .18s var(--ease)}\n.hol{cursor:pointer}.hol:hover{background:var(--row-hover)}.hol.sel{background:var(--iris-tint);box-shadow:inset 0 0 0 1px var(--iris)}\n.hol:last-child{border-bottom:0}\n.date{width:48px;text-align:center;border-radius:12px;background:var(--iris-tint);color:var(--iris);padding:6px 0;line-height:1.1}\n.date b{display:block;font-family:var(--font-mono);font-size:17px;font-weight:600}\n.date small{font-size:10px;text-transform:uppercase;letter-spacing:.08em;font-weight:600}\n.hol .t{flex:1} .hol .t b{font-weight:500}\n.toast{position:fixed;left:50%;bottom:26px;transform:translateX(-50%) translateY(30px);display:flex;align-items:center;gap:10px;background:var(--surface-1);color:var(--text-primary);border:1px solid var(--border-strong);padding:11px 16px;border-radius:var(--r-md);box-shadow:var(--shadow-pop),var(--inset-hi);opacity:0;pointer-events:none;transition:all .35s var(--spring);width:max-content;max-width:calc(100vw - 24px);z-index:50;font-size:13px}\n.toast.show{opacity:1;transform:translateX(-50%) translateY(0)}\n.toast .ok{color:var(--ok)}\n@media(max-width:1200px){.mods{grid-template-columns:repeat(3,1fr)}}\n@media(max-width:1000px){.layout{grid-template-columns:1fr}.kpis{grid-template-columns:repeat(2,1fr)}.mods{grid-template-columns:repeat(2,1fr)}}\n@media(max-width:560px){.mods{grid-template-columns:1fr}.kpis{grid-template-columns:1fr}.search{min-width:0;flex:1 1 100%;order:10}.item{flex-wrap:wrap}.acts{width:100%;justify-content:flex-end}}\n@media(prefers-reduced-motion:reduce){.shim{animation:none}*{transition:none!important}}\n\n[hidden]{display:none!important}\n.demo{margin-bottom:20px}\n.layout{grid-template-columns:1.7fr 1fr}\n.sect{display:flex;align-items:center;gap:12px;margin:26px 0 12px}\n.sect h2{margin:0;font-size:18px;font-weight:600;letter-spacing:-.02em}\n.sect .rule{flex:1;height:1px;background:var(--border-subtle)}\n.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;align-items:start}\n.grid2{display:grid;grid-template-columns:1fr 1fr;gap:18px;align-items:start;margin-top:18px}\n.mdl{position:fixed;inset:0;z-index:60;background:rgba(7,19,13,.5);display:grid;place-items:center;padding:16px}\n.mdl .box{width:min(520px,100%);background:var(--surface-1);border:1px solid var(--border-strong);border-radius:var(--r-lg);box-shadow:var(--shadow-pop);position:relative;overflow:hidden}\n.mdl .box::before{content:\"\";position:absolute;left:0;right:0;top:0;height:2px;background:var(--brand-grad);opacity:.7}\n.mdl h3{margin:0;padding:18px 20px 4px;font-size:16px;font-weight:600;letter-spacing:-.02em}\n.mdl .sub{padding:0 20px 10px;color:var(--text-secondary);font-size:12.5px}\n.mdl textarea{display:block;width:calc(100% - 40px);margin:0 20px 6px;min-height:92px;resize:vertical;border:1px solid var(--border-strong);border-radius:var(--r-md);background:var(--bg-surface);color:var(--text-primary);font:inherit;font-size:14px;padding:10px 12px;outline:none}\n.mdl textarea:focus{border-color:var(--iris);box-shadow:0 0 0 3px var(--iris-tint)}\n.mdl .mf{display:flex;justify-content:flex-end;gap:8px;padding:12px 20px 16px}\n.toolbar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;padding:0 18px 12px}\n.toolbar .search{min-width:0;flex:1 1 220px;height:36px}\n.lv{align-items:flex-start!important;padding:15px 18px!important}\n.lv .nm{font-weight:500;display:flex;gap:8px;align-items:center;flex-wrap:wrap}\n.lv .sub2{color:var(--text-secondary);font-size:12.5px;margin-top:1px}\n.lv .facts{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;align-items:center;font-size:12.5px;color:var(--text-secondary)}\n.lv .facts b{color:var(--text-primary);font-weight:500;display:inline}\n.lv .facts>span{white-space:nowrap}\n.item .t .dh b,.item .t .facts b{display:inline!important}\n.lv>.t{flex:1;min-width:0}\n.lv .acts{flex:0 0 auto}\n.lv .facts .sep{width:3px;height:3px;border-radius:50%;background:var(--text-faint)}\n.lv .rsn{margin-top:7px;color:var(--text-secondary);font-size:13px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;cursor:pointer}\n.lv .rsn.open{-webkit-line-clamp:unset}\n.dh{display:flex;align-items:flex-start;gap:10px;margin-top:10px;padding:9px 12px;border-radius:var(--r-sm);background:var(--ok-bg);color:var(--ok);font-size:12.5px;line-height:1.45}\n.dh.none{background:var(--bg-sunken);color:var(--text-secondary)}\n.dh i{margin-top:1px;flex:0 0 auto}\n.dh b{font-weight:600}\n.dh small{display:block;color:var(--text-secondary);font-size:12px;margin-top:1px}\n.lv .acts{flex-direction:column;align-items:stretch;min-width:104px}\n.badge.urgent{color:var(--err);background:var(--err-bg)}\n.badge.warn{color:var(--pending);background:var(--pending-bg)}\n#mdList{max-height:760px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}\n.sumrow{display:flex;align-items:center;gap:12px;padding:11px 18px;border-bottom:1px solid var(--border-subtle);cursor:pointer;transition:background .18s var(--ease)}\n.sumrow:hover{background:var(--row-hover)} .sumrow.on{background:var(--iris-tint);box-shadow:inset 0 0 0 1px var(--iris)}\n.sumrow:last-child{border-bottom:0}\n.sumrow .who2{flex:1;min-width:0} .sumrow .who2 b{font-weight:500;display:block} .sumrow .who2 small{color:var(--text-muted);font-size:12px}\n.bar{height:5px;border-radius:99px;background:var(--bg-sunken);overflow:hidden;margin-top:6px}\n.bar i{display:block;height:100%;border-radius:99px;background:var(--brand-grad)}\n.bar.err i{background:var(--err)} .bar.warn i{background:var(--pending)} .bar.ok i{background:var(--ok)}\n.mini{max-height:360px;overflow-y:auto;scrollbar-width:thin}\n.mini .item{padding:11px 18px}\n.cal{padding:2px 18px 16px}\n.cal .nav{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 0 10px}\n.cal .nav b{font-weight:600;font-size:14px}\n.cal .nav .ibtn{width:30px;height:30px;border-radius:9px}\n.cal .grid{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}\n.cal .dow{font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-muted);font-weight:600;text-align:center;padding:4px 0}\n.cal .day{position:relative;aspect-ratio:1/.92;border-radius:var(--r-sm);display:flex;flex-direction:column;align-items:center;justify-content:center;font:inherit;font-size:13px;cursor:pointer;border:1px solid transparent;background:transparent;color:var(--text-primary);padding:0;transition:background .18s var(--ease)}\n.cal .day.out{color:var(--text-faint)}\n.cal .day:hover{background:var(--row-hover)}\n.cal .day.hol{background:var(--cyan-tint);color:var(--cyan);font-weight:600}\n.cal .day.today{border-color:var(--iris)}\n.cal .day.sel{box-shadow:0 0 0 2px var(--iris)}\n.cal .dots{display:flex;gap:3px;margin-top:2px;height:5px}\n.cal .dots i{width:5px;height:5px;border-radius:50%}\n.d-hol{background:var(--cyan)} .d-lv{background:var(--iris)}\n.cal .legend{display:flex;gap:16px;flex-wrap:wrap;margin-top:12px;font-size:12px;color:var(--text-secondary)}\n.cal .legend span{display:inline-flex;align-items:center;gap:6px}\n.cal .legend i{width:8px;height:8px;border-radius:50%;display:inline-block}\n.calsel{margin:0 18px 14px;padding:11px 13px;border-radius:var(--r-md);background:var(--pill-bg);border:1px solid var(--border-subtle);font-size:13px;color:var(--text-secondary);line-height:1.5}\n.calsel b{color:var(--text-primary);font-weight:600}\n.calsel ul{margin:6px 0 0;padding-left:18px}\n.upl .item{padding:10px 18px}\n.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:2px 18px 14px}\n.stat{padding:10px 8px;border-radius:var(--r-md);background:var(--pill-bg);border:1px solid var(--border-subtle);text-align:center}\n.stat b{display:block;font-family:var(--font-mono);font-size:20px;font-weight:600;line-height:1.1}\n.stat small{display:block;font-size:11px;color:var(--text-secondary);margin-top:3px}\n.stat.ok b{color:var(--ok)} .stat.err b{color:var(--err)} .stat.warn b{color:var(--pending)} .stat.iris b{color:var(--iris)}\n.chart{padding:0 18px 4px}\n.chart svg{width:100%;height:auto;display:block}\n.chart .cP{fill:var(--ok)} .chart .cA{fill:var(--err)} .chart .cH{fill:var(--pending)} .chart .cL{fill:var(--iris)}\n.chart text{font-family:var(--font-mono);font-size:9px;fill:var(--text-muted)}\n.chart .lg{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--text-secondary);padding:6px 0 10px}\n.chart .lg span{display:inline-flex;align-items:center;gap:6px} .chart .lg i{width:9px;height:9px;border-radius:3px;display:inline-block}\n.note{padding:0 18px 14px;font-size:12px;color:var(--text-muted);line-height:1.5}\n.rowbar{display:flex;align-items:center;gap:12px;padding:9px 18px;border-top:1px solid var(--border-subtle);font-size:13px}\n.rowbar .l{flex:1;min-width:0} .rowbar .l b{font-weight:500;display:block} .rowbar .l small{color:var(--text-muted);font-size:12px}\n.rowbar .v{font-family:var(--font-mono);font-weight:600;font-size:13px}\n.tbl{width:100%;border-collapse:collapse;font-size:12.5px}\n.tbl th{font-size:10.5px;letter-spacing:.07em;text-transform:uppercase;color:var(--text-muted);font-weight:600;text-align:left;padding:8px 10px;background:var(--th-bg);border-top:1px solid var(--border-subtle);border-bottom:1px solid var(--border-subtle)}\n.tbl th:first-child,.tbl td:first-child{padding-left:18px} .tbl th:last-child,.tbl td:last-child{padding-right:18px}\n.tbl td{padding:10px;border-bottom:1px solid var(--border-subtle);vertical-align:middle}\n.tbl tr:last-child td{border-bottom:0}\n.tbl td.n{font-family:var(--font-mono);font-weight:600}\n.tbl .hrs{display:flex;align-items:center;gap:8px;min-width:96px}\n.tbl .hrs .bar{flex:1;margin:0}\n.rj .item{padding:12px 18px}\n.rj .why{display:block;margin-top:3px;color:var(--text-secondary);font-size:12.5px}\n@media(max-width:1100px){.grid3{grid-template-columns:1fr}.grid2{grid-template-columns:1fr}}\n\n\n/* ===== Department Head dashboard additions ===== */\n.layout{grid-template-columns:1.7fr 1fr}\n.nx{display:flex;align-items:flex-start;gap:10px;margin-top:10px;padding:9px 12px;border-radius:var(--r-sm);background:var(--iris-tint);color:var(--iris);font-size:12.5px;line-height:1.45}\n.nx i{margin-top:1px;flex:0 0 auto}\n.nx b{font-weight:600}\n.nx.warn{background:var(--pending-bg);color:var(--pending)}\n.nx.err{background:var(--err-bg);color:var(--err)}\n.nx small{display:block;color:var(--text-secondary);font-size:12px;margin-top:1px}\n.kv{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}\n.kv .k{display:inline-flex;gap:5px;align-items:center;font-size:12px;color:var(--text-secondary);background:var(--pill-bg);border:1px solid var(--border-subtle);border-radius:var(--r-sm);padding:3px 9px}\n.kv .k b{color:var(--text-primary);font-weight:600;font-family:var(--font-mono);font-size:12px}\n#apr{display:flex;flex-direction:column;min-height:0;flex:0 0 auto}\n#apr .ch,#apr .toolbar,#apr .chips{flex:0 0 auto}\n#apList{flex:1 1 auto;min-height:0;max-height:760px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}\n.stats5{grid-template-columns:repeat(5,1fr)}\n.tblwrap{overflow-x:auto}\n.tbl .who3{display:flex;align-items:center;gap:10px;min-width:170px}\n.tbl .who3 b{font-weight:500;display:block}\n.tbl .who3 small{display:block;color:var(--text-muted);font-size:12px}\n.tbl td.t2{font-family:var(--font-mono);font-size:12.5px;color:var(--text-secondary);white-space:nowrap}\n.mini2{width:30px;height:30px;border-radius:9px;display:grid;place-items:center;flex:0 0 auto;font-size:12px;font-weight:600;background:var(--iris-tint);color:var(--iris)}\n.chart .cN{fill:var(--fg-4);opacity:.55}\n.mdl select,.mdl input[type=date]{display:block;width:calc(100% - 40px);margin:0 20px 10px;height:38px;padding:0 12px;background-color:var(--bg-surface);color:var(--text-primary);border:1px solid var(--border-strong);border-radius:var(--r-md);font:inherit;font-size:14px}\n.mdl select{padding-right:30px}\n.mdl label.fl{display:block;margin:6px 20px 5px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted);font-weight:600}\n.mdl .rule{margin:0 20px 10px;padding:9px 12px;border-radius:var(--r-sm);background:var(--pill-bg);border:1px solid var(--border-subtle);color:var(--text-secondary);font-size:12px;line-height:1.5}\n.mdl .box.wide{width:min(760px,100%);max-height:calc(100vh - 32px);display:flex;flex-direction:column}\n.pl-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding-right:14px}\n.pl-head .btn{margin-top:14px}\n.pl-nav{display:flex;align-items:center;gap:6px;padding:10px 20px 0}\n.pl-nav b{min-width:130px;text-align:center;font-size:13.5px;font-weight:600}\n.pl-nav .btn[disabled]{opacity:.4;cursor:not-allowed}\n.pl-stats{margin:12px 20px 12px;grid-template-columns:repeat(5,1fr)}\n.pl-scroll{overflow:auto;max-height:min(52vh,460px);border-top:1px solid var(--border-subtle)}\n.pl-tbl th{position:sticky;top:0;z-index:1}\n.pl-tbl .pl-d b{font-weight:500;display:block}\n.pl-tbl .pl-d small,.pl-all{display:block;color:var(--text-muted);font-size:11.5px;margin-top:2px}\n.pl-miss{color:var(--pending);font-family:var(--font-sans);font-size:11.5px}\n.tbl tr.clk{cursor:pointer}\n.tbl tr.clk:hover td{background:var(--pill-bg)}\n.tbl tr.clk:focus-visible{outline:2px solid var(--iris);outline-offset:-2px}\nbutton.stat{font:inherit;color:inherit;cursor:pointer;width:100%}\nbutton.stat:hover{border-color:var(--iris);background:var(--iris-tint)}\nbutton.stat:focus-visible{outline:2px solid var(--iris);outline-offset:1px}\n.dchip{display:inline-block;margin:2px 4px 2px 0;padding:2px 9px;border-radius:999px;background:var(--pill-bg);border:1px solid var(--border-subtle);font-size:11.5px;white-space:nowrap}\n.rowbar.clk{cursor:pointer}\n.rowbar.clk:hover{background:var(--pill-bg)}\n.rowbar.clk:focus-visible{outline:2px solid var(--iris);outline-offset:-2px}\n.ghostnote{padding:0 18px 14px;font-size:12px;color:var(--text-muted);line-height:1.5}\n.btn.sm{height:26px;padding:4px 10px;font-size:11.5px}\n.grid3{align-items:stretch}\n.eq{display:flex;flex-direction:column;height:560px;overflow:hidden}\n.eq .sb{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}\n.eq .ch{flex:0 0 auto}\n.pc{font-family:var(--font-mono);font-weight:600;font-size:13px}\n\n[hidden]{display:none!important}\n.layout{align-items:stretch}\n.preview .acts .btn,.preview [data-mark]{opacity:.45}\n#asSel{height:36px;max-width:260px;padding:0 28px 0 10px;background-color:var(--bg-surface);color:var(--text-primary);border:1px solid var(--border-strong);border-radius:var(--r-md);font:inherit;font-size:13px}\n#teamSect{scroll-margin-top:12px}\n";
	const HTML = "<header class=\"hdr\"><div class=\"in\">\n  <span class=\"avatar\" style=\"background:linear-gradient(150deg,#06301F,#0E6B43 55%,#1DB46A);display:grid;place-items:center\"><svg viewBox=\"0 0 512 512\" width=\"22\" height=\"22\" aria-label=\"UWM HRMS\"><path d=\"M392 120c-178 0-276 92-268 236v36h36c150 4 236-92 232-272z\" fill=\"#FFFFFF\"/><path d=\"M120 404l60-60\" stroke=\"#FFFFFF\" stroke-width=\"26\" stroke-linecap=\"round\"/><path d=\"M196 282l46 46 92-104\" fill=\"none\" stroke=\"#0F8A52\" stroke-width=\"34\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg></span>\n  <span class=\"vr\"></span>\n  <div class=\"brand\"><b>Department Head Dashboard</b><small>UWM HRMS</small></div>\n  <div class=\"sp\"></div>\n  <select id=\"asSel\" aria-label=\"Department Head\" hidden></select>\n  <button class=\"ibtn\" id=\"theme\" title=\"Toggle theme\"><i class=\"ic\" data-ic=\"moon\" data-s=\"16\"></i></button>\n  <button class=\"btn md\" id=\"refresh\"><i class=\"ic\" data-ic=\"refresh\" data-s=\"15\"></i> Refresh</button>\n</div></header>\n\n<main>\n<div class=\"demo\" id=\"pvBar\" hidden><i class=\"ic\" data-ic=\"alert\" data-s=\"16\"></i><span id=\"pvTxt\"></span></div>\n\n  <div class=\"hello\">\n    <div class=\"eyebrow mono\" id=\"today\"></div>\n    <h1>Welcome, <span id=\"me\">Department Head</span>. <em>Your team and your approvals today</em></h1>\n    <p id=\"sub\"></p>\n  </div>\n\n  <div class=\"kpis\">\n    <div class=\"card kpi\" data-go=\"apr\"><span class=\"tile t-pending\"><i class=\"ic\" data-ic=\"check\" data-s=\"20\"></i></span><div><div class=\"v\" id=\"kP\">0</div><div class=\"l\">Waiting for your decision</div></div></div>\n    <div class=\"card kpi\" data-go=\"apr\" id=\"kOldCard\"><span class=\"tile t-err\"><i class=\"ic\" data-ic=\"clock\" data-s=\"20\"></i></span><div><div class=\"v\" id=\"kO\">0</div><div class=\"l\">Waiting 3 days or more</div></div></div>\n    <div class=\"card kpi\" data-go=\"team\"><span class=\"tile t-ok\"><i class=\"ic\" data-ic=\"user\" data-s=\"20\"></i></span><div><div class=\"v\" id=\"kA\">0</div><div class=\"l\" id=\"kAl\">Present today</div></div></div>\n    <div class=\"card kpi\" data-go=\"team\" id=\"kNyCard\"><span class=\"tile t-iris\"><i class=\"ic\" data-ic=\"users\" data-s=\"20\"></i></span><div><div class=\"v\" id=\"kN\">0</div><div class=\"l\">Not punched in yet</div></div></div>\n  </div>\n\n  <div class=\"layout\">\n    <div class=\"col\">\n      <section class=\"card accent\" id=\"apr\">\n        <div class=\"ch\"><h2>Waiting for your decision <span class=\"badge iris mono\" id=\"cP\">0</span></h2><span class=\"eyebrow\" id=\"note\"></span></div>\n        <div class=\"toolbar\">\n          <label class=\"search\"><i class=\"ic\" data-ic=\"search\" data-s=\"16\"></i><input id=\"fq\" placeholder=\"Search employee or reason\"></label>\n          <select id=\"fSort\" aria-label=\"Sort\">\n            <option value=\"due\">Starting soonest</option>\n            <option value=\"old\">Waiting the longest</option>\n            <option value=\"name\">Employee name</option>\n          </select>\n        </div>\n        <div class=\"chips\" id=\"tabs\"></div>\n        <div class=\"list\" id=\"apList\"></div>\n      </section>\n    </div>\n\n    <div class=\"col\">\n      <section class=\"card accent\" id=\"calc\">\n        <div class=\"ch\"><h2>Team calendar <span class=\"badge cyan mono\" id=\"cHol\">0</span></h2><span class=\"eyebrow\">Holidays and leave</span></div>\n        <div class=\"cal\">\n          <div class=\"nav\"><button class=\"ibtn\" id=\"calPrev\" title=\"Previous month\"><i class=\"ic\" data-ic=\"chevron\" data-s=\"16\" style=\"transform:rotate(180deg)\"></i></button><b id=\"calTitle\"></b><button class=\"ibtn\" id=\"calNext\" title=\"Next month\"><i class=\"ic\" data-ic=\"chevron\" data-s=\"16\"></i></button></div>\n          <div class=\"grid\" id=\"calGrid\"></div>\n          <div class=\"legend\"><span><i class=\"d-hol\"></i>Holiday</span><span><i class=\"d-lv\"></i>Team leave</span><span><i style=\"border:1.5px solid var(--iris)\"></i>Today</span></div>\n        </div>\n        <div class=\"calsel\" id=\"calSel\"></div>\n      </section>\n\n      <section class=\"card accent\" id=\"lvc\">\n        <div class=\"ch\"><h2>Team leave coming up <span class=\"badge mono\" id=\"cL\">0</span></h2><span class=\"eyebrow\">Next 14 days</span></div>\n        <div class=\"list mini\" id=\"lvList\"></div>\n        <div class=\"ghostnote\">You can cancel a leave of your team if the work needs it. The employee is told the reason.</div>\n      </section>\n\n      <section class=\"card accent\" id=\"blk\">\n        <div class=\"ch\"><h2>Blocked punches <span class=\"badge err mono\" id=\"cB\">0</span></h2><span class=\"eyebrow\">Last 7 days · your staff</span></div>\n        <div class=\"list mini\" id=\"blkList\"></div>\n      </section>\n\n      <section class=\"card accent\" id=\"bd\">\n        <div class=\"ch\"><h2>Birthdays in your team <span class=\"badge mono\" id=\"cBd\">0</span></h2><span class=\"eyebrow\">Next 7 days</span></div>\n        <div class=\"list mini\" id=\"bdList\"></div>\n      </section>\n    </div>\n  </div>\n\n  <div class=\"sect\" id=\"teamSect\"><h2>My team today</h2><span class=\"rule\"></span><span class=\"eyebrow\" id=\"teamDate\"></span></div>\n\n  <section class=\"card accent\" id=\"team\">\n    <div class=\"stats stats5\" id=\"teamStats\" style=\"padding-top:14px\"></div>\n    <div class=\"toolbar\">\n      <label class=\"search\"><i class=\"ic\" data-ic=\"search\" data-s=\"16\"></i><input id=\"tq\" placeholder=\"Search by name or job\"></label>\n    </div>\n    <div class=\"chips\" id=\"tTabs\"></div>\n    <div class=\"tblwrap\"><table class=\"tbl\" id=\"tTbl\"></table></div>\n    <div class=\"ghostnote\" style=\"padding-top:12px\">Today counts people who have punched in or have attendance marked, plus approved leave. Click a person to see when they punched in and out each day. Absent appears only after the day's attendance is processed. Sunday is a normal working day. You can mark Present, Half Day or Absent for this month and last month with a reason. Your own record, a day with approved leave and a day already in a salary slip cannot be changed.</div>\n  </section>\n\n  <div class=\"sect\"><h2>Insights</h2><span class=\"rule\"></span><span class=\"eyebrow\">This month</span></div>\n\n  <div class=\"grid3\">\n    <section class=\"card accent eq\" id=\"att\">\n      <div class=\"ch\"><h2>Team attendance</h2><span class=\"eyebrow\">Last 14 days</span></div>\n      <div class=\"sb\"><div class=\"stats\" id=\"attStats\"></div>\n      <div class=\"chart\"><div id=\"attChart\"></div><div class=\"lg\"><span><i style=\"background:var(--ok)\"></i>Present</span><span><i style=\"background:var(--pending)\"></i>Half day</span><span><i style=\"background:var(--iris)\"></i>On leave</span><span><i style=\"background:var(--err)\"></i>Absent</span><span><i style=\"background:var(--fg-4)\"></i>Not punched yet</span></div></div>\n      <div class=\"note\">Counts cover the last 14 days, Sundays included. Click Half days, Leave days or Absent days to see who it was and on which day.</div></div>\n    </section>\n\n    <section class=\"card accent eq\" id=\"late\">\n      <div class=\"ch\"><h2>Late coming and early going</h2><span class=\"eyebrow\">December 2026</span></div>\n      <div class=\"sb\" id=\"lateList\"></div>\n      <div class=\"note\" id=\"lateNote\" style=\"padding-top:12px;flex:0 0 auto\"></div>\n    </section>\n\n    <section class=\"card accent eq\" id=\"lvm\">\n      <div class=\"ch\"><h2>Leave this month</h2><span class=\"eyebrow\" id=\"lvMonth\"></span></div>\n      <div class=\"sb\"><div class=\"stats\" id=\"lvStats\"></div>\n      <div class=\"eyebrow\" style=\"padding:4px 18px 8px\">Approved days by leave type</div>\n      <div id=\"lvTypes\"></div>\n      <div class=\"eyebrow\" style=\"padding:14px 18px 8px;border-top:1px solid var(--border-subtle)\">Most leave in the last 90 days</div>\n      <div id=\"lvTop\"></div></div>\n    </section>\n  </div>\n\n  <div class=\"grid2\">\n    <section class=\"card accent\" id=\"dec\">\n      <div class=\"ch\"><h2>My decisions <span class=\"badge mono\" id=\"cD\">0</span></h2><span class=\"eyebrow\">December 2026</span></div>\n      <div class=\"stats\" id=\"decStats\"></div>\n      <div class=\"list mini\" id=\"decList\"></div>\n    </section>\n\n    <section class=\"card accent\" id=\"setup\">\n      <div class=\"ch\"><h2>Team setup</h2><span class=\"eyebrow\">Face and location</span></div>\n      <div class=\"stats\" id=\"setStats\" style=\"grid-template-columns:repeat(2,1fr)\"></div>\n      <div class=\"list mini\" id=\"setList\"></div>\n      <div class=\"ghostnote\">A person without a registered face or an assigned location cannot punch in. Both are set from the app.</div>\n    </section>\n  </div>\n</main>\n\n<div class=\"toast\" id=\"toast\"><i class=\"ic ok\" data-ic=\"check\" data-s=\"18\"></i><span id=\"toastTxt\"></span></div>\n\n<div class=\"mdl\" id=\"mdl\" hidden><div class=\"box\" role=\"dialog\" aria-label=\"Decision\">\n  <h3 id=\"mdlT\">Reject leave</h3>\n  <div class=\"sub\" id=\"mdlS\"></div>\n  <div id=\"mdlExtra\"></div>\n  <textarea id=\"mdlTx\" placeholder=\"Reason\"></textarea>\n  <div class=\"mf\"><button class=\"btn md\" id=\"mdlNo\">Cancel</button><button class=\"btn md danger\" id=\"mdlYes\">Reject</button></div>\n</div></div>\n\n<div class=\"mdl\" id=\"pl\" hidden><div class=\"box wide\" role=\"dialog\" aria-label=\"Punch log\">\n  <div class=\"pl-head\"><div><h3 id=\"plT\">Employee</h3><div class=\"sub\" id=\"plS\"></div></div><button class=\"btn md\" id=\"plClose\" aria-label=\"Close\">Close</button></div>\n  <div class=\"pl-nav\"><button class=\"btn sm\" id=\"plPrev\" aria-label=\"Previous month\">&lsaquo; Previous</button><b id=\"plM\"></b><button class=\"btn sm\" id=\"plNext\" aria-label=\"Next month\">Next &rsaquo;</button></div>\n  <div id=\"plBody\"></div>\n</div></div>\n\n<div class=\"mdl\" id=\"dl\" hidden><div class=\"box wide\" role=\"dialog\" aria-label=\"Who and which day\">\n  <div class=\"pl-head\"><div><h3 id=\"dlT\">Half days</h3><div class=\"sub\" id=\"dlS\"></div></div><button class=\"btn md\" id=\"dlClose\" aria-label=\"Close\">Close</button></div>\n  <div id=\"dlBody\"></div>\n</div></div>\n\n";
	const OV = "uwm_hrms_mobile.dh_dashboard.";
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
	host.className = "jew-dh-dashboard-host";
	host.style.cssText = "display:block";
	jQuery(host).appendTo(page.main);
	const root = host.attachShadow({ mode: "open" });
	const st = document.createElement("style"); st.textContent = CSS; root.appendChild(st);
	const app = document.createElement("div"); app.className = "app"; app.innerHTML = HTML; root.appendChild(app);
	const $ = function (i) { return root.getElementById(i); };

	var ICP={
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
ICP.users='<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14.2A5.5 5.5 0 0 1 21.5 20"/>';
ICP.history='<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 4v4h4"/><path d="M12 7v5l3 2"/>';
ICP.sunrise='<path d="M12 4v3M5 9l2 2M19 9l-2 2M3 17h18"/><path d="M7 17a5 5 0 0 1 10 0"/>';
ICP.phone='<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>';
ICP.mapoff='<path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11z"/><path d="m4 4 16 16"/>';
	function ic(n, s) { return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + (ICP[n] || ICP.sparkle) + '</svg>'; }
	function paint(el) { (el || app).querySelectorAll("i.ic[data-ic]").forEach(function (e) { e.innerHTML = ic(e.getAttribute("data-ic"), +e.getAttribute("data-s") || 16); }); }

	// ---- helpers
	function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
	function toast(m) { $("toastTxt").textContent = m; const t = $("toast"); t.classList.add("show"); clearTimeout(toast.h); toast.h = setTimeout(function () { t.classList.remove("show"); }, 4200); }
	function call(method, args, silent) {
		return new Promise(function (resolve) {
			frappe.call({ method: method, args: args || {}, freeze: false, silent: !!silent,
				callback: function (r) { resolve(r.message === undefined ? {} : r.message); },
				error: function () { resolve(null); } });
		});
	}
	var TODAY_K = "", TODAY = new Date(); TODAY.setHours(0, 0, 0, 0);
	function setToday(k) { if (k) { TODAY_K = k; TODAY = new Date(k + "T00:00:00"); } else { TODAY_K = iso(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate()); } }
	function iso(y, m, d) { return y + "-" + ("0" + (m + 1)).slice(-2) + "-" + ("0" + d).slice(-2); }
	function d0(s) { return new Date(String(s).substring(0, 10) + "T00:00:00"); }
	function dts(s) { return new Date(String(s).substring(0, 19).replace(" ", "T")); }
	function dmy(s) { return d0(s).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); }
	function dmShort(s) { return d0(s).toLocaleDateString("en-GB", { day: "numeric", month: "short" }); }
	function tm(s) { var d = dts(s); return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + ", " + d.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true }).toUpperCase(); }
	function ago(s) { var n = Math.round((TODAY - d0(s)) / 864e5); return n <= 0 ? "today" : n === 1 ? "yesterday" : n + " days ago"; }
	function plural(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }
	function num(n) { n = Number(n); return Math.round(n * 10) / 10; }
	function addDays(s, n) { var d = d0(s); d.setDate(d.getDate() + n); return iso(d.getFullYear(), d.getMonth(), d.getDate()); }
	function daysTo(s) { return Math.round((d0(s) - TODAY) / 864e5); }
	function initials(n) { var p = String(n || "?").replace(/\(.*?\)/g, "").trim().split(/\s+/); return ((p[0] || "?")[0] + (p[1] ? p[1][0] : "")).toUpperCase(); }
	function span(r) { if (r.half) return dmShort(r.from) + " (half day)"; var n = num(r.days); return r.from === r.to ? dmShort(r.from) + " (" + plural(n, "day") + ")" : dmShort(r.from) + " to " + dmShort(r.to) + " (" + plural(n, "day") + ")"; }
	function waitDays(r) { return r.applied ? Math.max(0, Math.floor((new Date() - dts(r.applied)) / 864e5)) : 0; }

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
	var D = { me: {}, preview: 0, can_preview: 0, caps: { threshold: 5, req_cap: 2 }, no_team: 0 };
	var P = [], TEAM = [], LV = [], ALERTS = [], BDAYS = [], HOLS = [], ATT = [], ATTD = [], LM = null, DECS = null;
	var tab = "All", sorting = "due", tTab = "All", teamLimit = 40, loaded = false, busy = false;
	var AS = "";
	try { AS = new URLSearchParams(window.location.search).get("as") || ""; } catch (e) { AS = ""; }
	var KIND_LABEL = { leave: "Leave", le: "Late / Early", od: "On Duty", reg: "Regularization" };
	var KIND_IC = { leave: "calendar", le: "clock", od: "car", reg: "edit" };
	var TABS = ["All", "leave", "le", "od", "reg"];
	var STL = { none: ["draft", "Not on attendance"], present: ["ok", "Present"], half: ["pending", "Half day"], leave: ["draft", "On leave"], absent: ["err", "Absent"], notyet: ["pending", "Not punched in yet"] };
	var DKIND = { leave: "Leave", late_early: "Late / Early", on_duty: "On Duty", regularization: "Regularization", attendance: "Attendance" };
	var REG_PREF = { "Missing Mark In": "Checked In", "Missing Mark Out": "Approved as Check-Out", "Missing Mark In & Out": "Approved as Present", "Missing Mark In (Half Day)": "Marked Half Day",
		"Missing Mark Out (Half Day)": "Marked Half Day", "Late Coming Check-in": "Marked Late Coming", "Late Coming": "Marked Late Coming", "Late Arrival": "Marked Late Coming",
		"Early Going Check-out": "Marked Early Going", "Early Going": "Marked Early Going" };
	var REG_LABEL = { "Checked In": "Accept the Check-In", "Approved as Check-Out": "Accept as Check-Out", "Approved as Present": "Mark Present", "Marked Half Day": "Mark Half Day",
		"Marked Late Coming": "Accept as Late Coming (Present)", "Marked Early Going": "Accept as Early Going (Present)" };

	// ============================== approvals ==============================
	function limitOf(r) { return r.limit || (D.caps && D.caps.threshold) || 5; }
	function nextBox(r) {
		if (r.kind === "leave") {
			var w = waitDays(r);
			return '<div class="nx ' + (w >= 3 ? "warn" : "") + '"><i class="ic" data-ic="clock" data-s="15"></i><div>' + (w >= 3 ? 'Waiting for you for <b>' + w + ' days</b>. A reminder is sent every 3 days.' : 'You are reminded every 3 days until you decide.') + '<small>After your approval it goes to the MD, then to HR for the final approval.</small></div></div>';
		}
		if (r.kind === "le") {
			var after = r.month + 1, warn = after >= limitOf(r);
			return '<div class="nx ' + (warn ? "warn" : "") + '"><i class="ic" data-ic="' + (warn ? "alert" : "check") + '" data-s="15"></i><div>This month: <b>' + r.month + ' of ' + limitOf(r) + '</b> late / early used' + (warn ? ' · approving makes it <b>' + after + '</b>, so the day becomes a half day' : '') + '.<small>After your approval it goes to HR for the final approval.</small></div></div>';
		}
		if (r.kind === "od") return '<div class="nx"><i class="ic" data-ic="car" data-s="15"></i><div>' + (r.final ? 'Your decision is final. The days are marked Present.' : 'After your approval it goes to HR for the final approval, and the days are marked Present.') + '</div></div>';
		return '<div class="nx"><i class="ic" data-ic="edit" data-s="15"></i><div>When you approve, you choose how the day is marked. The attendance is updated at once.</div></div>';
	}
	function factsLine(r) {
		if (r.kind === "leave") return '<div class="facts"><span><b>' + span(r) + '</b></span><span class="sep"></span><span>Balance: <b>' + (r.type === "Leave Without Pay" || r.bal == null ? "not applicable" : num(r.bal) + " days") + '</b></span><span class="sep"></span><span>Taken in last 15 days: <b>' + (r.recent == null ? "-" : num(r.recent)) + '</b></span><span class="sep"></span><span>Applied ' + ago(r.applied) + '</span></div>';
		if (r.kind === "le") return '<div class="facts"><span><b>' + esc(r.type) + '</b> on <b>' + dmShort(r.on) + '</b>' + (r.time ? ', ' + (r.type === "Late Coming" ? "will arrive at " : "will leave at ") + '<b>' + esc(r.time) + '</b>' : '') + '</span><span class="sep"></span><span>Applied ' + ago(r.applied) + '</span></div>';
		if (r.kind === "od") return '<div class="facts"><span><b>' + span(r) + '</b></span><span class="sep"></span><span>Applied ' + ago(r.applied) + '</span></div>';
		return '<div class="facts"><span><b>' + esc(r.type) + '</b> on <b>' + dmShort(r.on) + '</b></span><span class="sep"></span><span>In: <b>' + (r.inT || "-") + '</b> · Out: <b>' + (r.outT || "missing") + '</b></span><span class="sep"></span><span>Applied ' + ago(r.applied) + '</span></div>';
	}
	function badges(r) {
		var t = '<span class="badge iris">' + KIND_LABEL[r.kind] + '</span>';
		if (r.kind === "leave") { t += '<span class="badge">' + esc(r.type) + '</span>'; var d = daysTo(r.from); if (d <= 1) t += '<span class="badge urgent">' + (d < 0 ? "Already started" : d === 0 ? "Starts today" : "Starts tomorrow") + '</span>'; if (waitDays(r) >= 3) t += '<span class="badge warn">Waiting ' + waitDays(r) + ' days</span>'; }
		if (r.kind === "le") { t += '<span class="badge">' + esc(r.type) + '</span>'; var d1 = daysTo(r.on); if (d1 <= 0) t += '<span class="badge urgent">' + (d1 < 0 ? "Already past" : "Today") + '</span>'; else if (d1 === 1) t += '<span class="badge warn">Tomorrow</span>'; }
		if (r.kind === "od") { var d2 = daysTo(r.from); if (d2 <= 1) t += '<span class="badge ' + (d2 <= 0 ? "urgent" : "warn") + '">' + (d2 < 0 ? "Already started" : d2 === 0 ? "Starts today" : "Starts tomorrow") + '</span>'; }
		if (r.kind === "reg") t += '<span class="badge">' + esc(r.type) + '</span>';
		return t;
	}
	function urgency(r) { return daysTo(r.kind === "leave" || r.kind === "od" ? r.from : r.on); }
	function matches(r) {
		if (tab !== "All" && r.kind !== tab) return false;
		var q = $("fq").value.trim().toLowerCase(); if (q && (r.who + " " + r.reason + " " + r.role).toLowerCase().indexOf(q) < 0) return false;
		return true;
	}
	function drawTabs() {
		var c = { All: P.length }; P.forEach(function (r) { c[r.kind] = (c[r.kind] || 0) + 1; });
		$("tabs").innerHTML = TABS.map(function (k) { var n = c[k] || 0; if (k !== "All" && !n && k !== tab) return ""; return '<button class="chip ' + (k === tab ? "on" : "") + '" data-t="' + k + '">' + (k === "All" ? "All" : KIND_LABEL[k]) + ' <span class="n">' + n + '</span></button>'; }).join("");
	}
	function drawApr() {
		if (D.no_team) {
			$("apList").innerHTML = '<div class="empty"><span class="tile t-iris"><i class="ic" data-ic="user" data-s="22"></i></span>You are not a Department Head, so there is nothing to approve here. Choose a Department Head at the top to preview their dashboard.</div>';
			$("cP").textContent = 0; $("kP").textContent = 0; $("kO").textContent = 0; $("note").textContent = ""; $("tabs").innerHTML = ""; paint($("apList")); return;
		}
		var list = P.filter(matches);
		list.sort(function (a, b) { return sorting === "name" ? (a.who < b.who ? -1 : 1) : sorting === "old" ? ((a.applied || "") < (b.applied || "") ? -1 : 1) : (urgency(a) - urgency(b) || ((a.applied || "") < (b.applied || "") ? -1 : 1)); });
		$("apList").innerHTML = list.length ? list.map(function (r) {
			return '<div class="item lv"><span class="tile t-iris"><i class="ic" data-ic="' + KIND_IC[r.kind] + '" data-s="18"></i></span><div class="t">'
				+ '<div class="nm">' + esc(r.who) + ' ' + badges(r) + '</div><div class="sub2">' + esc(r.role) + '</div>'
				+ factsLine(r) + '<div class="rsn" data-rsn="1" title="Click to read the full reason">Reason: ' + esc(r.reason) + '</div>' + nextBox(r) + '</div>'
				+ '<div class="acts"><button class="btn primary" data-a="ok" data-id="' + esc(r.id) + '"><i class="ic" data-ic="check" data-s="13"></i> Approve</button><button class="btn danger" data-a="no" data-id="' + esc(r.id) + '">Reject</button></div></div>';
		}).join("") : '<div class="empty"><span class="tile t-ok"><i class="ic" data-ic="check" data-s="22"></i></span>' + (P.length ? "No request matches these filters." : (loaded ? "Nothing is waiting for you. You are all caught up." : "Loading...")) + '</div>';
		$("cP").textContent = P.length; $("kP").textContent = P.length;
		$("kO").textContent = P.filter(function (r) { return waitDays(r) >= 3; }).length;
		$("note").textContent = list.length === P.length ? "Starting soonest first" : list.length + " of " + P.length + " shown";
		drawTabs(); paint($("apList"));
	}

	// ============================== team today ==============================
	function onAtt() { return TEAM.filter(function (m) { return m.st !== "none"; }); }
	function counts() { var c = { present: 0, half: 0, leave: 0, absent: 0, notyet: 0 }; onAtt().forEach(function (m) { c[m.st]++; }); return c; }
	function drawTeam() {
		var c = counts(), ON = onAtt(), tot = ON.length, off = TEAM.length - tot, lim = (D.caps && D.caps.threshold) || 5;
		$("teamDate").textContent = dmy(TODAY_K) + " · as of " + new Date().toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true }).toUpperCase();
		$("teamStats").innerHTML = '<div class="stat ok"><b>' + c.present + '</b><small>Present</small></div><div class="stat warn"><b>' + c.half + '</b><small>Half day</small></div><div class="stat iris"><b>' + c.leave + '</b><small>On leave</small></div><div class="stat err"><b>' + c.absent + '</b><small>Absent</small></div><div class="stat"><b>' + c.notyet + '</b><small>Not punched in yet</small></div>';
		$("kA").textContent = c.present + c.half; $("kAl").textContent = "Present today, of " + tot; $("kN").textContent = c.notyet;
		var tabs = [["All", "All", tot], ["present", "Present", c.present], ["notyet", "Not punched in yet", c.notyet], ["leave", "On leave", c.leave], ["half", "Half day", c.half], ["absent", "Absent", c.absent], ["none", "Not on attendance", off]];
		$("tTabs").innerHTML = tabs.map(function (t) { if (t[0] !== "All" && !t[2] && t[0] !== tTab) return ""; return '<button class="chip ' + (tTab === t[0] ? "on" : "") + '" data-t="' + t[0] + '">' + t[1] + ' <span class="n">' + t[2] + '</span></button>'; }).join("");
		var q = $("tq").value.trim().toLowerCase();
		var rows = TEAM.filter(function (m) { if (tTab !== "none" && m.st === "none") return false; if (tTab !== "All" && m.st !== tTab) return false; if (q && (m.n + " " + m.r + " " + (m.p || "")).toLowerCase().indexOf(q) < 0) return false; return true; });
		var shown = rows.slice(0, teamLimit);
		$("tTbl").innerHTML = '<tr><th>Employee</th><th>Today</th><th>In</th><th>This month</th><th></th></tr>' + (shown.length ? shown.map(function (m) {
			var s = STL[m.st], pc = Math.min(100, Math.round(m.pd / m.days * 100));
			return '<tr class="clk" tabindex="0" data-emp="' + esc(m.id) + '"><td><div class="who3"><span class="mini2">' + esc(initials(m.n)) + '</span><div><b>' + esc(m.n) + '</b><small>' + esc(m.r) + (m.p ? ' · ' + esc(m.p) : '') + '</small></div></div></td>'
				+ '<td><span class="tag ' + s[0] + '">' + s[1] + '</span>' + (m.note ? '<br><small style="color:var(--text-muted);font-size:11.5px">' + esc(m.note) + '</small>' : '') + '</td>'
				+ '<td class="t2">' + (m.in || "-") + '</td>'
				+ '<td><div class="hrs"><span class="pc" style="color:' + (pc < 75 ? "var(--err)" : pc < 90 ? "var(--pending)" : "var(--ok)") + '">' + pc + '%</span><div class="bar ' + (pc < 75 ? "err" : pc < 90 ? "warn" : "ok") + '"><i style="width:' + pc + '%"></i></div></div><small style="color:var(--text-muted);font-size:11.5px">' + num(m.pd) + ' of ' + m.days + ' days</small></td>'
				+ '<td style="text-align:right"><button class="btn sm" data-mark="' + esc(m.id) + '"><i class="ic" data-ic="edit" data-s="12"></i> Mark attendance</button></td></tr>';
		}).join("") : '<tr><td colspan="5" class="empty" style="padding:26px">' + (loaded ? "No one matches these filters." : "Loading...") + '</td></tr>')
			+ (rows.length > shown.length ? '<tr><td colspan="5" style="text-align:center;padding:14px"><button class="btn md" id="moreTeam">Show ' + Math.min(40, rows.length - shown.length) + ' more (' + (rows.length - shown.length) + ' not shown)</button></td></tr>' : '');
		paint($("teamStats")); paint($("tTbl"));
	}

	// ============================== right column ==============================
	function drawSide() {
		var soon = LV.filter(function (r) { return r.to >= TODAY_K && r.from <= addDays(TODAY_K, 14); });
		$("lvList").innerHTML = soon.length ? soon.map(function (r) {
			var on = r.from <= TODAY_K && TODAY_K <= r.to;
			return '<div class="item"><span class="tile ' + (on ? "t-iris" : "t-mut") + '" style="width:34px;height:34px"><i class="ic" data-ic="calendar" data-s="16"></i></span><div class="t"><b>' + esc(r.who) + ' <span class="badge">' + esc(r.type) + '</span>' + (on ? '<span class="badge iris">On leave today</span>' : '') + '</b><span class="s">' + span(r) + ' <span class="tag ' + (r.approved ? "ok" : "pending") + '">' + esc(r.st) + '</span></span></div><div class="acts"><button class="btn sm danger" data-cx="' + esc(r.id) + '">Cancel</button></div></div>';
		}).join("") : '<div class="empty">No team leave in the next 14 days.</div>';
		$("cL").textContent = soon.length;
		$("blkList").innerHTML = ALERTS.length ? ALERTS.map(function (b) {
			var gps = /gps/i.test(b.title);
			return '<div class="item"><span class="tile t-err" style="width:34px;height:34px"><i class="ic" data-ic="' + (gps ? "mapoff" : "phone") + '" data-s="16"></i></span><div class="t"><b>' + esc(b.title) + '</b><span class="s">' + esc(b.text) + ' · ' + tm(b.on) + '</span></div></div>';
		}).join("") : '<div class="empty">No blocked punches in the last 7 days.</div>';
		$("cB").textContent = ALERTS.length;
		$("bdList").innerHTML = BDAYS.length ? BDAYS.map(function (b) { var n = b.in; return '<div class="item"><span class="tile t-iris" style="width:34px;height:34px"><i class="ic" data-ic="gift" data-s="16"></i></span><div class="t"><b>' + esc(b.n) + '</b><span class="s">' + esc(b.r) + ' · ' + dmShort(b.d) + '</span></div><span class="badge cyan mono">' + (n === 0 ? "today" : n === 1 ? "tomorrow" : "in " + n + " days") + '</span></div>'; }).join("") : '<div class="empty">No birthday in the next 7 days.</div>';
		$("cBd").textContent = BDAYS.length;
		paint($("lvList")); paint($("blkList")); paint($("bdList"));
	}

	// ============================== calendar ==============================
	var calY = TODAY.getFullYear(), calM = TODAY.getMonth(), calSel = null;
	function holOn(k) { return HOLS.filter(function (h) { return h.d === k; })[0]; }
	function leavesOn(k) { return LV.filter(function (r) { return r.from <= k && k <= r.to; }); }
	function drawCal() {
		var first = new Date(calY, calM, 1), startDow = (first.getDay() + 6) % 7, dim = new Date(calY, calM + 1, 0).getDate();
		$("calTitle").textContent = first.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
		var t = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(function (x) { return '<div class="dow">' + x + '</div>'; }).join(""), prevDim = new Date(calY, calM, 0).getDate();
		for (var i = 0; i < startDow; i++) t += '<button class="day out" tabindex="-1" disabled>' + (prevDim - startDow + 1 + i) + '</button>';
		for (var d = 1; d <= dim; d++) {
			var k = iso(calY, calM, d), h = holOn(k), lv = leavesOn(k).length;
			t += '<button class="day' + (h ? " hol" : "") + (k === TODAY_K ? " today" : "") + (calSel === k ? " sel" : "") + '" data-k="' + k + '" title="' + (h ? esc(h.n) : "") + (h && lv ? " · " : "") + (lv ? lv + (lv === 1 ? " person" : " people") + " on leave" : "") + '">' + d + '<span class="dots">' + (h ? '<i class="d-hol"></i>' : '') + (lv ? '<i class="d-lv"></i>' : '') + '</span></button>';
		}
		var rest = (7 - ((startDow + dim) % 7)) % 7; for (var j = 1; j <= rest; j++) t += '<button class="day out" tabindex="-1" disabled>' + j + '</button>';
		$("calGrid").innerHTML = t;
		var mk = calY + "-" + ("0" + (calM + 1)).slice(-2), inMonth = HOLS.filter(function (h) { return h.d.slice(0, 7) === mk; }); $("cHol").textContent = inMonth.length;
		if (calSel) {
			var h2 = holOn(calSel), ls = leavesOn(calSel), s = '<b>' + dmy(calSel) + '</b><br>'; s += h2 ? 'Holiday: <b>' + esc(h2.n) + '</b>' : 'Not a company holiday.';
			s += ls.length ? '<ul>' + ls.map(function (r) { return '<li>' + esc(r.who) + ' · ' + esc(r.type) + ' · ' + esc(r.st) + '</li>'; }).join("") + '</ul>' : '<br>No one in your team is on leave this day.';
			$("calSel").innerHTML = s;
		} else $("calSel").innerHTML = (inMonth.length ? 'This month: ' + inMonth.map(function (h) { return '<b>' + esc(h.n) + '</b> (' + d0(h.d).getDate() + ' ' + d0(h.d).toLocaleDateString("en-GB", { month: "short" }) + ')'; }).join(", ") + '.' : 'No company holiday this month.') + ' Tap a date to see who is on leave. Leave is shown for the next 75 days.';
		paint($("calGrid"));
	}
	$("calPrev").onclick = function () { calM--; if (calM < 0) { calM = 11; calY--; } calSel = null; drawCal(); };
	$("calNext").onclick = function () { calM++; if (calM > 11) { calM = 0; calY++; } calSel = null; drawCal(); };
	$("calGrid").onclick = function (e) { var b = e.target.closest("[data-k]"); if (!b) return; var k = b.getAttribute("data-k"); calSel = (calSel === k ? null : k); drawCal(); };

	// ============================== insights ==============================
	function drawInsights() {
		var c = counts(), lim = (D.caps && D.caps.threshold) || 5, cap = (D.caps && D.caps.req_cap) || 2;
		var days = ATT.concat([[TODAY_K, c.present, c.half, c.leave, c.absent, c.notyet]]);
		var tot = Math.max(onAtt().length, 1), nd = Math.max(ATT.length, 1);
		var avg = ATT.length ? Math.round(ATT.reduce(function (a, r) { return a + r[1] + r[2] * .5; }, 0) / (nd * tot) * 100) : 0;
		$("attStats").innerHTML = '<div class="stat ok"><b>' + avg + '%</b><small>Average attendance</small></div>' + attTile("warn", ATT.reduce(function (a, r) { return a + r[2]; }, 0), "Half days", "half") + attTile("iris", ATT.reduce(function (a, r) { return a + r[3]; }, 0), "Leave days", "leave") + attTile("err", ATT.reduce(function (a, r) { return a + r[4]; }, 0), "Absent days", "absent");
		var W = 560, H = 150, bw = W / days.length, mx = Math.max.apply(null, [tot].concat(days.map(function (r) { return r[1] + r[2] + r[3] + r[4] + (r[5] || 0); }))), s = '<svg viewBox="0 0 ' + W + ' ' + (H + 18) + '" role="img" aria-label="Team attendance, last 14 days">';
		days.forEach(function (r, i) {
			var x = i * bw + 4, w = bw - 8, y = H, parts = [["cP", r[1]], ["cH", r[2]], ["cL", r[3]], ["cA", r[4]], ["cN", r[5] || 0]];
			parts.forEach(function (p) { var h = p[1] / mx * (H - 6); if (h <= 0) return; y -= h; s += '<rect class="' + p[0] + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="2"><title>' + dmShort(r[0]) + ': ' + p[0].replace("cP", "Present").replace("cH", "Half day").replace("cL", "On leave").replace("cA", "Absent").replace("cN", "Not punched in yet") + ' ' + p[1] + '</title></rect>'; });
			s += '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (H + 13) + '" text-anchor="middle">' + d0(r[0]).getDate() + '</text>';
		});
		$("attChart").innerHTML = s + '</svg>';
		var le = onAtt().filter(function (m) { return m.late + m.early >= 2; }).sort(function (a, b) { return (b.late + b.early) - (a.late + a.early); }).slice(0, 25);
		$("lateList").innerHTML = le.length ? le.map(function (m) { var n = m.late + m.early, pc = Math.min(100, n / lim * 100); return '<div class="rowbar clk" tabindex="0" data-le="' + esc(m.id) + '"><div class="l"><b>' + esc(m.n) + '</b><small>' + plural(m.late, "late coming") + ' · ' + plural(m.early, "early going") + '</small><div class="bar ' + (n >= lim - 1 ? "err" : n >= lim - 2 ? "warn" : "ok") + '"><i style="width:' + pc + '%"></i></div></div><span class="v" style="color:' + (n >= lim - 1 ? "var(--err)" : "var(--text-primary)") + '">' + n + ' of ' + lim + '</span></div>'; }).join("") : '<div class="empty">No one has 2 or more late coming or early going this month.</div>';
		$("lateNote").innerHTML = 'Only people with 2 or more this month are listed. Click a name to see on which days. Late coming and early going count together, and one day counts once. At <b>' + lim + '</b> in a month the day becomes a half day. Each person can ask for at most <b>' + cap + '</b> approvals of one kind a month.';
		var lm = LM || { with_md: 0, with_hr: 0, lwp_days: 0, by_type: [], top: [], month_label: "" };
		$("lvMonth").textContent = lm.month_label || "";
		$("lvStats").innerHTML = '<div class="stat iris"><b>' + P.filter(function (r) { return r.kind === "leave"; }).length + '</b><small>With you</small></div><div class="stat warn"><b>' + (lm.with_md || 0) + '</b><small>With the MD</small></div><div class="stat"><b>' + (lm.with_hr || 0) + '</b><small>With HR</small></div><div class="stat err"><b>' + num(lm.lwp_days || 0) + '</b><small>LWP days</small></div>';
		var mx2 = Math.max.apply(null, (lm.by_type || []).map(function (x) { return x.days; }).concat([1]));
		$("lvTypes").innerHTML = (lm.by_type || []).length ? lm.by_type.map(function (x) { return '<div class="rowbar"><div class="l"><b>' + esc(x.leave_type) + '</b><small>' + plural(x.count, "request") + ' approved</small><div class="bar"><i style="width:' + Math.round(x.days / mx2 * 100) + '%"></i></div></div><span class="v">' + num(x.days) + ' d</span></div>'; }).join("") : '<div class="empty" style="padding:10px 18px">No approved leave this month yet.</div>';
		$("lvTop").innerHTML = (lm.top || []).length ? lm.top.map(function (x) { return '<div class="rowbar" style="border-top:0;padding:6px 18px"><div class="l"><b>' + esc(x.name) + '</b></div><span class="v">' + num(x.days) + ' d</span><span class="badge mono">' + x.count + '</span></div>'; }).join("") : '<div class="empty" style="padding:10px 18px">No leave in the last 90 days.</div>';
	}
	function drawDecisions() {
		var d = DECS || { counts: {}, recent: [] }, c = d.counts || {};
		$("decStats").innerHTML = '<div class="stat ok"><b>' + (c.approved || 0) + '</b><small>Approved</small></div><div class="stat err"><b>' + (c.rejected || 0) + '</b><small>Rejected</small></div><div class="stat iris"><b>' + (c.attendance || 0) + '</b><small>Attendance marked</small></div><div class="stat"><b>' + (c.regularization || 0) + '</b><small>Regularizations</small></div>';
		$("decList").innerHTML = d.recent.length ? d.recent.slice(0, 8).map(function (r) { var ok = !r.rejected; return '<div class="item"><span class="tile ' + (ok ? "t-ok" : "t-err") + '" style="width:34px;height:34px"><i class="ic" data-ic="' + (ok ? "check" : "cancel") + '" data-s="16"></i></span><div class="t"><b>' + esc(r.who) + ' <span class="badge">' + esc(DKIND[r.kind] || r.kind) + '</span></b><span class="s">' + esc(r.what) + (r.on ? ' · ' + ago(r.on) : '') + ' <span class="tag ' + (ok ? "ok" : "err") + '">' + esc(r.action) + '</span></span></div></div>'; }).join("") : '<div class="empty">You have not decided anything yet this month.</div>';
		$("cD").textContent = (c.approved || 0) + (c.rejected || 0) + (c.attendance || 0) + (c.regularization || 0);
		paint($("decStats")); paint($("decList"));
	}
	function drawSetup() {
		var ON = onAtt(), nf = ON.filter(function (m) { return !m.face; }), nl = ON.filter(function (m) { return !m.loc; }), tot = ON.length;
		$("setStats").innerHTML = '<div class="stat ' + (nf.length ? "warn" : "ok") + '"><b>' + (tot - nf.length) + ' of ' + tot + '</b><small>Face registered</small></div><div class="stat ' + (nl.length ? "warn" : "ok") + '"><b>' + (tot - nl.length) + ' of ' + tot + '</b><small>Location assigned</small></div>';
		var rows = nf.map(function (m) { return { m: m, w: "face" }; }).concat(nl.map(function (m) { return { m: m, w: "loc" }; }));
		$("setList").innerHTML = rows.length ? rows.slice(0, 8).map(function (x) { return '<div class="item"><span class="tile t-pending" style="width:34px;height:34px"><i class="ic" data-ic="' + (x.w === "face" ? "face" : "pin") + '" data-s="16"></i></span><div class="t"><b>' + esc(x.m.n) + '</b><span class="s">' + (x.w === "face" ? "Face is not registered" : "No location assigned") + '</span></div><div class="acts"><button class="btn sm" data-setup="' + x.w + '">' + (x.w === "face" ? "Register face" : "Assign location") + '</button></div></div>'; }).join("") + (rows.length > 8 ? '<div class="empty" style="padding:10px 18px">' + (rows.length - 8) + ' more not shown.</div>' : "") : '<div class="empty"><span class="tile t-ok"><i class="ic" data-ic="check" data-s="22"></i></span>' + (tot ? "Everyone is set up." : "No team yet.") + '</div>';
		paint($("setStats")); paint($("setList"));
	}
	function redraw() { drawApr(); drawTeam(); drawSide(); drawCal(); drawInsights(); drawDecisions(); drawSetup(); }

	// ============================== actions ==============================
	var onYes = null;
	function modal(o) {
		$("mdlT").textContent = o.title; $("mdlS").textContent = o.sub || ""; $("mdlExtra").innerHTML = o.extra || "";
		$("mdlYes").textContent = o.yes; $("mdlYes").className = "btn md " + (o.cls || "primary");
		$("mdlTx").style.display = o.noText ? "none" : "block"; $("mdlTx").placeholder = o.ph || ""; $("mdlTx").value = "";
		onYes = function () {
			var v = $("mdlTx").value.trim(); if (o.req && v.length < 3) { toast("Please write a reason first."); return; }
			var sel = $("mdlSel") ? $("mdlSel").value : "", dt = $("mdlDate") ? $("mdlDate").value : "";
			var r = o.cb(v, sel, dt); if (r !== false) $("mdl").hidden = true;
		};
		$("mdl").hidden = false; if (!o.noText) $("mdlTx").focus();
	}
	$("mdlYes").onclick = function () { if (onYes) onYes(); };
	$("mdlNo").onclick = function () { $("mdl").hidden = true; };
	$("mdl").onclick = function (e) { if (e.target === $("mdl")) $("mdl").hidden = true; };
	function previewBlock() { if (D.preview) { toast("This is a read-only preview of " + (D.me.name || "a Department Head") + "'s dashboard. Nothing can be changed here."); return true; } return false; }
	function ok(res) { return !!(res && (res.ok === true || res.success === true)); }
	function failMsg(res) { return (res && (res.message || res.error)) || "The request could not be saved. Please refresh and try again."; }
	function run(method, args, okMsg, after) {
		if (busy) return; busy = true;
		call(method, args).then(function (res) {
			busy = false;
			if (ok(res)) { toast(okMsg); if (after) after(); loadAll(true); } else { toast(failMsg(res)); }
		});
	}
	function reqWhat(r) { return r.kind === "leave" ? r.type + ", " + span(r) : r.kind === "od" ? "On Duty, " + span(r) : r.type + ", " + dmShort(r.on); }
	function decide(r, approve, remarks, action) {
		if (r.kind === "leave") run(AP + (approve ? "approve_leave" : "reject_leave"), { name: r.id, remarks: remarks || "" }, approve ? "Approved. " + r.who + "'s leave goes on to the next approver." : "Rejected. " + r.who + " has been told the reason.");
		else if (r.kind === "le") run(AP + "decide_late_early", { name: r.id, decision: approve ? "Approved" : "Rejected", remarks: remarks || "" }, approve ? "Approved. " + r.who + "'s request goes to HR for the final approval." : "Rejected. " + r.who + " has been told the reason.");
		else if (r.kind === "od") run(AP + "decide_on_duty", { name: r.id, action: approve ? "Approved" : "Rejected", remarks: remarks || "" }, approve ? (r.final ? "Approved. " + r.who + "'s On Duty is final." : "Approved. " + r.who + "'s On Duty goes to HR for the final approval.") : "Rejected. " + r.who + " has been told the reason.");
		else run(AP + "decide_regularization", { name: r.id, action: approve ? action : "Rejected", remarks: remarks || "" }, approve ? "Done. " + r.who + ": " + (REG_LABEL[action] || action) + "." : "Rejected. " + r.who + " has been told the reason.");
	}
	$("apList").onclick = function (e) {
		var rs = e.target.closest("[data-rsn]"); if (rs) { rs.classList.toggle("open"); return; }
		var b = e.target.closest("[data-a]"); if (!b) return; var id = b.getAttribute("data-id"), r = P.filter(function (x) { return x.id === id; })[0]; if (!r) return;
		if (previewBlock()) return;
		if (b.getAttribute("data-a") === "ok") {
			if (r.kind === "reg") {
				var pref = REG_PREF[r.type] || "Approved as Present", opts = [pref]; ["Approved as Present", "Marked Half Day"].forEach(function (o) { if (opts.indexOf(o) < 0) opts.push(o); });
				modal({ title: "Approve this regularization?", sub: r.who + ": " + r.type + " on " + dmShort(r.on) + ". Choose how the day is marked.", extra: '<label class="fl" for="mdlSel">Mark the day as</label><select id="mdlSel">' + opts.map(function (o) { return '<option value="' + o + '">' + (REG_LABEL[o] || o) + '</option>'; }).join("") + '</select>', yes: "Approve", cls: "primary", ph: "Remarks (optional)", cb: function (v, sel) { decide(r, true, v, sel); } });
			} else {
				var nxt = r.kind === "leave" ? "It then goes to the MD." : r.kind === "od" && r.final ? "Your decision is final." : "It then goes to HR for the final approval.";
				modal({ title: "Approve this " + (r.kind === "od" ? "On Duty" : KIND_LABEL[r.kind].toLowerCase()) + " request?", sub: r.who + ": " + reqWhat(r) + ". " + nxt, yes: "Approve", cls: "primary", ph: "Remarks (optional)", cb: function (v) { decide(r, true, v); } });
			}
		} else modal({ title: "Reject this request?", sub: "The employee is told the reason you write here.", yes: "Reject", cls: "danger", ph: "Reason for rejection", req: true, cb: function (v) { decide(r, false, v); } });
	};
	$("tabs").onclick = function (e) { var b = e.target.closest("[data-t]"); if (b) { tab = b.getAttribute("data-t"); drawApr(); } };
	$("fq").addEventListener("input", drawApr);
	$("fSort").onchange = function () { sorting = this.value; drawApr(); };

	$("tTabs").onclick = function (e) { var b = e.target.closest("[data-t]"); if (b) { tTab = b.getAttribute("data-t"); teamLimit = 40; drawTeam(); } };
	$("tq").addEventListener("input", function () { teamLimit = 40; drawTeam(); });
	$("tTbl").addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.matches && e.target.matches("tr[data-emp]")) { e.target.click(); } });
/* ---------- punch log of one person (shared by the design and the live page) ---------- */
	var PL = { emp: null, month: "", data: null, seq: 0 };
	var PLS = { present: ["ok", "Present"], half: ["pending", "Half day"], leave: ["draft", "On leave"], absent: ["err", "Absent"], none: ["draft", "No record"] };
	var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
	function plLabel(k) { var p = k.split("-"); return MONTHS[+p[1] - 1] + " " + p[0]; }
	function plShift(k, n) { var p = k.split("-"), d = new Date(+p[0], +p[1] - 1 + n, 1); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2); }
	function plDraw() {
		var d = PL.data, body = $("plBody");
		$("plT").textContent = PL.emp ? PL.emp.n : "";
		$("plS").textContent = d ? ((d.employee.designation || "") + (d.employee.designation && d.employee.project ? " · " : "") + (d.employee.project || "")) : (PL.emp ? PL.emp.r || "" : "");
		$("plM").textContent = plLabel(PL.month);
		$("plNext").disabled = PL.month >= TODAY_K.slice(0, 7);
		if (!d) { body.innerHTML = '<div class="empty" style="padding:34px">Loading...</div>'; return; }
		var t = d.total, worked = d.days.filter(function (x) { return x.hours != null; }), avg = worked.length ? worked.reduce(function (a, x) { return a + x.hours; }, 0) / worked.length : 0;
		var html = '<div class="stats pl-stats"><div class="stat ok"><b>' + t.present + '</b><small>Present</small></div><div class="stat warn"><b>' + t.half + '</b><small>Half day</small></div><div class="stat iris"><b>' + t.leave + '</b><small>On leave</small></div><div class="stat err"><b>' + t.absent + '</b><small>Absent</small></div><div class="stat"><b>' + (worked.length ? num(avg) : "-") + '</b><small>Average hours</small></div></div>';
		var rows = d.days.slice().reverse();
		html += '<div class="pl-scroll"><table class="tbl pl-tbl"><tr><th>Date</th><th>Punch in</th><th>Punch out</th><th>Hours</th><th>Status</th></tr>' + rows.map(function (x) {
			var s = PLS[x.status] || PLS.none, past = x.date < TODAY_K;
			var out = x.out ? x.out : (x.in ? (past ? '<span class="pl-miss">Not punched out</span>' : "-") : "-");
			var extra = x.punches.length > 2 ? '<small class="pl-all">All punches: ' + x.punches.map(function (p) { return esc(p.t) + " " + esc(p.type); }).join(" · ") + '</small>' : "";
			return '<tr><td class="pl-d"><b>' + esc(dmShort(x.date)) + '</b><small>' + esc(x.wd) + '</small></td><td class="t2">' + (x.in || "-") + '</td><td class="t2">' + out + '</td><td class="t2">' + (x.hours != null ? num(x.hours) + " h" : "-") + '</td>'
				+ '<td><span class="tag ' + s[0] + '">' + s[1] + '</span>' + (x.leave ? '<small class="pl-all">' + esc(x.leave) + '</small>' : "") + extra + '</td></tr>';
		}).join("") + '</table></div>';
		body.innerHTML = html;
	}
	$("plClose").onclick = function () { $("pl").hidden = true; };
	$("pl").onclick = function (e) { if (e.target === $("pl")) $("pl").hidden = true; };
	$("plPrev").onclick = function () { PL.month = plShift(PL.month, -1); plLoad(); };
	$("plNext").onclick = function () { if (PL.month < TODAY_K.slice(0, 7)) { PL.month = plShift(PL.month, 1); plLoad(); } };
	function plOpen(m) { PL.emp = m; PL.month = TODAY_K.slice(0, 7); $("pl").hidden = false; plLoad(); }
	
/* ---------- who took a half day / leave / was absent in the last 14 days ---------- */
	var DLK = { half: "Half days", leave: "Leave days", absent: "Absent days" };
	function dlOpen(kind) {
		var rows = ATTD.filter(function (x) { return x.st === kind; }), by = {}, order = [];
		rows.forEach(function (x) { if (!by[x.id]) { by[x.id] = { id: x.id, n: x.n, r: x.r, d: [] }; order.push(x.id); } by[x.id].d.push(x); });
		var list = order.map(function (k) { return by[k]; }).sort(function (a, b) { return b.d.length - a.d.length || a.n.localeCompare(b.n); });
		var from = ATT.length ? ATT[0][0] : "", to = ATT.length ? ATT[ATT.length - 1][0] : "";
		$("dlT").textContent = DLK[kind];
		$("dlS").textContent = rows.length + (rows.length === 1 ? " day" : " days") + " across " + list.length + (list.length === 1 ? " person" : " people") + (from ? ", " + dmShort(from) + " to " + dmShort(to) : "") + ". Click a person to see the full month.";
		$("dlBody").innerHTML = list.length ? '<div class="pl-scroll"><table class="tbl pl-tbl"><tr><th>Employee</th><th>Days</th><th>Dates</th></tr>' + list.map(function (m) {
			return '<tr class="clk" tabindex="0" data-dl="' + esc(m.id) + '"><td><div class="who3"><span class="mini2">' + esc(initials(m.n)) + '</span><div><b>' + esc(m.n) + '</b><small>' + esc(m.r || "") + '</small></div></div></td><td class="t2">' + m.d.length + '</td><td>'
				+ m.d.map(function (x) { return '<span class="dchip">' + esc(dmShort(x.date)) + (kind === "leave" && x.lt ? ' · ' + esc(x.lt) : "") + '</span>'; }).join("") + '</td></tr>';
		}).join("") + '</table></div>' : '<div class="empty" style="padding:34px">No one in this period.</div>';
		$("dl").hidden = false;
	}
	function attTile(cls, n, label, kind) { return n > 0 ? '<button class="stat ' + cls + '" data-att="' + kind + '" title="See who and which day"><b>' + n + '</b><small>' + label + '</small></button>' : '<div class="stat ' + cls + '"><b>' + n + '</b><small>' + label + '</small></div>'; }
	$("dlClose").onclick = function () { $("dl").hidden = true; };
	$("dl").onclick = function (e) { if (e.target === $("dl")) $("dl").hidden = true; };
	$("dlBody").onclick = function (e) {
		var r = e.target.closest("tr[data-dl]"); if (!r) return;
		var m = TEAM.filter(function (x) { return (x.id || x.n) === r.getAttribute("data-dl"); })[0]; if (!m) return;
		$("dl").hidden = true; plOpen(m);
	};
	$("dlBody").addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.matches && e.target.matches("tr[data-dl]")) e.target.click(); });
	$("attStats").onclick = function (e) { var b = e.target.closest("[data-att]"); if (b) dlOpen(b.getAttribute("data-att")); };
	
/* ---------- late coming / early going of one person: which day (shared by the design and the live page) ---------- */
	var LE_MIN = 2;
	function leShow(m, d) {
		var thr = (typeof D !== "undefined" && D && D.caps && D.caps.threshold) || 5;
		$("dlT").textContent = m.n;
		$("dlS").textContent = plural(d.late, "late coming") + " and " + plural(d.early, "early going") + " in " + plLabel(d.month) + ". At " + thr + " in a month the day becomes a half day.";
		var rows = d.items.map(function (x) {
			var late = x.kind === "late", st = x.status === "Pending HR" ? "With HR" : x.status;
			var time = x.time ? (late ? "In " : "Out ") + x.time : "-";
			var note = [x.plan ? "Asked for " + x.plan : "", x.note || ""].filter(Boolean).join(" · ");
			return '<tr><td class="pl-d"><b>' + esc(dmShort(x.date)) + '</b><small>' + esc(x.wd) + '</small></td><td><span class="tag ' + (late ? "pending" : "draft") + '">' + (late ? "Late coming" : "Early going") + '</span></td><td class="t2">' + esc(time) + '</td><td>' + esc(st) + '<small class="pl-all">' + (x.src === "both" ? "Request and auto record" : x.src === "reg" ? "Auto record" : "Request") + '</small>' + '</td><td><small class="pl-all" style="margin:0">' + esc(note || "-") + '</small></td></tr>';
		}).join("");
		$("dlBody").innerHTML = (d.items.length ? '<div class="pl-scroll"><table class="tbl pl-tbl"><tr><th>Date</th><th>What</th><th>Time</th><th>Status</th><th>Note</th></tr>' + rows + '</table></div>' : '<div class="empty" style="padding:34px">Nothing recorded this month.</div>')
			+ '<div style="padding:12px 20px 16px;border-top:1px solid var(--border-subtle)"><button class="btn md" data-pl="' + esc(m.id || m.n) + '">Open the full month punch log</button></div>';
	}
	function leOpen(m) {
		$("dlT").textContent = m.n; $("dlS").textContent = "Late coming and early going this month";
		$("dlBody").innerHTML = '<div class="empty" style="padding:34px">Loading...</div>'; $("dl").hidden = false;
		leLoad(m);
	}
	$("lateList").onclick = function (e) {
		var r = e.target.closest("[data-le]"); if (!r) return;
		var m = TEAM.filter(function (x) { return (x.id || x.n) === r.getAttribute("data-le"); })[0]; if (m) leOpen(m);
	};
	$("lateList").addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.matches && e.target.matches("[data-le]")) e.target.click(); });
	$("dlBody").addEventListener("click", function (e) {
		var b = e.target.closest("[data-pl]"); if (!b) return;
		var m = TEAM.filter(function (x) { return (x.id || x.n) === b.getAttribute("data-pl"); })[0]; if (m) { $("dl").hidden = true; plOpen(m); }
	});
	
	function leLoad(m) {
		var seq = ++PL.seq;
		call(OV + "get_dh_late_early", { employee: m.id, as_user: AS || "" }, true).then(function (r) {
			if (seq !== PL.seq || $("dl").hidden) return;
			if (!r || !r.items) { $("dlBody").innerHTML = '<div class="empty" style="padding:34px">The details could not be loaded. Please close this and try again.</div>'; return; }
			leShow(m, r);
		});
	}
	function plLoad() {
		var seq = ++PL.seq; PL.data = null; plDraw();
		call(OV + "get_dh_employee_month", { employee: PL.emp.id, month: PL.month, as_user: AS || "" }, true).then(function (r) {
			if (seq !== PL.seq) return;
			if (!r || !r.days) { $("plBody").innerHTML = '<div class="empty" style="padding:34px">The punch log could not be loaded. Please close this and try again.</div>'; return; }
			PL.data = r; plDraw();
		});
	}
	$("tTbl").onclick = function (e) {
		if (e.target.closest("#moreTeam")) { teamLimit += 40; drawTeam(); return; }
		var rowEl = e.target.closest("tr[data-emp]");
		if (rowEl && !e.target.closest("[data-mark]")) { var pm = TEAM.filter(function (x) { return x.id === rowEl.getAttribute("data-emp"); })[0]; if (pm) plOpen(pm); return; }
		var b = e.target.closest("[data-mark]"); if (!b) return; var m = TEAM.filter(function (x) { return x.id === b.getAttribute("data-mark"); })[0]; if (!m) return;
		if (previewBlock()) return;
		var d = new Date(TODAY); d.setDate(1); d.setMonth(d.getMonth() - 1); var minK = iso(d.getFullYear(), d.getMonth(), 1);
		modal({ title: "Mark attendance: " + m.n, sub: "Choose the day and what it should say. The employee and HR are told.",
			extra: '<label class="fl" for="mdlDate">Day</label><input type="date" id="mdlDate" value="' + TODAY_K + '" min="' + minK + '" max="' + TODAY_K + '"><label class="fl" for="mdlSel">Mark as</label><select id="mdlSel"><option value="Present">Present</option><option value="Half Day">Half Day</option><option value="Absent">Absent</option><option value="Restore">Restore the original</option></select><div class="rule">Only this month and last month. Not for a day with approved leave, and not once a salary slip covers the day. The original status and your reason are kept.</div>',
			yes: "Save", cls: "primary", ph: "Reason (required)", req: true,
			cb: function (v, sel, dt) {
				if (!dt || dt > TODAY_K) { toast("You cannot mark a day in the future."); return false; }
				if (dt < minK) { toast("Only this month and last month can be changed."); return false; }
				run(AP + "change_employee_attendance", { employee: m.id, date: dt, status: sel, remark: v }, m.n + ", " + dmShort(dt) + ": " + (sel === "Restore" ? "restored to the original" : "marked " + sel) + ".");
			} });
	};
	$("lvList").onclick = function (e) {
		var b = e.target.closest("[data-cx]"); if (!b) return; var r = LV.filter(function (x) { return x.id === b.getAttribute("data-cx"); })[0]; if (!r) return;
		if (previewBlock()) return;
		modal({ title: "Cancel this leave?", sub: r.who + ": " + r.type + ", " + span(r) + ". The employee is told the reason.", yes: "Cancel the leave", cls: "danger", ph: "Reason for cancelling", req: true,
			cb: function (v) { run(AP + "hod_cancel_leave", { name: r.id, reason: v }, "Leave cancelled: " + r.who + "."); } });
	};
	$("setList").onclick = function (e) { var b = e.target.closest("[data-setup]"); if (b) { window.open("/uwm-hrms/m", "_blank"); toast("Face registration and location assignment are done in the HRMS app."); } };
	app.querySelectorAll(".kpi").forEach(function (k) { k.onclick = function () { var el = $(k.getAttribute("data-go")); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }; });
	$("kOldCard").onclick = function () { sorting = "old"; $("fSort").value = "old"; drawApr(); $("apr").scrollIntoView({ behavior: "smooth", block: "start" }); };
	$("kNyCard").onclick = function () { tTab = "notyet"; teamLimit = 40; drawTeam(); $("team").scrollIntoView({ behavior: "smooth", block: "start" }); };
	$("asSel").onchange = function () { AS = this.value; loadAll(true); };
	$("refresh").onclick = function () { loadAll(); };

	// keep the approvals card as tall as the right column (the list scrolls inside it)
	function syncH() {
		var apr = $("apr"), lay = apr.closest(".layout"), list = $("apList");
		var two = getComputedStyle(lay).gridTemplateColumns.split(" ").length > 1;
		if (!two) { apr.style.height = ""; list.style.maxHeight = ""; return; }
		apr.style.height = "0px"; var h = apr.parentNode.nextElementSibling.offsetHeight; apr.style.height = Math.max(h, 520) + "px"; list.style.maxHeight = "none";
	}
	window.addEventListener("resize", syncH);

	// ============================== loading ==============================
	function adaptOverview(r) {
		var p = r.pending || {};
		P = [].concat((p.leave || []).map(function (x) { return Object.assign({ kind: "leave" }, x); }), (p.le || []).map(function (x) { return Object.assign({ kind: "le" }, x); }),
			(p.od || []).map(function (x) { return Object.assign({ kind: "od" }, x); }), (p.reg || []).map(function (x) { return Object.assign({ kind: "reg" }, x); }));
		/* only the Department Head's own team (an admin role would otherwise list every employee) */
		var mine = {}; (r.team || []).forEach(function (m) { mine[m.id] = 1; }); P = P.filter(function (x) { return mine[x.employee]; });
		TABS = ["All", "leave", "le"].concat(p.od_available === 0 ? [] : ["od"], ["reg"]);
		if (TABS.indexOf(tab) < 0) tab = "All";
		TEAM = r.team || [];
	}
	function fillHeads() {
		var s = $("asSel"); s.hidden = !D.can_preview;
		if (!D.can_preview) return;
		var heads = D.heads || [], cur = AS || (D.preview ? D.viewing : "");
		s.innerHTML = '<option value="">' + (D.no_team && !AS ? "Choose a Department Head" : "My own dashboard") + '</option>' + heads.map(function (h) { return '<option value="' + esc(h.user) + '">' + esc(h.name) + ' (' + h.people + ')</option>'; }).join("");
		s.value = cur;
	}
	function loadOverview() {
		return call(OV + "get_dh_overview", { as_user: AS || "" }, true).then(function (r) {
			if (!r || !r.me) {
				loaded = true; P = []; TEAM = [];
				$("note").textContent = ""; $("apList").innerHTML = '<div class="empty">The dashboard could not be loaded. This page is for Department Heads. Please refresh, or contact the administrator.</div>'; return;
			}
			D = r; setToday(r.today); loaded = true;
			adaptOverview(r);
			var nm = (r.me.name || "").split(" ")[0] || "Department Head"; $("me").textContent = nm;
			$("sub").textContent = D.no_team ? "You are not a Department Head. Choose a Department Head at the top to preview their dashboard." : [r.me.designation, r.me.branch].filter(Boolean).join(", ") + (r.me.designation || r.me.branch ? " · " : "") + (r.me.team || 0) + " people in your team" + (r.me.direct && r.me.direct !== r.me.team ? " (" + r.me.direct + " directly)" : "") + (TEAM.filter(function (m) { return m.st === "none"; }).length ? ". " + TEAM.filter(function (m) { return m.st === "none"; }).length + " of them are not on the attendance system and are left out of the numbers below" : "") + ". Requests from your team wait here for your decision first. For leave, you get a reminder every 3 days until you decide.";
			$("pvBar").hidden = !r.preview; if (r.preview) $("pvTxt").innerHTML = '<b>Preview.</b> You are viewing ' + esc(r.me.name) + "'s dashboard. It is read only, so Approve, Reject, Mark attendance and Cancel do nothing here.";
			app.classList.toggle("preview", !!r.preview);
			fillHeads(); redraw(); syncH();
		});
	}
	function loadInsights() {
		return call(OV + "get_dh_insights", { as_user: AS || "" }, true).then(function (r) {
			r = r || {};
			ATT = (r.series || []).map(function (x) { return [x.date, x.present, x.half, x.leave, x.absent, 0]; });
			ATTD = r.att_detail || []; LM = r.leave_month || null; LV = r.team_leaves || []; ALERTS = r.alerts || []; BDAYS = r.birthdays || []; DECS = r.decisions || null;
			HOLS = (r.holidays || []).map(function (h) { return { d: h.date, n: h.name }; });
			drawInsights(); drawDecisions(); drawSide(); drawCal(); syncH();
		});
	}
	function loadAll(quiet) { return Promise.all([loadOverview(), loadInsights()]).then(function () { syncH(); if (!quiet) toast("Refreshed"); }); }
	setToday("");
	$("today").textContent = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
	applyTheme(); paint(app); drawApr(); drawTeam();
	loadAll(true);
	return { onShow: function () { applyTheme(); if (loaded) loadAll(true); } };
}
