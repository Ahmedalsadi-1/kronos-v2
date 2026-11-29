import{i as w,C as Z0,D as A1,r as O1,E as D1}from"./attachment-utils-CYCXhbPD.js";import{u as R1}from"./index-CUwmY5bQ.js";import{e as E2}from"./error-message-D5NGE4bP.js";import{c as W1}from"./pending-requests-DBncl-iA.js";import{P as z,Q as G2,R as X,S as gx,o as T1,b as yx,T as k0,U as wx,V as v2,a as q1,W as N1}from"./open-workspace-file-BVEOewWS.js";import{f as P1,i as j1,j as z1}from"./paywall-track-B3flVaCS.js";import{u as U1}from"./theme-B-9UTyaL.js";import{t as xx}from"./local-file-link-CMRenfUq.js";import{f as g2,i as J2}from"./send-message-track-C8-7voAd.js";import{u as _x}from"./data-url-X3FxBoH-.js";import{e as ex}from"./escape-xml-DQr4CSFF.js";import{u as F1}from"./utf8-byte-length-UaVhUT0w.js";import{f as K1}from"./utils-Dy4_0myL.js";import{i as Lx,p as Y1,e as X1,r as h2,c as J1,w as A,o as G1,b as $1,q as S2,B as Z2,F as Q1,u as b2,K as xe,J as K2,d as tx,Q as ee,v as h0}from"./runtime-dom.esm-bundler-nXSwDPIR.js";import{_ as te}from"./_plugin-vue_export-helper-CCkhhtke.js";const t=_;(function(e,x){const n=_,a=e();for(;;)try{if(parseInt(n(621))/1*(-parseInt(n(646))/2)+-parseInt(n(389))/3+parseInt(n(791))/4+-parseInt(n(994))/5+parseInt(n(722))/6*(-parseInt(n(860))/7)+parseInt(n(687))/8+-parseInt(n(343))/9*(-parseInt(n(937))/10)===x)break;a.push(a.shift())}catch{a.push(a.shift())}})(e0,726550),(function(){const e=_;try{var x=e(554)!=typeof window?window:typeof global<"u"?global:e(554)!=typeof globalThis?globalThis:e(554)!=typeof self?self:{};x[e(1021)]={id:e(861)};var n=new x[e(914)]()[e(940)];n&&(x[e(782)]=x._sentryDebugIds||{},x[e(782)][n]="19fd7e75-f487-4c6b-b619-48b55245f276",x[e(748)]=e(1024))}catch{}})();const ae=""+new URL(t(596),import.meta.url)[t(946)],ne=t(652),t0=t(442),ie=t(730);function E0(e){return e.trim()||ie}function re(e){const x=t;return t0+"://"+encodeURIComponent(E0(e))+x(670)}function oe(e,x){const n=t;try{const a=new URL(e),l=decodeURIComponent(a.pathname[n(702)]("/")[n(948)](Boolean)[0]??""),r=a.searchParams[n(903)](n(956))?.trim()??"";return a[n(450)]!==ne+":"||l!==E0(x)||!r?null:r}catch{return null}}function le(e,x){const n=t,a=oe(e,x);return a?t0+n(694)+encodeURIComponent(a)+n(670):null}function ax(e,x,n){const a=t,l=le(n,x);if(!l)return e;try{const r=new URL(e);return r[a(450)]!==t0+":"||decodeURIComponent(r[a(667)])!==E0(x)?e:(r[a(667)]=new URL(l).hostname,r[a(865)]())}catch{return e}}const ce=1e7,de=21e6,se=1e7,ue=105e5;function fe(e){const x=t;let n=0,a=0;for(;a<e[x(735)];){const l=e.charCodeAt(a);l<128?n+=1:l<2048?n+=2:l>=55296&&l<=56319&&a+1<e[x(735)]?(n+=4,a+=1):n+=3,a+=1}return n}function I0(e){return typeof TextEncoder!==t(554)?F1(e):fe(e)}function kx(e){try{return I0(JSON.stringify(e??null))}catch{return Number.POSITIVE_INFINITY}}function nx(e){const x=t;return Number[x(341)](e)?K1(e,{base:1e3,units:["B","KB","MB"],formatValue:(n,a)=>a===0?n.toString():n[x(732)](1)}):x(991)}class Ix extends Error{code;[t(423)];[t(723)];constructor(x){const n=t;super(x[n(496)]+n(392)+nx(x.bytes)+n(992)+nx(x.maxBytes)+")."),this[n(862)]=n(758),this[n(858)]=x[n(858)],this.bytes=x.bytes,this.maxBytes=x[n(723)]}}function Ce(e){return e instanceof Ix}function $2(e){const x=t;if(e.bytes>e[x(723)])throw new Ix(e)}function pe(e){const x=t;$2({code:"latest_data_too_large",label:x(530),bytes:kx(e[x(415)]),maxBytes:se})}function ix(e){const x=t;$2({code:x(765),label:x(900),bytes:kx(e),maxBytes:ue})}const Hx=t(512),Mx=t(487),Vx="daimon-widget:inspect-annotated",A2=t(676),O2=t(464),me=512,ve=32,he=200;function b0(e){return typeof e===t(690)?e:void 0}function K(e){const x=t;return typeof e===x(788)&&Number[x(341)](e)?e:void 0}function be(e,x){const n=t,a=x.point,l=x[n(401)];if(typeof a!==n(978)||a===null||typeof l!==n(978)||l===null)return null;const r=a,d=K(r.x),C=K(r.y),f=l,p=K(f.x),m=K(f.y),v=K(f.w),g=K(f.h);if(d===void 0||C===void 0||p===void 0||m===void 0||v===void 0||g===void 0)return null;const k=b0(x[n(857)]),r2=b0(x[n(870)]);if(!k||!r2)return null;const o2=b0(x[n(336)]);return{type:A2,...e,point:{x:d,y:C},rect:{x:p,y:m,w:v,h:g},selector:k[n(912)](0,me),tag:r2[n(912)](0,ve),...o2?{text:o2[n(912)](0,he)}:{}}}function ge(e,x){const n=t,a=K(x[n(698)]),l=K(x[n(406)]),r=x[n(752)];return a===void 0||l===void 0||r!==0&&r!==1&&r!==2?null:{type:O2,...e,deltaX:a,deltaY:l,deltaMode:r}}function ye(e,x,n){return{type:Hx,widgetId:e,viewId:x,enabled:n}}function rx(e,x){return{type:Mx,widgetId:e,viewId:x}}function we(e,x,n){return{type:Vx,widgetId:e,viewId:x,selectors:n}}function _e(){const e=t;return e(1053)+A2+e(367)+O2+e(896)+Hx+e(904)+Mx+e(713)+Vx+e(809)}function Le(){return t(542)}const Sx=16e3;function ke(e){const x=t;if(typeof e!==x(978)||e===null||Array[x(883)](e))return null;const n=e,a=n[x(595)];if(typeof a!="string"||!a[x(812)]("conversation:")||a[x(735)]>200||!a.slice(x(742).length)[x(966)]())return null;if(n[x(549)]===x(973))return{action:x(973),conversationId:a};const l=n[x(336)];return n[x(549)]!==x(955)||typeof l!="string"||!l[x(966)]()||l[x(735)]>Sx?null:{action:x(955),conversationId:a,text:l[x(966)]()}}const Ie=t(492),Y2=t(322),g0=t(805);function y0(e){const x=t;return typeof e===x(978)&&e!==null&&!Array[x(883)](e)}function w0(e){const x=t;return[...new Set(Array[x(599)](e[x(489)](/\{([A-Za-z_][A-Za-z0-9_]*)\}/g),n=>n[1]))][x(627)]()}function He(e){const x=t,n=[],a=[],l=(C,f,p)=>{n[_(716)]({fieldPath:C,code:f,message:p})};if(!y0(e))return{ok:!1,issues:[{fieldPath:"$",code:x(776),message:x(996)}]};for(const C of Object.keys(e))[x(476),x(699),x(1041)].includes(C)||l(C,x(777),"Unknown i18n field: "+C+".");if(e[x(476)]!==1&&l(x(476),x(899),x(617)),e[x(699)]!==g0&&l(x(699),x(539),"defaultLocale must be en-US (English fallback)."),!y0(e[x(1041)]))return l("messages",x(776),x(988)),{ok:!1,issues:n};const r=Object.create(null);for(const[C,f]of Object[x(414)](e[x(1041)])){let p;try{if(p=Intl.getCanonicalLocales(C)[0],!p||C!==C.trim())throw new Error(x(675))}catch{l(x(525)+C,x(943),x(821)+C+".");continue}if(Object[x(906)](r,p)){l(x(525)+C,x(509),"Locale duplicates the normalized tag "+p+".");continue}if(!y0(f)){l(x(525)+C,x(776),x(844));continue}const m=Object[x(553)](null);for(const[v,g]of Object.entries(f))!v[x(966)]()||typeof g!="string"?l("messages."+C+"."+v,"invalid_message",x(359)):m[v]=g;r[p]=m}const d=r[g0];if(!d)l(x(459),x(628),"An en-US message dictionary is required for fallback.");else for(const[C,f]of Object[x(414)](r)){for(const[p,m]of Object[x(414)](f))Object.hasOwn(d,p)?w0(m)[x(562)](",")!==w0(d[p])[x(562)](",")&&l(x(525)+C+"."+p,"parameter_mismatch",x(895)+p+": "+(w0(d[p])[x(558)](v=>"{"+v+"}")[x(562)](", ")||"(none)")+"."):l(x(1023)+p,x(402),x(408)+p+'" used by '+C+".");for(const p of Object[x(518)](d))Object[x(906)](f,p)||a[x(716)]({fieldPath:x(525)+C+"."+p,code:"missing_translation",message:x(1054)+p+'"; English will be used.'})}return n[x(735)]?{ok:!1,issues:n}:{ok:!0,value:{version:1,defaultLocale:g0,messages:r},warnings:a}}const x2=t(429),B2="daimon-blueprint-widget:runtime-error",e2="daimon-blueprint-widget:resize",w2=t(348),a0=t(413),y2=t(846),n0=t(825),t2=t(849),i0=t(351),r0=t(717),Q2=t(984),D2=t(550),Zx=t(819),Q={pointer:Zx,pointerPresence:"daimon-pet:pointer-presence",displayScale:t(983),state:t(939),click:t(977),runtimeReady:"daimon-pet:runtime-ready",interactiveRegion:t(928),windowOp:t(828),shutdownDone:t(834),keyboardFocus:t(662),filesDropped:t(760)};function Me(e){const x=t;if(!w(e))return null;const n=e[x(826)];return n===Q[x(574)]||n===Q[x(393)]||n===Q[x(458)]||n===Q.shutdownDone||n===Q.keyboardFocus||n===Q[x(471)]?e:null}const Ex=t(754),H0="daimon-blueprint-widget:response",x0="daimon-blueprint-widget:files-response",Ve=t(944),Se=t(422),Bx=t(564),Ze=t(807),Ax=t(746),Ox="daimon-blueprint-widget:set-locale",Dx=t(1006),Rx="daimon-blueprint-widget:document-activated",Ee=t(470),Wx=t(976),Tx=t(481),qx=t(583),Nx=t(384),Px=t(504),ox=t(1009),Be=t(971),lx=t(666),Ae=t(405),Oe=t(847),jx=t(801),a2=t(416),n2=t(879),o0=t(856),i2=t(678),De="viewState",zx=t(869),Re=t(345),M0={profile:t(589),hostApi:{daimonWidget:{emit:!0,saveInput:!0,files:!0},daimonCanvas:{files:!0,capabilitiesSnapshot:!0}}};function We(e){return e[t(970)]??M0}function Te(e){return e===t(728)}function R(e){return typeof e===t(690)?e:void 0}function T(e){const x=t;return typeof e=="string"&&e[x(735)]>0&&e[x(735)]<=64?e:void 0}function cx(e,x){const n=t,a=typeof x.height===n(788)&&Number[n(341)](x.height)?x[n(460)]:void 0;if(a===void 0)return null;const l=typeof x[n(342)]===n(788)&&Number[n(341)](x[n(342)])?x[n(342)]:void 0,r=typeof x[n(528)]===n(788)&&Number[n(341)](x[n(528)])?x.contentHeight:void 0,d=typeof x[n(775)]===n(543)?x[n(775)]:void 0;return{type:e2,...e,height:a,...l===void 0?{}:{width:l},...r===void 0?{}:{contentHeight:r},...d===void 0?{}:{visibleContent:d}}}function qe(e,x){const n=t,a=T(x.requestId),l=R(x.eventName);return!a||!l?null:{type:w2,...e,requestId:a,eventName:l,payload:x[n(618)]}}function dx(e,x){const n=t,a=T(x[n(785)]);return a?{type:a0,...e,requestId:a,input:x[n(511)]}:null}function Ne(e,x){const n=t,a=R(x.conversationId);return a&&a[n(735)]<=200?{type:D2,...e,conversationId:a}:null}const Pe=[t(930),t(329),t(534),t(839)];function je(e){const x=t;return typeof e===x(690)&&e[x(735)]<=32&&Pe[x(954)](e)?e:null}const Ux=["stock-watch",t(448),t(806),t(786),t(876)];function ze(e){const x=t;return typeof e===x(690)&&e[x(735)]<=32&&Ux[x(954)](e)?e:null}const Fx=2e3;function Ue(e,x){const n=t,a=T(x.requestId),l=ze(x[n(641)]),r=R(x[n(663)]);return a&&l&&r!==void 0&&r.length>0&&r.length<=Fx?{type:r0,...e,requestId:a,promptKey:l,prompt:r}:null}function Fe(e,x){const n=t,a=T(x[n(785)]),l=je(x[n(515)]);return a&&l?{type:i0,...e,requestId:a,targetKey:l}:null}function sx(e,x){const n=t,a=T(x.requestId),l=x[n(697)];return a&&w(l)?{type:n0,...e,requestId:a,viewState:l}:null}function Ke(e,x){const n=t;return e!==n(813)&&e!==n(833)&&e!==n(629)||typeof x[n(1047)]!==n(690)?null:e===n(833)?{path:x.path,contents:x.contents}:{path:x[n(1047)]}}function Ye(e,x){const n=t,a=T(x[n(785)]),l=R(x[n(1045)]);if(!a||!l)return null;const r=w(x.args)?x[n(383)]:Ke(l,x)??x[n(383)];return{type:y2,...e,requestId:a,operation:l,args:r}}function Xe(e,x){const n=t,a=T(x.requestId);if(!a)return null;if(x[n(826)]===a2)return{type:a2,...e,requestId:a,source:a2,payload:x.payload};const l=R(x[n(862)])?.[n(966)]();return l?{type:n2,...e,requestId:a,source:n2,intentName:l,payload:x[n(618)]}:null}function Je(e,x){const n=t,a=T(x[n(785)]),l=R(x.url);if(!a||!l)return null;const r=R(x[n(946)]),d=R(x.fileName);return{type:x[n(826)]===i2?i2:o0,...e,requestId:a,url:l,...r===void 0?{}:{href:r},...d===void 0?{}:{fileName:d}}}function Ge(e){const x=t;if(typeof e!==x(978)||e===null)return null;const n=e,a=R(n[x(490)]),l=R(n[x(535)]);if(!a||!l)return null;const r={viewId:a,widgetId:l};switch(n[x(826)]){case x2:return{type:x2,...r};case B2:return{type:B2,...r,message:R(n[x(527)])};case e2:return cx(r,n);case w2:return qe(r,n);case a0:return dx(r,n);case t2:{const d=T(n.requestId),C=ke(n[x(549)]);return d&&C?{type:t2,...r,requestId:d,action:C}:null}case D2:return Ne(r,n);case i0:return Fe(r,n);case r0:return Ue(r,n);case Q2:{const d=T(n[x(785)]);return d?{type:Q2,...r,requestId:d}:null}case n0:return sx(r,n);case y2:return Ye(r,n);case Oe:return cx(r,n);case jx:return dx(r,{...n,input:n.input??n[x(618)]});case a2:case n2:return Xe(r,n);case De:return sx(r,n);case o0:case i2:return Je(r,n);case A2:return be(r,n);case O2:return ge(r,n);default:return null}}function $e(e,x){const n=t;try{const a=x===void 0?e:{...e,latestData:x};return JSON[n(953)](JSON[n(802)](a))}catch{return{widgetId:e.widgetId,title:e.title,type:e.type,status:e.status,updatedAt:e[n(924)]}}}function Qe(e,x){return e??x??{}}function x9(e,x,n={}){const a=t;return{type:Dx,widgetId:e[a(535)],viewId:x,widget:$e(e,n[a(483)]),...n.reason===void 0?{}:{reason:n[a(898)]},...n[a(493)]===void 0?{}:{revision:n[a(493)]}}}function e9(e,x,n){const a=t;let l={conversations:[]};try{l=JSON[a(953)](JSON[a(802)](e))}catch{}return{type:Bx,widgetId:x,viewId:n,status:l}}function t9(e,x,n,a){return{type:Ax,widgetId:e,viewId:x,theme:n,tokens:a}}function a9(e,x,n){return{type:Ox,widgetId:e,viewId:x,locale:n}}const n9='*,*:before,*:after{box-sizing:border-box}html,body{min-inline-size:0}button,input,select,textarea{color:inherit;font:inherit}button,select,textarea,input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]){border:1px solid var(--kimi-color-border);background:transparent}button,select,input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]){min-block-size:32px}button{padding:var(--kimi-space-1) var(--kimi-space-3);border-radius:var(--kimi-radius-button);cursor:pointer;transition:background-color var(--t-fast) var(--ease-out),border-color var(--t-fast) var(--ease-out),color var(--t-fast) var(--ease-out)}button:not(.kimi-button):not(.kimi-icon-button):not(.kimi-chip):hover:not(:disabled){background:var(--kimi-color-surface-muted)}button:not(.kimi-button):not(.kimi-icon-button):not(.kimi-chip):active:not(:disabled){background:var(--kimi-color-surface-strong)}button:disabled,input:disabled,select:disabled,textarea:disabled{color:var(--kimi-color-text-quaternary);cursor:not-allowed;opacity:.72}select,textarea,input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]){padding:var(--kimi-space-1) var(--kimi-space-3);border-radius:var(--kimi-radius-input)}textarea{resize:vertical}input::placeholder,textarea::placeholder{color:var(--kimi-color-text-quaternary);opacity:1}:where(button,input,select,textarea,a):focus-visible{outline:2px solid var(--kimi-color-text-primary);outline-offset:2px}input[type=checkbox],input[type=radio],input[type=range],progress{accent-color:var(--kimi-color-text-primary)}a{color:inherit;text-decoration-color:var(--kimi-color-text-tertiary);text-underline-offset:.16em}.kimi-page-title,.kimi-section-title,.kimi-button,.kimi-number{font-weight:500}.kimi-page-title{margin:0;font-size:20px;line-height:1.5}.kimi-section-title{margin:0;font-size:17px;line-height:24px}.kimi-text-secondary{color:var(--kimi-color-text-secondary);font-size:14px;line-height:22px}.kimi-meta{color:var(--kimi-color-text-tertiary);font-size:12px;line-height:18px}.kimi-number{font-variant-numeric:tabular-nums;font-feature-settings:"tnum" 1}.kimi-code{color:var(--kimi-color-text-secondary);font-family:var(--kimi-font-mono);font-size:13px}.kimi-button{display:inline-flex;min-block-size:36px;align-items:center;justify-content:center;gap:var(--kimi-space-2);padding:var(--kimi-space-2) var(--kimi-space-4);border:1px solid transparent;border-radius:var(--kimi-radius-input);font-size:14px;line-height:20px;text-decoration:none;transition:opacity var(--t-fast) var(--ease-out),background-color var(--t-fast) var(--ease-out),border-color var(--t-fast) var(--ease-out),color var(--t-fast) var(--ease-out)}.kimi-button:hover:not(:disabled){opacity:.85}.kimi-button--primary:hover:not(:disabled){background:var(--kimi-color-text-primary)}.kimi-button--danger:hover:not(:disabled){background:color-mix(in srgb,var(--kimi-color-danger) 12%,transparent)}.kimi-button--primary{border-color:var(--kimi-color-text-primary);background:var(--kimi-color-text-primary);color:var(--kimi-color-surface)}.kimi-button--secondary{border-color:var(--kimi-color-border);background:transparent;color:var(--kimi-color-text-primary)}.kimi-button--ghost{border-color:transparent;background:transparent;color:var(--kimi-color-text-secondary)}.kimi-button--danger{border-color:transparent;background:color-mix(in srgb,var(--kimi-color-danger) 12%,transparent);color:var(--kimi-color-danger)}.kimi-button:disabled{border-color:transparent;background:var(--kimi-color-surface-muted);color:var(--kimi-color-text-quaternary);opacity:1}.kimi-icon-button{inline-size:36px;block-size:36px;padding:0;border-radius:var(--kimi-radius-button)}kimi-icon,.kimi-icon{display:inline-block;inline-size:18px;block-size:18px;flex:none;color:currentColor}kimi-icon{line-height:0;vertical-align:-.125em}.kimi-chip{display:inline-flex;min-block-size:28px;align-items:center;justify-content:center;padding:var(--kimi-space-1) var(--kimi-space-3);border:1px solid var(--kimi-color-border);border-radius:var(--kimi-radius-chip);background:transparent;color:var(--kimi-color-text-secondary);font-size:13px;line-height:18px;transition:background-color var(--t-fast) var(--ease-out),border-color var(--t-fast) var(--ease-out),color var(--t-fast) var(--ease-out)}.kimi-chip:hover:not(:disabled):not(.is-selected):not([aria-pressed=true]):not([aria-selected=true]){background:var(--kimi-color-surface-muted);color:var(--kimi-color-text-primary)}.kimi-chip:is(.is-selected,[aria-pressed=true],[aria-selected=true]){border-color:var(--kimi-color-text-primary);background:var(--kimi-color-text-primary);color:var(--kimi-color-surface);font-weight:500}.kimi-chip:is(.is-selected,[aria-pressed=true],[aria-selected=true]):hover:not(:disabled){border-color:var(--kimi-color-text-primary);background:var(--kimi-color-text-primary);color:var(--kimi-color-surface)}.kimi-segmented{display:inline-flex;gap:2px;padding:2px;border:1px solid var(--kimi-color-border);border-radius:var(--kimi-radius-input)}.kimi-segmented>.kimi-chip{border-color:transparent;border-radius:var(--kimi-radius-button)}.kimi-switch{position:relative;inline-size:36px;block-size:20px;flex:none;margin:0;appearance:none;border:1px solid var(--kimi-color-border);border-radius:var(--kimi-radius-full);background:var(--kimi-color-surface-muted);cursor:pointer;transition:background-color var(--t-fast) var(--ease-out)}.kimi-switch:after{position:absolute;inset-block-start:2px;inset-inline-start:2px;inline-size:14px;block-size:14px;border:1px solid var(--kimi-color-border);border-radius:var(--kimi-radius-full);background:var(--kimi-color-surface);content:"";transition:transform var(--t-fast) var(--ease-out)}.kimi-switch:checked{background:var(--kimi-color-text-primary)}.kimi-switch:checked:after{border-color:transparent;background:var(--kimi-color-surface);transform:translate(16px)}.kimi-field{display:grid;gap:var(--kimi-space-1)}.kimi-label{color:var(--kimi-color-text-secondary);font-size:14px;line-height:22px}.kimi-input,.kimi-select,.kimi-textarea{inline-size:100%;padding:var(--kimi-space-2) var(--kimi-space-3);border:1px solid var(--kimi-color-border);border-radius:var(--kimi-radius-input);outline:none;background:transparent;color:var(--kimi-color-text-primary);font-size:14px;line-height:20px;transition:border-color var(--t-fast) var(--ease-out)}.kimi-input:focus,.kimi-select:focus,.kimi-textarea:focus{border-color:var(--kimi-color-text-primary)}.kimi-range{inline-size:100%;accent-color:var(--kimi-color-text-primary);cursor:pointer}.kimi-status{display:inline-flex;align-items:center;padding:var(--kimi-space-1) var(--kimi-space-3);border-radius:var(--kimi-radius-chip);font-size:13px;line-height:18px}.kimi-status--positive{background:color-mix(in srgb,var(--kimi-color-positive) 12%,transparent);color:var(--kimi-color-positive)}.kimi-status--warning{background:color-mix(in srgb,var(--kimi-color-warning) 15%,transparent);color:var(--kimi-color-warning)}.kimi-status--danger{background:color-mix(in srgb,var(--kimi-color-danger) 12%,transparent);color:var(--kimi-color-danger)}.kimi-status--accent{background:color-mix(in srgb,var(--kimi-color-accent) 12%,transparent);color:var(--kimi-color-accent)}.kimi-table{inline-size:100%;border-collapse:collapse;font-size:14px;line-height:22px}.kimi-table th{padding:var(--kimi-space-2) var(--kimi-space-3);border-block-end:1px solid var(--kimi-color-border);color:var(--kimi-color-text-secondary);font-weight:500;text-align:start}.kimi-table td{padding:var(--kimi-space-2) var(--kimi-space-3);border-block-end:1px solid var(--kimi-color-border);font-variant-numeric:tabular-nums}.kimi-table .kimi-number{text-align:end}.kimi-row,.kimi-stack,.kimi-grid{min-inline-size:0}.kimi-row{display:flex;align-items:center;gap:var(--kimi-space-2);flex-wrap:wrap}.kimi-stack{display:flex;flex-direction:column;gap:var(--kimi-space-2)}.kimi-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(120px,100%),1fr));gap:var(--kimi-space-3)}.kimi-panel{padding:var(--kimi-space-4);border:1px solid var(--kimi-color-border);border-radius:var(--kimi-radius-panel);background:transparent}.kimi-row-actions{opacity:0;pointer-events:none;transition:opacity var(--t-fast) var(--ease-out)}:where(.kimi-row,.kimi-table tr):is(:hover,:focus-within) .kimi-row-actions{opacity:1;pointer-events:auto}svg{color:inherit}svg text{font-family:var(--kimi-font-sans)}.kimi-svg-text-primary{color:var(--kimi-color-text-primary)}.kimi-svg-text-secondary{color:var(--kimi-color-text-secondary)}.kimi-svg-grid{color:var(--kimi-color-text-quaternary)}.kimi-svg-chart-1{color:var(--kimi-chart-1)}.kimi-svg-chart-2{color:var(--kimi-chart-2)}.kimi-svg-chart-3{color:var(--kimi-chart-3)}.kimi-svg-chart-4{color:var(--kimi-chart-4)}.kimi-svg-chart-5{color:var(--kimi-chart-5)}@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation-duration:.01ms!important;animation-iteration-count:1!important;scroll-behavior:auto!important;transition-duration:.01ms!important}}',Kx={light:{"--kimi-chart-1":t(838),"--kimi-chart-2":t(731),"--kimi-chart-3":t(584),"--kimi-chart-4":t(888),"--kimi-chart-5":t(396)},dark:{"--kimi-chart-1":"#1a88ff","--kimi-chart-2":"#ff4756","--kimi-chart-3":t(935),"--kimi-chart-4":t(1028),"--kimi-chart-5":t(508)}},Yx={"--kimi-space-1":t(688),"--kimi-space-2":t(830),"--kimi-space-3":t(632),"--kimi-space-4":t(547),"--kimi-space-5":t(323),"--kimi-space-6":t(913),"--kimi-space-7":t(642),"--kimi-radius-small":t(688),"--kimi-radius-chip":t(362),"--kimi-radius-button":"8px","--kimi-radius-input":"10px","--kimi-radius-panel":"12px","--kimi-radius-large":t(547),"--kimi-radius-full":t(519)},Xx={"--t-micro":t(350),"--t-fast":t(611),"--t-normal":t(577),"--t-slow":t(494),"--ease-out":t(719),"--ease-in":t(376),"--ease-standard":t(832)},i9={"--kimi-color-text-primary":t(942),"--kimi-color-text-secondary":t(353),"--kimi-color-text-tertiary":"--Labels-Tertiary","--kimi-color-text-quaternary":t(335),"--kimi-color-surface":t(578),"--kimi-color-surface-muted":t(979),"--kimi-color-surface-raised":"--BgGp-Secondary","--kimi-color-surface-strong":t(1012),"--kimi-color-border":t(465),"--kimi-color-accent":t(441),"--kimi-color-danger":t(929),"--kimi-color-positive":t(934),"--kimi-color-warning":t(344),"--kimi-color-on-accent":t(319)},r9={"--kimi-brand-blue":"--kimi-color-accent","--color-text-primary":t(817),"--color-text-secondary":t(531),"--color-background-primary":t(729),"--color-background-secondary":t(837),"--color-border-tertiary":t(797),"--color-accent":t(650),"--color-danger":t(1e3)},o9={light:{"--kimi-color-text-primary":t(604),"--kimi-color-text-secondary":t(972),"--kimi-color-text-tertiary":t(800),"--kimi-color-text-quaternary":t(560),"--kimi-color-surface":t(743),"--kimi-color-surface-muted":t(827),"--kimi-color-surface-raised":"#ffffff","--kimi-color-surface-strong":"rgba(0,0,0,0.05)","--kimi-color-border":t(720),"--kimi-color-accent":t(838),"--kimi-color-danger":"#ff3849","--kimi-color-positive":t(638),"--kimi-color-warning":t(533),"--kimi-color-on-accent":t(743)},dark:{"--kimi-color-text-primary":t(579),"--kimi-color-text-secondary":t(620),"--kimi-color-text-tertiary":t(989),"--kimi-color-text-quaternary":t(734),"--kimi-color-surface":t(603),"--kimi-color-surface-muted":t(733),"--kimi-color-surface-raised":"#1f1f1f","--kimi-color-surface-strong":t(410),"--kimi-color-border":t(938),"--kimi-color-accent":"#1a88ff","--kimi-color-danger":"#ff4756","--kimi-color-positive":t(638),"--kimi-color-warning":t(683),"--kimi-color-on-accent":t(743)}},l9={"--kimi-font-sans":t(1025),"--kimi-font-mono":t(804),"--kimi-font-serif":t(1032)};function c9(e,x){const n=t,a={...o9[x],...l9,...Yx,...Xx};for(const[l,r]of Object[n(414)](i9)){const d=e[n(974)](r)[n(966)]();d[n(735)]>0&&(a[l]=d)}for(const[l,r]of Object[n(414)](r9))a[l]=a[r]??"";a[n(749)]=a[n(616)]??"",a["--font-mono"]=a[n(338)]??"";for(const[l,r]of Object.entries(Kx[x]))a[l]=e[n(974)](l).trim()||r;return a}function X2(e){const x=t;return Object[x(414)](e)[x(948)](([n,a])=>/^--[A-Za-z0-9_-]+$/u[x(466)](n)&&a[x(966)]().length>0)[x(558)](([n,a])=>n+":"+a.trim()[x(1049)](/</gu,"\\3c ")+";")[x(562)]("")}function d9(e,x){const n=t;return[":root{color-scheme:"+e+";"+X2(Yx)+X2(Xx)+X2(Kx[e])+X2(x)+"}",n(932),n(540)+n9+`
button[data-slot]{min-block-size:0}
}`][n(562)](`
`)}const s9=300,u9=220,f9=760,C9=500;function p9(){const e=t;return(e(419)+s9+e(643)+u9+e(598)+f9+e(674)+C9+e(590))[e(966)]()}const m9={viewBox:t(774),body:t(548)},v9={viewBox:t(774),body:'<path d="M9.28994 4.9254C9.6436 4.57613 9.64716 4.00629 9.29789 3.65263C8.94862 3.29897 8.37878 3.29541 8.02512 3.64468L5.91339 5.7302L5.16642 4.95867C4.82067 4.60156 4.2509 4.59234 3.89379 4.93809C3.53668 5.28383 3.52747 5.8536 3.87321 6.21071L5.25245 7.6353C5.41956 7.8079 5.64874 7.90653 5.88897 7.90922C6.1292 7.91191 6.36053 7.81845 6.53146 7.64963L9.28994 4.9254Z" fill="currentColor"/><path d="M12 5.10001C11.503 5.10001 11.1 5.50295 11.1 6.00001C11.1 6.49706 11.503 6.90001 12 6.90001L19.9965 6.90001C20.4935 6.90001 20.8965 6.49706 20.8965 6.00001C20.8965 5.50295 20.4935 5.10001 19.9965 5.10001L12 5.10001Z" fill="currentColor"/><path d="M12 11.1C11.503 11.1 11.1 11.5029 11.1 12C11.1 12.4971 11.503 12.9 12 12.9H19.9965C20.4935 12.9 20.8965 12.4971 20.8965 12C20.8965 11.5029 20.4935 11.1 19.9965 11.1L12 11.1Z" fill="currentColor"/><path d="M11.1 18C11.1 17.5029 11.503 17.1 12 17.1L19.9965 17.1C20.4935 17.1 20.8965 17.5029 20.8965 18C20.8965 18.4971 20.4935 18.9 19.9965 18.9H12C11.503 18.9 11.1 18.4971 11.1 18Z" fill="currentColor"/><path d="M9.29789 9.77043C9.64716 10.1241 9.6436 10.6939 9.28994 11.0432L6.53146 13.7674C6.36053 13.9362 6.1292 14.0297 5.88897 14.027C5.64874 14.0243 5.41956 13.9257 5.25245 13.7531L3.87321 12.3285C3.52747 11.9714 3.53668 11.4016 3.89379 11.0559C4.2509 10.7101 4.82067 10.7194 5.16642 11.0765L5.91339 11.848L8.02512 9.76248C8.37878 9.41321 8.94862 9.41677 9.29789 9.77043Z" fill="currentColor"/><path d="M9.29789 15.7434C9.64716 16.0971 9.6436 16.6669 9.28994 17.0162L6.53146 19.7404C6.36053 19.9092 6.1292 20.0027 5.88897 20C5.64874 19.9973 5.41956 19.8987 5.25245 19.7261L3.87321 18.3015C3.52747 17.9444 3.53668 17.3746 3.89379 17.0289C4.2509 16.6831 4.82067 16.6923 5.16642 17.0494L5.91339 17.821L8.02512 15.7355C8.37878 15.3862 8.94862 15.3898 9.29789 15.7434Z" fill="currentColor"/>'},h9={viewBox:t(774),body:t(507)},b9={viewBox:t(774),body:t(522)},g9={viewBox:t(774),body:t(544)},y9={viewBox:t(774),body:t(480)},w9={viewBox:t(774),body:t(373)},_9={viewBox:t(774),body:'<path fill-rule="evenodd" clip-rule="evenodd" d="M3.16851 9.84439C3.02921 9.50808 3.10621 9.12098 3.36361 8.86358L7.86361 4.36358C8.21508 4.01211 8.78493 4.01211 9.1364 4.36358C9.48787 4.71505 9.48787 5.2849 9.1364 5.63637L6.17279 8.59998H20C20.4971 8.59998 20.9 9.00292 20.9 9.49998C20.9 9.99703 20.4971 10.4 20 10.4H4C3.63599 10.4 3.30781 10.1807 3.16851 9.84439Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M20.8315 14.1556C20.9708 14.4919 20.8938 14.879 20.6364 15.1364L16.1364 19.6364C15.7849 19.9878 15.2151 19.9878 14.8636 19.6364C14.5121 19.2849 14.5121 18.7151 14.8636 18.3636L17.8272 15.4H4C3.50294 15.4 3.1 14.997 3.1 14.5C3.1 14.0029 3.50294 13.6 4 13.6H20C20.364 13.6 20.6922 13.8193 20.8315 14.1556Z" fill="currentColor"/>'},L9={viewBox:t(774),body:t(657)},k9={viewBox:t(774),body:t(654)},I9={viewBox:t(774),body:t(570)},H9={viewBox:t(774),body:t(1003)},M9={viewBox:t(774),body:t(931)},V9={viewBox:t(774),body:'<path d="M16.5293 15.0596C16.9496 15.1021 17.2772 15.4572 17.2773 15.8887C17.2773 16.3202 16.9497 16.6753 16.5293 16.7178L16.4443 16.7217H12C11.5399 16.7216 11.167 16.3488 11.167 15.8887C11.1671 15.4286 11.54 15.0558 12 15.0557H16.4443L16.5293 15.0596Z" fill="currentColor"/><path d="M6.96582 7.52246C7.27077 7.21751 7.75375 7.1983 8.08105 7.46484L8.14453 7.52246L10.8232 10.2002C11.5102 10.8872 11.5102 12.0014 10.8232 12.6885L8.14453 15.3672L8.08105 15.4248C7.75377 15.6913 7.27075 15.6721 6.96582 15.3672C6.66114 15.0621 6.64234 14.5791 6.90918 14.252L6.96582 14.1885L9.64453 11.5098C9.68057 11.4736 9.68062 11.415 9.64453 11.3789L6.96582 8.7002C6.64116 8.37488 6.6411 7.84774 6.96582 7.52246Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M17 3.09961C19.1539 3.09966 20.9004 4.84612 20.9004 7V17C20.9004 19.1539 19.1539 20.9003 17 20.9004H7C4.84609 20.9004 3.09961 19.1539 3.09961 17V7C3.09961 4.84609 4.84609 3.09961 7 3.09961H17ZM7 4.90039C5.8402 4.90039 4.90039 5.8402 4.90039 7V17C4.90039 18.1598 5.8402 19.0996 7 19.0996H17C18.1598 19.0996 19.0996 18.1598 19.0996 17V7C19.0996 5.84024 18.1598 4.90044 17 4.90039H7Z" fill="currentColor"/>'},S9={viewBox:t(774),body:t(501)},Z9={viewBox:t(774),body:'<path d="M11.9004 2.19995C17.3678 2.20016 21.7998 6.63285 21.7998 12.1003C21.7996 17.5677 17.3677 21.9995 11.9004 21.9998H3.80078C2.72946 21.9996 2.00334 20.9089 2.41699 19.9207L3.49805 17.3386C2.54871 15.8189 2.00007 14.0226 2 12.1003C2 6.63272 6.43277 2.19995 11.9004 2.19995ZM11.9004 3.99976C7.42688 3.99976 3.7998 7.62684 3.7998 12.1003C3.79989 13.8228 4.33669 15.4175 5.25195 16.7292L5.53516 17.1345L4.25195 20.2H11.8994C16.3727 20.1999 19.9998 16.5736 20 12.1003C20 7.62697 16.3737 3.99997 11.9004 3.99976ZM8.9541 10.8005C9.75473 10.8006 10.4041 11.4491 10.4043 12.2498C10.4043 13.0505 9.75482 13.6998 8.9541 13.7C8.15329 13.7 7.50391 13.0506 7.50391 12.2498C7.50406 11.4491 8.15339 10.8005 8.9541 10.8005ZM15.1533 10.8005C15.9539 10.8006 16.6034 11.4491 16.6035 12.2498C16.6035 13.0505 15.954 13.6998 15.1533 13.7C14.3525 13.7 13.7031 13.0506 13.7031 12.2498C13.7033 11.4491 14.3526 10.8005 15.1533 10.8005Z" fill="currentColor"/>'},E9={viewBox:t(774),body:'<g clip-path="url(#clip0_12787_15678)"><rect x="18.5" y="4.5" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="17.5" y="2.5" width="1" height="11" transform="rotate(90 17.5 2.5)" fill="currentColor" fill-opacity="0.9"/><rect x="18.5" y="19.5" width="1" height="1" transform="rotate(90 18.5 19.5)" fill="currentColor" fill-opacity="0.9"/><rect x="4.5" y="5.5" width="1" height="1" transform="rotate(90 4.5 5.5)" fill="currentColor" fill-opacity="0.9"/><rect x="20.5" y="17.5" width="1" height="1" transform="rotate(90 20.5 17.5)" fill="currentColor" fill-opacity="0.9"/><rect x="5.5" y="4.5" width="1" height="1" transform="rotate(90 5.5 4.5)" fill="currentColor" fill-opacity="0.9"/><rect x="7" y="11" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="6" y="11" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="7" y="12" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="8" y="12" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="8" y="13" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="9" y="13" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="9" y="14" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="10" y="14" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="10" y="15" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="11" y="13" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="11" y="14" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="12" y="12" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="12" y="13" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="13" y="11" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="13" y="12" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="14" y="10" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="14" y="11" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="15" y="9" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="15" y="10" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="16" y="8" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="16" y="9" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="17" y="8" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="5.5" y="3.5" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="18.5" y="18.5" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="6.5" y="20.5" width="11" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="3.5" y="17.5" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="4.5" y="18.5" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="5.5" y="19.5" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="2.5" y="6.5" width="1" height="11" fill="currentColor" fill-opacity="0.9"/><rect x="19.5" y="5.5" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="20.5" y="6.5" width="1" height="11" fill="currentColor" fill-opacity="0.9"/><rect x="17.5" y="3.5" width="1" height="1" fill="currentColor" fill-opacity="0.9"/></g><defs><clipPath id="clip0_12787_15678"><rect width="24" height="24" fill="white"/></clipPath></defs>'},B9={viewBox:t(774),body:'<path fill-rule="evenodd" clip-rule="evenodd" d="M17 7.09961C19.1539 7.09961 20.9004 8.84609 20.9004 11V17C20.9004 19.1539 19.1539 20.9004 17 20.9004H11C8.84609 20.9004 7.09961 19.1539 7.09961 17V11C7.09961 8.84609 8.84609 7.09961 11 7.09961H17ZM11 8.90039C9.8402 8.90039 8.90039 9.8402 8.90039 11V17C8.90039 18.1598 9.8402 19.0996 11 19.0996H17C18.1598 19.0996 19.0996 18.1598 19.0996 17V11C19.0996 9.8402 18.1598 8.90039 17 8.90039H11Z" fill="currentColor"/><path d="M13 3.09961C14.4447 3.09961 15.705 3.88644 16.3779 5.0498C16.6265 5.47999 16.4789 6.03049 16.0488 6.2793C15.6186 6.52781 15.0681 6.38029 14.8193 5.9502C14.4548 5.32041 13.776 4.90039 13 4.90039H7C5.8402 4.90039 4.90039 5.8402 4.90039 7V13C4.90039 13.776 5.32041 14.4548 5.9502 14.8193C6.38029 15.0681 6.52781 15.6186 6.2793 16.0488C6.03049 16.4789 5.47999 16.6265 5.0498 16.3779C3.88644 15.705 3.09961 14.4447 3.09961 13V7C3.09961 4.84609 4.84609 3.09961 7 3.09961H13Z" fill="currentColor"/>'},A9={viewBox:t(774),body:t(792)},O9={viewBox:t(774),body:'<path d="M10.2441 3.1709C11.0067 3.02014 11.4972 3.8589 11.1953 4.5752C8.57859 10.7854 13.2146 15.4214 19.4248 12.8047C20.1411 12.5028 20.9799 12.9933 20.8291 13.7559C20.0124 17.8859 16.3697 21 12 21C7.02945 21 3.00001 16.9706 3 12C3 7.63028 6.11411 3.98763 10.2441 3.1709ZM8.99609 5.4541C6.51967 6.59266 4.7998 9.09697 4.7998 12C4.79982 15.9764 8.02356 19.2002 12 19.2002C14.903 19.2002 17.4073 17.4803 18.5459 15.0039C15.5117 15.8069 12.6488 15.1937 10.7275 13.2725C8.8063 11.3512 8.19311 8.48829 8.99609 5.4541ZM16.5 5.09961C16.9968 5.09982 17.3992 5.50324 17.3994 6V6.59961H18C18.4968 6.59982 18.8992 7.00324 18.8994 7.5C18.8992 7.99672 18.4967 8.3992 18 8.39941H17.3994V9C17.3992 9.49675 16.9967 9.8992 16.5 9.89941C16.0033 9.8992 15.5998 9.49674 15.5996 9V8.39941H15C14.5033 8.3992 14.0998 7.99672 14.0996 7.5C14.0998 7.00324 14.5032 6.59982 15 6.59961H15.5996V6C15.5998 5.50324 16.0032 5.09982 16.5 5.09961Z" fill="currentColor"/>'},D9={viewBox:t(774),body:'<path fill-rule="evenodd" clip-rule="evenodd" d="M12.0996 2C14.1963 2.00002 16.1125 2.3224 17.5371 2.87402C18.2464 3.1487 18.8793 3.49843 19.3506 3.93164C19.8228 4.36576 20.2 4.95206 20.2002 5.66895V13.9688L20.1992 13.9736L20.2002 13.9785V18.1318C20.2 18.8486 19.8228 19.4351 19.3506 19.8691C18.8793 20.3023 18.2464 20.6521 17.5371 20.9268C16.1125 21.4784 14.1963 21.8008 12.0996 21.8008C10.0032 21.8008 8.08759 21.4782 6.66309 20.9268C5.95381 20.6521 5.31994 20.3023 4.84863 19.8691C4.37651 19.4351 4.00024 18.8486 4 18.1318V5.66895C4.00015 4.95211 4.37645 4.36575 4.84863 3.93164C5.31995 3.49842 5.95375 3.14869 6.66309 2.87402C8.0876 2.32255 10.0032 2.00002 12.0996 2ZM18.3994 16.334C18.0221 16.5423 17.6065 16.7295 17.1748 16.8955C17.1589 16.9016 17.1422 16.9069 17.126 16.9121C15.7376 17.357 14.0605 17.6474 12.0996 17.6475C10.1387 17.6474 8.46166 17.357 7.07324 16.9121C7.05707 16.9069 7.04028 16.9016 7.02441 16.8955C6.59274 16.7295 6.17711 16.5422 5.7998 16.334V18.1318C5.80001 18.1769 5.82098 18.3174 6.06738 18.5439C6.31607 18.7724 6.72644 19.0211 7.3125 19.248C8.47983 19.7 10.1647 20 12.0996 20C14.0346 20 15.7194 19.7 16.8867 19.248C17.4732 19.021 17.8841 18.7725 18.1328 18.5439C18.3791 18.3175 18.3992 18.1769 18.3994 18.1318V16.334ZM18.3994 12.1797C18.022 12.3877 17.6065 12.5742 17.1748 12.7402C17.1589 12.7464 17.1422 12.7526 17.126 12.7578C15.7376 13.2027 14.0605 13.4931 12.0996 13.4932C10.1386 13.4931 8.46168 13.2027 7.07324 12.7578C7.05701 12.7526 7.04033 12.7464 7.02441 12.7402C6.93246 12.7049 6.84129 12.668 6.75098 12.6309C6.41025 12.5006 6.09127 12.359 5.7998 12.2041V13.9688C5.79995 13.99 5.81136 14.1397 6.14648 14.4082C6.47147 14.6685 6.9801 14.9371 7.65332 15.1973C8.85133 15.5775 10.3321 15.8369 12.0996 15.8369C13.8675 15.8369 15.3487 15.5777 16.5469 15.1973C17.2198 14.9372 17.7278 14.6684 18.0527 14.4082C18.3879 14.1397 18.3993 13.99 18.3994 13.9688V12.1797ZM18.3369 8.05859C18.2832 8.08757 18.229 8.11644 18.1738 8.14453C18.1338 8.16498 18.0934 8.18507 18.0527 8.20508C18.0069 8.22751 17.9607 8.24963 17.9141 8.27148C17.8598 8.29706 17.8053 8.32283 17.75 8.34766C17.7267 8.35804 17.7031 8.36768 17.6797 8.37793C17.5146 8.45061 17.3464 8.5219 17.1748 8.58789C17.159 8.59398 17.1422 8.59931 17.126 8.60449C15.7376 9.04937 14.0605 9.33983 12.0996 9.33984C10.1386 9.33982 8.46169 9.0494 7.07324 8.60449C7.05701 8.59929 7.04033 8.594 7.02441 8.58789C7.00934 8.58209 6.99453 8.57518 6.97949 8.56934C6.55215 8.41696 6.15554 8.24768 5.7998 8.05859V9.81543L5.80273 9.84473C5.81281 9.89717 5.86573 10.0387 6.14648 10.2637C6.44536 10.5031 6.90037 10.7469 7.49512 10.9873C7.54316 11.005 7.59229 11.0234 7.64258 11.041C8.84246 11.4231 10.3269 11.6846 12.0996 11.6846C13.8675 11.6846 15.3487 11.4244 16.5469 11.0439C17.2199 10.7838 17.7279 10.5151 18.0527 10.2549C18.3054 10.0525 18.374 9.91761 18.3926 9.85449L18.3994 9.81543V8.02637C18.379 8.03763 18.3575 8.04745 18.3369 8.05859ZM12.0996 3.80078C10.1646 3.8008 8.47983 4.10077 7.3125 4.55273C6.72634 4.77972 6.31605 5.02836 6.06738 5.25684C5.82051 5.48379 5.79896 5.62415 5.79883 5.66895L5.7998 5.6709C5.7998 5.69038 5.80899 5.83993 6.14648 6.11035C6.46924 6.3689 6.97318 6.63502 7.63965 6.89355C8.84008 7.27622 10.3253 7.53807 12.0996 7.53809C13.8675 7.53807 15.3487 7.27788 16.5469 6.89746C17.2198 6.63734 17.7279 6.36863 18.0527 6.1084C18.3901 5.83802 18.3994 5.68843 18.3994 5.66895C18.3993 5.62416 18.3795 5.48371 18.1328 5.25684C17.8842 5.02826 17.4732 4.77984 16.8867 4.55273C15.7194 4.10075 14.0346 3.8008 12.0996 3.80078Z" fill="currentColor"/>'},R9={viewBox:t(774),body:'<path d="M8.10001 3C8.10001 2.50294 8.50295 2.1 9.00001 2.1H15C15.4971 2.1 15.9 2.50294 15.9 3C15.9 3.49706 15.4971 3.9 15 3.9H9.00001C8.50295 3.9 8.10001 3.49706 8.10001 3Z" fill="currentColor"/><path d="M10 15.9C9.50295 15.9 9.10001 15.4971 9.10001 15L9.10001 10C9.10001 9.50294 9.50295 9.1 10 9.1C10.4971 9.1 10.9 9.50294 10.9 10L10.9 15C10.9 15.4971 10.4971 15.9 10 15.9Z" fill="currentColor"/><path d="M13.1 15C13.1 15.4971 13.5029 15.9 14 15.9C14.4971 15.9 14.9 15.4971 14.9 15L14.9 10C14.9 9.50294 14.4971 9.1 14 9.1C13.5029 9.1 13.1 9.50294 13.1 10V15Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M2.10001 6C2.10001 5.50294 2.50295 5.1 3.00001 5.1H4.99152C4.99785 5.09993 5.00417 5.09993 5.01048 5.1H18.9895C18.9958 5.09993 19.0021 5.09993 19.0085 5.1H21C21.4971 5.1 21.9 5.50294 21.9 6C21.9 6.49706 21.4971 6.9 21 6.9H19.8281L18.8448 18.6993C18.7412 19.9432 17.7013 20.9 16.4531 20.9H7.54686C6.29865 20.9 5.25881 19.9432 5.15515 18.6993L4.17188 6.9H3.00001C2.50295 6.9 2.10001 6.49706 2.10001 6ZM5.97811 6.9L18.0219 6.9L17.0511 18.5498C17.0251 18.8608 16.7652 19.1 16.4531 19.1H7.54686C7.23481 19.1 6.97485 18.8608 6.94893 18.5498L5.97811 6.9Z" fill="currentColor"/>'},W9={viewBox:t(774),body:t(455)},T9={viewBox:t(774),body:t(781)},q9={viewBox:t(774),body:t(391)},N9={viewBox:t(774),body:t(526)},P9={viewBox:t(774),body:t(664)},j9={viewBox:"0 0 24 24",body:'<path d="M12 9C13.6569 9 15 10.3431 15 12C15 13.6569 13.6569 15 12 15C10.3431 15 9 13.6569 9 12C9 10.3431 10.3431 9 12 9Z" fill="currentColor"/>'},z9={viewBox:"0 0 24 24",body:t(778)},U9={viewBox:t(774),body:t(997)},F9={viewBox:"0 0 24 24",body:'<path d="M18.0179 3.09998C18.3963 3.10003 18.7709 3.17491 19.1205 3.31971C19.4701 3.46454 19.7884 3.67614 20.056 3.94373C20.3237 4.21144 20.5362 4.52965 20.681 4.87928C20.8258 5.22887 20.8997 5.60423 20.8997 5.9828C20.8997 6.36118 20.8257 6.73591 20.681 7.08533C20.5362 7.43497 20.3237 7.75317 20.056 8.02088L17.639 10.4379L9.15756 18.9183C8.5296 19.5463 7.74274 19.992 6.8812 20.2074L4.21811 20.8734C3.91148 20.95 3.5871 20.8596 3.36362 20.6361C3.14017 20.4126 3.05063 20.0883 3.12729 19.7816L3.79233 17.1185C4.00771 16.257 4.45344 15.4701 5.08139 14.8422L15.9798 3.94373C16.5203 3.40346 17.2536 3.09998 18.0179 3.09998ZM19.0003 19.1C19.4972 19.1002 19.8997 19.5034 19.8997 20.0004C19.8995 20.4971 19.4971 20.8996 19.0003 20.8998H12.0003C11.5034 20.8998 11.1001 20.4973 11.0999 20.0004C11.0999 19.5033 11.5033 19.1 12.0003 19.1H19.0003ZM18.0179 4.89979C17.7309 4.89979 17.4553 5.01417 17.2523 5.21717L6.35385 16.1146C5.95661 16.5119 5.67469 17.01 5.53842 17.5551L5.23666 18.7631L6.44467 18.4613C6.98971 18.3251 7.48782 18.0431 7.8851 17.6459L18.7826 6.74744C18.883 6.64702 18.9635 6.52821 19.0179 6.39686C19.0723 6.26558 19.0999 6.1247 19.0999 5.9828C19.0999 5.84075 19.0723 5.69916 19.0179 5.56776C18.9635 5.43645 18.883 5.31757 18.7826 5.21717C18.6821 5.11678 18.5631 5.03716 18.432 4.9828C18.3008 4.92845 18.16 4.89983 18.0179 4.89979Z" fill="currentColor"/>'},K9={viewBox:"0 0 24 24",body:t(1001)},Y9={viewBox:t(774),body:'<path d="M11 2H13V3H11V2Z" fill="currentColor" fill-opacity="0.45"/><path d="M10 3H11V4H10V3Z" fill="currentColor" fill-opacity="0.45"/><path d="M9 4H10V6H9V4Z" fill="currentColor" fill-opacity="0.45"/><path d="M8 6H9V8H8V6Z" fill="currentColor" fill-opacity="0.45"/><path d="M11.5 7H12.5V14H11.5V7Z" fill="currentColor" fill-opacity="0.45"/><path d="M11.5 16H12.5V18H11.5V16Z" fill="currentColor" fill-opacity="0.45"/><path d="M11.5 16.5V17.5H11V16.5H11.5Z" fill="currentColor" fill-opacity="0.45"/><path d="M13 16.5V17.5H12.5V16.5H13Z" fill="currentColor" fill-opacity="0.45"/><path d="M7 8H8V10H7V8Z" fill="currentColor" fill-opacity="0.45"/><path d="M6 10H7V12H6V10Z" fill="currentColor" fill-opacity="0.45"/><path d="M5 12H6V14H5V12Z" fill="currentColor" fill-opacity="0.45"/><path d="M18 12H19V14H18V12Z" fill="currentColor" fill-opacity="0.45"/><path d="M19 14H20V16H19V14Z" fill="currentColor" fill-opacity="0.45"/><path d="M4 14H5V16H4V14Z" fill="currentColor" fill-opacity="0.45"/><path d="M3 16H4V18H3V16Z" fill="currentColor" fill-opacity="0.45"/><path d="M2 18H3V19H2V18Z" fill="currentColor" fill-opacity="0.45"/><path d="M3 19H4V20H3V19Z" fill="currentColor" fill-opacity="0.45"/><path d="M20 19H21V20H20V19Z" fill="currentColor" fill-opacity="0.45"/><path d="M21 18H22V19H21V18Z" fill="currentColor" fill-opacity="0.45"/><path d="M4 20H20V21H4V20Z" fill="currentColor" fill-opacity="0.45"/><path d="M20 16H21V18H20V16Z" fill="currentColor" fill-opacity="0.45"/><path d="M14 4H15V6H14V4Z" fill="currentColor" fill-opacity="0.45"/><path d="M15 6H16V8H15V6Z" fill="currentColor" fill-opacity="0.45"/><path d="M16 8H17V10H16V8Z" fill="currentColor" fill-opacity="0.45"/><path d="M17 10H18V12H17V10Z" fill="currentColor" fill-opacity="0.45"/><path d="M13 3H14V4H13V3Z" fill="currentColor" fill-opacity="0.45"/>'},X9={viewBox:t(774),body:t(358)},J9={viewBox:t(774),body:t(385)},G9={viewBox:t(774),body:t(635)},$9={viewBox:t(774),body:'<g clip-path="url(#clip0_4626_2033)"><path d="M18.3623 9.99976L18.209 8.48999C18.2031 8.43161 18.2004 8.37289 18.2002 8.31421C18.1988 8.31196 18.1956 8.30842 18.1904 8.30347C18.1718 8.28559 18.1302 8.26245 18.0713 8.26245H11C10.261 8.26245 9.59753 7.81016 9.32617 7.1228L8.9082 6.06421C8.88101 5.9953 8.85737 5.92501 8.83887 5.85327C8.83778 5.85099 8.833 5.84268 8.81836 5.83179C8.79454 5.81475 8.7549 5.79939 8.70605 5.80054H3.92871C3.86986 5.80054 3.82825 5.82368 3.80957 5.84155C3.80816 5.8429 3.80675 5.84428 3.80566 5.84546L4.47559 14.0955L3.62109 17.5154L5.12109 11.5154C5.34367 10.6251 6.1438 9.99977 7.06152 9.99976H18.3623ZM7.06152 11.7996C6.96976 11.7996 6.88944 11.8629 6.86719 11.9519L5.36719 17.9519C5.33598 18.078 5.43158 18.1999 5.56152 18.2H19.4385C19.5302 18.1999 19.6106 18.1376 19.6328 18.0486L21.1328 12.0486C21.1644 11.9224 21.0686 11.7996 20.9385 11.7996H7.06152ZM20.9385 9.99976C22.2396 9.99977 23.1945 11.2228 22.8789 12.4851L21.3789 18.4851C21.1563 19.3754 20.3562 19.9997 19.4385 19.9998H4.92871C4.41722 19.9998 3.92613 19.8059 3.56445 19.4597C3.20281 19.1135 3.00004 18.6436 3 18.1541L2 5.84644C2.00006 5.35711 2.20311 4.88786 2.56445 4.54175C2.92613 4.19554 3.41722 4.00073 3.92871 4.00073H8.66406C9.10133 3.99051 9.5296 4.1225 9.87793 4.37573C10.2285 4.63118 10.4767 4.99457 10.582 5.40405L11 6.46167H18.0713C18.5828 6.46167 19.0739 6.65648 19.4355 7.00269C19.7971 7.34888 20 7.81883 20 8.30835L20.1719 9.99976H20.9385Z" fill="currentColor"/></g><defs><clipPath id="clip0_4626_2033"><rect width="24" height="24" fill="white"/></clipPath></defs>'},Q9={viewBox:t(774),body:t(894)},xt={viewBox:"0 0 24 24",body:'<g clip-path="url(#clip0_6806_2892)"><g clip-path="url(#clip1_6806_2892)"><path d="M19.0015 10.0512C17.9723 6.21026 14.0243 3.93087 10.1833 4.96005L10.4858 6.08893C10.6703 6.77737 9.93033 7.34517 9.31309 6.98881L6.77954 5.52606C6.39691 5.30515 6.26581 4.81588 6.48672 4.43324L7.94946 1.8997C8.30583 1.28246 9.23056 1.40421 9.41503 2.09265L9.71747 3.22138C14.5187 1.9349 19.4537 4.78415 20.7402 9.58534C22.0266 14.3865 19.1774 19.3216 14.3762 20.608C9.57501 21.8945 4.63998 19.0453 3.35351 14.2441C2.92991 12.6632 2.95483 11.0651 3.35137 9.5881C3.48025 9.10804 3.97389 8.82335 4.45395 8.95223C4.934 9.08111 5.21869 9.57475 5.08981 10.0548C4.77308 11.2346 4.7526 12.5109 5.09217 13.7782C6.12135 17.6192 10.0694 19.8986 13.9103 18.8694C17.7513 17.8402 20.0307 13.8922 19.0015 10.0512Z" fill="currentColor"/></g><path fill-rule="evenodd" clip-rule="evenodd" d="M7.5437 10.552L8.58281 9.78899V15.8163H10.0058V8.12354H8.70879L7.5437 8.97343V10.552Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M12.0415 8.12354V12.453H13.3276L13.3809 12.3564C13.4943 12.1511 13.6133 12.0249 13.7308 11.957C13.8583 11.8868 14.0005 11.8506 14.161 11.8506C14.3553 11.8506 14.5059 11.8776 14.6194 11.9238C14.7307 11.982 14.8088 12.0552 14.8613 12.1417C14.9776 12.3654 15.0396 12.6696 15.0333 13.0663V13.0693C15.0333 13.2364 15.03 13.4087 15.0235 13.586C15.0111 13.7523 14.9779 13.9037 14.9251 14.0415L14.924 14.0448C14.8811 14.1632 14.8066 14.2588 14.6945 14.3346C14.5845 14.4077 14.4243 14.4534 14.1973 14.4535C13.9345 14.4504 13.7458 14.3855 13.6126 14.2771C13.4796 14.1689 13.3809 14.0005 13.3302 13.75L13.2999 13.6002H11.881L11.913 13.8147C12.0184 14.5206 12.2961 15.0607 12.7672 15.3999C13.2098 15.7165 13.7011 15.8765 14.2363 15.8766L14.2397 15.8765C14.6343 15.8693 14.9852 15.7777 15.2854 15.5944C15.572 15.4298 15.8011 15.2423 15.9637 15.0282C16.1437 14.8141 16.2721 14.5687 16.349 14.2943L16.3497 14.2915C16.4228 14.0139 16.4563 13.6302 16.4563 13.1496C16.4563 12.8382 16.4461 12.5722 16.4253 12.3535C16.4043 12.1371 16.3689 11.9472 16.3166 11.7865L16.3157 11.784C16.2163 11.493 16.0542 11.2368 15.8318 11.017C15.6756 10.8467 15.4766 10.707 15.2396 10.5957L15.2294 10.5916C14.9722 10.4887 14.6922 10.4348 14.3914 10.4276H14.3869C14.0314 10.4276 13.703 10.5087 13.4042 10.6702V9.54652H16.3157V8.12354H12.0415Z" fill="currentColor"/></g><defs><clipPath id="clip0_6806_2892"><rect width="24" height="24" fill="white"/></clipPath><clipPath id="clip1_6806_2892"><rect width="24" height="24" fill="white" transform="matrix(-1 0 0 1 24 0)"/></clipPath></defs>'},et={viewBox:t(774),body:t(520)},tt={viewBox:t(774),body:'<path d="M4 3.33203C4.55224 3.33203 4.99993 3.7798 5 4.33203V18.0908H20.0674C20.6195 18.0908 21.0671 18.5388 21.0674 19.0908C21.0674 19.6431 20.6197 20.0908 20.0674 20.0908H5C3.89543 20.0908 3 19.1954 3 18.0908V4.33203C3.00007 3.7798 3.44776 3.33203 4 3.33203ZM8.19922 9.28418C8.7515 9.28418 9.19922 9.73189 9.19922 10.2842V15.6045C9.19908 16.1567 8.75142 16.6045 8.19922 16.6045C7.64719 16.6043 7.19936 16.1565 7.19922 15.6045V10.2842C7.19922 9.73202 7.6471 9.28438 8.19922 9.28418ZM17.2227 6.85645C17.7748 6.85658 18.2226 7.3043 18.2227 7.85645V15.6045C18.2225 16.1566 17.7747 16.6044 17.2227 16.6045C16.6705 16.6045 16.2228 16.1566 16.2227 15.6045V7.85645C16.2227 7.30422 16.6704 6.85645 17.2227 6.85645ZM12.7109 3.96387C13.2631 3.96387 13.7107 4.41175 13.7109 4.96387V15.6035C13.7109 16.1558 13.2632 16.6035 12.7109 16.6035C12.1587 16.6035 11.7109 16.1558 11.7109 15.6035V4.96387C11.7111 4.41175 12.1588 3.96387 12.7109 3.96387Z" fill="currentColor"/>'},at={viewBox:"0 0 24 24",body:t(607)},nt={viewBox:t(774),body:t(1043)},it={viewBox:t(774),body:t(985)},rt={viewBox:t(774),body:t(980)},ot={viewBox:t(774),body:t(541)},lt={viewBox:"0 0 24 24",body:'<g clip-path="url(#clip0_4395_2246)"><path d="M12.9 1.7999C12.9 1.30285 12.4971 0.899902 12 0.899902C11.5029 0.899902 11.1 1.30285 11.1 1.7999V2.7999C11.1 3.29696 11.5029 3.6999 12 3.6999C12.4971 3.6999 12.9 3.29696 12.9 2.7999V1.7999Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M6.1 11.9999C6.1 8.7414 8.74152 6.09988 12 6.09988C15.2585 6.09988 17.9 8.7414 17.9 11.9999C17.9 15.2584 15.2585 17.8999 12 17.8999C8.74152 17.8999 6.1 15.2584 6.1 11.9999ZM12 7.89988C9.73563 7.89988 7.9 9.73551 7.9 11.9999C7.9 14.2642 9.73563 16.0999 12 16.0999C14.2644 16.0999 16.1 14.2642 16.1 11.9999C16.1 9.73551 14.2644 7.89988 12 7.89988Z" fill="currentColor"/><path d="M0.899994 11.9999C0.899994 11.5028 1.30294 11.0999 1.79999 11.0999H2.79999C3.29705 11.0999 3.69999 11.5028 3.69999 11.9999C3.69999 12.4969 3.29705 12.8999 2.79999 12.8999H1.79999C1.30294 12.8999 0.899994 12.4969 0.899994 11.9999Z" fill="currentColor"/><path d="M12 20.2991C12.4971 20.2991 12.9 20.702 12.9 21.1991V22.1991C12.9 22.6961 12.4971 23.0991 12 23.0991C11.5029 23.0991 11.1 22.6961 11.1 22.1991V21.1991C11.1 20.702 11.5029 20.2991 12 20.2991Z" fill="currentColor"/><path d="M21.2016 11.0999C20.7045 11.0999 20.3016 11.5028 20.3016 11.9999C20.3016 12.4969 20.7045 12.8999 21.2016 12.8999H22.2016C22.6986 12.8999 23.1016 12.4969 23.1016 11.9999C23.1016 11.5028 22.6986 11.0999 22.2016 11.0999H21.2016Z" fill="currentColor"/><path d="M20.1995 3.79903C20.551 4.1505 20.551 4.72035 20.1995 5.07182L19.4924 5.77893C19.141 6.1304 18.5711 6.1304 18.2196 5.77893C17.8682 5.42746 17.8682 4.85761 18.2196 4.50614L18.9268 3.79903C19.2782 3.44756 19.8481 3.44756 20.1995 3.79903Z" fill="currentColor"/><path d="M19.4942 18.2215C19.1427 17.87 18.5729 17.87 18.2214 18.2215C17.87 18.573 17.87 19.1428 18.2214 19.4943L18.9285 20.2014C19.28 20.5529 19.8498 20.5529 20.2013 20.2014C20.5528 19.8499 20.5528 19.2801 20.2013 18.9286L19.4942 18.2215Z" fill="currentColor"/><path d="M5.78079 18.2213C6.13227 18.5727 6.13227 19.1426 5.78079 19.4941L5.07369 20.2012C4.72222 20.5526 4.15237 20.5526 3.8009 20.2012C3.44942 19.8497 3.44942 19.2798 3.8009 18.9284L4.508 18.2213C4.85947 17.8698 5.42932 17.8698 5.78079 18.2213Z" fill="currentColor"/><path d="M5.07077 3.79912C4.7193 3.44764 4.14945 3.44764 3.79798 3.79912C3.4465 4.15059 3.4465 4.72044 3.79798 5.07191L4.50508 5.77901C4.85655 6.13049 5.4264 6.13049 5.77787 5.77902C6.12935 5.42754 6.12935 4.85769 5.77787 4.50622L5.07077 3.79912Z" fill="currentColor"/></g><defs><clipPath id="clip0_4395_2246"><rect width="24" height="24" fill="white"/></clipPath></defs>'},ct={viewBox:"0 0 24 24",body:t(684)},dt={viewBox:t(774),body:t(1011)},st={viewBox:"0 0 24 24",body:'<path fill-rule="evenodd" clip-rule="evenodd" d="M3.97427 8.06961C4.99348 7.33581 6.18946 7.1 7.00001 7.1H9.00001C9.49706 7.1 9.90001 7.50294 9.90001 8C9.90001 8.49706 9.49706 8.9 9.00001 8.9H7.00001C6.47755 8.9 5.67353 9.06419 5.02599 9.53039C4.42434 9.96356 3.90001 10.6934 3.90001 12C3.90001 13.3066 4.42434 14.0364 5.02599 14.4696C5.67353 14.9358 6.47755 15.1 7.00001 15.1H9.00001C9.49706 15.1 9.90001 15.5029 9.90001 16C9.90001 16.4971 9.49706 16.9 9.00001 16.9H7.00001C6.18946 16.9 4.99348 16.6642 3.97427 15.9304C2.90917 15.1636 2.10001 13.8934 2.10001 12C2.10001 10.1066 2.90917 8.83644 3.97427 8.06961ZM14.1 8C14.1 7.50294 14.5029 7.1 15 7.1H17C17.8105 7.1 19.0065 7.33581 20.0257 8.06961C21.0908 8.83644 21.9 10.1066 21.9 12C21.9 13.8934 21.0908 15.1636 20.0257 15.9304C19.0065 16.6642 17.8105 16.9 17 16.9H15C14.5029 16.9 14.1 16.4971 14.1 16C14.1 15.5029 14.5029 15.1 15 15.1H17C17.5225 15.1 18.3265 14.9358 18.974 14.4696C19.5757 14.0364 20.1 13.3066 20.1 12C20.1 10.6934 19.5757 9.96356 18.974 9.53039C18.3265 9.06419 17.5225 8.9 17 8.9H15C14.5029 8.9 14.1 8.49706 14.1 8ZM7.10001 12C7.10001 11.5029 7.50295 11.1 8.00001 11.1H16C16.4971 11.1 16.9 11.5029 16.9 12C16.9 12.4971 16.4971 12.9 16 12.9H8.00001C7.50295 12.9 7.10001 12.4971 7.10001 12Z" fill="currentColor"/>'},ut={viewBox:"0 0 24 24",body:'<path fill-rule="evenodd" clip-rule="evenodd" d="M4.10001 5.99998C4.10001 5.50292 4.50295 5.09998 5.00001 5.09998H19C19.4971 5.09998 19.9 5.50292 19.9 5.99998C19.9 6.49703 19.4971 6.89998 19 6.89998H5.00001C4.50295 6.89998 4.10001 6.49703 4.10001 5.99998ZM4.10001 12C4.10001 11.5029 4.50295 11.1 5.00001 11.1H19C19.4971 11.1 19.9 11.5029 19.9 12C19.9 12.497 19.4971 12.9 19 12.9H5.00001C4.50295 12.9 4.10001 12.497 4.10001 12ZM4.10001 18C4.10001 17.5029 4.50295 17.1 5.00001 17.1H19C19.4971 17.1 19.9 17.5029 19.9 18C19.9 18.497 19.4971 18.9 19 18.9H5.00001C4.50295 18.9 4.10001 18.497 4.10001 18Z" fill="currentColor"/>'},ft={viewBox:t(774),body:'<g clip-path="url(#clip0_3682_3045)"><path fill-rule="evenodd" clip-rule="evenodd" d="M2.09998 11.9999C2.09998 6.53223 6.53235 2.09985 12 2.09985C13.5789 2.09985 15.0739 2.47013 16.4005 3.12942C16.8456 3.35063 17.0271 3.89079 16.8059 4.33591C16.5847 4.78103 16.0445 4.96254 15.5994 4.74133C14.5162 4.20299 13.2948 3.89985 12 3.89985C7.52646 3.89985 3.89998 7.52634 3.89998 11.9999C3.89998 16.4734 7.52646 20.0998 12 20.0998C16.4734 20.0998 20.1 16.4734 20.1 11.9999C20.1 11.6949 20.0832 11.3943 20.0505 11.0989C19.9958 10.6049 20.3519 10.16 20.846 10.1053C21.34 10.0506 21.7848 10.4067 21.8395 10.9008C21.8796 11.2621 21.9 11.6288 21.9 11.9999C21.9 17.4675 17.4675 21.8998 12 21.8998C6.53236 21.8998 2.09998 17.4675 2.09998 11.9999ZM21.6364 4.36345C21.9878 4.71492 21.9878 5.28477 21.6364 5.63624L12.6364 14.6363C12.4676 14.805 12.2387 14.8999 12 14.8999C11.7613 14.8999 11.5324 14.805 11.3636 14.6363L8.36358 11.6362C8.01211 11.2848 8.01211 10.7149 8.36358 10.3634C8.71506 10.012 9.2849 10.012 9.63637 10.3635L12 12.7271L20.3636 4.36345C20.715 4.01198 21.2849 4.01198 21.6364 4.36345Z" fill="currentColor"/></g><defs><clipPath id="clip0_3682_3045"><rect width="24" height="24" fill="white"/></clipPath></defs>'},Ct={viewBox:"0 0 24 24",body:t(854)},pt={viewBox:t(774),body:t(710)},mt={viewBox:"0 0 24 24",body:t(993)},vt={viewBox:t(774),body:t(432)},ht={viewBox:t(774),body:t(659)},bt={viewBox:t(774),body:t(761)},gt={viewBox:t(774),body:'<path d="M17 11.0996C17.4971 11.0996 17.9004 11.5029 17.9004 12C17.9004 12.4971 17.4971 12.9004 17 12.9004H7C6.50294 12.9004 6.09961 12.4971 6.09961 12C6.09961 11.5029 6.50294 11.0996 7 11.0996H17Z" fill="currentColor"/>'},yt={viewBox:t(774),body:'<path d="M14 16.1006C14.497 16.1006 14.9003 16.503 14.9004 17C14.9004 17.497 14.497 17.9004 14 17.9004H10C9.50294 17.9004 9.09961 17.4971 9.09961 17C9.09966 16.503 9.50298 16.1006 10 16.1006H14Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M16 2.09961C18.1539 2.09961 19.9004 3.84609 19.9004 6V18C19.9004 20.1539 18.1539 21.9004 16 21.9004H8C5.84609 21.9004 4.09961 20.1539 4.09961 18V6C4.09961 3.84609 5.84609 2.09961 8 2.09961H16ZM8 3.90039C6.8402 3.90039 5.90039 4.8402 5.90039 6V18C5.90039 19.1598 6.8402 20.0996 8 20.0996H16C17.1598 20.0996 18.0996 19.1598 18.0996 18V6C18.0996 4.8402 17.1598 3.90039 16 3.90039H8Z" fill="currentColor"/>'},wt={viewBox:"0 0 24 24",body:t(399)},_t={viewBox:t(774),body:t(371)},Lt={viewBox:t(774),body:'<path d="M9.28994 4.9254C9.6436 4.57613 9.64716 4.00629 9.29789 3.65263C8.94862 3.29897 8.37878 3.29541 8.02512 3.64468L5.91339 5.7302L5.16642 4.95867C4.82067 4.60156 4.2509 4.59234 3.89379 4.93809C3.53668 5.28383 3.52747 5.8536 3.87321 6.21071L5.25245 7.6353C5.41956 7.8079 5.64874 7.90653 5.88897 7.90922C6.1292 7.91191 6.36053 7.81845 6.53146 7.64963L9.28994 4.9254Z" fill="currentColor"/><path d="M12 5.10001C11.503 5.10001 11.1 5.50295 11.1 6.00001C11.1 6.49706 11.503 6.90001 12 6.90001L19.9965 6.90001C20.4935 6.90001 20.8965 6.49706 20.8965 6.00001C20.8965 5.50295 20.4935 5.10001 19.9965 5.10001L12 5.10001Z" fill="currentColor"/><path d="M12 11.1C11.503 11.1 11.1 11.5029 11.1 12C11.1 12.4971 11.503 12.9 12 12.9H19.9965C20.4935 12.9 20.8965 12.4971 20.8965 12C20.8965 11.5029 20.4935 11.1 19.9965 11.1L12 11.1Z" fill="currentColor"/><path d="M11.1 18C11.1 17.5029 11.503 17.1 12 17.1L19.9965 17.1C20.4935 17.1 20.8965 17.5029 20.8965 18C20.8965 18.4971 20.4935 18.9 19.9965 18.9H12C11.503 18.9 11.1 18.4971 11.1 18Z" fill="currentColor"/><path d="M9.29789 9.77043C9.64716 10.1241 9.6436 10.6939 9.28994 11.0432L6.53146 13.7674C6.36053 13.9362 6.1292 14.0297 5.88897 14.027C5.64874 14.0243 5.41956 13.9257 5.25245 13.7531L3.87321 12.3285C3.52747 11.9714 3.53668 11.4016 3.89379 11.0559C4.2509 10.7101 4.82067 10.7194 5.16642 11.0765L5.91339 11.848L8.02512 9.76248C8.37878 9.41321 8.94862 9.41677 9.29789 9.77043Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M6.58866 15.2965C5.09554 15.2965 3.88513 16.5069 3.88513 18C3.88513 19.4931 5.09554 20.7035 6.58866 20.7035C8.08178 20.7035 9.29219 19.4931 9.29219 18C9.29219 16.5069 8.08178 15.2965 6.58866 15.2965ZM5.68513 18C5.68513 17.501 6.08966 17.0965 6.58866 17.0965C7.08767 17.0965 7.49219 17.501 7.49219 18C7.49219 18.499 7.08767 18.9035 6.58866 18.9035C6.08966 18.9035 5.68513 18.499 5.68513 18Z" fill="currentColor"/>'},kt={viewBox:t(774),body:t(908)},It={viewBox:"0 0 24 24",body:'<path fill-rule="evenodd" clip-rule="evenodd" d="M20.4 10.9214C20.4 11.16 20.3052 11.389 20.1364 11.5577L15.6565 16.0377C15.305 16.3891 14.7352 16.3891 14.3837 16.0377C14.0322 15.6862 14.0322 15.1163 14.3837 14.7649L17.3272 11.8214H6C4.8402 11.8214 3.9 12.7616 3.9 13.9214V16.4598C3.9 16.9569 3.49706 17.3598 3 17.3598C2.50294 17.3598 2.1 16.9569 2.1 16.4598V13.9214C2.1 11.7674 3.84609 10.0214 6 10.0214H17.3272L14.3837 7.07784C14.0322 6.72637 14.0322 6.15652 14.3837 5.80505C14.7352 5.45358 15.305 5.45357 15.6565 5.80505L20.1364 10.285C20.3052 10.4537 20.4 10.6827 20.4 10.9214Z" fill="currentColor"/>'},Ht={viewBox:t(774),body:t(538)},Mt={viewBox:t(774),body:t(449)},Vt={viewBox:"0 0 24 24",body:t(790)},St={viewBox:t(774),body:t(880)},Zt={viewBox:"0 0 24 24",body:t(467)},Et={viewBox:t(774),body:t(588)},Bt={viewBox:"0 0 24 24",body:t(714)},At={viewBox:t(774),body:t(409)},Ot={viewBox:t(774),body:t(472)},Dt={viewBox:t(774),body:t(587)},Rt={viewBox:t(774),body:t(658)},Wt={viewBox:t(774),body:'<path fill-rule="evenodd" clip-rule="evenodd" d="M21.4387 12.814C21.788 12.4622 21.787 11.8941 21.4364 11.5436L15.8979 6.0051C15.5464 5.65363 14.9766 5.65363 14.6251 6.0051C14.2737 6.35657 14.2737 6.92642 14.6251 7.27789L18.6272 11.28H2.79998C2.30293 11.28 1.89998 11.6829 1.89998 12.18C1.89998 12.677 2.30293 13.08 2.79998 13.08H18.6382L14.6228 17.1245C14.2726 17.4772 14.2747 18.0471 14.6274 18.3973C14.9802 18.7475 15.55 18.7454 15.9002 18.3927L21.4387 12.814Z" fill="currentColor"/>'},Tt={viewBox:t(774),body:'<path fill-rule="evenodd" clip-rule="evenodd" d="M17 3.8H7C5.78497 3.8 4.8 4.78497 4.8 6V15.7647C4.8 16.574 5.24438 17.318 5.95698 17.7017L10.957 20.394C11.6081 20.7446 12.3919 20.7446 13.043 20.394L18.043 17.7017C18.7556 17.318 19.2 16.574 19.2 15.7647V6C19.2 4.78497 18.215 3.8 17 3.8ZM7 2C4.79086 2 3 3.79086 3 6V15.7647C3 17.2362 3.80796 18.5889 5.1036 19.2866L10.1036 21.9789C11.2875 22.6164 12.7125 22.6164 13.8964 21.9789L18.8964 19.2866C20.192 18.5889 21 17.2362 21 15.7647V6C21 3.79086 19.2091 2 17 2H7Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M16.7248 8.63051C17.0763 8.98198 17.0763 9.55183 16.7248 9.9033L11.7627 14.8654C11.4113 15.2169 10.8414 15.2169 10.4899 14.8654L7.81839 12.1939C7.46692 11.8424 7.46691 11.2726 7.81839 10.9211C8.16986 10.5696 8.7397 10.5696 9.09118 10.9211L11.1263 12.9562L15.4521 8.63051C15.8035 8.27904 16.3734 8.27904 16.7248 8.63051Z" fill="currentColor"/>'},qt={viewBox:"0 0 24 24",body:t(500)},Nt={viewBox:t(774),body:t(709)},Pt={viewBox:t(774),body:t(780)},jt={viewBox:"0 0 24 24",body:t(404)},zt={viewBox:t(774),body:t(485)},Ut={viewBox:t(774),body:t(747)},Ft={viewBox:t(774),body:t(721)},Kt={viewBox:"0 0 24 24",body:'<path fill-rule="evenodd" clip-rule="evenodd" d="M7.78027 8.90405C7.5 9.45411 7.5 10.1742 7.5 11.6144V12.3856C7.5 13.8258 7.5 14.5459 7.78027 15.096C8.02681 15.5798 8.42019 15.9732 8.90405 16.2197C9.45411 16.5 10.1742 16.5 11.6144 16.5H12.3856C13.8258 16.5 14.5459 16.5 15.096 16.2197C15.5798 15.9732 15.9732 15.5798 16.2197 15.096C16.5 14.5459 16.5 13.8258 16.5 12.3856V11.6144C16.5 10.1742 16.5 9.45411 16.2197 8.90405C15.9732 8.42019 15.5798 8.02681 15.096 7.78027C14.5459 7.5 13.8258 7.5 12.3856 7.5H11.6144C10.1742 7.5 9.45411 7.5 8.90405 7.78027C8.42019 8.02681 8.02681 8.42019 7.78027 8.90405Z" fill="currentColor"/>'},Yt={viewBox:"0 0 24 24",body:t(521)},Xt={viewBox:t(774),body:t(382)},Jt={viewBox:"0 0 24 24",body:t(502)},Gt={viewBox:t(774),body:'<path fill-rule="evenodd" clip-rule="evenodd" d="M18.9893 6.60743C20.5897 6.60757 21.8877 7.8926 21.8877 9.47736C21.8877 10.7416 21.0607 11.8129 19.9141 12.1955V14.257C19.914 15.8428 18.6152 17.1288 17.0137 17.1289H12.8438V20.1381C12.8437 20.6301 12.4412 21.0293 11.9443 21.0296C11.4473 21.0296 11.044 20.6302 11.0439 20.1381V16.4356C11.0441 15.8343 11.5363 15.3461 12.1436 15.3458H17.0137C17.6211 15.3457 18.1133 14.8585 18.1133 14.257V12.2129C16.9408 11.8451 16.0909 10.7598 16.0908 9.47736C16.0908 7.89251 17.3887 6.60743 18.9893 6.60743ZM18.9893 8.38953C18.3828 8.38953 17.8906 8.87684 17.8906 9.47736C17.8907 10.0778 18.3828 10.5642 18.9893 10.5642C19.5956 10.5641 20.0869 10.0777 20.0869 9.47736C20.0869 8.87693 19.5956 8.38967 18.9893 8.38953Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M4.89844 6.60743C6.49899 6.60747 7.79688 7.89254 7.79688 9.47736C7.79684 10.7388 6.97371 11.8078 5.83105 12.1926V14.4021C5.83105 15.0036 6.32315 15.4918 6.93066 15.4918H8.37109C8.86789 15.492 9.27038 15.8905 9.27051 16.3824C9.27051 16.8744 8.86797 17.2737 8.37109 17.2739H6.93066C5.32904 17.2739 4.03027 15.9879 4.03027 14.4021V12.2158C2.85382 11.8504 2.00004 10.7627 2 9.47736C2 7.89251 3.29784 6.60743 4.89844 6.60743ZM4.89844 8.38953C4.29196 8.38953 3.7998 8.87684 3.7998 9.47736C3.79985 10.0778 4.29198 10.5642 4.89844 10.5642C5.50485 10.5642 5.99605 10.0778 5.99609 9.47736C5.99609 8.87687 5.50488 8.38958 4.89844 8.38953Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M11.9434 2.9707C13.5439 2.97075 14.8418 4.25581 14.8418 5.84063C14.8418 7.11413 14.0035 8.1923 12.8438 8.56745V13.0135C12.8436 13.5056 12.4403 13.9041 11.9434 13.9041C11.4466 13.9039 11.0431 13.5055 11.043 13.0135V8.56745C9.8836 8.19209 9.04496 7.11387 9.04492 5.84063C9.04492 4.25592 10.343 2.97093 11.9434 2.9707ZM11.9434 4.75281C11.3371 4.75303 10.8447 5.24026 10.8447 5.84063C10.8448 6.44097 11.3371 6.92726 11.9434 6.92749C12.5498 6.92745 13.041 6.44108 13.041 5.84063C13.041 5.24014 12.5498 4.75285 11.9434 4.75281Z" fill="currentColor"/>'},$t={viewBox:t(774),body:t(447)},Qt={viewBox:t(774),body:t(1036)},x7={viewBox:t(774),body:t(916)},e7={viewBox:t(774),body:t(452)},t7={viewBox:t(774),body:'<path fill-rule="evenodd" clip-rule="evenodd" d="M5.80482 17.0975C5.45382 16.7461 5.45372 16.1764 5.80482 15.8251C6.1563 15.4738 6.72684 15.4737 7.07826 15.8251L11.2072 19.954C11.6356 20.3824 12.3299 20.3838 12.7599 19.9569L16.9249 15.8231C17.2776 15.4731 17.8472 15.4745 18.1974 15.827C18.5475 16.1797 18.5451 16.7503 18.1925 17.1005L14.0285 21.2342C12.8948 22.3597 11.0644 22.3568 9.93471 21.2274L5.80482 17.0975ZM5.80482 8.17468C5.45374 7.8233 5.4538 7.25363 5.80482 6.90222L9.93471 2.77234C11.0644 1.64305 12.8949 1.6401 14.0285 2.7655L18.1925 6.89929C18.5452 7.24944 18.5474 7.81999 18.1974 8.17272C17.8472 8.52529 17.2776 8.52674 16.9249 8.17663L12.7599 4.04284C12.3299 3.61602 11.6356 3.61746 11.2072 4.04577L7.07826 8.17468C6.7268 8.52614 6.1563 8.52612 5.80482 8.17468Z" fill="currentColor"/>'},a7={viewBox:t(774),body:'<path fill-rule="evenodd" clip-rule="evenodd" d="M11.386 2.36129C11.7378 2.01198 12.3059 2.013 12.6565 2.36358L18.1949 7.90204C18.5464 8.25351 18.5464 8.82336 18.1949 9.17483C17.8434 9.52631 17.2736 9.52631 16.9221 9.17483L12.9201 5.17277V21C12.9201 21.497 12.5171 21.9 12.0201 21.9C11.523 21.9 11.1201 21.497 11.1201 21V5.16172L7.07554 9.17713C6.7228 9.52733 6.15295 9.52527 5.80275 9.17253C5.45255 8.81979 5.45461 8.24995 5.80735 7.89975L11.386 2.36129Z" fill="currentColor"/>'},n7={viewBox:"0 0 24 24",body:t(1029)},i7={viewBox:t(774),body:t(491)},r7={viewBox:"0 0 24 24",body:t(703)},o7={viewBox:t(774),body:t(332)},l7={viewBox:t(774),body:t(759)},c7={viewBox:t(774),body:t(529)},d7={viewBox:t(774),body:t(1038)},s7={viewBox:"0 0 24 24",body:'<g clip-path="url(#clip0_2543_8249)"><path fill-rule="evenodd" clip-rule="evenodd" d="M8.84183 2.83114C10.6204 1.29521 13.4589 2.54123 13.459 4.962V19.1925C13.4588 21.6277 10.5649 22.9021 8.76859 21.2579L5.04202 17.8458H4.85745C3.31142 17.8455 2.0579 16.592 2.05765 15.046V9.47274C2.05765 7.94733 3.27601 6.71178 4.78323 6.67294H4.92972L5.01175 6.67489L8.67288 2.98934L8.84183 2.83114ZM11.6592 4.962C11.6591 4.06973 10.5792 3.62434 9.95023 4.25692L5.74124 8.4952L4.88284 8.47274C4.32103 8.45872 3.85745 8.91065 3.85745 9.47274V15.046L3.86234 15.1475C3.91 15.618 4.28455 15.992 4.75491 16.0401L4.85745 16.046H5.74124L9.98441 19.9298C10.5858 20.4801 11.5313 20.1149 11.6475 19.3507L11.6592 19.1925V4.962Z" fill="currentColor"/><path d="M18.4805 7.23153C18.832 6.88044 19.4026 6.88021 19.7539 7.23153C21.0763 8.55385 21.8227 10.3459 21.8301 12.2159C21.8374 14.0861 21.104 15.8842 19.792 17.2169C19.4433 17.5706 18.8736 17.5751 18.5196 17.2266C18.1654 16.8779 18.1611 16.3074 18.5098 15.9532C19.4884 14.959 20.0348 13.6178 20.0293 12.2227C20.0237 10.8277 19.467 9.4914 18.4805 8.50497C18.129 8.15352 18.129 7.58302 18.4805 7.23153Z" fill="currentColor"/><path d="M15.293 8.87216C15.6445 8.521 16.2151 8.5208 16.5664 8.87216C17.4558 9.76156 17.9579 10.967 17.9629 12.2247C17.9677 13.4826 17.4744 14.6926 16.5918 15.589C16.2432 15.9427 15.6735 15.9469 15.3194 15.5987C14.9652 15.2499 14.9608 14.6794 15.3096 14.3253C15.8586 13.7675 16.165 13.0151 16.1621 12.2325C16.1591 11.4496 15.8465 10.6992 15.293 10.1456C14.9415 9.79414 14.9416 9.22364 15.293 8.87216Z" fill="currentColor"/></g><defs><clipPath id="clip0_2543_8249"><rect width="24" height="24" fill="white"/></clipPath></defs>'},u7={viewBox:t(774),body:t(454)},f7={AddIcon:m9,AllSelectedIcon:v9,BadIcon:h9,BanIcon:b9,BookmarkIcon:g9,BrowserIcon:y9,CatalogIcon:w9,ChangeIcon:_9,CheckIcon:L9,CheckboxEmptyIcon:k9,CheckboxInIcon:I9,ClipIcon:H9,CloseIcon:M9,CodeIcon:V9,CollapseIcon:S9,CommentIcon:Z9,CompletedIcon:E9,CopyIcon:B9,CreateIcon:A9,DarkModeIcon:O9,DataIcon:D9,DeleteIcon:R9,DesktopIcon:W9,DiagramIcon:T9,DislikeIcon:q9,DocDoneIcon:N9,DocumentIcon:P9,DotIcon:j9,DownIcon:z9,DownloadIcon:U9,EditIcon:F9,EnterIcon:K9,ErrorIcon:Y9,ExclamationIcon:X9,ExpandIcon:J9,FolderIcon:G9,FolderOpenIcon:$9,FullScreenIcon:Q9,GoBackIcon:xt,GroupIcon:et,HistogramIcon:tt,HistoryIcon:at,ImageIcon:nt,InfoIcon:it,LeftIcon:rt,LeftRightIcon:ot,LightModeIcon:lt,LikeIcon:ct,LinechartIcon:dt,LinkIcon:st,ListIcon:ut,LoadingDoneIcon:ft,LoadingRightIcon:Ct,LocateIcon:pt,MagnifyIcon:mt,MathFormulaIcon:vt,MessageIcon:ht,MinifyIcon:bt,MinusIcon:gt,MobileIcon:yt,MoreIcon:wt,MoveIcon:_t,MultiSelectedIcon:Lt,MusicIcon:kt,NextIcon:It,NormalIcon:Ht,NotificationIcon:Mt,PauseIcon:Vt,PinIcon:St,PlayIcon:Zt,PlusIcon:Et,PreviousIcon:Bt,ProfileIcon:At,QuestionIcon:Ot,RedoIcon:Dt,RefreshIcon:Rt,RightIcon:Wt,SafeIcon:Tt,SaveIcon:qt,SearchIcon:Nt,SelectIcon:Pt,Send_aIcon:jt,SettingIcon:zt,ShareIcon:Ut,SmileIcon:Ft,StopIcon:Kt,SwitchIcon:Yt,TabularIcon:Xt,TagIcon:Jt,TaskIcon:Gt,TextIcon:$t,TodoIcon:Qt,TranslateIcon:x7,UndoIcon:e7,UnfoldIcon:t7,UpIcon:a7,UpDownIcon:n7,UpdateIcon:i7,UploadIcon:r7,UpperRightIcon:o7,VideoIcon:l7,ViewAllIcon:c7,VolOffIcon:d7,VolOnIcon:s7,WarningIcon:u7},Jx=f7,C7=Object.freeze(Object[t(518)](Jx));C7[t(735)];function p7(){return Z0(Jx)}function m7(){const e=t;return(`
function installKimiIconElement(){
  if (!window.customElements || window.customElements.get('kimi-icon')) return;
  var registry = `+p7()+e(444)).trim()}function v7(e){return Z0(e)}function h7(e,x){const n=t;return e?`<script>
(function () {
  'use strict';
  var context = `+Z0({...e,...x})+`;

  function sourceMeta(image) {
    var source = '';
    try { source = String(image.getAttribute('src') || ''); } catch (_) { source = ''; }
    var normalized = source.trim().toLowerCase();
    var kind = 'relative';
    if (!normalized) kind = 'empty';
    else if (normalized.indexOf('data:') === 0) kind = 'data';
    else if (normalized.indexOf('daimon-widget-resource:') === 0) kind = 'daimon-widget-resource';
    else if (normalized.indexOf('http:') === 0 || normalized.indexOf('https:') === 0 || normalized.indexOf('//') === 0) kind = 'http';
    else if (normalized.indexOf('blob:') === 0) kind = 'blob';
    else if (/^[a-z][a-z0-9+.-]*:/i.test(normalized)) kind = 'other-scheme';
    return { kind: kind, length: source.length };
  }

  function imageState(image) {
    var meta = sourceMeta(image);
    return {
      sourceKind: meta.kind,
      sourceLength: meta.length,
      complete: image.complete === true,
      naturalWidth: Number(image.naturalWidth || 0),
      naturalHeight: Number(image.naturalHeight || 0)
    };
  }

  function hasImageSource(image) {
    // currentSrc includes the selected srcset / picture candidate. Do not
    // confuse an unused <picture> source with an actual image request.
    return !!String(image.currentSrc || '').trim() ||
      !!String(image.getAttribute('src') || '').trim() ||
      !!String(image.getAttribute('srcset') || '').trim();
  }

  function send(eventName, details) {
    var payload = {
      event: eventName,
      revision: Number(context.revision || 0),
      generation: Number(context.generation || 0),
      loadKind: String(context.loadKind || 'cold')
    };
    if (details && typeof details === 'object') {
      for (var key in details) {
        if (Object.prototype.hasOwnProperty.call(details, key)) payload[key] = details[key];
      }
    }
    try {
      parent.postMessage({
        type: '`+Tx+n(831):""}function _(e,x){return e=e-316,e0()[e]}function b7(e=!1){const x=t;return x(478)+p9()+x(1040)+m7()+`
  installKimiIconElement();
  var boot = {};
  try { boot = JSON.parse(window.__DAIMON_WIDGET_BOOTSTRAP__ || '{}'); } catch (e) { boot = {}; }
  var widgetId = String(boot.widgetId || '');
  var viewId = String(boot.viewId || '');
  var data = (boot.data && typeof boot.data === 'object') ? boot.data : {};
  var dataSnapshot = JSON.stringify(data);
  // File handles survive postMessage structured cloning. Preload resolves their native paths.
  // Capture here as drops in an OOP iframe do not bubble into the pin host document.
  if (boot.petFileDrop === true) {
    document.addEventListener('dragover', function (event) {
      if (!event.dataTransfer || Array.prototype.indexOf.call(event.dataTransfer.types, 'Files') < 0) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
    }, true);
    document.addEventListener('drop', function (event) {
      if (!event.dataTransfer || Array.prototype.indexOf.call(event.dataTransfer.types, 'Files') < 0) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      var files = Array.prototype.slice.call(event.dataTransfer.files, 0, 100);
      if (files.length) parent.postMessage({ type: '`+Q.filesDropped+x(327)+Ie+x(357)+(e?"true":x(990))+x(477)+w2+x(613)+Re+`',
      viewId: viewId,
      widgetId: widgetId,
      canvasId: window.DaimonCanvas ? window.DaimonCanvas.canvasId : '',
      mountId: window.DaimonCanvas ? window.DaimonCanvas.mountId : '',
      handled: handled,
      scrollLeft: scrolling ? (scrolling.scrollLeft || 0) : 0,
      scrollTop: scrolling ? (scrolling.scrollTop || 0) : 0
    });
  }
  function annotationElementSegment(element) {
    var segment = String(element.tagName || '').toLowerCase();
    if (element.id) segment += '#' + element.id;
    var className = typeof element.className === 'string' ? element.className : '';
    var firstClass = className.split(/\\s+/).filter(Boolean)[0];
    if (firstClass) segment += '.' + firstClass;
    return segment;
  }
  function annotationElementAt(x, y) {
    if (!isFinite(x) || !isFinite(y)) return null;
    if (typeof document.elementFromPoint !== 'function') return null;
    var element = document.elementFromPoint(x, y);
    if (!element || element === document.documentElement || element === document.body) return null;
    return element;
  }
  function describeAnnotationElement(element) {
    var rect = element.getBoundingClientRect();
    var pathSegments = [];
    var cursor = element;
    while (cursor && cursor !== document.body && cursor !== document.documentElement && pathSegments.length < 5) {
      pathSegments.unshift(annotationElementSegment(cursor));
      cursor = cursor.parentElement;
    }
    var className = typeof element.className === 'string' ? element.className : '';
    var classes = className.split(/\\s+/).filter(Boolean).slice(0, 4);
    var text = String(element.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 120);
    var descriptor = {
      tag: String(element.tagName || '').toLowerCase(),
      rect: { x: rect.left, y: rect.top, w: rect.width, h: rect.height },
      path: pathSegments.join(' > ')
    };
    if (element.id) descriptor.id = element.id;
    if (classes.length) descriptor.classes = classes;
    var role = element.getAttribute && element.getAttribute('role');
    if (role) descriptor.role = role;
    var testId = element.getAttribute && element.getAttribute('data-testid');
    if (testId) descriptor.testId = testId;
    var ariaLabel = element.getAttribute && element.getAttribute('aria-label');
    if (ariaLabel) descriptor.ariaLabel = ariaLabel;
    if (text) descriptor.text = text;
    return descriptor;
  }
  function describeAnnotationElementAt(x, y) {
    var element = annotationElementAt(x, y);
    return element ? describeAnnotationElement(element) : null;
  }

	  function isFileResourceRefLike(value) {
	    return value && typeof value === 'object' && !Array.isArray(value) &&
	      value.kind === 'file' &&
	      typeof value.fileId === 'string' &&
	      typeof value.name === 'string' &&
	      typeof value.sizeBytes === 'number' &&
	      typeof value.source === 'string';
	  }
	  function targetArgs(target, options) {
	    var args = {};
	    if (typeof target === 'string') args.path = target;
	    else if (isFileResourceRefLike(target)) args.fileRef = clone(target);
	    else if (target && typeof target === 'object' && !Array.isArray(target)) {
	      if (typeof target.path === 'string' && target.path) args.path = target.path;
	      else if (isFileResourceRefLike(target.fileRef)) args.fileRef = clone(target.fileRef);
	    } else {
	      args.path = String(target == null ? '' : target);
	    }
	    if (options && typeof options === 'object') {
	      for (var k in options) { if (Object.prototype.hasOwnProperty.call(options, k)) args[k] = clone(options[k]); }
	    }
	    return args;
	  }
	  function bytesWriteData(bytes) {
	    var binary = '';
	    var chunkSize = 0x8000;
	    for (var offset = 0; offset < bytes.length; offset += chunkSize) {
	      var chunk = bytes.subarray(offset, Math.min(offset + chunkSize, bytes.length));
	      for (var i = 0; i < chunk.length; i += 1) binary += String.fromCharCode(chunk[i]);
	    }
	    return { encoding: 'base64', data: btoa(binary), sizeBytes: bytes.byteLength };
	  }
	  function normalizeWriteData(data) {
	    if (typeof data === 'string') return Promise.resolve({ encoding: 'utf8', text: data });
	    if (data && typeof data === 'object' && !Array.isArray(data) && (data.encoding === 'utf8' || data.encoding === 'base64')) {
	      return Promise.resolve(clone(data));
	    }
	    if (typeof Blob !== 'undefined' && data instanceof Blob && typeof data.arrayBuffer === 'function') {
	      return data.arrayBuffer().then(function (buffer) { return bytesWriteData(new Uint8Array(buffer)); });
	    }
	    if (typeof ArrayBuffer !== 'undefined') {
	      if (data instanceof ArrayBuffer) return Promise.resolve(bytesWriteData(new Uint8Array(data)));
	      if (ArrayBuffer.isView && ArrayBuffer.isView(data)) {
	        return Promise.resolve(bytesWriteData(new Uint8Array(data.buffer, data.byteOffset, data.byteLength)));
	      }
	    }
	    return Promise.reject(new Error('Daimon files write data must be a string, ArrayBuffer, typed array, Blob, or normalized object.'));
	  }
	  function normalizeWriteInput(input) {
	    input = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
	    var next = { name: String(input.name == null ? '' : input.name) };
	    if (input.mimeType !== undefined) next.mimeType = String(input.mimeType);
	    return normalizeWriteData(input.data).then(function (data) {
	      next.data = data;
	      return next;
	    });
	  }
	  function filesRequest(operation, args) { return request('`+y2+x(571)+a0+`', { input: clone(input) }) : rejectCapability('DaimonWidget.saveInput');
  }
  function emit(eventName, payload) {
    return capabilities.hostApi.daimonWidget.emit
      ? automationRequest('`+w2+x(397)+D2+`',
	          viewId: viewId,
	          widgetId: widgetId,
	          conversationId: String(conversationId == null ? '' : conversationId)
	        });
	      };
	    }
	    function validConversationTarget(value) { return typeof value === 'string' && value.length <= 200 && value.indexOf('conversation:') === 0 && value.slice(13).trim().length > 0; }
    if (apiCapabilities.sendConversation === true) {
      conversationsApi.send = function (conversationId, text) {
        if (!validConversationTarget(conversationId) || typeof text !== 'string' || !text.trim() || text.length > `+Sx+`) return Promise.reject(new Error('Invalid conversation reply.'));
        return automationRequest('`+t2+`', { action: { action: 'send', conversationId: conversationId, text: text } });
      };
    }
    if (apiCapabilities.cancelConversation === true) {
      conversationsApi.cancel = function (conversationId) {
        if (!validConversationTarget(conversationId)) return Promise.reject(new Error('Invalid conversation target.'));
        return automationRequest('`+t2+x(457)+Ae+x(789)+n0+x(672)+jx+`', { payload: clone(payload) }); };
	  window.DaimonCanvas.submitInput = function (payload) { return automationRequest('`+a2+x(639)+n2+x(766)+i0+`', { targetKey: targetKey });
	    };
	  }
	  if (apiCapabilities.createCanvasWithPrompt === true && boot.canvas) {
	    window.DaimonCanvas.createCanvasWithPrompt = function (options) {
	      var promptKey = options && typeof options === 'object' ? options.promptKey : null;
	      var prompt = options && typeof options === 'object' ? options.prompt : null;
	      if (typeof promptKey !== 'string' || promptKey.length > 32 || `+JSON[x(802)](Ux)+x(685)+Fx+x(388)+r0+x(568)+Q2+x(503)+e2+`',
	        viewId: viewId,
	        widgetId: widgetId,
	        height: Math.ceil(Math.max(value, measuredHeight())),
	        width: Math.ceil(measuredWidth()),
	        contentHeight: Math.ceil(measuredContentHeight())
	      });
	    } else {
	      measure();
	    }
	  };
	  window.DaimonCanvas.openLink = function (url) { return request('`+o0+`', { url: String(url == null ? '' : url) }); };
	  window.DaimonCanvas.downloadResource = function (target, fileName) {
	    if (target && typeof target === 'object' && target.kind === 'file') {
	      return files.download(target, fileName ? { suggestedFilename: String(fileName) } : undefined);
	    }
	    return request('`+i2+`', { url: String(target == null ? '' : target), fileName: fileName ? String(fileName) : undefined });
	  };
	  window.__DAIMON_HOST_STATE__ = canvasStateDetail().state;
	  window.__DAIMON_VIEW_STATE__ = canvasViewState;

  function applyWidget(widget) {
    if (!widget || typeof widget !== 'object') return;
    if (!rendererOwnsData && widget.latestData && typeof widget.latestData === 'object') {
      var nextDataSnapshot = JSON.stringify(widget.latestData);
      // Host status/input updates can carry the same data snapshot. Replaying
      // it would reset renderer-local state, such as the selected stock tab.
      if (nextDataSnapshot !== dataSnapshot) {
        dataSnapshot = nextDataSnapshot;
        data = widget.latestData;
        updateDataGlobals();
        emitDomEvent('`+ox+x(339)+lx+x(951)+Be+x(756)+Rx+x(1037)+Zx+`') { dispatchPetPointerEvent(d); return; }
	    if (d.type === '`+Wx+`') {
	      var nextPort = event.ports && event.ports[0] ? event.ports[0] : null;
	      if (nextPort) {
	        livenessPort = nextPort;
	        if (typeof livenessPort.start === 'function') livenessPort.start();
	      }
	      return;
	    }
	    if (d.type === '`+H0+x(917)+x0+x(920)+Dx+x(372)+Bx+`' && conversationStatus !== undefined) {
	      conversationStatus = normalizeConversationStatus(d.status);
	      notify(conversationStatusListeners, conversationStatus);
	      return;
	    }
	    if (d.type === '`+Ve+x(803)+ox+x(772)+Se+"') { var changed = false; if (typeof d.status === 'string') { host.status = d.status; changed = true; } host.error = d.error; host.lastRun = d.lastRun; if (typeof d.updatedAt === 'string') { host.updatedAt = d.updatedAt; changed = true; } if (changed) { emitDomEvent('"+lx+x(395)+Ze+x(755)+Ax+x(679)+Ox+`') { applyLocale(d.locale); return; }
	    if (d.type === '`+zx+x(981)+Ex+x(718)+qx+`', viewId: viewId, widgetId: widgetId, requestId: hitTestRequestId, ok: hitElement !== null, element: hitElement });
	      return;
	    }
	    if (d.type === '`+Nx+x(651)+Px+x(770)+Ee+x(921)+e2+`', viewId: viewId, widgetId: widgetId, height: h, width: w, contentHeight: contentH, visibleContent: visibleContent });
  }
  function measure() {
    if (frame) return;
    frame = setTimeout(flush, 0);
  }
  function kickResize() {
    try { window.dispatchEvent(new Event('resize')); } catch (e) {}
  }
  if (typeof ResizeObserver !== 'undefined' && document.documentElement) {
    new ResizeObserver(measure).observe(document.documentElement);
  }
  if (typeof MutationObserver !== 'undefined' && document.documentElement) {
    new MutationObserver(measure).observe(document.documentElement, { childList: true, subtree: true, attributes: true, characterData: true });
  }
  post({ type: '`+x2+x(750)}const ux="allow-scripts allow-forms allow-downloads allow-popups-to-escape-sandbox",fx=[t(673),t(380)][t(562)]("; "),Cx=120,g7=1600,px=720,y7=320,mx=8;function w7(e){return e===t(769)}function _7(e,x){return x===t(453)?"light":e}const L7=t(810);function k7(e){const x=t;try{const n=new URL(e);if(n[x(450)]===x(469)||n[x(450)]==="https:")return n[x(724)];if(n[x(450)]===x(434))return x(434)}catch{}}function I7(e){const x=t,n=e?[e.scriptUrl,e[x(605)]][x(558)](k7)[x(948)](r=>r!==void 0):[],a=e?x(959):L7,l=[...new Set([a,...n])].join(" ");return[x(411)+l,x(784)+l+" 'unsafe-inline' 'unsafe-eval'",x(808)+l+x(421),x(506)+l,x(636)+l,x(317)+l,"connect-src "+l+(e?"":" ws: wss:"),x(822),x(369)+l][x(562)]("; ")}function H7(e){const x=t;return x(767)+d9(e[x(1030)],e.tokens)+`
  html, body { margin: 0; min-width: 0; }
  body { overflow: auto; overflow-wrap: anywhere; }
  * { box-sizing: border-box; }
  /* 内容溢出时 body 内部滚动（对齐 daimon 官方 frame base-style）：滚动条常驻占位、默认透明，
     指针 hover 进 iframe 才以细滚动条显现，避免静态时抢视觉。widget 自设 overflow:hidden（如
     全屏游戏）会覆盖这条 overflow:auto，不受影响——那类全屏 widget 的正解是 Canvas fill。 */
  html::-webkit-scrollbar, body::-webkit-scrollbar { width: 8px; height: 8px; }
  html::-webkit-scrollbar-track, body::-webkit-scrollbar-track { background: transparent; }
  html::-webkit-scrollbar-thumb, body::-webkit-scrollbar-thumb { border-radius: 4px; background: transparent; }
  html:hover::-webkit-scrollbar-thumb, body:hover::-webkit-scrollbar-thumb { background: var(--kimi-color-border, rgba(148,163,184,.55)); }
  html::-webkit-scrollbar-thumb:hover, body::-webkit-scrollbar-thumb:hover { background: var(--kimi-color-text-secondary, rgba(100,116,139,.75)); }
</style>`}const M7=t(381);function V7(e){return re(e)}function S7(e,x,n={}){const a=t,l=typeof e===a(690)?e:"";$2({code:a(593),label:"Widget HTML face",bytes:I0(l),maxBytes:ce}),pe(x);const r=n[a(787)]===!0?M7:"",d=n[a(398)]?a(1026)+JSON[a(802)](n[a(398)][a(605)])+';<\/script><script src="'+ex(n.riveRuntime[a(431)])+'"><\/script>':"",C=I7(n[a(398)]),f=a(516)+ex(V7(x.widgetId))+a(987)+C+a(573)+H7(x)+r+d+"<script>window.__DAIMON_WIDGET_BOOTSTRAP__="+JSON.stringify(v7(x))+a(567)+b7(n[a(614)]===!0)+Le()+h7(n[a(386)],{widgetId:x[a(535)],viewId:x.viewId})+_e(),p=n[a(354)]?a(463):"";let m;return/<head(\s[^>]*)?>/iu[a(466)](l)?m=l.replace(/<head(\s[^>]*)?>/iu,v=>""+v+f):/<html(\s[^>]*)?>/iu[a(466)](l)?m=l[a(1049)](/<html(\s[^>]*)?>/iu,v=>v+a(510)+f+a(964)):m=a(1020)+f+a(495)+l+a(484),p&&(m+=p),$2({code:"frame_document_too_large",label:a(545),bytes:I0(m),maxBytes:de}),m}function V0(e){const x=t;return!Number[x(341)](e)||e<=0?Cx:Math[x(375)](g7,Math[x(712)](Cx,Math[x(326)](e)))}function Z7(e){const x=t,n=Math[x(375)](px,V0(e[x(649)]));if(e[x(919)])return n;const a=Math[x(375)](px,V0(e[x(591)]));return Math.max(a,n)}function E7(e,x){return c9(e,x)}function _2(e){const x=t;if(!e.ok)throw Object[x(626)](new Error(e[x(1052)][x(527)]),{code:e.error[x(858)],...e.error.details===void 0?{}:{details:e[x(1052)][x(715)]}});return e[x(415)]}function B7(e){let x=0;function n(r,d,C,f){const p=_;e[p(960)](d?{type:H0,requestId:r,ok:!0,data:C[p(415)]}:{type:H0,requestId:r,ok:!1,error:C.error??{message:p(949)}},f)}async function a(r,d,C,f=n){const p=_;if(x>=mx){f(r,!1,{error:{code:p(878),message:p(873)}},C);return}x+=1;try{const m=await Promise.resolve(d());f(r,!0,{data:m},C)}catch(m){const v=m instanceof Error?m[p(858)]:void 0,g=m instanceof Error?m[p(715)]:void 0;f(r,!1,{error:{...v?{code:v}:{},message:E2(m),...g===void 0?{}:{details:g}}},C)}finally{x=Math[p(712)](0,x-1)}}function l(r,d,C){const f=_;a(r,d,C)[f(427)](()=>{})}return{respond:n,runFrameRequest:a,handleFrameRequest:l,tryAcquirePending:()=>x>=mx?!1:(x+=1,!0),releasePending:()=>{x=Math[_(712)](0,x-1)},resetPending:()=>{x=0}}}function R2(e){return z[t(556)](e)}function W2(e){return R2(e)}function A7(e){const x=t;if(!w(e)){const n=new Error(x(845));throw n[x(858)]=x(428),n}return e}function y(e,x="invalid_files_args"){throw Object[t(626)](new Error(e),{code:x})}function B0(e,x,n=!1){const a=t;if(e!==void 0)return(typeof e!==a(788)||!Number[a(644)](e)||(n?e<0:e<=0))&&y(a(625)+x+" must be a "+a(n?320:881)+" integer."),e}function Gx(e,x=!1){const n=t;return typeof e[n(1047)]===n(690)&&e[n(1047)].length>0?e[n(1047)]:((x||Object[n(906)](e,n(1047)))&&y(n(606),"invalid_files_path"),null)}function O7(e){const x=t;return G2(e[x(456)])?e.fileRef:(Object.hasOwn(e,x(456))&&y("Widget files fileRef must be a valid FileResourceRef.",x(855)),null)}function l0(e,x){const n=t,a=Object[n(906)](e,n(1047)),l=Object[n(906)](e,n(456));a===l&&y(n(625)+x+n(911));const r=Gx(e);if(r)return{path:r};const d=O7(e);if(d)return{fileRef:d};y(n(625)+x+n(799))}function J(e){const x=t;if(!w(e))throw new Error(x(893));return e}function D7(e){const x=t;if(typeof e.text=="string")return e[x(336)];if(w(e[x(439)])&&typeof e[x(439)][x(400)]=="string")return e[x(439)][x(400)];throw new Error(x(957))}function S0(e){const x=t;if(typeof e.url===x(690))return e.url;if(w(e[x(439)])&&typeof e.file[x(629)]===x(690))return e[x(439)][x(629)];throw new Error(x(850))}function e0(){const e=['<path d="M9.2373 3.7002C10.4169 3.7002 11.5297 4.24779 12.249 5.18262L12.4424 5.43359H18C20.0987 5.43359 21.7998 7.13472 21.7998 9.2334V16.5C21.7998 18.5987 20.0987 20.2998 18 20.2998H6C3.90132 20.2998 2.2002 18.5987 2.2002 16.5V7.5C2.2002 5.40132 3.90132 3.7002 6 3.7002H9.2373ZM6 5.5C4.89543 5.5 4 6.39543 4 7.5V16.5C4 17.6046 4.89543 18.5 6 18.5H18C19.0357 18.5 19.887 17.7128 19.9893 16.7041L20 16.5V9.2334C20 8.19775 19.2128 7.34641 18.2041 7.24414L18 7.2334H12.0479L11.9326 7.22656C11.666 7.19561 11.4205 7.05812 11.2549 6.84277L10.8223 6.28027C10.4437 5.78834 9.85808 5.5 9.2373 5.5H6ZM16 9.59961C16.4971 9.59961 16.9004 10.0029 16.9004 10.5C16.9004 10.9971 16.4971 11.4004 16 11.4004H8C7.50294 11.4004 7.09961 10.9971 7.09961 10.5C7.09961 10.0029 7.50294 9.59961 8 9.59961H16Z" fill="currentColor"/>',"font-src ","Expand is unavailable on this surface.","#16c456",`', { payload: clone(payload) }); };
	  window.DaimonCanvas.intent = function (name, payload) { return automationRequest('`,"Widget files download requires a FileResourceRef.","promptKey","32px"," || blockSize < ","isSafeInteger","sandbox","966254CyiDEe","event","http","measuredHeight","--kimi-color-accent",`') {
	      var locateRequestId = typeof d.requestId === 'string' ? d.requestId : '';
	      if (!locateRequestId) return;
	      var locateElement = null;
	      try {
	        var locateTarget = document.querySelector(String(d.selector || ''));
	        if (locateTarget && locateTarget !== document.documentElement && locateTarget !== document.body) {
	          locateElement = describeAnnotationElement(locateTarget);
	        }
	      } catch (_) { locateElement = null; }
	      post({ type: '`,"kimi-widget","Automation.run finished with status ",'<path fill-rule="evenodd" clip-rule="evenodd" d="M2.10001 12C2.10001 6.53224 6.53225 2.1 12 2.1C17.4678 2.1 21.9 6.53224 21.9 12C21.9 17.4678 17.4678 21.9 12 21.9C6.53225 21.9 2.10001 17.4678 2.10001 12ZM12 3.9C7.52636 3.9 3.90001 7.52635 3.90001 12C3.90001 16.4736 7.52636 20.1 12 20.1C16.4736 20.1 20.1 16.4736 20.1 12C20.1 7.52635 16.4736 3.9 12 3.9Z" fill="currentColor"/>',"src","location",'<path d="M19.3027 5.9053C19.6542 5.55397 20.2247 5.55388 20.5761 5.9053C20.9273 6.25675 20.9273 6.82734 20.5761 7.17874L9.65911 18.0948C9.30773 18.4461 8.73814 18.446 8.38665 18.0948L3.42376 13.1328C3.0726 12.7814 3.07263 12.2118 3.42376 11.8604C3.77524 11.509 4.34575 11.5089 4.6972 11.8604L9.02239 16.1856L19.3027 5.9053Z" fill="currentColor"/>','<path d="M6.88048 6.89231C9.69226 4.08054 14.251 4.08054 17.0628 6.89231L16.2364 7.71871C15.7324 8.22268 16.0894 9.0844 16.8021 9.0844H19.7276C20.1694 9.0844 20.5276 8.72623 20.5276 8.2844V5.35891C20.5276 4.64619 19.6659 4.28926 19.1619 4.79323L18.3356 5.61952C14.8209 2.1048 9.12241 2.1048 5.60769 5.61952C2.09297 9.13424 2.09297 14.8327 5.60769 18.3474C9.12241 21.8622 14.8209 21.8622 18.3356 18.3474C19.4929 17.1902 20.2703 15.7937 20.6655 14.3163C20.7939 13.8361 20.5087 13.3428 20.0285 13.2143C19.5483 13.0859 19.055 13.3711 18.9266 13.8513C18.611 15.0314 17.9906 16.1469 17.0628 17.0746C14.251 19.8864 9.69226 19.8864 6.88048 17.0746C4.06871 14.2629 4.06871 9.70409 6.88048 6.89231Z" fill="currentColor"/>','<g clip-path="url(#clip0_5425_147)"><path fill-rule="evenodd" clip-rule="evenodd" d="M18 4.09961C20.1539 4.09961 21.9004 5.84609 21.9004 8V16C21.9004 18.1539 20.1539 19.9004 18 19.9004H6C3.84609 19.9004 2.09961 18.1539 2.09961 16V8C2.09961 5.84609 3.84609 4.09961 6 4.09961H18ZM3.90039 16C3.90039 17.1598 4.8402 18.0996 6 18.0996H18C19.1598 18.0996 20.0996 17.1598 20.0996 16V9.49805L13.5361 13.5361C12.5955 14.1147 11.4075 14.1084 10.4727 13.5205L3.90039 9.38672V16ZM6 5.90039C5.0746 5.90039 4.29039 6.49909 4.01074 7.33008L11.4316 11.9971C11.7861 12.2199 12.2361 12.2222 12.5928 12.0029L20.0195 7.43457C19.7725 6.54993 18.9636 5.90039 18 5.90039H6Z" fill="currentColor"/></g><defs><clipPath id="clip0_5425_147"><rect width="24" height="24" fill="white"/></clipPath></defs>',"suppressAutomationStartupRevision","Widget files write base64 data must include data.","daimon-pet:keyboard-focus","prompt",'<path d="M15.4795 15.4971C15.9765 15.4971 16.3799 15.9004 16.3799 16.3975C16.3799 16.8945 15.9765 17.2978 15.4795 17.2979H8.52051C8.02345 17.2979 7.62012 16.8945 7.62012 16.3975C7.62012 15.9004 8.02345 15.4971 8.52051 15.4971H15.4795Z" fill="currentColor"/><path d="M12.3359 11.0996C12.8329 11.0997 13.2354 11.503 13.2354 12C13.2354 12.497 12.8329 12.9003 12.3359 12.9004H8.52051C8.02345 12.9004 7.62012 12.4971 7.62012 12C7.62012 11.5029 8.02345 11.0996 8.52051 11.0996H12.3359Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M13.1719 2.09961C13.9408 2.09969 14.6789 2.40555 15.2227 2.94922L19.0508 6.77734C19.5946 7.32113 19.9003 8.05911 19.9004 8.82812V18C19.9004 20.1539 18.1539 21.9004 16 21.9004H8C5.84626 21.9002 4.09961 20.1538 4.09961 18V6C4.09961 3.84621 5.84626 2.09981 8 2.09961H13.1719ZM8 3.90039C6.84037 3.90059 5.90039 4.84032 5.90039 6V18C5.90039 19.1597 6.84037 20.0994 8 20.0996H16C17.1598 20.0996 18.0996 19.1598 18.0996 18V9.90039H15C13.3985 9.90019 12.0996 8.6015 12.0996 7V3.90039H8ZM13.9004 7C13.9004 7.60739 14.3927 8.09941 15 8.09961H17.8213C17.8068 8.08333 17.7928 8.06626 17.7773 8.05078L13.9492 4.22266C13.9335 4.20696 13.9169 4.19237 13.9004 4.17773V7Z" fill="currentColor"/>',"runtime_error","daimon-canvas:state","hostname","invalid JSON","generation","/workspace/","delete",`', { viewState: clone(canvasViewState) });
	  };
	  if (capabilities.hostApi.daimonCanvas.capabilitiesSnapshot) { window.DaimonCanvas.capabilities = clone(capabilities); }
	  window.DaimonCanvas.files = filesIfAllowed('DaimonCanvas.files');
	  window.DaimonCanvas.downloadResource = function (target, fileName) { return files.download(target, fileName ? { suggestedFilename: String(fileName) } : undefined); };
	  window.DaimonCanvas.onDataChange = window.DaimonWidget.onDataChange;
	  window.DaimonCanvas.onArtifactChange = function (cb) { return addListener(dataListeners, function () { cb(canvasDataDetail()); }, canvasDataDetail()); };
	  window.DaimonCanvas.onThemeChange = window.DaimonWidget.onThemeChange;
	  window.DaimonCanvas.onStateChange = function (cb) { return addListener(statusListeners, function () { cb(canvasStateDetail()); }, canvasStateDetail()); };
	  window.DaimonCanvas.onViewStateChange = function (cb) { return addListener(viewStateListeners, cb, { canvasId: window.DaimonCanvas.canvasId, mountId: window.DaimonCanvas.mountId, viewState: clone(canvasViewState) }); };
	  window.DaimonCanvas.saveInput = function (payload) { return request('`,"clipboard-write *"," && blockSize >= ","Invalid locale","daimon-widget:inspect-pick","invalid_canvas_surface","downloadResource",`') { applyTheme({ theme: d.theme, tokens: d.tokens }); return; }
	    if (d.type === '`,"https:","timeout","sizeBytes","#ff9f0a",'<path d="M11.8008 2.20386C11.8418 2.20504 11.8761 2.20679 11.9004 2.20679C12.9196 2.20697 14.0714 2.95768 14.6924 4.17847C15.3083 5.25838 15.3183 6.6302 15.0029 8.06226H18.0244C20.3536 8.06238 22.3556 10.0885 21.6377 12.4167L19.7588 18.5105C19.286 20.0439 17.7636 21.0064 16.1455 21.0066H8.86621C7.29432 21.0066 6.01953 19.7318 6.01953 18.1599V9.61792C6.01953 8.75706 6.59143 8.12094 7.18652 7.81421C7.74138 7.52813 8.27631 7.03526 8.55762 6.28882C8.7423 5.79875 8.81718 5.36749 8.89551 4.91284C8.90613 4.85121 8.91669 4.78901 8.92773 4.72632C9.01218 4.24725 9.13189 3.60409 9.57715 3.073C9.98574 2.58579 10.4533 2.34616 10.9248 2.25269C11.2492 2.18839 11.6072 2.19827 11.8008 2.20386ZM3.90039 8.70679C4.39721 8.707 4.79972 9.10935 4.7998 9.6062V19.6062C4.7998 20.1031 4.39727 20.5064 3.90039 20.5066C3.40333 20.5066 3 20.1033 3 19.6062V9.6062C3.00009 9.10922 3.40339 8.70679 3.90039 8.70679ZM11.5127 3.99976C11.4072 4.00007 11.3335 4.0066 11.2744 4.01831C11.1904 4.03501 11.0911 4.0682 10.9561 4.22925C10.8577 4.34667 10.79 4.52909 10.7002 5.03882C10.6906 5.093 10.6811 5.15005 10.6709 5.20972C10.5941 5.66065 10.4914 6.26229 10.2422 6.92358C9.77757 8.15644 8.89074 8.9602 8.01074 9.41382C7.93454 9.45309 7.88026 9.5043 7.84961 9.54761C7.82127 9.58767 7.81934 9.6106 7.81934 9.61792V18.1599C7.81934 18.7377 8.28844 19.2068 8.86621 19.2068H16.1455C17.1015 19.2066 17.8346 18.6435 18.0391 17.9802L19.918 11.8865C20.1905 11.0025 19.4593 9.86217 18.0244 9.86206H13.8223C13.5343 9.86197 13.264 9.72391 13.0947 9.49097C12.9254 9.25776 12.8776 8.95738 12.9668 8.68335C13.5367 6.93328 13.5148 5.73387 13.1221 5.05835C13.1126 5.04208 13.1031 5.02537 13.0947 5.00854C12.7129 4.24514 12.1035 4.00689 11.9004 4.00659C11.8294 4.00659 11.7579 4.00414 11.6982 4.00269H11.6865C11.6208 4.00109 11.5658 3.9996 11.5127 3.99976Z" fill="currentColor"/>',`.indexOf(promptKey) < 0) {
	        var error = new Error('A valid dashboard tutorial prompt key is required.');
	        error.code = 'invalid_prompt_key';
	        return Promise.reject(error);
	      }
	      if (typeof prompt !== 'string' || prompt.length === 0 || prompt.length > `,"refresh_startup_suppressed","9166464yCZqPa","4px","Task center previews are read-only.","string","initialHeight","failed","widgetUpdate","://","other-scheme","reasonCode","viewState","deltaX","defaultLocale","Widget path readBytes requires fetch support in the renderer.","issues","split",'<path fill-rule="evenodd" clip-rule="evenodd" d="M11.3636 3.36358C11.7151 3.01211 12.2849 3.01211 12.6364 3.36358L17.0808 7.80802C17.4323 8.1595 17.4323 8.72934 17.0808 9.08082C16.7293 9.43229 16.1595 9.43229 15.808 9.08082L12.9 6.17277V14.6666C12.9 15.1637 12.497 15.5666 12 15.5666C11.5029 15.5666 11.1 15.1637 11.1 14.6666V6.17277L8.19193 9.08082C7.84046 9.43229 7.27061 9.43229 6.91914 9.08082C6.56766 8.72934 6.56766 8.1595 6.91914 7.80802L11.3636 3.36358ZM3.99998 13.7666C4.49703 13.7666 4.89998 14.1696 4.89998 14.6666V18.2222C4.89998 18.455 4.99246 18.6783 5.15707 18.8429C5.32169 19.0075 5.54495 19.1 5.77775 19.1H18.2222C18.455 19.1 18.6783 19.0075 18.8429 18.8429C19.0075 18.6783 19.1 18.455 19.1 18.2222V14.6666C19.1 14.1696 19.5029 13.7666 20 13.7666C20.497 13.7666 20.9 14.1696 20.9 14.6666V18.2222C20.9 18.9324 20.6179 19.6135 20.1157 20.1157C19.6135 20.6179 18.9324 20.9 18.2222 20.9H5.77775C5.06756 20.9 4.38646 20.6179 3.88428 20.1157C3.3821 19.6135 3.09998 18.9324 3.09998 18.2222V14.6666C3.09998 14.1696 3.50292 13.7666 3.99998 13.7666Z" fill="currentColor"/>',"loadKind","Local Rive WASM request failed (","Widget viewState must be a JSON object.","values","daimonWidget",'<path d="M11.5 3C16.1944 3 20 6.80558 20 11.5C20 13.523 19.2933 15.381 18.1132 16.8404L21.1364 19.8636C21.4879 20.2151 21.4879 20.7849 21.1364 21.1364C20.7849 21.4879 20.2151 21.4879 19.8636 21.1364L16.8404 18.1132C15.381 19.2933 13.523 20 11.5 20C6.80558 20 3 16.1944 3 11.5C3 6.80558 6.80558 3 11.5 3ZM11.5 18.2C15.2003 18.2 18.2 15.2003 18.2 11.5C18.2 7.79969 15.2003 4.8 11.5 4.8C7.79969 4.8 4.8 7.79969 4.8 11.5C4.8 15.2003 7.79969 18.2 11.5 18.2Z" fill="currentColor"/>','<path d="M18.9003 10.7998C18.9002 7.08572 16.2547 3.90039 11.9999 3.90039C7.74237 3.90047 5.10056 7.05052 5.10046 10.7998C5.10046 13.0829 6.29178 15.183 7.80359 16.916C9.30556 18.6377 11.0351 19.8955 11.91 20.4775C11.9433 20.4997 11.9743 20.5068 11.9999 20.5068C12.0255 20.5068 12.0564 20.4997 12.0897 20.4775C12.9646 19.8955 14.695 18.638 16.1971 16.916C17.7089 15.183 18.9003 13.0828 18.9003 10.7998ZM14.1005 10.7998C14.1004 9.6401 13.1596 8.7002 11.9999 8.7002C10.8402 8.70027 9.90037 9.64014 9.90027 10.7998C9.90027 11.9596 10.8401 12.9003 11.9999 12.9004C13.1597 12.9004 14.1005 11.9596 14.1005 10.7998ZM15.9003 10.7998C15.9003 12.9537 14.1538 14.7002 11.9999 14.7002C9.84603 14.7001 8.10046 12.9537 8.10046 10.7998C8.10057 8.64603 9.8461 6.90047 11.9999 6.90039C14.1537 6.90039 15.9002 8.64598 15.9003 10.7998ZM20.7001 10.7998C20.7001 13.7092 19.1938 16.2194 17.5536 18.0996C15.9039 19.9907 14.0277 21.3497 13.0868 21.9756C12.4242 22.4163 11.5765 22.4163 10.9139 21.9756C9.9732 21.3498 8.09699 19.9908 6.44714 18.0996C4.8069 16.2194 3.29968 13.7092 3.29968 10.7998C3.29978 6.14935 6.65779 2.09969 11.9999 2.09961C17.3448 2.09961 20.7 6.19035 20.7001 10.7998Z" fill="currentColor"/>',"write data sizeBytes","max",`') { clearInspectSelection(); return; }
    if (d.type === '`,'<path fill-rule="evenodd" clip-rule="evenodd" d="M2.10001 10.9214C2.10001 11.16 2.19483 11.389 2.36361 11.5577L6.84353 16.0377C7.195 16.3891 7.76485 16.3891 8.11632 16.0377C8.46779 15.6862 8.46779 15.1163 8.11632 14.7649L5.1728 11.8214H16.5C17.6598 11.8214 18.6 12.7616 18.6 13.9214V16.4598C18.6 16.9569 19.0029 17.3598 19.5 17.3598C19.9971 17.3598 20.4 16.9569 20.4 16.4598V13.9214C20.4 11.7674 18.6539 10.0214 16.5 10.0214H5.1728L8.11632 7.07784C8.46779 6.72637 8.46779 6.15652 8.11632 5.80505C7.76485 5.45358 7.195 5.45357 6.84353 5.80505L2.36361 10.285C2.19483 10.4537 2.10001 10.6827 2.10001 10.9214Z" fill="currentColor"/>',"details","push","daimon-blueprint-widget:create-canvas-with-prompt",`') {
	      var hitTestRequestId = typeof d.requestId === 'string' ? d.requestId : '';
	      if (!hitTestRequestId) return;
	      var hitElement = null;
	      try { hitElement = describeAnnotationElementAt(Number(d.x), Number(d.y)); } catch (_) { hitElement = null; }
	      post({ type: '`,"cubic-bezier(0, 0, 0.2, 1)","rgba(0,0,0,0.13)",'<path d="M12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2ZM12 3.7998C7.47126 3.7998 3.7998 7.47126 3.7998 12C3.7998 16.5287 7.47126 20.2002 12 20.2002C16.5287 20.2002 20.2002 16.5287 20.2002 12C20.2002 7.47126 16.5287 3.7998 12 3.7998ZM7.45996 13.7803C7.8574 13.4822 8.42039 13.5629 8.71875 13.96C8.71963 13.9611 8.72128 13.9621 8.72266 13.9639C8.72917 13.9721 8.74161 13.9873 8.75879 14.0078C8.79318 14.0488 8.84832 14.1117 8.92285 14.1895C9.07339 14.3465 9.29948 14.5599 9.5918 14.7725C10.1799 15.2001 10.998 15.5996 12 15.5996C13.002 15.5996 13.8201 15.2001 14.4082 14.7725C14.7005 14.5599 14.9266 14.3465 15.0771 14.1895C15.1517 14.1117 15.2068 14.0488 15.2412 14.0078C15.2584 13.9873 15.2708 13.9721 15.2773 13.9639C15.2785 13.9624 15.2795 13.961 15.2803 13.96C15.5785 13.5625 16.1424 13.4821 16.54 13.7803C16.9375 14.0785 17.0179 14.6424 16.7197 15.04L16.7188 15.041L16.7178 15.043C16.7171 15.0438 16.7166 15.0449 16.7158 15.0459L16.6885 15.0811C16.6719 15.1021 16.6487 15.13 16.6201 15.1641C16.5627 15.2324 16.4808 15.3262 16.376 15.4355C16.1672 15.6534 15.8617 15.9403 15.4668 16.2275C14.6799 16.7998 13.498 17.4004 12 17.4004C10.502 17.4004 9.3201 16.7998 8.5332 16.2275C8.1383 15.9403 7.83283 15.6534 7.62402 15.4355C7.51924 15.3262 7.43725 15.2324 7.37988 15.1641C7.35129 15.13 7.32815 15.1021 7.31152 15.0811L7.28418 15.0459C7.28341 15.0449 7.28287 15.0438 7.28223 15.043L7.28125 15.041C7.28103 15.0407 7.28 15.04 8 14.5L7.28027 15.04C6.98208 14.6424 7.06245 14.0785 7.45996 13.7803ZM9.00977 8.25C9.70012 8.25 10.2598 8.80964 10.2598 9.5C10.2598 10.1904 9.70012 10.75 9.00977 10.75H9C8.30964 10.75 7.75 10.1904 7.75 9.5C7.75 8.80964 8.30964 8.25 9 8.25H9.00977ZM15.0098 8.25C15.7001 8.25 16.2598 8.80964 16.2598 9.5C16.2598 10.1904 15.7001 10.75 15.0098 10.75H15C14.3096 10.75 13.75 10.1904 13.75 9.5C13.75 8.80964 14.3096 8.25 15 8.25H15.0098Z" fill="currentColor"/>',"966ABVvfh","maxBytes","origin","tabindex","toLowerCase","cold","null","--kimi-color-surface","widget","#ff3849","toFixed","rgba(255,255,255,0.05)","rgba(255,255,255,0.26)","length","Widget files readText encoding must be utf8 when provided.","invalid_files_operation","bind","Widget emit capability is disabled.","invalid_event_name","Widget document activation timed out.","conversation:","#ffffff","clearTimeout","expand","daimon-blueprint-widget:set-theme",'<path fill-rule="evenodd" clip-rule="evenodd" d="M9.05176 5.80851C9.05182 3.40834 11.8738 2.12034 13.6865 3.69328L20.8223 9.88761C22.096 10.9932 22.1109 12.9657 20.8535 14.0898L13.7178 20.4687C11.9138 22.0813 9.05176 20.8005 9.05176 18.3808V16.2909C8.2781 16.3437 7.66169 16.4514 7.10254 16.6503C6.38481 16.9056 5.65113 17.3526 4.79102 18.2382C4.28046 18.7639 3.50231 18.9277 2.82324 18.6523C2.14426 18.3767 1.7002 17.7171 1.7002 16.9843C1.70023 14.6724 2.26648 12.5077 3.66309 10.8456C4.95815 9.30449 6.8038 8.39034 9.05176 8.0839V5.80851ZM12.5068 5.05265C11.8594 4.49104 10.8516 4.95139 10.8516 5.80851V8.76652L10.8457 8.86808C10.7944 9.37188 10.3675 9.76305 9.85156 9.80558L9.44922 9.8466C5.37063 10.3374 3.50006 13.0427 3.5 16.9843C5.53883 14.885 7.34201 14.5134 9.85059 14.456C10.4027 14.4433 10.8515 14.894 10.8516 15.4462V18.3808C10.8516 19.1908 11.7494 19.6434 12.3926 19.2226L12.5176 19.1269L19.6533 12.747C20.0743 12.3706 20.0964 11.7283 19.7227 11.3241L19.6426 11.247L12.5068 5.05265Z" fill="currentColor"/>',"_sentryDebugIdIdentifier","--font-sans",`', viewId: viewId, widgetId: widgetId });
  setTimeout(kickResize, 0);
  setTimeout(kickResize, 60);
  setTimeout(kickResize, 240);
  setTimeout(measure, 0);
  setTimeout(measure, 120);
})();
<\/script>`,"Widget conversation action is disabled.","deltaMode","pending","daimon-blueprint-widget:annotation-hit-test",`') { inputState = d.inputState; updateInputGlobals(); notify(inputListeners, inputState); return; }
	    if (d.type === '`,`', { canvasId: window.DaimonCanvas ? window.DaimonCanvas.canvasId : '', mountId: window.DaimonCanvas ? window.DaimonCanvas.mountId : '', theme: theme.theme, tokens: clone(theme.tokens) });
    notify(themeListeners, theme);
  }
  // Translate copy only; never replace interactive nodes or write form values.
  function translateBoundElements(root) {
    if (!boot.i18n) return;
    var selector = '[data-i18n], [data-i18n-placeholder], [data-i18n-aria-label]';
    var nodes = Array.from(root.querySelectorAll ? root.querySelectorAll(selector) : []);
    if (root.matches && root.matches(selector)) nodes.unshift(root);
    nodes.forEach(function (node) {
      ['placeholder', 'aria-label'].forEach(function (attribute) {
        var key = node.getAttribute('data-i18n-' + attribute);
        if (key !== null) {
          var translated = translate(key);
          if (node.getAttribute(attribute) !== translated) node.setAttribute(attribute, translated);
        }
      });
      var key = node.getAttribute('data-i18n');
      // data-i18n belongs on a text leaf (for example a button's label span).
      var editable = node.closest('[contenteditable]:not([contenteditable="false" i])');
      var implicitOptionValue = node.tagName === 'OPTION' && !node.hasAttribute('value');
      if (key !== null && node.childElementCount === 0 && !editable && !implicitOptionValue && !/^(INPUT|TEXTAREA|SELECT)$/.test(node.tagName)) {
        var translated = translate(key);
        if (node.textContent !== translated) node.textContent = translated;
      }
    });
  }
  if (boot.i18n) {
    document.addEventListener('DOMContentLoaded', function () { translateBoundElements(document); }, { once: true });
    var translationObserver = new MutationObserver(function (records) {
      records.forEach(function (record) {
        if (record.type === 'attributes') translateBoundElements(record.target);
        else record.addedNodes.forEach(function (node) { if (node.nodeType === 1) translateBoundElements(node); });
      });
    });
    translationObserver.observe(document.documentElement, {
      subtree: true, childList: true, attributes: true,
      attributeFilter: ['data-i18n', 'data-i18n-placeholder', 'data-i18n-aria-label']
    });
    window.addEventListener('pagehide', function () { translationObserver.disconnect(); }, { once: true });
  }
  function applyLocale(next) {
    var value = typeof next === 'string' ? next.trim() : '';
    if (!value) return;
    var changed = value !== locale;
    locale = value;
    translator.setLocale(locale);
    document.documentElement.setAttribute('lang', boot.i18n ? translator.resolvedLocale : locale);
    translateBoundElements(document);
    if (changed) notify(localeListeners, locale);
  }
  function writeTokenStyle(tokens) {
    var style = document.getElementById('__daimon_tokens');
    if (!style) { style = document.createElement('style'); style.id = '__daimon_tokens'; (document.head || document.documentElement).appendChild(style); }
    var css = ':root{';
    for (var k in tokens) {
      if (Object.prototype.hasOwnProperty.call(tokens, k) && /^--[\\w-]+$/.test(k)) {
        css += k + ':' + String(tokens[k]).replace(/[;{}<]/g, '') + ';';
      }
    }
    css += '}';
    style.textContent = css;
  }
  applyTheme(theme);
  applyLocale(locale);

  function dispatchPetPointerEvent(data) {
    var riveCanvas = document.getElementById('rive-pet');
    if (!riveCanvas || String(riveCanvas.tagName || '').toUpperCase() !== 'CANVAS') return;
    var eventTypesByPhase = {
      enter: ['mouseover'],
      leave: ['mouseout'],
      move: ['mousemove'],
      down: ['mousedown'],
      up: ['mouseup'],
      cancel: ['mouseup', 'mouseout']
    };
    var mouseEventTypes = eventTypesByPhase[String(data.phase || '')];
    if (!mouseEventTypes) return;
    var normalizedX = Number(data.normalizedX);
    var normalizedY = Number(data.normalizedY);
    var clientX = Number.isFinite(normalizedX) ? normalizedX * window.innerWidth : Number(data.clientX);
    var clientY = Number.isFinite(normalizedY) ? normalizedY * window.innerHeight : Number(data.clientY);
    if (!Number.isFinite(clientX) || !Number.isFinite(clientY)) return;
    mouseEventTypes.forEach(function (mouseEventType) {
      riveCanvas.dispatchEvent(new MouseEvent(mouseEventType, {
        bubbles: true,
        cancelable: true,
        clientX: clientX,
        clientY: clientY,
        button: Number.isFinite(Number(data.button)) ? Number(data.button) : 0,
        buttons: Number.isFinite(Number(data.buttons)) ? Number(data.buttons) : 0
      }));
    });
  }

  window.addEventListener('message', function (event) {
    if (event.source !== parent) return;
    var d = event.data;
	    if (!d || typeof d !== 'object') return;
	    if (d.type === '`,"Widget document registration returned an empty URL.","BlueprintWidgetFrameBudgetError",'<path d="M10 9.82422C10 9.03461 10.8724 8.55676 11.5381 8.98145L14.7344 11.0205C15.3361 11.4044 15.3536 12.2771 14.7676 12.6846L11.5713 14.9072C10.9083 15.3682 10.0002 14.8944 10 14.0869V9.82422Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M18 3.59961C20.1539 3.59961 21.9004 5.34609 21.9004 7.5V16.5C21.9004 18.6539 20.1539 20.4004 18 20.4004H6C3.84609 20.4004 2.09961 18.6539 2.09961 16.5V7.5C2.09961 5.34609 3.84609 3.59961 6 3.59961H18ZM6 5.40039C4.8402 5.40039 3.90039 6.3402 3.90039 7.5V16.5C3.90039 17.6598 4.8402 18.5996 6 18.5996H18C19.1598 18.5996 20.0996 17.6598 20.0996 16.5V7.5C20.0996 6.3402 19.1598 5.40039 18 5.40039H6Z" fill="currentColor"/>',"daimon-pet:files-dropped",'<path d="M8.4091 12.1693H14.5909C15.093 12.1693 15.5 11.7663 15.5 11.2693C15.5 10.7722 15.093 10.3693 14.5909 10.3693H8.4091C7.90702 10.3693 7.50001 10.7722 7.50001 11.2693C7.50001 11.7663 7.90702 12.1693 8.4091 12.1693Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M3.10001 11.2691C3.10001 6.62983 6.8607 2.86914 11.5 2.86914C16.1393 2.86914 19.9 6.62983 19.9 11.2691C19.9 13.2786 19.1945 15.1231 18.0177 16.5687L20.5758 19.1268C20.9273 19.4783 20.9273 20.0482 20.5758 20.3996C20.2243 20.7511 19.6545 20.7511 19.303 20.3996L16.739 17.8357C15.3026 18.9831 13.4815 19.6691 11.5 19.6691C6.8607 19.6691 3.10001 15.9084 3.10001 11.2691ZM11.5 4.66914C7.85481 4.66914 4.90001 7.62395 4.90001 11.2691C4.90001 14.9143 7.85481 17.8691 11.5 17.8691C15.1452 17.8691 18.1 14.9143 18.1 11.2691C18.1 7.62395 15.1452 4.66914 11.5 4.66914Z" fill="currentColor"/>',"Canvas runtime request requires a mounted Canvas placement.","blueprint-widget-frame","readText maxBytes","post_message_too_large",`', { name: String(name == null ? '' : name), payload: clone(payload) }); };
	  if (apiCapabilities.openCanvas === true && boot.canvas) {
	    window.DaimonCanvas.openCanvas = function (options) {
	      var targetKey = options && typeof options === 'object' ? options.targetKey : null;
	      if (typeof targetKey !== 'string' || targetKey.length > 32 || ['example', 'efficiency', 'about', 'cool'].indexOf(targetKey) < 0) {
	        var error = new Error('A valid dashboard tutorial target is required.');
	        error.code = 'invalid_target';
	        return Promise.reject(error);
	      }
	      return request('`,`<style>
  `,"Widget downloads are disabled in Case replay.","degraded",`', viewId: viewId, widgetId: widgetId, requestId: locateRequestId, ok: locateElement !== null, element: locateElement });
	      return;
	    }
	    if (d.type === '`,"importFile",`', canvasDataDetail()); notify(dataListeners, data); return; }
	    if (d.type === '`,'" is not supported.',"0 0 24 24","visibleContent","invalid_type","unknown_field",'<path fill-rule="evenodd" clip-rule="evenodd" d="M11.386 21.6387C11.7378 21.988 12.3059 21.987 12.6565 21.6364L18.1949 16.098C18.5464 15.7465 18.5464 15.1766 18.1949 14.8252C17.8434 14.4737 17.2736 14.4737 16.9221 14.8252L12.9201 18.8272V3.00002C12.9201 2.50297 12.5171 2.10003 12.0201 2.10003C11.523 2.10003 11.1201 2.50297 11.1201 3.00002V18.8383L7.07554 14.8229C6.7228 14.4727 6.15295 14.4747 5.80275 14.8275C5.45255 15.1802 5.45461 15.7501 5.80735 16.1003L11.386 21.6387Z" fill="currentColor"/>',"blueprint.resources.readBytes returned an invalid payload.",'<path d="M5.417 4.01093C5.68927 3.97886 5.96542 4.01769 6.21973 4.12323L6.22071 4.12226L20.8008 9.4953C21.0761 9.60824 21.3146 9.79548 21.4893 10.0344L21.5606 10.1408L21.6231 10.2512C21.7579 10.5149 21.8181 10.8116 21.7949 11.1086C21.7684 11.4479 21.6343 11.7699 21.4131 12.0285C21.1919 12.2871 20.8945 12.4683 20.5635 12.5471L20.5645 12.548L14.4053 14.0217C14.3128 14.0438 14.2275 14.0913 14.1602 14.1584C14.0927 14.2257 14.0447 14.3109 14.0225 14.4035L12.5498 20.5578L12.5508 20.5588C12.4728 20.891 12.2912 21.1901 12.0322 21.4123C11.7733 21.6344 11.4504 21.7685 11.1104 21.7951C10.7702 21.8216 10.4299 21.7391 10.1397 21.5598C9.84941 21.3804 9.6236 21.1132 9.49512 20.7971L4.12207 6.22089L4.12305 6.21991C4.00215 5.92871 3.96917 5.60873 4.0293 5.29902L4.05567 5.18183C4.12903 4.91318 4.27185 4.66779 4.46973 4.46991C4.69594 4.24373 4.98484 4.09051 5.29883 4.02948L5.417 4.01093ZM10.9365 19.5666L12.2725 13.9836C12.3724 13.568 12.5852 13.187 12.8877 12.885C13.1902 12.5829 13.5705 12.37 13.9863 12.2707L19.5664 10.9348L5.95996 5.96015L10.9365 19.5666Z" fill="currentColor"/>','<path d="M10 5.1875C7.05286 6.05121 4.90039 8.77341 4.90039 12C4.90039 15.9212 8.07878 19.0996 12 19.0996C15.2265 19.0996 17.9477 16.947 18.8115 14H20.6719C19.764 17.9521 16.2274 20.9004 12 20.9004C7.08467 20.9004 3.09961 16.9153 3.09961 12C3.09961 7.77248 6.04784 4.23491 10 3.32715V5.1875Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M12 2.09961C17.4676 2.09961 21.9004 6.53238 21.9004 12C21.9004 12.4661 21.5457 12.8495 21.0918 12.8955L21 12.9004H12C11.5029 12.9004 11.0996 12.4971 11.0996 12V3C11.0996 2.50294 11.5029 2.09961 12 2.09961ZM12.9004 11.0996H20.0498C19.6346 7.34553 16.6545 4.36541 12.9004 3.9502V11.0996Z" fill="currentColor"/>',"_sentryDebugIds","fileName","script-src ","requestId","daily-briefing","fill","number",`', detail);
	    notify(viewStateListeners, detail);
	    return request('`,'<g clip-path="url(#clip0_12787_15747)"><rect x="18.5" y="4.5" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="17.5" y="2.5" width="1" height="11" transform="rotate(90 17.5 2.5)" fill="currentColor" fill-opacity="0.9"/><rect x="18.5" y="19.5" width="1" height="1" transform="rotate(90 18.5 19.5)" fill="currentColor" fill-opacity="0.9"/><rect x="4.5" y="5.5" width="1" height="1" transform="rotate(90 4.5 5.5)" fill="currentColor" fill-opacity="0.9"/><rect x="20.5" y="17.5" width="1" height="1" transform="rotate(90 20.5 17.5)" fill="currentColor" fill-opacity="0.9"/><rect x="5.5" y="4.5" width="1" height="1" transform="rotate(90 5.5 4.5)" fill="currentColor" fill-opacity="0.9"/><rect x="5.5" y="3.5" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="18.5" y="18.5" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="6.5" y="20.5" width="11" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="3.5" y="17.5" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="4.5" y="18.5" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="5.5" y="19.5" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="2.5" y="6.5" width="1" height="11" fill="currentColor" fill-opacity="0.9"/><rect x="9" y="8.5" width="1.5" height="7" fill="currentColor" fill-opacity="0.9"/><rect x="13.5" y="8.5" width="1.5" height="7" fill="currentColor" fill-opacity="0.9"/><rect x="19.5" y="5.5" width="1" height="1" fill="currentColor" fill-opacity="0.9"/><rect x="20.5" y="6.5" width="1" height="11" fill="currentColor" fill-opacity="0.9"/><rect x="17.5" y="3.5" width="1" height="1" fill="currentColor" fill-opacity="0.9"/></g><defs><clipPath id="clip0_12787_15747"><rect width="24" height="24" fill="white"/></clipPath></defs>',"4612616MUGwKO",'<path fill-rule="evenodd" clip-rule="evenodd" d="M12.001 6.18164C13.8356 6.18235 15.3249 7.67013 15.3252 9.50488C15.3251 10.4945 14.8908 11.3832 14.2041 11.9922C16.3224 12.7163 18.0686 14.5261 18.3242 17.4199C18.3676 17.9145 18.0012 18.3513 17.5068 18.3955C17.012 18.439 16.5752 18.0729 16.5312 17.5781C16.0428 12.0476 7.95919 12.0477 7.4707 17.5781C7.42686 18.0727 6.98965 18.4385 6.49512 18.3955C6.00018 18.3518 5.63427 17.9148 5.67773 17.4199C5.93336 14.5257 7.6792 12.7161 9.79785 11.9922C9.11112 11.3832 8.67781 10.4947 8.67773 9.50488C8.67798 7.66984 10.1659 6.18188 12.001 6.18164ZM12.001 7.98242C11.16 7.98266 10.4788 8.66395 10.4785 9.50488C10.4786 10.3459 11.16 11.0281 12.001 11.0283C12.8416 11.0276 13.5243 10.3456 13.5244 9.50488C13.5242 8.66424 12.8415 7.98313 12.001 7.98242Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M16.4355 3.09961C19.1417 3.09961 21.3359 5.2938 21.3359 8V16.8711C21.3359 19.5773 19.1417 21.7715 16.4355 21.7715H7.56445C4.85826 21.7715 2.66406 19.5773 2.66406 16.8711V8C2.66406 5.29381 4.85826 3.09961 7.56445 3.09961H16.4355ZM7.56445 4.90039C5.85237 4.90039 4.46484 6.28792 4.46484 8V16.8711C4.46484 18.5832 5.85237 19.9707 7.56445 19.9707H16.4355C18.1476 19.9707 19.5352 18.5832 19.5352 16.8711V8C19.5352 6.28792 18.1476 4.90039 16.4355 4.90039H7.56445Z" fill="currentColor"/>',"absolutePath","resetPending"," must be JSON-compatible.","Widget startup failed.","--kimi-color-border",".pdf"," requires path or fileRef.","rgba(0,0,0,0.45)","saveInput","stringify","') { data = (d.data && typeof d.data === 'object') ? d.data : {}; dataSnapshot = JSON.stringify(data); updateDataGlobals(); emitDomEvent('","ui-monospace, SFMono-Regular, Menlo, Consolas, monospace","en-US","todo-habit","daimon-blueprint-widget:set-input-state","style-src ",`') { setAnnotatedSelectors(d.selectors instanceof Array ? d.selectors : []); }
  });
})();
<\/script>`,"'self' data: blob: daimon-widget-resource: daimon-resource: http: https:","handleFilesRequest","startsWith","readText","element","exportFile",'" is not declared by this Widget.',"--kimi-color-text-primary","setTimeout","daimon-pet:pointer","every","Invalid BCP-47 locale tag: ","worker-src 'self' data: blob:","headers","onboardingReplayWidgetResourceRegistry","daimon-blueprint-widget:view-state","type","rgba(0,0,0,0.03)","daimon-pet:window-op","image/","8px",`',
        widgetId: String(context.widgetId || ''),
        viewId: String(context.viewId || ''),
        payload: payload
      }, '*');
    } catch (_) {}
  }

  function imageIndex(image) {
    try { return Array.prototype.indexOf.call(document.images || [], image); } catch (_) { return -1; }
  }

  function onImageEvent(event) {
    var image = event && event.target;
    if (!image || String(image.tagName || '').toUpperCase() !== 'IMG') return;
    send(event.type === 'error' ? 'image-error' : 'image-load', {
      imageIndex: imageIndex(image),
      image: imageState(image)
    });
  }

  function snapshot(phase) {
    var images = [];
    try { images = Array.prototype.slice.call(document.images || []); } catch (_) { images = []; }
    var bySourceKind = {};
    var loaded = 0, failed = 0, pending = 0, idle = 0;
    var failures = [];
    for (var index = 0; index < images.length; index += 1) {
      var state = imageState(images[index]);
      bySourceKind[state.sourceKind] = Number(bySourceKind[state.sourceKind] || 0) + 1;
      if (state.complete && state.naturalWidth > 0) loaded += 1;
      // A source-less placeholder is complete with zero natural dimensions,
      // even though no load has failed. Real error events still report above.
      else if (state.complete && !hasImageSource(images[index])) idle += 1;
      else if (state.complete) {
        failed += 1;
        failures.push({ imageIndex: index, image: state });
      } else pending += 1;
    }
    send('snapshot', {
      phase: phase,
      total: images.length,
      loaded: loaded,
      failed: failed,
      pending: pending,
      idle: idle,
      bySourceKind: bySourceKind,
      failures: failures
    });
  }

  document.addEventListener('load', onImageEvent, true);
  document.addEventListener('error', onImageEvent, true);
  send('diagnostics-installed', { documentReadyState: document.readyState });
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { snapshot('dom-content-loaded'); }, { once: true });
  } else {
    snapshot('already-ready');
  }
  setTimeout(function () { snapshot('after-250ms'); }, 250);
  setTimeout(function () { snapshot('after-1500ms'); }, 1500);
})();
<\/script>`,"cubic-bezier(0.4, 0, 0.2, 1)","writeText","daimon-pet:shutdown-done","idle","Widget files pick accept must be a string or string array.","--kimi-color-surface-muted","#1783ff","cool","Expand requires an active Widget document.","100%","preview","documentReadyState","Expected a flat dictionary of string messages.","Widget files request args must be an object.","daimon-blueprint-widget:files-request","resize","iframe","daimon-blueprint-widget:conversation-action","blueprint.resources.url returned an invalid payload.","getComputedStyle","some","Widget files write utf8 data must include text.",'<path fill-rule="evenodd" clip-rule="evenodd" d="M2.10001 12C2.10001 6.53225 6.53225 2.10001 12 2.10001C17.4678 2.10001 21.9 6.53225 21.9 12C21.9 17.4678 17.4678 21.9 12 21.9C6.53225 21.9 2.10001 17.4678 2.10001 12ZM12 3.90001C7.52636 3.90001 3.90001 7.52636 3.90001 12C3.90001 16.4736 7.52636 20.1 12 20.1C16.4736 20.1 20.1 16.4736 20.1 12C20.1 7.52636 16.4736 3.90001 12 3.90001Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M17.1363 8.56362C17.4878 8.91509 17.4878 9.48494 17.1363 9.83641L11.1489 15.8239C10.7974 16.1754 10.2275 16.1754 9.87606 15.8239L7.15448 13.1023C6.80301 12.7508 6.80301 12.181 7.15448 11.8295C7.50595 11.4781 8.0758 11.4781 8.42727 11.8295L10.5125 13.9147L15.8636 8.56362C16.215 8.21215 16.7849 8.21215 17.1363 8.56362Z" fill="currentColor"/>',"invalid_file_ref","openLink","selector","code","timer","9093YlCsoQ","3.2.28+e69611da7c","name",'Widget files operation "',"blueprint-widget-frame--active","toString","kimiAgent.widget.degraded","i18n","Widget files writeText contents must be a string.","daimon-canvas:wheel","tag","Widget files readText requires path or fileRef.","loaded","Too many pending widget requests.","documentActivated","status","music-player","Widget file resource returned HTTP ","too_many_requests","intent",'<path d="M11.7075 2.76001C12.0589 2.4086 12.6285 2.40873 12.9799 2.76001L21.2397 11.0198C21.5911 11.3713 21.5911 11.9408 21.2397 12.2922C20.8883 12.6436 20.3187 12.6436 19.9672 12.2922L19.9145 12.2395L15.4594 16.6956C15.474 18.3714 14.8988 20.0091 13.6684 21.2395C13.3169 21.591 12.7474 21.591 12.396 21.2395L8.21138 17.0559L4.90084 20.3469C4.54823 20.6971 3.97866 20.6946 3.62838 20.342C3.27809 19.9894 3.27971 19.4199 3.63228 19.0696L6.93892 15.7825L2.76021 11.6047C2.40876 11.2533 2.40875 10.6828 2.76021 10.3313C3.99062 9.10095 5.6283 8.52573 7.30416 8.54028L11.7592 4.08423L11.7075 4.03247C11.3562 3.68101 11.3562 3.11143 11.7075 2.76001ZM8.29927 10.0901C8.11572 10.2736 7.86199 10.3691 7.60299 10.3518C6.55349 10.2817 5.55898 10.5143 4.73873 11.0374L12.9624 19.261C13.4854 18.4407 13.7181 17.4462 13.6479 16.3967C13.6306 16.1378 13.7261 15.884 13.9096 15.7004L18.642 10.967L13.0317 5.35669L8.29927 10.0901Z" fill="currentColor"/>',"positive","readBytes","isArray","flatMap","div","taskCenterMode","conversations.send","#a44185","__scopeId","html","Widget saveInput capability is disabled.","BlueprintWidgetFrame","Blueprint resources request returned an invalid payload.",'<path fill-rule="evenodd" clip-rule="evenodd" d="M6.00001 4.9001C5.70827 4.9001 5.42848 5.01599 5.22219 5.22228C5.0159 5.42857 4.90001 5.70836 4.90001 6.0001V8.0001C4.90001 8.49715 4.49706 8.9001 4.00001 8.9001C3.50295 8.9001 3.10001 8.49715 3.10001 8.0001V6.0001C3.10001 5.23097 3.40554 4.49334 3.9494 3.94949C4.49325 3.40563 5.23088 3.1001 6.00001 3.1001H8.00001C8.49706 3.1001 8.90001 3.50304 8.90001 4.0001C8.90001 4.49715 8.49706 4.9001 8.00001 4.9001H6.00001Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M15.1 4.0001C15.1 3.50304 15.5029 3.1001 16 3.1001H18C18.7691 3.1001 19.5068 3.40563 20.0506 3.94949C20.5945 4.49334 20.9 5.23097 20.9 6.0001V8.0001C20.9 8.49715 20.4971 8.9001 20 8.9001C19.5029 8.9001 19.1 8.49715 19.1 8.0001V6.0001C19.1 5.70836 18.9841 5.42857 18.7778 5.22228C18.5715 5.01599 18.2917 4.9001 18 4.9001H16C15.5029 4.9001 15.1 4.49715 15.1 4.0001Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M20 15.1001C20.4971 15.1001 20.9 15.503 20.9 16.0001V18.0001C20.9 18.7692 20.5945 19.5069 20.0506 20.0507C19.5068 20.5946 18.7691 20.9001 18 20.9001H16C15.5029 20.9001 15.1 20.4972 15.1 20.0001C15.1 19.503 15.5029 19.1001 16 19.1001H18C18.2917 19.1001 18.5715 18.9842 18.7778 18.7779C18.9841 18.5716 19.1 18.2918 19.1 18.0001V16.0001C19.1 15.503 19.5029 15.1001 20 15.1001Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M4.00001 15.1001C4.49706 15.1001 4.90001 15.503 4.90001 16.0001V18.0001C4.90001 18.2918 5.0159 18.5716 5.22219 18.7779C5.42848 18.9842 5.70827 19.1001 6.00001 19.1001H8.00001C8.49706 19.1001 8.90001 19.503 8.90001 20.0001C8.90001 20.4972 8.49706 20.9001 8.00001 20.9001H6.00001C5.23088 20.9001 4.49325 20.5946 3.9494 20.0507C3.40554 19.5069 3.10001 18.7692 3.10001 18.0001V16.0001C3.10001 15.503 3.50295 15.1001 4.00001 15.1001Z" fill="currentColor"/>',"Parameters must match en-US.",`', viewId: viewId, widgetId: widgetId,
      deltaX: ev.deltaX, deltaY: ev.deltaY, deltaMode: ev.deltaMode
    });
  }
  function clearInspectSelection() {
    selectedEl = null;
    // 解锁 ≠ 撤框：鼠标还在文档内时，框落到鼠标当前元素上（unselect / 被拒 pick 后
    // hover 已恢复，那本来就是框该在的位置），而不是撤掉等下一次 mousemove 重画。
    if (!inspectOn || !mouseInside) { moveInspectBox(null); return; }
    var el = document.elementFromPoint(lastX, lastY);
    moveInspectBox(el && el.nodeType === 1 && el !== document.documentElement && el !== document.body && !isAnnotated(el) ? el : null);
  }  function setInspect(on) {
    on = on === true;
    if (on === inspectOn) return;
    inspectOn = on;
    if (!on) { clearInspectSelection(); setAnnotatedSelectors([]); }
    document.documentElement.style.cursor = on ? 'crosshair' : '';
  }
  document.addEventListener('mousemove', onInspectMove, true);
  document.addEventListener('pointerdown', onInspectDown, true);
  document.addEventListener('mousedown', onInspectSwallow, true);
  document.addEventListener('mouseup', onInspectSwallow, true);
  document.addEventListener('click', onInspectSwallow, true);
  // 禁滚动（原因见文件头）：wheel / touchmove 在 document 级目标上被 Chrome 默认按
  // passive 处理（自 Chrome 73 / 56），布尔 capture 不会退出 passive——必须显式
  // { passive: false }，否则 preventDefault 被静默忽略。
  document.addEventListener('wheel', onInspectWheel, { capture: true, passive: false });
  document.addEventListener('touchmove', onInspectSwallow, { capture: true, passive: false });
  document.addEventListener('mouseleave', function () {
    if (!inspectOn) return;
    mouseInside = false;
    if (!selectedEl) moveInspectBox(null);
  }, true);
  // 选中锁定期间：元素被换掉（widget 重渲染）则解除锁定。
  document.addEventListener('scroll', function () {
    if (selectedEl && !selectedEl.isConnected) clearInspectSelection();
  }, true);

  window.addEventListener('message', function (event) {
    if (event.source !== parent) return;
    var d = event.data;
    if (!d || typeof d !== 'object') return;
    if (d.type === '`,"emitRuntimeWidgetUpdate","reason","unsupported_version","Widget iframe postMessage","cancelled","onclose","get",`') { setInspect(d.enabled === true); return; }
    if (d.type === '`,"inputState","hasOwn","find",'<path fill-rule="evenodd" clip-rule="evenodd" d="M8 12.0993C8.49691 12.0993 8.90016 12.5028 8.90039 12.9997V17.9997C8.90039 19.6013 7.60163 20.9001 6 20.9001C4.39837 20.9001 3.09961 19.6013 3.09961 17.9997C3.09984 16.3982 4.39852 15.0993 6 15.0993C6.38939 15.0993 6.76033 15.1778 7.09961 15.317V12.9997C7.09984 12.5028 7.50309 12.0993 8 12.0993ZM6 16.9001C5.39263 16.9001 4.90062 17.3923 4.90039 17.9997C4.90039 18.6072 5.39249 19.0993 6 19.0993C6.60751 19.0993 7.09961 18.6072 7.09961 17.9997C7.09938 17.3923 6.60737 16.9001 6 16.9001Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M18.627 3.35611C19.8025 3.12106 20.9001 4.02068 20.9004 5.21939V15.9997C20.9004 17.6013 19.6016 18.9001 18 18.9001C16.3984 18.9001 15.0996 17.6013 15.0996 15.9997C15.0998 14.3982 16.3985 13.0993 18 13.0993C18.3894 13.0993 18.7603 13.1778 19.0996 13.317V9.21939C19.0993 9.15657 19.0421 9.10946 18.9805 9.12173L12.6768 10.3825C12.1894 10.4799 11.7148 10.1637 11.6172 9.67642C11.52 9.18922 11.8361 8.71439 12.3232 8.61685L18.627 7.35611C18.7868 7.32415 18.9452 7.31502 19.0996 7.32291V5.21939C19.0993 5.15657 19.0421 5.10946 18.9805 5.12173L12.6768 6.38248C12.1894 6.47994 11.7148 6.16372 11.6172 5.67642C11.52 5.18922 11.8361 4.71439 12.3232 4.61685L18.627 3.35611ZM18 14.9001C17.3926 14.9001 16.9006 15.3923 16.9004 15.9997C16.9004 16.6072 17.3925 17.0993 18 17.0993C18.6075 17.0993 19.0996 16.6072 19.0996 15.9997C19.0994 15.3923 18.6074 14.9001 18 14.9001Z" fill="currentColor"/><path d="M7.32422 5.38931C7.61669 4.87032 8.38346 4.87015 8.67578 5.38931L8.73047 5.50845L8.89551 5.95376L8.97949 6.1481C9.19937 6.58817 9.57968 6.93145 10.0459 7.10415L10.4912 7.26919C11.127 7.50461 11.1666 8.36217 10.6104 8.67544L10.4912 8.73013L10.0459 8.89517C9.5799 9.06783 9.19939 9.41141 8.97949 9.85123L8.89551 10.0456L8.73047 10.4909C8.49495 11.1267 7.63737 11.1665 7.32422 10.61L7.26953 10.4909L7.10449 10.0456C6.93172 9.57931 6.58767 9.19898 6.14746 8.97916L5.9541 8.89517L5.50879 8.73013C4.83054 8.47903 4.83061 7.52037 5.50879 7.26919L5.9541 7.10415L6.14746 7.02017C6.58757 6.80032 6.93176 6.41995 7.10449 5.95376L7.26953 5.50845L7.32422 5.38931Z" fill="currentColor"/>',"unknown","total"," target must include exactly one of path or fileRef.","slice","24px","Error","Widget frame unmounted.",'<path fill-rule="evenodd" clip-rule="evenodd" d="M8.09752 2.19507C8.5421 1.97278 9.08271 2.15298 9.305 2.59756L10.0562 4.10005H13.5C13.9971 4.10005 14.4 4.50299 14.4 5.00005C14.4 5.49711 13.9971 5.90005 13.5 5.90005H12.3106C12.2556 6.2319 12.1667 6.64073 12.0226 7.0987C11.7254 8.04355 11.191 9.20402 10.2334 10.3239C11.4166 11.196 12.5606 11.7524 13.4512 12.0987C13.978 12.3036 14.4136 12.434 14.7124 12.5122L14.7348 12.5181L15.695 10.5976C15.8475 10.2927 16.1591 10.1 16.5 10.1C16.8409 10.1 17.1525 10.2927 17.305 10.5976L20.7969 17.5814L20.8044 17.5959L20.8137 17.615L21.805 19.5976C22.0273 20.0421 21.8471 20.5827 21.4025 20.805C20.9579 21.0273 20.4173 20.8471 20.195 20.4025L19.4438 18.9H13.5562L12.805 20.4025C12.5827 20.8471 12.0421 21.0273 11.5975 20.805C11.1529 20.5827 10.9727 20.0421 11.195 19.5976L12.1863 17.615C12.1917 17.6036 12.1973 17.5924 12.2031 17.5814L13.9146 14.1583C13.6034 14.0667 13.2256 13.9423 12.7988 13.7764C11.7294 13.3605 10.3442 12.6802 8.92538 11.5924C7.79753 12.5167 6.69473 13.0764 5.83285 13.4112C5.33899 13.603 4.92286 13.7216 4.62401 13.7931C4.47449 13.8288 4.35399 13.8529 4.26741 13.8684C4.2241 13.8762 4.18924 13.8818 4.16343 13.8858L4.13156 13.8904L4.12084 13.8919L4.11682 13.8924L4.11514 13.8927C4.11514 13.8927 4.11368 13.8928 4.00001 13L4.11368 13.8928C3.62061 13.9556 3.17 13.6068 3.10722 13.1137C3.0446 12.6219 3.39148 12.1723 3.88256 12.1077L3.94947 12.0967C4.00428 12.0869 4.09114 12.0698 4.20543 12.0424C4.43422 11.9877 4.77156 11.8924 5.18106 11.7334C5.84103 11.477 6.68484 11.0564 7.56458 10.3753C7.15054 9.93496 6.78945 9.48388 6.50421 9.10102C6.26672 8.78224 6.07517 8.50172 5.94227 8.29973C5.87571 8.19858 5.82359 8.11671 5.78748 8.05909C5.76942 8.03027 5.75535 8.00749 5.74545 7.99135L5.73377 7.9722L5.73032 7.96651L5.72864 7.96371C5.71133 7.9349 5.69582 7.9055 5.68208 7.87566C5.49265 7.46416 5.6393 6.96717 6.03659 6.72853C6.09037 6.69623 6.14617 6.6702 6.20315 6.65023C6.59739 6.51205 7.04758 6.66421 7.27129 7.03623L7.27266 7.0385L7.28001 7.05054C7.28695 7.06186 7.29793 7.07964 7.31274 7.10328C7.34239 7.15059 7.38731 7.2212 7.44595 7.31032C7.56343 7.48886 7.73484 7.73997 7.94765 8.02562C8.21085 8.37889 8.52772 8.77187 8.8756 9.14201C9.64226 8.24147 10.0681 7.3133 10.3056 6.55854C10.381 6.3186 10.4372 6.09683 10.4791 5.90005H9.51951C9.50696 5.90031 9.49442 5.90031 9.48191 5.90005H4.00001C3.50296 5.90005 3.10001 5.49711 3.10001 5.00005C3.10001 4.50299 3.50296 4.10005 4.00001 4.10005H8.04378L7.69503 3.40254C7.67314 3.35877 7.65516 3.31407 7.64094 3.26883C7.51078 2.8546 7.69671 2.39547 8.09752 2.19507ZM16.5 13.0125L18.5438 17.1H14.4562L16.5 13.0125Z" fill="currentColor"/><path d="M15.1 4.00007C15.1 3.50301 15.5029 3.10007 16 3.10007H18C19.6016 3.10007 20.9 4.39844 20.9 6.00007V8.00007C20.9 8.49712 20.497 8.90007 20 8.90007C19.5029 8.90007 19.1 8.49712 19.1 8.00007V6.00007C19.1 5.39255 18.6075 4.90007 18 4.90007H16C15.5029 4.90007 15.1 4.49712 15.1 4.00007Z" fill="currentColor"/><path d="M3.99998 15.1001C4.49703 15.1001 4.89998 15.503 4.89998 16.0001V18.0001C4.89998 18.6076 5.39246 19.1001 5.99998 19.1001H7.99998C8.49703 19.1001 8.89998 19.503 8.89998 20.0001C8.89998 20.4971 8.49703 20.9001 7.99998 20.9001H5.99998C4.39835 20.9001 3.09998 19.6017 3.09998 18.0001V16.0001C3.09998 15.503 3.50292 15.1001 3.99998 15.1001Z" fill="currentColor"/>',"' || d.type === '","inspectAnnotatedSelectors","allowShrink",`') { settle(d.requestId, d.ok === true, Object.prototype.hasOwnProperty.call(d, 'value') ? d.value : d.data, d.error); return; }
	    if (d.type === '`,`') { measure(); return; }
	  });

  var lastH = -1, lastW = -1, lastContentH = -1, lastVisibleContent = false, frame = 0;
  function measureElementScrollBottom(element) {
    if (!element || typeof element.getBoundingClientRect !== 'function') return 0;
    var root = document.documentElement;
    var rootRect = root && typeof root.getBoundingClientRect === 'function' ? root.getBoundingClientRect() : { top: 0 };
    var rect = element.getBoundingClientRect();
    var top = Math.max(0, rect.top - rootRect.top + (window.scrollY || window.pageYOffset || 0));
    return top + Math.max(element.scrollHeight || 0, element.offsetHeight || 0, element.clientHeight || 0);
  }
  function measureElementWidth(element) {
    if (!element || typeof element.getBoundingClientRect !== 'function') return 0;
    var rect = element.getBoundingClientRect();
    return Math.max(rect.width || 0, element.scrollWidth || 0, element.offsetWidth || 0, element.clientWidth || 0);
  }
  function measureElementHeight(element) {
    if (!element || typeof element.getBoundingClientRect !== 'function') return 0;
    var rect = element.getBoundingClientRect();
    return Math.max(rect.height || 0, element.offsetHeight || 0);
  }
  function readCssPixelValue(value) {
    var parsed = Number.parseFloat(value || '0');
    return Number.isFinite(parsed) ? parsed : 0;
  }
  function measureBodyHorizontalPadding(body) {
    if (!body || typeof getComputedStyle !== 'function') return 0;
    var style = getComputedStyle(body);
    return readCssPixelValue(style.paddingLeft) + readCssPixelValue(style.paddingRight);
  }
  function measuredContentHeight() {
    var body = document.body;
    if (!body) return 0;
    var height = Math.max(body.offsetHeight || 0, measureElementHeight(body));
    if (body.children) {
      for (var i = 0; i < body.children.length; i += 1) height = Math.max(height, measureElementScrollBottom(body.children[i]));
    }
    return height;
  }
  function measuredHeight() {
    var body = document.body, root = document.documentElement;
    var height = Math.max(body ? body.scrollHeight : 0, body ? body.offsetHeight : 0, root ? root.scrollHeight : 0, root ? root.offsetHeight : 0);
    if (body && body.children) {
      for (var i = 0; i < body.children.length; i += 1) height = Math.max(height, measureElementScrollBottom(body.children[i]));
    }
    return height;
  }
  function measuredWidth() {
    var body = document.body, root = document.documentElement;
    var width = 0;
    if (body && body.children && body.children.length) {
      var minLeft = null, maxRight = null;
      for (var i = 0; i < body.children.length; i += 1) {
        var child = body.children[i];
        if (!child || typeof child.getBoundingClientRect !== 'function') continue;
        var rect = child.getBoundingClientRect();
        var childWidth = measureElementWidth(child);
        if (childWidth > 0) width = Math.max(width, childWidth);
        if (rect.width > 0) {
          minLeft = minLeft === null ? rect.left : Math.min(minLeft, rect.left);
          maxRight = maxRight === null ? rect.right : Math.max(maxRight, rect.right);
        }
      }
      if (minLeft !== null && maxRight !== null) width = Math.max(width, maxRight - minLeft);
      width += measureBodyHorizontalPadding(body);
    }
    if (!(width > 0)) width = Math.max(body ? body.scrollWidth : 0, body ? body.offsetWidth : 0, root ? root.scrollWidth : 0, root ? root.offsetWidth : 0);
    return width;
  }
  function isTransparentColor(value) {
    if (!value || value === 'transparent') return true;
    return /^rgba\\([^)]*,\\s*0(?:\\.0+)?\\)$/i.test(value);
  }
  function hasVisiblePaint(style) {
    if (!style) return false;
    if (style.backgroundImage && style.backgroundImage !== 'none') return true;
    if (!isTransparentColor(style.backgroundColor)) return true;
    var widths = [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth];
    var colors = [style.borderTopColor, style.borderRightColor, style.borderBottomColor, style.borderLeftColor];
    for (var i = 0; i < widths.length; i += 1) {
      if (readCssPixelValue(widths[i]) > 0 && !isTransparentColor(colors[i])) return true;
    }
    return false;
  }
  function elementHasBox(element) {
    if (!element || typeof element.getBoundingClientRect !== 'function') return false;
    var rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }
  function isElementVisible(element) {
    if (!element || typeof getComputedStyle !== 'function') return false;
    var style = getComputedStyle(element);
    return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0' && elementHasBox(element);
  }
  function elementHasVisibleContent(element) {
    if (!element || element.nodeType !== 1 || !isElementVisible(element)) return false;
    var tag = String(element.tagName || '').toLowerCase();
    if (/^(script|style|link|meta|head|template|noscript)$/i.test(tag)) return false;
    if (/^(img|svg|canvas|video|iframe|button|input|select|textarea)$/i.test(tag)) return true;
    for (var child = element.firstChild; child; child = child.nextSibling) {
      if (child.nodeType === 3 && String(child.textContent || '').trim().length > 0) return true;
      if (child.nodeType === 1 && elementHasVisibleContent(child)) return true;
    }
    return tag !== 'html' && tag !== 'body' && hasVisiblePaint(getComputedStyle(element));
  }
  function hasVisibleContent() {
    var body = document.body;
    if (!body) return false;
    for (var node = body.firstChild; node; node = node.nextSibling) {
      if (node.nodeType === 3 && String(node.textContent || '').trim().length > 0) return true;
      if (node.nodeType === 1 && elementHasVisibleContent(node)) return true;
    }
    return false;
  }
  function flush() {
    frame = 0;
    var h = Math.ceil(measuredHeight());
    var w = Math.ceil(measuredWidth());
    var contentH = Math.ceil(measuredContentHeight());
    var visibleContent = hasVisibleContent();
    if (!(h > 0)) return;
    if (h === lastH && w === lastW && contentH === lastContentH && visibleContent === lastVisibleContent) return;
    lastH = h; lastW = w; lastContentH = contentH; lastVisibleContent = visibleContent;
    post({ type: '`,"clear","diagnostics-installed","updatedAt","source","byteLength","getCanvasId","daimon-pet:interactive-region","--Colors-Red","example",'<path d="M17.9542 4.77253C18.3056 4.42106 18.8761 4.42106 19.2276 4.77253C19.579 5.12401 19.579 5.69452 19.2276 6.04597L13.2735 12.0001L19.2276 17.9542C19.5791 18.3056 19.5791 18.8761 19.2276 19.2276C18.8761 19.5791 18.3056 19.5791 17.9542 19.2276L12.0001 13.2735L6.04595 19.2276C5.69451 19.5791 5.12399 19.579 4.77252 19.2276C4.42104 18.8761 4.42104 18.3056 4.77252 17.9542L10.7266 12.0001L4.77252 6.04597C4.42104 5.6945 4.42104 5.124 4.77252 4.77253C5.12399 4.42107 5.69448 4.42106 6.04595 4.77253L12.0001 10.7266L17.9542 4.77253Z" fill="currentColor"/>','html,body{background:transparent;color:var(--kimi-color-text-primary,var(--color-text-primary,CanvasText));font-family:var(--kimi-font-sans,var(--font-sans,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif));font-size:16px;line-height:24px}',"skipped","--Colors-PositiveGreen","#dcdcaa","filePath","40ryJiRt","rgba(255,255,255,0.12)","daimon-pet:state","stack","endsWith","--Labels-Primary","invalid_locale","daimon-blueprint-widget:set-data","description","href","getViewId","filter","Widget request failed.","image-error",`', canvasStateDetail()); notify(statusListeners, host.status); }
    if (typeof widget.inputState !== 'undefined') { inputState = widget.inputState; updateInputGlobals(); notify(inputListeners, inputState); }
  }
  function applyTheme(next) {
    theme = { theme: next && next.theme === 'dark' ? 'dark' : 'light', tokens: (next && next.tokens && typeof next.tokens === 'object') ? next.tokens : {} };
    window.__DAIMON_THEME__ = theme;
    document.documentElement.classList.toggle('dark', theme.theme === 'dark');
    document.documentElement.setAttribute('data-theme', theme.theme);
    document.documentElement.setAttribute('data-color-scheme', theme.theme);
    document.documentElement.style.colorScheme = boot.colorScheme || theme.theme;
    writeTokenStyle(theme.tokens);
    emitDomEvent('`,"failures","parse","includes","send","token","blueprint.resources.readText returned an invalid payload.","measure","'self' data: blob: daimon-widget-resource:","sendFrameMessage","readBytes maxBytes","now",".json","</head>","imageIndex","trim","conversationStatus","[WidgetImageDiag] ","not_found","capabilities","daimon-canvas:theme","rgba(0,0,0,0.6)","cancel","getPropertyValue","host-document-swap","daimon-blueprint-widget:liveness-port","daimon-pet:click","object","--Fills-F1",'<path fill-rule="evenodd" clip-rule="evenodd" d="M2.16127 12.814C1.81197 12.4622 1.81299 11.8941 2.16357 11.5435L7.70203 6.00506C8.0535 5.65359 8.62335 5.65359 8.97482 6.00506C9.32629 6.35653 9.32629 6.92638 8.97482 7.27785L4.97276 11.2799H20.8C21.297 11.2799 21.7 11.6829 21.7 12.1799C21.7 12.677 21.297 13.0799 20.8 13.0799H4.96171L8.97712 17.1244C9.32732 17.4772 9.32526 18.047 8.97252 18.3972C8.61978 18.7474 8.04993 18.7454 7.69973 18.3926L2.16127 12.814Z" fill="currentColor"/>',`') { scrollFrameByWheel(d); return; }
	    if (d.type === '`,"image","daimon-pet:display-scale","daimon-blueprint-widget:expand",'<path d="M12 2.1001C17.4676 2.10031 21.8994 6.53286 21.8994 12.0005C21.8992 17.4679 17.4674 21.8997 12 21.8999C6.53237 21.8999 2.09982 17.4681 2.09961 12.0005C2.09961 6.53273 6.53224 2.1001 12 2.1001ZM12 3.8999C7.52636 3.8999 3.89941 7.52684 3.89941 12.0005C3.89963 16.474 7.52649 20.1001 12 20.1001C16.4733 20.0999 20.0994 16.4738 20.0996 12.0005C20.0996 7.52697 16.4735 3.90011 12 3.8999ZM12 9.50049C12.4969 9.50068 12.8994 9.87055 12.8994 10.3267V16.6743C12.8992 17.1303 12.4968 17.5003 12 17.5005C11.503 17.5005 11.0998 17.1304 11.0996 16.6743V10.3267C11.0996 9.87043 11.5029 9.50049 12 9.50049ZM12 6.49951C12.4968 6.49951 12.8994 6.90313 12.8994 7.3999C12.8992 7.8965 12.4966 8.30029 12 8.30029C11.5025 8.30028 11.0998 7.8965 11.0996 7.3999C11.0996 6.90313 11.5024 6.49952 12 6.49951Z" fill="currentColor"/>',"invalid_view_state",'" /><meta http-equiv="Content-Security-Policy" content="',"Expected a map of BCP-47 locale tags to message dictionaries.","rgba(255,255,255,0.42)","false","unserializable"," > ",'<path d="M10.6 12.1692V14.36C10.6 14.8621 11.0029 15.2691 11.5 15.2691C11.997 15.2691 12.4 14.8621 12.4 14.36V12.1692H14.5909C15.093 12.1692 15.5 11.7663 15.5 11.2692C15.5 10.7722 15.093 10.3692 14.5909 10.3692H12.4V8.17816C12.4 7.67608 11.997 7.26907 11.5 7.26907C11.0029 7.26907 10.6 7.67608 10.6 8.17816V10.3692H8.40907C7.90699 10.3692 7.49998 10.7722 7.49998 11.2692C7.49998 11.7663 7.90699 12.1692 8.40907 12.1692H10.6Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M3.09998 11.2691C3.09998 6.62977 6.86067 2.86908 11.5 2.86908C16.1393 2.86908 19.9 6.62977 19.9 11.2691C19.9 13.2785 19.1945 15.1231 18.0176 16.5687L20.5758 19.1268C20.9272 19.4783 20.9272 20.0481 20.5758 20.3996C20.2243 20.751 19.6544 20.751 19.303 20.3996L16.739 17.8356C15.3026 18.9831 13.4814 19.6691 11.5 19.6691C6.86067 19.6691 3.09998 15.9084 3.09998 11.2691ZM11.5 4.66908C7.85478 4.66908 4.89998 7.62389 4.89998 11.2691C4.89998 14.9143 7.85478 17.8691 11.5 17.8691C15.1452 17.8691 18.1 14.9143 18.1 11.2691C18.1 7.62389 15.1452 4.66908 11.5 4.66908Z" fill="currentColor"/>',"5724310LIsmdw","Widget files write data encoding must be utf8 or base64.","Expected a Widget i18n object.",'<path fill-rule="evenodd" clip-rule="evenodd" d="M12 2.90002C12.4971 2.90002 12.9 3.30297 12.9 3.80002V12.2939L15.8081 9.38585C16.1595 9.03438 16.7294 9.03438 17.0808 9.38585C17.4323 9.73732 17.4323 10.3072 17.0808 10.6586L12.6364 15.1031C12.4676 15.2719 12.2387 15.3667 12 15.3667C11.7613 15.3667 11.5324 15.2719 11.3636 15.1031L6.91917 10.6586C6.5677 10.3072 6.5677 9.73732 6.91917 9.38585C7.27064 9.03438 7.84049 9.03438 8.19196 9.38585L11.1 12.2939V3.80002C11.1 3.30297 11.503 2.90002 12 2.90002ZM4.00001 13.5874C4.49706 13.5874 4.90001 13.9903 4.90001 14.4874V18.043C4.90001 18.2758 4.99249 18.499 5.1571 18.6636C5.32172 18.8282 5.54498 18.9207 5.77778 18.9207H18.2222C18.455 18.9207 18.6783 18.8283 18.8429 18.6636C19.0075 18.499 19.1 18.2758 19.1 18.043V14.4874C19.1 13.9903 19.5029 13.5874 20 13.5874C20.4971 13.5874 20.9 13.9903 20.9 14.4874V18.043C20.9 18.7531 20.6179 19.4342 20.1157 19.9364C19.6135 20.4386 18.9324 20.7207 18.2222 20.7207H5.77778C5.06759 20.7207 4.38649 20.4386 3.88431 19.9364C3.38213 19.4342 3.10001 18.7531 3.10001 18.043V14.4874C3.10001 13.9903 3.50295 13.5874 4.00001 13.5874Z" fill="currentColor"/>',"blueprint-widget-frame--staged","face","--kimi-color-danger",'<path fill-rule="evenodd" clip-rule="evenodd" d="M2.10001 11.98C2.10001 11.7413 2.19483 11.5123 2.36361 11.3436L6.84353 6.86364C7.195 6.51217 7.76485 6.51217 8.11632 6.86364C8.46779 7.21511 8.46779 7.78496 8.11632 8.13643L5.1728 11.08H16.5C17.6598 11.08 18.6 10.1398 18.6 8.97995V6.44149C18.6 5.94444 19.0029 5.54149 19.5 5.54149C19.9971 5.54149 20.4 5.94444 20.4 6.44149V8.97995C20.4 11.1339 18.6539 12.88 16.5 12.88H5.1728L8.11632 15.8235C8.46779 16.1749 8.46779 16.7448 8.11632 17.0963C7.76485 17.4477 7.195 17.4477 6.84353 17.0963L2.36361 12.6164C2.19483 12.4476 2.10001 12.2186 2.10001 11.98Z" fill="currentColor"/>',"Automation requests are disabled while a hard-refreshed Widget document starts.",'<path fill-rule="evenodd" clip-rule="evenodd" d="M5.33687 6.99039C5.3578 5.78589 5.85099 4.6378 6.7102 3.79339C7.56941 2.94899 8.7259 2.47583 9.93058 2.47583C11.1353 2.47583 12.2918 2.94899 13.151 3.79339C14.0102 4.6378 14.5034 5.78589 14.5243 6.9904L14.5244 6.99413L14.6366 15.4805L14.6367 15.4826C14.6427 15.8466 14.5763 16.2082 14.4414 16.5464C14.3062 16.8852 14.1049 17.1937 13.8492 17.4539C13.5935 17.714 13.2886 17.9207 12.9522 18.0617C12.6158 18.2028 12.2546 18.2754 11.8898 18.2754C11.5251 18.2754 11.1639 18.2028 10.8275 18.0617C10.4911 17.9207 10.1862 17.714 9.93046 17.4539C9.67477 17.1937 9.47346 16.8852 9.33826 16.5464C9.20413 16.2102 9.13775 15.8509 9.14291 15.4891L9.14291 6.8937C9.14291 6.39665 9.54585 5.9937 10.0429 5.9937C10.54 5.9937 10.9429 6.39665 10.9429 6.8937L10.9429 15.4961L10.9428 15.5118C10.9406 15.6375 10.9635 15.7625 11.0101 15.8793C11.0567 15.9961 11.1261 16.1025 11.2143 16.1922C11.3024 16.2819 11.4076 16.3531 11.5236 16.4018C11.6395 16.4504 11.7641 16.4754 11.8898 16.4754C12.0156 16.4754 12.1401 16.4504 12.2561 16.4018C12.3721 16.3531 12.4772 16.2819 12.5654 16.1922C12.6536 16.1025 12.723 15.9961 12.7696 15.8793C12.8162 15.7625 12.8391 15.6375 12.8369 15.5118L12.8368 15.508L12.7246 7.02168L12.7245 7.0199C12.7113 6.28795 12.4114 5.59037 11.8893 5.0772C11.3667 4.56361 10.6633 4.27583 9.93058 4.27583C9.19787 4.27583 8.49447 4.56361 7.97188 5.0772C7.45232 5.5878 7.15282 6.28097 7.13685 7.00892L7.24783 15.4961C7.24783 16.7273 7.73683 17.908 8.60739 18.7786C9.47795 19.6491 10.6587 20.1382 11.8898 20.1382C13.121 20.1382 14.3017 19.6491 15.1723 18.7786C16.0428 17.908 16.5319 16.7273 16.5319 15.4961L16.5411 7.33157C16.5416 6.83451 16.945 6.43202 17.4421 6.43258C17.9391 6.43313 18.3416 6.83653 18.3411 7.33359L18.3319 15.4961C18.3318 17.2045 17.6531 18.8434 16.4451 20.0514C15.2369 21.2595 13.5984 21.9382 11.8898 21.9382C10.1813 21.9382 8.54272 21.2595 7.3346 20.0514C6.12791 18.8447 5.44937 17.2086 5.44776 15.5022L5.33681 7.0178C5.33669 7.00867 5.33671 6.99953 5.33687 6.99039Z" fill="currentColor"/>',"Widget files request failed.","add","daimon-blueprint-widget:update","clientY","dark","daimon-canvas:data","omit",'<path d="M4 3.08496C4.55224 3.08496 4.99993 3.53273 5 4.08496V18.0361H19.9941L20.0967 18.041C20.6008 18.0923 20.9941 18.5185 20.9941 19.0361C20.9941 19.5538 20.6008 19.9799 20.0967 20.0312L19.9941 20.0361H5C3.89546 20.0361 3.00005 19.1407 3 18.0361V4.08496C3.00007 3.53273 3.44776 3.08496 4 3.08496ZM18.2627 6.5166C18.6316 6.10561 19.2638 6.07157 19.6748 6.44043C20.0858 6.80932 20.1198 7.44153 19.751 7.85254L15.8682 12.1787C15.1552 12.9731 13.9437 13.0678 13.1162 12.3936L10.9121 10.5967L7.45117 14.6602C7.09308 15.0805 6.46145 15.1315 6.04102 14.7734C5.6206 14.4153 5.56969 13.7837 5.92773 13.3633L9.38965 9.2998C10.0949 8.47222 11.3318 8.36 12.1748 9.04688L14.3799 10.8428L18.2627 6.5166Z" fill="currentColor"/>',"--Fills-F2","host-document-stage","blob","submit","navigate","mimeType","Widget files url requires path or fileRef.","resolve","<!doctype html><html><head>","SENTRY_RELEASE","mountId","messages.en-US.","sentry-dbid-19fd7e75-f487-4c6b-b619-48b55245f276",'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',"<script>window.__DAIMON_RIVE_WASM_URL__=","host-document-built","#ce9178",'<path fill-rule="evenodd" clip-rule="evenodd" d="M11.9799 21.9C11.7412 21.9 11.5123 21.8052 11.3435 21.6364L6.84351 17.1364C6.49204 16.7849 6.49204 16.2151 6.84351 15.8636C7.19499 15.5121 7.76483 15.5121 8.11631 15.8636L11.0799 18.8272V2.99999C11.0799 2.50293 11.4829 2.09999 11.9799 2.09999C12.477 2.09999 12.8799 2.50293 12.8799 2.99999V18.8272L15.8435 15.8636C16.195 15.5121 16.7648 15.5121 17.1163 15.8636C17.4678 16.2151 17.4678 16.7849 17.1163 17.1364L12.6163 21.6364C12.4475 21.8052 12.2186 21.9 11.9799 21.9Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M6.80505 8.13639C6.45358 7.78491 6.45357 7.21507 6.80505 6.86359L11.3435 2.32513C11.5123 2.15635 11.7412 2.06152 11.9799 2.06152C12.2186 2.06152 12.4475 2.15634 12.6163 2.32513L17.1548 6.86359C17.5062 7.21506 17.5062 7.78491 17.1548 8.13638C16.8033 8.48785 16.2334 8.48785 15.882 8.13638L11.9799 4.23432L8.07784 8.13638C7.72637 8.48786 7.15652 8.48786 6.80505 8.13639Z" fill="currentColor"/>',"theme","_blank",'"Songti SC", ui-serif, Georgia, serif',"lastRun","base64","petFileDrop",'<path d="M9.28994 4.92561C9.6436 4.57634 9.64716 4.0065 9.29789 3.65284C8.94862 3.29918 8.37878 3.29563 8.02512 3.6449L5.91339 5.73041L5.16642 4.95888C4.82067 4.60177 4.2509 4.59256 3.89379 4.9383C3.53668 5.28404 3.52747 5.85382 3.87321 6.21093L5.25245 7.63551C5.41956 7.80811 5.64874 7.90674 5.88897 7.90943C6.1292 7.91213 6.36053 7.81866 6.53146 7.64985L9.28994 4.92561Z" fill="currentColor"/><path d="M12 5.10022C11.503 5.10022 11.1 5.50316 11.1 6.00022C11.1 6.49728 11.503 6.90022 12 6.90022L19.9965 6.90022C20.4935 6.90022 20.8965 6.49728 20.8965 6.00022C20.8965 5.50316 20.4935 5.10022 19.9965 5.10022L12 5.10022Z" fill="currentColor"/><path d="M12 11.1002C11.503 11.1002 11.1 11.5032 11.1 12.0002C11.1 12.4973 11.503 12.9002 12 12.9002H19.9965C20.4935 12.9002 20.8965 12.4973 20.8965 12.0002C20.8965 11.5032 20.4935 11.1002 19.9965 11.1002L12 11.1002Z" fill="currentColor"/><path d="M11.1 18.0002C11.1 17.5032 11.503 17.1002 12 17.1002L19.9965 17.1002C20.4935 17.1002 20.8965 17.5032 20.8965 18.0002C20.8965 18.4973 20.4935 18.9002 19.9965 18.9002H12C11.503 18.9002 11.1 18.4973 11.1 18.0002Z" fill="currentColor"/><path d="M9.29789 9.77064C9.64716 10.1243 9.6436 10.6941 9.28994 11.0434L6.53146 13.7676C6.36053 13.9365 6.1292 14.0299 5.88897 14.0272C5.64874 14.0245 5.41956 13.9259 5.25245 13.7533L3.87321 12.3287C3.52747 11.9716 3.53668 11.4018 3.89379 11.0561C4.2509 10.7104 4.82067 10.7196 5.16642 11.0767L5.91339 11.8482L8.02512 9.76269C8.37878 9.41342 8.94862 9.41698 9.29789 9.77064Z" fill="currentColor"/><path d="M9.29789 15.7436C9.64716 16.0973 9.6436 16.6671 9.28994 17.0164L6.53146 19.7406C6.36053 19.9094 6.1292 20.0029 5.88897 20.0002C5.64874 19.9975 5.41956 19.8989 5.25245 19.7263L3.87321 18.3017C3.52747 17.9446 3.53668 17.3748 3.89379 17.0291C4.2509 16.6833 4.82067 16.6926 5.16642 17.0497L5.91339 17.8212L8.02512 15.7357C8.37878 15.3864 8.94862 15.39 9.29789 15.7436Z" fill="currentColor"/>',`') { suppressAutomationRequests = false; return; }
	    if (d.type === '`,'<g clip-path="url(#clip0_2492_12888)"><path fill-rule="evenodd" clip-rule="evenodd" d="M8.89941 2.83126C10.678 1.29533 13.5165 2.54135 13.5166 4.96212V19.1926C13.5164 21.6278 10.6225 22.9023 8.82617 21.258L5.09961 17.8459H4.91504C3.36898 17.8457 2.11549 16.5922 2.11523 15.0461V9.47286C2.11523 7.94743 3.33357 6.71187 4.84082 6.67306H4.9873L5.06934 6.67501L8.73047 2.98946L8.89941 2.83126ZM11.7168 4.96212C11.7167 4.06985 10.6368 3.62446 10.0078 4.25704L5.79883 8.49532L4.94043 8.47286C4.37858 8.45881 3.91504 8.91075 3.91504 9.47286V15.0461L3.91992 15.1477C3.96759 15.6182 4.34211 15.9921 4.8125 16.0402L4.91504 16.0461H5.79883L10.042 19.9299C10.6433 20.4802 11.5889 20.115 11.7051 19.3508L11.7168 19.1926V4.96212Z" fill="currentColor"/><path d="M20.5293 8.91427C20.8989 8.54506 21.4832 8.5303 21.834 8.88107C22.1845 9.23201 22.1693 9.81626 21.7998 10.1858L19.7588 12.2268L21.7988 14.2688C22.1681 14.6384 22.1828 15.2226 21.832 15.5734C21.4812 15.9238 20.8978 15.9084 20.5283 15.5393L18.4873 13.4983L16.4453 15.5393C16.0757 15.9088 15.4915 15.9243 15.1406 15.5734C14.7899 15.2226 14.8053 14.6383 15.1748 14.2688L17.2158 12.2268L15.1738 10.1848C14.8044 9.81515 14.7888 9.23094 15.1396 8.88009C15.4905 8.52927 16.0747 8.54482 16.4443 8.91427L18.4863 10.9553L20.5293 8.91427Z" fill="currentColor"/></g><defs><clipPath id="clip0_2492_12888"><rect width="24" height="24" fill="white"/></clipPath></defs>',"createCanvasWithPrompt",`
  `,"messages","writeFile",'<path d="M8.00916 7.50488C8.47326 7.50488 8.91828 7.68943 9.24646 8.01758C9.57465 8.34577 9.75916 8.79075 9.75916 9.25488C9.75916 9.71901 9.57465 10.164 9.24646 10.4922C8.91828 10.8203 8.47326 11.0049 8.00916 11.0049C7.54507 11.0049 7.10001 10.8203 6.77185 10.4922C6.4437 10.164 6.25916 9.71898 6.25916 9.25488C6.25916 8.79078 6.4437 8.34576 6.77185 8.01758C7.10001 7.68942 7.54507 7.50492 8.00916 7.50488Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M17.8998 4.09961C20.0537 4.09961 21.8002 5.84609 21.8002 8V16C21.8002 18.1539 20.0537 19.9004 17.8998 19.9004H5.89978C3.74598 19.9003 1.99939 18.1538 1.99939 16V8C1.99939 5.84617 3.74598 4.09974 5.89978 4.09961H17.8998ZM15.4867 12.2539C15.448 12.2184 15.3885 12.2192 15.351 12.2559L11.7338 15.8027C11.0146 16.5079 9.87305 16.5222 9.13708 15.835L6.98669 13.8262C6.95049 13.7924 6.89516 13.791 6.85681 13.8223L3.82361 16.2988C3.96873 17.3168 4.84165 18.0995 5.89978 18.0996H17.8998C18.9375 18.0996 19.7964 17.3466 19.9662 16.3574L15.4867 12.2539ZM5.89978 5.90039C4.74009 5.90052 3.80017 6.84028 3.80017 8V14.002L5.73181 12.4238C6.46046 11.8286 7.51253 11.8634 8.20056 12.5059L10.351 14.5146C10.3897 14.5508 10.4498 14.5497 10.4877 14.5127L14.1049 10.9658C14.819 10.2656 15.9506 10.2466 16.6879 10.9219L19.9994 13.9551V8C19.9994 6.8402 19.0596 5.90039 17.8998 5.90039H5.89978Z" fill="currentColor"/>',"documentElement","operation","content-type","path","utf8","replace","canvasId","canceled","error",`<script>
(function () {
  'use strict';
  var boot = {};
  try { boot = JSON.parse(window.__DAIMON_WIDGET_BOOTSTRAP__ || '{}'); } catch (e) { boot = {}; }
  var widgetId = String(boot.widgetId || '');
  var viewId = String(boot.viewId || '');
  function post(msg) {
    try { parent.postMessage(msg, '*'); } catch (e) {}
  }

  var inspectOn = false;
  var inspectBox = null;
  var boxEl = null;
  // 选中锁定：pointerdown 选中的元素。非 null 时 hover 拾取暂停（元素框由宿主覆盖层渲染）。
  var selectedEl = null;
  // 鼠标位置 / 是否在文档内：clear 解锁时用——解锁后框落到鼠标当前元素上，不盲目撤。
  var lastX = 0, lastY = 0, mouseInside = false;
  // 已标注元素的 selector（宿主全量同步）：hover 不高亮、点击吞掉。
  var annotatedSelectors = [];
  function isAnnotated(el) {
    for (var i = 0; i < annotatedSelectors.length; i++) {
      try { if (el.matches(annotatedSelectors[i])) return true; } catch (e) {}
    }
    return false;
  }
  function setAnnotatedSelectors(list) {
    annotatedSelectors = [];
    for (var i = 0; i < list.length; i++) {
      if (typeof list[i] === 'string' && list[i]) annotatedSelectors.push(list[i]);
    }
    // 框正停在刚被标注的元素上（固定时鼠标未移开）→ 撤掉，hover 对它会一直抑制。
    if (boxEl && isAnnotated(boxEl)) moveInspectBox(null);
  }
  // 颜色取 widget 主题 token --kimi-color-accent（随主题推送更新，fallback 防 token 缺失）。
  function ensureInspectBox() {
    if (inspectBox && inspectBox.parentNode) return inspectBox;
    inspectBox = document.createElement('div');
    inspectBox.id = '__daimon_inspect_box';
    inspectBox.style.cssText = 'position:fixed;z-index:2147483647;pointer-events:none;display:none;box-sizing:border-box;border:1.5px solid var(--kimi-color-accent,#1783ff);background:color-mix(in srgb,var(--kimi-color-accent,#1783ff) 10%,transparent);border-radius:2px;';
    (document.body || document.documentElement).appendChild(inspectBox);
    return inspectBox;
  }
  function inspectTargetOf(ev) {
    var el = ev.target;
    if (!el || el.nodeType !== 1 || el === document.documentElement || el === document.body || el === inspectBox) return null;
    return el;
  }
  function moveInspectBox(el) {
    boxEl = el;
    var box = ensureInspectBox();
    if (!el) { box.style.display = 'none'; return; }
    var r = el.getBoundingClientRect();
    box.style.display = 'block';
    box.style.left = r.left + 'px';
    box.style.top = r.top + 'px';
    box.style.width = r.width + 'px';
    box.style.height = r.height + 'px';
  }
  // 元素 → 简短 selector 路径（id 短路，同 tag 兄弟加 :nth-of-type，深度/长度有界）。
  // 只求让 agent 能定位到 face HTML 里的对应节点，不保证 querySelector 级严格性。
  function cssPath(el) {
    var parts = [];
    var node = el;
    var depth = 0;
    while (node && node.nodeType === 1 && node !== document.body && node !== document.documentElement && depth < 8) {
      var part = node.tagName.toLowerCase();
      if (node.id) { parts.unshift(part + '#' + node.id); break; }
      var parentEl = node.parentElement;
      if (parentEl) {
        var same = 0, idx = 0, sib = parentEl.firstElementChild;
        while (sib) { if (sib.tagName === node.tagName) { same += 1; if (sib === node) idx = same; } sib = sib.nextElementSibling; }
        if (same > 1) part += ':nth-of-type(' + idx + ')';
      }
      parts.unshift(part);
      node = parentEl;
      depth += 1;
    }
    return parts.join(' > ').slice(0, 512);
  }
  function inspectText(el) {
    return (el.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 120);
  }
  function onInspectMove(ev) {
    if (!inspectOn || selectedEl) return;
    lastX = ev.clientX; lastY = ev.clientY; mouseInside = true;
    var el = inspectTargetOf(ev);
    moveInspectBox(el && !isAnnotated(el) ? el : null);
  }
  function onInspectDown(ev) {
    if (!inspectOn) return;
    ev.preventDefault();
    ev.stopPropagation();
    var el = inspectTargetOf(ev);
    if (!el || isAnnotated(el)) return;
    lastX = ev.clientX; lastY = ev.clientY; mouseInside = true;
    // 锁定期间的点击必然被宿主当 unselect 吞掉（不开新草稿）：回传 pick，但不换锁、
    // 不动框——框的交接统一交给 clear 处理，否则会闪一下才被撤掉。
    if (!selectedEl) {
      // 选中锁定：hover 拾取暂停、高亮框钉在选中元素上（即草稿期的元素框）。
      selectedEl = el;
      moveInspectBox(el);
    }
    var r = el.getBoundingClientRect();
    post({
      type: '`,'Missing translation for "',"naturalHeight","media-src ","localPath","--Always-White","non-negative","intentName","assets/i18n.json","20px","inspectWheel","file_too_large","ceil",`', files: files }, '*');
    }, true);
  }
  var inputState = boot.inputState;
  var host = {
    // face 透传给 widget iframe 的 DaimonWidget.face。daimon 单 face 契约只有 'main'。
    face: 'main',
    title: String(boot.title || ''),
    description: boot.description,
    status: typeof boot.status === 'string' ? boot.status : 'idle',
    error: boot.error,
    lastRun: boot.lastRun,
    updatedAt: typeof boot.updatedAt === 'string' ? boot.updatedAt : ''
  };
  var apiCapabilities = (boot.apiCapabilities && typeof boot.apiCapabilities === 'object') ? boot.apiCapabilities : {};
	  var conversationStatus = boot.conversationStatus === undefined ? undefined : normalizeConversationStatus(boot.conversationStatus);
	  var theme = { theme: boot.theme === 'dark' ? 'dark' : 'light', tokens: (boot.tokens && typeof boot.tokens === 'object') ? boot.tokens : {} };
	  var locale = (typeof boot.locale === 'string' && boot.locale) ? boot.locale : 'en-US';
	  var canSaveInput = boot.canSaveInput === true;
	  var capabilities = normalizeCapabilities(boot.capabilities);
	  var canvas = (boot.canvas && typeof boot.canvas === 'object') ? boot.canvas : null;
	  var canvasViewState = canvas && canvas.viewState && typeof canvas.viewState === 'object' ? clone(canvas.viewState) : {};
	  var livenessPort = null;

  var translator = (`,"Widget files write data must be an object.","efficiency","value","unsupported_link",'<g clip-path="url(#clip0_2735_1361)"><path fill-rule="evenodd" clip-rule="evenodd" d="M19.8858 4.91303C19.884 4.41725 19.4816 4.01629 18.9858 4.01629L11.1532 4.01629C10.6562 4.01629 10.2532 4.41923 10.2532 4.91629C10.2532 5.41334 10.6562 5.81629 11.1532 5.81629L16.8161 5.81629L4.29345 18.3642C3.94233 18.7161 3.94291 19.2859 4.29473 19.637C4.64656 19.9882 5.21641 19.9876 5.56752 19.6358L18.0936 7.08434L18.1142 12.7805C18.116 13.2775 18.5204 13.679 19.0175 13.6772C19.5145 13.6754 19.916 13.271 19.9142 12.774L19.8858 4.91303Z" fill="currentColor"/></g><defs><clipPath id="clip0_2735_1361"><rect width="24" height="24" fill="white"/></clipPath></defs>',"widget_frame_post_message_failed","point","--Labels-Quaternary","text","sourceKind","--kimi-font-mono",`', canvasDataDetail());
        notify(dataListeners, data);
      }
    }
    var stateChanged = false;
    if (typeof widget.status === 'string' && widget.status !== host.status) { host.status = widget.status; stateChanged = true; }
    host.error = widget.error;
    host.lastRun = widget.lastRun;
    if (typeof widget.updatedAt === 'string') { host.updatedAt = widget.updatedAt; stateChanged = true; }
    if (stateChanged) { emitDomEvent('`,"daimonCanvas","isFinite","width","3713517rETpbn","--Colors-Orange","daimon-canvas:wheel-result","filesReadText","contentWindow","daimon-blueprint-widget:event","prototype","60ms","daimon-blueprint-widget:open-canvas","Widget files download suggestedFilename must be a non-empty string when provided.","--Labels-Secondary","hideScrollbars","log","light",`)(boot.i18n, locale);
  var missingTranslationKeys = new Set();
  function translate(key, params) {
    var messages = boot.i18n && boot.i18n.messages;
    if (messages && !Object.prototype.hasOwnProperty.call(messages[translator.resolvedLocale] || {}, key)
      && !Object.prototype.hasOwnProperty.call(messages['en-US'] || {}, key) && !missingTranslationKeys.has(key)) {
      missingTranslationKeys.add(key);
      console.warn('assets/i18n.json: missing key ' + key);
    }
    return translator.t(key, params);
  }
  var dataListeners = [], statusListeners = [], inputListeners = [], themeListeners = [], localeListeners = [], viewStateListeners = [], conversationStatusListeners = [];
  var pending = {};
  var reqCounter = 0;
  // A conversation WidgetView is immutable history. Once its renderer receives a
  // submit artifact, the live iframe owns that local projection; later Widget
  // status/input updates must not replay the historical viewData over it.
  var rendererOwnsData = false;
  var suppressAutomationRequests = `,'<path d="M11.0996 7.32609C11.0996 6.86985 11.5026 6.5 11.9996 6.5C12.4967 6.5 12.8996 6.86985 12.8996 7.32609V13.6739C12.8996 14.1301 12.4967 14.5 11.9996 14.5C11.5026 14.5 11.0996 14.1301 11.0996 13.6739V7.32609Z" fill="currentColor"/><path d="M11.9992 17.501C12.4968 17.501 12.8996 17.0974 12.8996 16.6006C12.8996 16.1038 12.4968 15.7002 11.9992 15.7002C11.5024 15.7002 11.0996 16.1038 11.0996 16.6006C11.0996 17.0974 11.5024 17.501 11.9992 17.501Z" fill="currentColor"/><path d="M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12ZM20.2 12C20.2 7.47126 16.5287 3.8 12 3.8C7.47126 3.8 3.8 7.47126 3.8 12C3.8 16.5287 7.47126 20.2 12 20.2C16.5287 20.2 20.2 16.5287 20.2 12Z" fill="currentColor"/>',"Message keys must be nonempty and values must be strings.","Canvas navigation requires an active Widget document.","capability_disabled","6px","Widget files readText was cancelled.","runtimeResult","run","noopener,noreferrer",`', viewId: viewId, widgetId: widgetId,
      point: { x: ev.clientX, y: ev.clientY },
      rect: { x: r.left, y: r.top, w: r.width, h: r.height },
      selector: cssPath(el),
      tag: el.tagName.toLowerCase(),
      text: inspectText(el)
    });
  }
  function onInspectSwallow(ev) {
    if (!inspectOn) return;
    ev.preventDefault();
    ev.stopPropagation();
  }
  function onInspectWheel(ev) {
    if (!inspectOn) return;
    ev.preventDefault();
    ev.stopPropagation();
    post({
      type: '`,"postMessage","form-action ","complete",'<path d="M8 17C8.82834 17 9.5 17.6717 9.5 18.5C9.5 19.3283 8.82834 20 8 20C7.17166 20 6.5 19.3283 6.5 18.5C6.5 17.6717 7.17166 17 8 17ZM16 17C16.8283 17 17.5 17.6717 17.5 18.5C17.5 19.3283 16.8283 20 16 20C15.1717 20 14.5 19.3283 14.5 18.5C14.5 17.6717 15.1717 17 16 17ZM8 10.5C8.82834 10.5 9.5 11.1717 9.5 12C9.5 12.8283 8.82834 13.5 8 13.5C7.17166 13.5 6.5 12.8283 6.5 12C6.5 11.1717 7.17166 10.5 8 10.5ZM16 10.5C16.8283 10.5 17.5 11.1717 17.5 12C17.5 12.8283 16.8283 13.5 16 13.5C15.1717 13.5 14.5 12.8283 14.5 12C14.5 11.1717 15.1717 10.5 16 10.5ZM8 4C8.82834 4 9.5 4.67166 9.5 5.5C9.5 6.32834 8.82834 7 8 7C7.17166 7 6.5 6.32834 6.5 5.5C6.5 4.67166 7.17166 4 8 4ZM16 4C16.8283 4 17.5 4.67166 17.5 5.5C17.5 6.32834 16.8283 7 16 7C15.1717 7 14.5 6.32834 14.5 5.5C14.5 4.67166 15.1717 4 16 4Z" fill="currentColor"/>',`') { applyWidget(d.widget); return; }
	    if (d.type === '`,'<path fill-rule="evenodd" clip-rule="evenodd" d="M4.09998 5.99998C4.09998 5.50292 4.50292 5.09998 4.99998 5.09998H19C19.497 5.09998 19.9 5.50292 19.9 5.99998C19.9 6.49703 19.497 6.89998 19 6.89998H4.99998C4.50292 6.89998 4.09998 6.49703 4.09998 5.99998ZM4.09998 12C4.09998 11.5029 4.50292 11.1 4.99998 11.1H13C13.497 11.1 13.9 11.5029 13.9 12C13.9 12.497 13.497 12.9 13 12.9H4.99998C4.50292 12.9 4.09998 12.497 4.09998 12ZM4.09998 18C4.09998 17.5029 4.50292 17.1 4.99998 17.1H13C13.497 17.1 13.9 17.5029 13.9 18C13.9 18.497 13.497 18.9 13 18.9H4.99998C4.50292 18.9 4.09998 18.497 4.09998 18Z" fill="currentColor"/>',"mailto:","min","cubic-bezier(0.4, 0, 1, 1)","forEach","eventName","invalid_files_path","fullscreen *",`<style>
  html, body { width: 100%; height: 100%; }
  body { min-height: 100%; overflow: auto; }
  #root, #app, [data-widget-root], body > main:only-child, body > div:only-child { min-height: 100%; }
</style>`,'<path d="M19 3.83008C20.6015 3.83018 21.9003 5.12902 21.9004 6.73047V16.7305C21.9004 18.332 20.6015 19.6308 19 19.6309H5C3.39837 19.6309 2.09961 18.3321 2.09961 16.7305V6.73047C2.09974 5.12896 3.39846 3.83008 5 3.83008H19ZM15.8994 15.1309V17.8301H19C19.6074 17.83 20.0996 17.3379 20.0996 16.7305V15.1309H15.8994ZM9.89941 17.8301H14.0996V15.1309H9.89941V17.8301ZM3.90039 16.7305C3.90039 17.338 4.39249 17.8301 5 17.8301H8.09961V15.1309H3.90039V16.7305ZM15.8994 10.1309V13.3311H20.0996V10.1309H15.8994ZM3.90039 13.3311H8.09961V10.1309H3.90039V13.3311ZM9.89941 13.3311H14.0996V10.1309H9.89941V13.3311ZM15.8994 8.33105H20.0996V6.73047C20.0995 6.12313 19.6073 5.63096 19 5.63086H15.8994V8.33105ZM5 5.63086C4.39257 5.63086 3.90052 6.12307 3.90039 6.73047V8.33105H8.09961V5.63086H5ZM9.89941 8.33105H14.0996V5.63086H9.89941V8.33105Z" fill="currentColor"/>',"args","daimon-blueprint-widget:annotation-locate",'<path d="M5 11.0996C5.49693 11.0996 5.90018 11.5031 5.90039 12V18C5.90039 18.0552 5.94477 18.0996 6 18.0996H12C12.4969 18.0996 12.9002 18.5031 12.9004 19C12.9004 19.4971 12.4971 19.9004 12 19.9004H6C4.95066 19.9004 4.09961 19.0493 4.09961 18V12C4.09982 11.5031 4.50307 11.0996 5 11.0996ZM18 4.09961C19.0492 4.09961 19.9002 4.95084 19.9004 6V12C19.9004 12.4971 19.4971 12.9004 19 12.9004C18.5029 12.9004 18.0996 12.4971 18.0996 12V6C18.0994 5.94495 18.0551 5.90039 18 5.90039H12C11.5029 5.90039 11.0996 5.49706 11.0996 5C11.0998 4.50312 11.5031 4.09961 12 4.09961H18Z" fill="currentColor"/>',"imageDiagnostics","locale",`) {
	        var error = new Error('A valid dashboard tutorial prompt is required.');
	        error.code = 'invalid_prompt';
	        return Promise.reject(error);
	      }
	      return request('`,"4157208Fxqwwc","phase",'<path d="M7.85449 2.5C6.23654 2.50018 4.71412 3.46184 4.24121 4.99512L2.3623 11.0898C1.64444 13.4181 3.6464 15.4442 5.97559 15.4443H8.99707C8.68174 16.8762 8.69188 18.2473 9.30762 19.3271C9.92854 20.5481 11.0803 21.2996 12.0996 21.2998C12.1239 21.2998 12.1582 21.3006 12.1992 21.3018C12.3928 21.3073 12.7508 21.3182 13.0752 21.2539C13.5467 21.1604 14.0142 20.9208 14.4229 20.4336C14.8682 19.9025 14.9878 19.2594 15.0723 18.7803C15.0833 18.7175 15.0939 18.6554 15.1045 18.5938C15.1828 18.1391 15.2577 17.7078 15.4424 17.2178C15.7237 16.4714 16.2587 15.9785 16.8135 15.6924C17.4086 15.3857 17.9805 14.7495 17.9805 13.8887V5.3457C17.9802 3.77402 16.7055 2.5 15.1338 2.5H7.85449ZM15.1338 4.2998C15.7114 4.2998 16.1804 4.76814 16.1807 5.3457V13.8887C16.1807 13.896 16.1787 13.9189 16.1504 13.959C16.1197 14.0022 16.0653 14.0526 15.9893 14.0918C15.1092 14.5454 14.2225 15.3501 13.7578 16.583C13.5087 17.2442 13.4059 17.846 13.3291 18.2969C13.3189 18.3565 13.3094 18.4136 13.2998 18.4678C13.2099 18.9777 13.1424 19.1599 13.0439 19.2773C12.9089 19.4384 12.8096 19.4716 12.7256 19.4883C12.6665 19.5 12.5928 19.5055 12.4873 19.5059C12.4342 19.506 12.3792 19.5055 12.3135 19.5039L12.3018 19.5029C12.2421 19.5015 12.1706 19.5 12.0996 19.5C11.8965 19.4997 11.2871 19.2607 10.9053 18.4971C10.8969 18.4803 10.8874 18.4635 10.8779 18.4473C10.4854 17.7717 10.4635 16.5729 11.0332 14.8232C11.1224 14.5492 11.0746 14.2488 10.9053 14.0156C10.736 13.7826 10.4658 13.6446 10.1777 13.6445H5.97559C4.54066 13.6444 3.80947 12.5041 4.08203 11.6201L5.96094 5.52539C6.16555 4.86224 6.89859 4.29998 7.85449 4.2998H15.1338ZM20.0996 3C19.6027 3.00021 19.2002 3.40346 19.2002 3.90039V13.9004C19.2004 14.3972 19.6029 14.7996 20.0996 14.7998C20.5965 14.7998 20.9998 14.3973 21 13.9004V3.90039C21 3.40333 20.5967 3 20.0996 3Z" fill="currentColor"/>'," is too large (","interactiveRegion","viewData",`', canvasStateDetail()); notify(statusListeners, host.status); } return; }
	    if (d.type === '`,"#b2b2b2",`', { eventName: String(eventName == null ? '' : eventName), payload: clone(payload) })
      : rejectCapability('DaimonWidget.emit');
  }
  function filesIfAllowed(apiName) {
    if (apiName === 'DaimonCanvas.files' && !capabilities.hostApi.daimonCanvas.files) return {};
    if (apiName === 'DaimonWidget.files' && !capabilities.hostApi.daimonWidget.files) return {};
    return files;
  }

  window.DaimonWidget = {
    widgetId: widgetId,
    viewId: viewId,
    face: host.face,
    title: host.title,
    description: host.description,
    get data() { return data; },
    get status() { return host.status; },
    get error() { return host.error; },
    get lastRun() { return host.lastRun; },
    get inputState() { return inputState; },
    get theme() { return theme.theme; },
    get locale() { return locale; },
    t: translate,
    get tokens() { var o = {}; for (var k in theme.tokens) { if (Object.prototype.hasOwnProperty.call(theme.tokens, k)) o[k] = theme.tokens[k]; } return o; },
    getToken: function (name) { return (typeof name === 'string' && theme.tokens[name]) || ''; },
    onDataChange: function (cb) { return addListener(dataListeners, cb, data); },
    onStatusChange: function (cb) { return addListener(statusListeners, cb, host.status); },
    onInputStateChange: function (cb) { return addListener(inputListeners, cb, inputState); },
	    onThemeChange: function (cb) { return addListener(themeListeners, cb, theme); },
	    onLocaleChange: function (cb) { return addListener(localeListeners, cb, locale); },
	    get capabilities() { return clone(capabilities); },
	    files: filesIfAllowed('DaimonWidget.files'),
	    emit: emit
	  };
	  if (conversationStatus !== undefined || apiCapabilities.openConversation === true || apiCapabilities.sendConversation === true || apiCapabilities.cancelConversation === true) {
	    var conversationsApi = {
	      get status() { return conversationStatus; },
	      onStatusChange: function (cb) { return addListener(conversationStatusListeners, cb, conversationStatus); }
	    };
	    if (apiCapabilities.openConversation === true) {
	      conversationsApi.open = function (conversationId) {
	        post({
	          type: '`,"riveRuntime",'<path d="M6 12C6 12.8283 5.32834 13.5 4.5 13.5C3.67166 13.5 3 12.8283 3 12C3 11.1717 3.67166 10.5 4.5 10.5C5.32834 10.5 6 11.1717 6 12Z" fill="currentColor"/><path d="M13.5 12C13.5 12.8283 12.8283 13.5 12 13.5C11.1717 13.5 10.5 12.8283 10.5 12C10.5 11.1717 11.1717 10.5 12 10.5C12.8283 10.5 13.5 11.1717 13.5 12Z" fill="currentColor"/><path d="M19.5002 13.5C20.3287 13.5 21 12.8287 21 12.0002C21 11.1718 20.3287 10.5 19.5002 10.5C18.6718 10.5 18 11.1718 18 12.0002C18 12.8287 18.6718 13.5 19.5002 13.5Z" fill="currentColor"/>',"contents","rect","missing_english_key","validationError",'<path d="M16.5364 10.1636C16.8879 10.5151 16.8879 11.0849 16.5364 11.4364C16.1849 11.7879 15.6151 11.7879 15.2636 11.4364L12.9 9.07281V17.1C12.9 17.597 12.4971 18 12 18C11.503 18 11.1 17.597 11.1 17.1V9.07281L8.73641 11.4364C8.38494 11.7879 7.81509 11.7879 7.46362 11.4364C7.11214 11.0849 7.11214 10.5151 7.46362 10.1636L11.3636 6.2636C11.7151 5.91211 12.2849 5.91211 12.6364 6.2636L16.5364 10.1636Z" fill="currentColor"/>',"daimon-canvas:view-state","deltaY","remount",'English fallback is missing key "','<path d="M11.9997 12.8779C16.0197 12.878 19.4393 15.3848 20.7048 18.8828C21.0812 19.9234 20.2782 20.8962 19.2038 21.0137L18.9861 21.0264H5.0134L4.79562 21.0137C3.7213 20.8961 2.91743 19.9233 3.29367 18.8828C4.55905 15.3847 7.9797 12.8781 11.9997 12.8779ZM11.9997 14.6777C8.84467 14.6779 6.17462 16.5794 5.09152 19.2256H18.9079C17.8248 16.5793 15.1549 14.6778 11.9997 14.6777ZM12.2312 3.00586C14.6088 3.1264 16.4997 5.09239 16.4997 7.5L16.4939 7.73145C16.3734 10.1091 14.4073 11.9999 11.9997 12C9.59225 11.9998 7.62604 10.109 7.50558 7.73145L7.49973 7.5C7.49973 5.01485 9.51462 3.00021 11.9997 3L12.2312 3.00586ZM11.9997 4.7998C10.5087 4.80001 9.29953 6.00896 9.29953 7.5C9.29953 8.99104 10.5087 10.2 11.9997 10.2002C13.4908 10.2001 14.6999 8.99112 14.6999 7.5C14.6999 6.00888 13.4908 4.79989 11.9997 4.7998Z" fill="currentColor"/>',"rgba(255,255,255,0.1)","default-src ","runtimeError","daimon-blueprint-widget:save-input","entries","data","submitInput","events","Canvas widget artifact link cannot be opened by this host.",`
  function resolveDaimonWidgetSizeTier(width, height) {
    var inlineSize = Number(width) || 0;
    var blockSize = Number(height) || 0;
    if (inlineSize < `,"invalid_json"," 'unsafe-inline'","daimon-blueprint-widget:set-status","bytes","openConversation","widget-output","Canvas creation requires an active Widget document.","catch","invalid_files_args","daimon-blueprint-widget:ready","allow","scriptUrl",'<path d="M10.2414 6.20491C10.7108 3.80117 13.895 3.23962 15.1584 5.33772C15.4147 5.76355 15.2776 6.31672 14.8518 6.57307C14.426 6.82914 13.8728 6.69208 13.6164 6.26643C13.2032 5.57996 12.1618 5.76338 12.008 6.54964L11.6243 8.51546H13.3332C13.8302 8.51552 14.2336 8.91883 14.2336 9.41585C14.2336 9.91286 13.8302 10.3162 13.3332 10.3162H11.2727L9.85375 17.5858C9.25329 20.6612 4.9101 20.8166 4.09203 17.7918C3.96234 17.312 4.24705 16.8171 4.7268 16.6873C5.20646 16.558 5.70066 16.8424 5.83031 17.3221C6.15107 18.5066 7.85185 18.4457 8.08715 17.241L9.43871 10.3162H7.70434C7.20728 10.3162 6.80395 9.9129 6.80395 9.41585C6.80395 8.91879 7.20728 8.51546 7.70434 8.51546H9.79027L10.2414 6.20491Z" fill="currentColor"/><path d="M17.2221 12.7502C17.5736 12.3988 18.1441 12.3989 18.4956 12.7502C18.8471 13.1017 18.847 13.6722 18.4956 14.0236L16.8696 15.6496L18.4956 17.2756C18.847 17.627 18.847 18.1976 18.4956 18.549C18.1441 18.9005 17.5736 18.9005 17.2221 18.549L15.5962 16.9231L13.9702 18.549C13.6187 18.9005 13.0482 18.9005 12.6968 18.549C12.3454 18.1976 12.3453 17.627 12.6968 17.2756L14.3227 15.6496L12.6968 14.0236C12.3453 13.6722 12.3453 13.1017 12.6968 12.7502C13.0482 12.3988 13.6187 12.3988 13.9702 12.7502L15.5962 14.3762L17.2221 12.7502Z" fill="currentColor"/>',"has","app:","translation","set","debug","accept","file","warn","--Colors-KMBlue","daimon-widget-resource","invalid_input",`;
  var svgNamespace = 'http://www.w3.org/2000/svg';
  class KimiIconElement extends HTMLElement {
    static get observedAttributes(){ return ['name']; }
    constructor(){
      super();
      this.iconRoot = this.attachShadow({ mode: 'open' });
    }
    connectedCallback(){ this.renderIcon(); }
    attributeChangedCallback(){
      if (this.isConnected) this.renderIcon();
    }
    renderIcon(){
      var name = String(this.getAttribute('name') || '').trim();
      var icon = registry[name];
      this.iconRoot.replaceChildren();
      if (!icon) {
        if (name) this.setAttribute('data-missing-icon', name);
        else this.removeAttribute('data-missing-icon');
        return;
      }
      this.removeAttribute('data-missing-icon');
      var svg = document.createElementNS(svgNamespace, 'svg');
      svg.setAttribute('viewBox', icon.viewBox);
      svg.setAttribute('width', '100%');
      svg.setAttribute('height', '100%');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('focusable', 'false');
      svg.setAttribute('aria-hidden', 'true');
      svg.innerHTML = icon.body;
      this.iconRoot.appendChild(svg);
    }
  }
  window.customElements.define('kimi-icon', KimiIconElement);
}
`,"Widget document registration failed: ","inspectPick",'<path fill-rule="evenodd" clip-rule="evenodd" d="M5.99998 5.9001C5.94475 5.9001 5.89998 5.94487 5.89998 6.0001V7.8126C5.89998 8.30965 5.49703 8.7126 4.99998 8.7126C4.50292 8.7126 4.09998 8.30965 4.09998 7.8126V6.0001C4.09998 4.95076 4.95063 4.1001 5.99998 4.1001H18C19.0493 4.1001 19.9 4.95076 19.9 6.0001V7.8126C19.9 8.30965 19.497 8.7126 19 8.7126C18.5029 8.7126 18.1 8.30965 18.1 7.8126V6.0001C18.1 5.94487 18.0552 5.9001 18 5.9001H12.9V19.1001H14.625C15.122 19.1001 15.525 19.503 15.525 20.0001C15.525 20.4972 15.122 20.9001 14.625 20.9001H9.37498C8.87792 20.9001 8.47498 20.4972 8.47498 20.0001C8.47498 19.503 8.87792 19.1001 9.37498 19.1001H11.1V5.9001H5.99998Z" fill="currentColor"/>',"pomodoro",'<path d="M21.06 17.32C21.28 17.59 21.325 17.961 21.175 18.275C21.1003 18.4291 20.9836 18.559 20.8384 18.6497C20.6931 18.7405 20.5253 18.7884 20.354 18.788H15.822C15.6401 19.6667 15.1608 20.4558 14.465 21.0223C13.7692 21.5888 12.8993 21.8982 12.002 21.8982C11.1047 21.8982 10.2348 21.5888 9.53899 21.0223C8.84316 20.4558 8.3639 19.6667 8.182 18.788H3.784C3.63174 18.8138 3.47539 18.8001 3.33 18.748C3.15387 18.6867 3.00114 18.5721 2.89294 18.4202C2.78473 18.2683 2.7264 18.0865 2.726 17.9V17.888C2.7264 17.7648 2.75208 17.6431 2.80145 17.5302C2.85082 17.4174 2.92282 17.3159 3.013 17.232L3.259 16.934L3.26 16.932C4.163 15.828 4.683 14.372 4.683 12.852V9.674C4.723 7.645 5.457 5.729 6.76 4.287C8.071 2.826 9.841 2 11.732 2H12.27C16.27 2 19.33 5.643 19.33 9.861V13.044C19.377 14.498 19.886 15.875 20.743 16.935L20.745 16.937L21.06 17.32ZM8.12 5.483L8.117 5.486C7.124 6.584 6.537 8.077 6.502 9.7V12.85C6.502 14.317 6.12 15.75 5.414 16.987H18.594C17.9177 15.7851 17.5462 14.4357 17.512 13.057V9.86C17.512 6.403 15.046 3.799 12.27 3.799H11.732C10.396 3.799 9.109 4.378 8.12 5.483ZM13.949 18.787H10.055C10.2118 19.1749 10.4809 19.5072 10.8278 19.7412C11.1747 19.9751 11.5836 20.1001 12.002 20.1001C12.4204 20.1001 12.8293 19.9751 13.1762 19.7412C13.5231 19.5072 13.7922 19.1749 13.949 18.787Z" fill="currentColor"/>',"protocol","slot",'<path d="M7.36336 3.3634C7.71483 3.01192 8.28533 3.01192 8.6368 3.3634C8.98817 3.71488 8.98824 4.2854 8.6368 4.63683L6.17391 7.09972H15.0001C18.2585 7.09977 20.9005 9.74166 20.9005 13.0001C20.9004 16.2585 18.2585 18.9005 15.0001 18.9005H7.00008C6.50307 18.9005 6.09976 18.4971 6.09969 18.0001C6.09969 17.5031 6.50302 17.0997 7.00008 17.0997H15.0001C17.2644 17.0997 19.0996 15.2644 19.0997 13.0001C19.0997 10.7358 17.2644 8.90055 15.0001 8.90051H6.17391L8.6368 11.3634L8.69832 11.4318C8.98668 11.7853 8.96632 12.3073 8.6368 12.6368C8.30728 12.9663 7.78521 12.9867 7.43172 12.6984L7.36336 12.6368L3.36336 8.63683C3.33098 8.60445 3.30286 8.56908 3.27645 8.53332C3.25597 8.50559 3.23607 8.47741 3.21883 8.44738C3.20492 8.42311 3.19221 8.39837 3.18074 8.37316C3.1764 8.36365 3.17109 8.35453 3.16707 8.34484C3.1627 8.33427 3.1593 8.32331 3.15535 8.31261C3.12946 8.24274 3.11237 8.16872 3.10457 8.09191C3.09258 7.97426 3.10262 7.85446 3.1368 7.74035C3.14281 7.72035 3.15094 7.70114 3.15828 7.68176C3.16165 7.67283 3.16341 7.66325 3.16707 7.65441C3.17216 7.64216 3.17806 7.63025 3.18367 7.61828C3.19055 7.60356 3.19744 7.58874 3.20516 7.57433C3.24709 7.49624 3.3012 7.42556 3.36336 7.3634L7.36336 3.3634Z" fill="currentColor"/>',"pet",'<path d="M11.9996 7C11.5026 7 11.0996 7.36985 11.0996 7.82609V14.1739C11.0996 14.6301 11.5026 15 11.9996 15C12.4967 15 12.8996 14.6301 12.8996 14.1739V7.82609C12.8996 7.36985 12.4967 7 11.9996 7Z" fill="currentColor"/><path d="M12.8996 17.1006C12.8996 17.5974 12.4968 18.001 11.9992 18.001C11.5024 18.001 11.0996 17.5974 11.0996 17.1006C11.0996 16.6038 11.5024 16.2002 11.9992 16.2002C12.4968 16.2002 12.8996 16.6038 12.8996 17.1006Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M14.5108 3.5501C13.3946 1.61676 10.6041 1.61676 9.48786 3.5501L1.69363 17.0501C0.577423 18.9834 1.97269 21.4001 4.20511 21.4001H19.7936C22.026 21.4001 23.4212 18.9834 22.305 17.0501L14.5108 3.5501ZM11.0467 4.4501C11.4701 3.71676 12.5286 3.71676 12.952 4.4501L20.7462 17.9501C21.1696 18.6834 20.6403 19.6001 19.7936 19.6001H4.20511C3.35833 19.6001 2.82909 18.6834 3.25248 17.9501L11.0467 4.4501Z" fill="currentColor"/>','<path d="M13.5004 3.1001C13.9972 3.10031 14.3998 3.50356 14.3998 4.00049C14.3995 4.49721 13.9971 4.89969 13.5004 4.8999H4.00037C3.94514 4.8999 3.89978 4.94526 3.89978 5.00049V16.0005C3.90002 16.0555 3.94528 16.1001 4.00037 16.1001H20.0004C20.0553 16.0999 20.0997 16.0554 20.1 16.0005V12.0005C20.1 11.5034 20.5033 11.1001 21.0004 11.1001C21.4972 11.1003 21.8998 11.5036 21.8998 12.0005V16.0005C21.8995 17.0495 21.0494 17.8997 20.0004 17.8999H12.8998V20.1001H17.0004C17.4972 20.1003 17.8998 20.5036 17.8998 21.0005C17.8995 21.4972 17.4971 21.8997 17.0004 21.8999H7.00037C6.50346 21.8999 6.10021 21.4973 6.09998 21.0005C6.09998 20.5034 6.50331 20.1001 7.00037 20.1001H11.1V17.8999H4.00037C2.95117 17.8999 2.10021 17.0496 2.09998 16.0005V5.00049C2.09998 3.95115 2.95103 3.1001 4.00037 3.1001H13.5004ZM19.098 2.1001C19.595 2.10015 19.9974 2.50347 19.9974 3.00049V6.32764L20.5443 5.78076C20.8957 5.4294 21.4653 5.42954 21.8168 5.78076C22.1682 6.13223 22.1682 6.70175 21.8168 7.05322L19.7347 9.13623C19.3843 9.48667 18.8161 9.48808 18.4642 9.13916L16.3656 7.05615C16.0129 6.70595 16.0115 6.13544 16.3617 5.78271C16.7119 5.4304 17.2816 5.42875 17.6342 5.77881L18.1976 6.33838V3.00049C18.1976 2.50343 18.601 2.1001 19.098 2.1001Z" fill="currentColor"/>',"fileRef",`', { action: { action: 'cancel', conversationId: conversationId } });
      };
    }
    window.DaimonWidget.conversations = conversationsApi;
	  }
	  if (canSaveInput) { window.DaimonWidget.saveInput = saveInput; }
	  window.DaimonCanvas = window.DaimonCanvas && typeof window.DaimonCanvas === 'object' ? window.DaimonCanvas : {};
	  window.DaimonCanvas.canvasId = canvas ? String(canvas.canvasId || '') : '';
	  window.DaimonCanvas.mountId = canvas ? String(canvas.mountId || '') : '';
	  try {
	    Object.defineProperties(window.DaimonCanvas, {
	      artifact: { configurable: true, get: function () { return canvasDataDetail().artifact; } },
	      input: { configurable: true, get: function () { return clone(inputState || {}); } },
	      theme: { configurable: true, get: function () { return clone(theme); } },
	      state: { configurable: true, get: function () { return canvasStateDetail().state; } },
	      viewState: { configurable: true, get: function () { return clone(canvasViewState); } }
	    });
	  } catch (_) {}
	  window.DaimonCanvas.getViewState = function () { return clone(canvasViewState); };
	  window.DaimonCanvas.setViewState = function (nextViewState) {
	    canvasViewState = (nextViewState && typeof nextViewState === 'object' && !Array.isArray(nextViewState)) ? clone(nextViewState) : {};
	    window.__DAIMON_VIEW_STATE__ = canvasViewState;
	    var detail = { canvasId: window.DaimonCanvas.canvasId, mountId: window.DaimonCanvas.mountId, viewState: clone(canvasViewState) };
	    emitDomEvent('`,"windowOp","messages.en-US","height","seq","addEventListener","<style>* { scrollbar-width: none !important; } *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }</style>","daimon-widget:inspect-wheel","--Separators-S1","test",'<path d="M7.76253 3.10547C8.25778 3.10552 8.74424 3.23849 9.17073 3.49023L19.533 9.60742C20.8536 10.3869 21.2923 12.0901 20.5174 13.4121C20.2785 13.8195 19.9398 14.1604 19.533 14.4004L9.16975 20.5156C7.84722 21.2958 6.14596 20.8511 5.36995 19.5273C5.11962 19.1003 4.9872 18.6142 4.98714 18.1191V5.88672C4.98717 4.3537 6.22731 3.10547 7.76253 3.10547ZM6.78792 18.1191C6.78798 18.2945 6.83431 18.4664 6.92268 18.6172C7.19639 19.0841 7.79338 19.2377 8.25569 18.9648L18.618 12.8496C18.7607 12.7654 18.8803 12.6458 18.9647 12.502C19.2393 12.0334 19.082 11.4311 18.618 11.1572L8.25569 5.04102C8.10612 4.95273 7.93564 4.9063 7.76253 4.90625C7.22705 4.90625 6.78795 5.34218 6.78792 5.88672V18.1191Z" fill="currentColor"/>',"relative","http:","daimon-blueprint-widget:measure","filesDropped",'<path d="M11.999 15.0049C12.6208 15.0049 13.1259 15.5091 13.126 16.1309C13.126 16.7528 12.6209 17.2578 11.999 17.2578C11.3773 17.2576 10.873 16.7526 10.873 16.1309C10.8732 15.5092 11.3774 15.0051 11.999 15.0049Z" fill="currentColor"/><path d="M10.1611 7.37109C10.9017 6.79576 11.8605 6.60385 12.7881 6.8457C13.808 7.10861 14.6385 7.93756 14.9014 8.95898C15.2694 10.3845 14.5793 11.8629 13.2598 12.4736C13.0803 12.557 12.75 12.9552 12.75 13.3525V13.502C12.75 13.9172 12.4142 14.2527 11.999 14.2529C11.5837 14.2529 11.248 13.9173 11.248 13.502V13.3525C11.248 12.313 11.9587 11.4215 12.6279 11.1113C13.1777 10.8567 13.6681 10.192 13.4473 9.33496C13.3195 8.84253 12.9038 8.42684 12.4121 8.2998C11.9292 8.17289 11.4573 8.26727 11.0811 8.55859C10.71 8.84626 10.4971 9.28012 10.4971 9.74805C10.4968 10.1632 10.1613 10.499 9.74609 10.499C9.33092 10.499 8.99536 10.1632 8.99512 9.74805C8.99512 8.81152 9.41918 7.94493 10.1611 7.37109Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2ZM12 3.7998C7.47126 3.7998 3.7998 7.47126 3.7998 12C3.7998 16.5287 7.47126 20.2002 12 20.2002C16.5287 20.2002 20.2002 16.5287 20.2002 12C20.2002 7.47126 16.5287 3.7998 12 3.7998Z" fill="currentColor"/>',"getWidgetId","blueprint-widget-frame__degraded","suggestedFilename","version",`;

  function clone(v) { try { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); } catch (e) { return v; } }
  function normalizeConversationStatus(value) {
    var record = value && typeof value === 'object' ? value : {};
    var normalized = { conversations: Array.isArray(record.conversations) ? clone(record.conversations) : [] };
    if (typeof record.activeConversationId === 'string') normalized.activeConversationId = record.activeConversationId;
    return normalized;
  }
  function notify(list, payload) {
    list.slice().forEach(function (cb) { try { cb(payload); } catch (err) { setTimeout(function () { throw err; }, 0); } });
  }
  function emitDomEvent(name, detail) {
    try {
      window.dispatchEvent(new CustomEvent(name, { detail: detail }));
    } catch (error) {
      try {
        var event = document.createEvent('CustomEvent');
        event.initCustomEvent(name, false, false, detail);
        window.dispatchEvent(event);
      } catch (_) {}
    }
  }
  function addListener(list, cb, initial) {
    if (typeof cb !== 'function') return function () {};
    list.push(cb);
    if (initial !== undefined) { try { cb(initial); } catch (err) { setTimeout(function () { throw err; }, 0); } }
    return function () { var i = list.indexOf(cb); if (i >= 0) list.splice(i, 1); };
  }
  function post(msg) {
    try { parent.postMessage(msg, '*'); } catch (e) {}
  }
  function normalizeCapabilities(value) {
    var record = (value && typeof value === 'object') ? value : {};
    var hostApi = (record.hostApi && typeof record.hostApi === 'object') ? record.hostApi : {};
    var daimonWidget = (hostApi.daimonWidget && typeof hostApi.daimonWidget === 'object') ? hostApi.daimonWidget : {};
    var daimonCanvas = (hostApi.daimonCanvas && typeof hostApi.daimonCanvas === 'object') ? hostApi.daimonCanvas : {};
    return {
      hostApi: {
        daimonWidget: {
          emit: daimonWidget.emit !== false,
          saveInput: daimonWidget.saveInput !== false,
          files: daimonWidget.files !== false
        },
        daimonCanvas: {
          files: daimonCanvas.files !== false,
          capabilitiesSnapshot: daimonCanvas.capabilitiesSnapshot !== false
        }
      }
    };
  }
  function nextRequestId() { reqCounter += 1; return 'r' + reqCounter.toString(36); }
	  function request(type, extra) {
	    return new Promise(function (resolve, reject) {
	      var requestId = nextRequestId();
	      pending[requestId] = { resolve: resolve, reject: reject, requestType: type };
	      var msg = { type: type, requestId: requestId, viewId: viewId, widgetId: widgetId };
      for (var k in extra) { if (Object.prototype.hasOwnProperty.call(extra, k)) msg[k] = extra[k]; }
      post(msg);
    });
  }
	  function automationRequest(type, extra) {
	    if (!suppressAutomationRequests) return request(type, extra);
	    var error = new Error('Automation requests are disabled while a hard-refreshed Widget document starts.');
	    error.code = 'refresh_startup_suppressed';
	    return Promise.reject(error);
	  }
	  function settle(requestId, ok, value, error) {
	    var p = pending[requestId];
	    if (!p) return;
	    delete pending[requestId];
    if (
      ok &&
      !canvas &&
      p.requestType === '`,`<script>
(function () {
  'use strict';
  `,"blueprint.resources returned an invalid FileResourceRef.",'<path d="M12.3994 12.4863C12.396 10.8789 14.2659 9.99419 15.5068 11.0156L21.3887 15.8594C22.6251 16.8787 22.1145 18.8522 20.5918 19.1816L20.4404 19.207L17.6953 19.5889C17.6853 19.5903 17.675 19.5934 17.666 19.5977L17.6416 19.6143L15.6055 21.4961L15.4902 21.5957C14.3092 22.5333 12.5401 21.7604 12.4238 20.2568L12.417 20.1045L12.3994 12.4863ZM14.2568 12.3916C14.2298 12.4044 14.2145 12.4205 14.209 12.4287C14.2068 12.4321 14.2055 12.4358 14.2041 12.4404C14.2028 12.4447 14.1992 12.4578 14.1992 12.4824L14.2168 20.0996L14.2227 20.1445C14.2241 20.149 14.2254 20.1522 14.2275 20.1553C14.2329 20.1629 14.2486 20.1788 14.2773 20.1914C14.3063 20.204 14.329 20.2044 14.3379 20.2031C14.3414 20.2026 14.3446 20.2011 14.3486 20.1992C14.3527 20.1972 14.3649 20.1912 14.3838 20.1738L16.4199 18.292L16.5156 18.2041L16.623 18.1299L16.6475 18.1133L16.7646 18.0342L16.8916 17.9727C17.104 17.8715 17.3 17.827 17.4443 17.8066H17.4473L20.1475 17.4307L20.2217 17.417C20.231 17.4143 20.2373 17.4141 20.2393 17.4131C20.2419 17.4115 20.2448 17.4086 20.248 17.4053C20.2562 17.3968 20.27 17.378 20.2773 17.3486C20.2846 17.3193 20.2817 17.298 20.2793 17.29C20.2783 17.2869 20.2761 17.2833 20.2734 17.2793C20.2707 17.2752 20.2631 17.2637 20.2441 17.248V17.249L14.3623 12.4053C14.3434 12.3898 14.3313 12.3836 14.3271 12.3818C14.323 12.3802 14.3192 12.3793 14.3154 12.3789C14.3054 12.378 14.2834 12.3791 14.2568 12.3916ZM18.6797 2.00488C20.5292 2.09842 22 3.62727 22 5.5L21.9951 13H20.2002V9H3.7998V16C3.7998 16.9389 4.56112 17.7002 5.5 17.7002H11V19.5H5.5L5.32031 19.4951C3.53035 19.4046 2.09541 17.9697 2.00488 16.1797L2 16V5.5C2 3.62727 3.47083 2.09842 5.32031 2.00488L5.5 2H18.5L18.6797 2.00488ZM5.5 3.7998C4.61979 3.7998 3.89565 4.46893 3.80859 5.32617L3.7998 5.5V7.2002H20.2002V5.5C20.2002 4.61979 19.5311 3.89565 18.6738 3.80859L18.5 3.7998H5.5ZM7.3916 4.60449C7.84564 4.65038 8.2002 5.03386 8.2002 5.5C8.2002 5.96614 7.84564 6.34962 7.3916 6.39551L7.2998 6.40039H5.5C5.00294 6.40039 4.59961 5.99706 4.59961 5.5C4.59961 5.00294 5.00294 4.59961 5.5 4.59961H7.2998L7.3916 4.60449Z" fill="currentColor"/>',"daimon-blueprint-widget:image-diagnostic","Local Rive WASM response is not a WebAssembly module.","immutableViewData","</body></html>",'<path d="M16.0404 12C16.0404 9.76874 14.2313 7.9596 12.0001 7.9596C9.76883 7.9596 7.95972 9.76874 7.95972 12C7.95972 14.2313 9.76883 16.0404 12.0001 16.0404C14.2313 16.0404 16.0404 14.2313 16.0404 12ZM14.2222 12C14.2222 13.2271 13.2271 14.2222 12 14.2222C10.7729 14.2222 9.77783 13.2271 9.77783 12C9.77783 10.7729 10.7729 9.77778 12 9.77778C13.2271 9.77778 14.2222 10.7729 14.2222 12Z" fill="currentColor"/><path d="M9.91145 21.8009C9.29001 21.6797 8.76914 21.2612 8.50632 20.6922L8.07372 19.7556C7.88838 19.3544 7.43553 19.1048 6.95371 19.1549L5.89572 19.2647C5.2733 19.3293 4.64823 19.114 4.22298 18.6611C3.74343 18.1504 3.32454 17.6037 2.97033 17.0181C2.61571 16.4318 2.32839 15.8106 2.10407 15.1566C1.89769 14.5549 2.02148 13.8954 2.4089 13.3902L3.0376 12.5704C3.30043 12.2277 3.30042 11.7722 3.03758 11.4295L2.40413 10.6035C2.01474 10.0958 1.891 9.43198 2.10208 8.82826C2.55037 7.54612 3.27017 6.35997 4.22 5.34259C4.64518 4.8872 5.27275 4.67067 5.89701 4.73544L6.95383 4.84514C7.43561 4.89515 7.88844 4.6456 8.07377 4.24441L8.50266 3.31593C8.76494 2.74818 9.28448 2.33019 9.90423 2.20761C11.2916 1.9332 12.7148 1.93127 14.0885 2.19913C14.7099 2.32029 15.2308 2.73881 15.4937 3.3078L15.9263 4.24441C16.1116 4.6456 16.5644 4.89514 17.0462 4.84514L18.1043 4.73532C18.7267 4.67072 19.3518 4.88603 19.777 5.33886C20.2566 5.84953 20.6755 6.3963 21.0297 6.98193C21.3843 7.56823 21.6716 8.18942 21.8959 8.84339C22.1023 9.44509 21.9785 10.1046 21.5911 10.6098L20.9624 11.4295C20.6996 11.7722 20.6996 12.2278 20.9624 12.5705L21.5959 13.3964C21.9853 13.9042 22.109 14.568 21.8979 15.1717C21.4497 16.4538 20.7299 17.6399 19.7801 18.6573C19.3549 19.1128 18.7273 19.3294 18.103 19.2646L17.0462 19.1549C16.5645 19.1049 16.1116 19.3544 15.9263 19.7556L15.4974 20.6841C15.2351 21.2518 14.7156 21.6698 14.0958 21.7924C12.7083 22.0668 11.2852 22.0687 9.91145 21.8009ZM13.7432 20.0088C13.7844 20.0006 13.8259 19.9673 13.847 19.9216L14.2758 18.9931C14.7915 17.8768 15.9886 17.2171 17.2341 17.3464L18.2909 17.4561C18.3649 17.4638 18.4272 17.4423 18.4512 17.4166C19.2296 16.5828 19.8171 15.6146 20.1817 14.5716C20.1845 14.5636 20.1796 14.5373 20.1532 14.5029L19.5198 13.677C18.7564 12.6815 18.7564 11.3185 19.5198 10.323L20.1485 9.5033C20.1746 9.46927 20.1795 9.4429 20.1762 9.43327C19.9932 8.89965 19.7603 8.39623 19.4741 7.92293C19.1873 7.4489 18.846 7.00333 18.4517 6.58351C18.4272 6.55739 18.3656 6.53616 18.2921 6.54378L17.234 6.65361C15.9886 6.78287 14.7915 6.12317 14.2758 5.00689L13.8432 4.07027C13.822 4.02448 13.7811 3.9916 13.7406 3.98371C12.5983 3.76097 11.4132 3.76258 10.2571 3.99124C10.2158 3.99941 10.1744 4.03271 10.1533 4.07842L9.72441 5.00689C9.20875 6.12317 8.01164 6.7829 6.76619 6.6536L5.70942 6.54391C5.63535 6.53623 5.573 6.55774 5.54905 6.5834C4.77067 7.41713 4.18312 8.38534 3.81845 9.42835C3.81564 9.43637 3.82054 9.46265 3.84693 9.49706L4.48038 10.323C5.24381 11.3185 5.24383 12.6815 4.48041 13.6769L3.85171 14.4967C3.82561 14.5307 3.82066 14.5571 3.82396 14.5667C4.00701 15.1004 4.23986 15.6038 4.52613 16.0771C4.81284 16.5511 5.15421 16.9967 5.54845 17.4165C5.57298 17.4426 5.63461 17.4638 5.70811 17.4562L6.76608 17.3464C8.01157 17.2171 9.20871 17.8768 9.72438 18.9932L10.157 19.9297C10.1781 19.9755 10.2191 20.0084 10.2595 20.0163C11.4018 20.239 12.587 20.2374 13.7432 20.0088Z" fill="currentColor"/>',"Widget files pick multiple must be a boolean.","daimon-widget:inspect-clear","kind","matchAll","viewId",'<path fill-rule="evenodd" clip-rule="evenodd" d="M12 2.1001C6.53222 2.1001 2.09998 6.53234 2.09998 12.0001C2.09998 17.4679 6.53222 21.9001 12 21.9001C17.4677 21.9001 21.9 17.4679 21.9 12.0001C21.9 6.53234 17.4677 2.1001 12 2.1001ZM3.89998 12.0001C3.89998 7.52645 7.52633 3.9001 12 3.9001C16.4736 3.9001 20.1 7.52645 20.1 12.0001C20.1 16.4737 16.4736 20.1001 12 20.1001C7.52633 20.1001 3.89998 16.4737 3.89998 12.0001Z" fill="currentColor"/><path d="M16.5364 10.4001C16.8879 10.7516 16.8879 11.3214 16.5364 11.6729C16.1849 12.0244 15.6151 12.0244 15.2636 11.6729L12.9 9.30933V16.3365C12.9 16.8335 12.4971 17.2365 12 17.2365C11.503 17.2365 11.1 16.8335 11.1 16.3365V9.30933L8.73641 11.6729C8.38494 12.0244 7.81509 12.0244 7.46362 11.6729C7.11214 11.3214 7.11214 10.7516 7.46362 10.4001L11.3636 6.50012C11.7151 6.14863 12.2849 6.14863 12.6364 6.50012L16.5364 10.4001Z" fill="currentColor"/>',`function createWidgetTranslator(catalog, requestedLocale) {
    const state = {
        locale: 'en-US',
        resolvedLocale: 'en-US',
        setLocale (next) {
            let requested;
            try {
                requested = new Intl.Locale(next.trim().replace(/_/g, '-'));
            } catch  {
                requested = new Intl.Locale('en-US');
            }
            state.locale = requested.toString();
            const available = Object.keys(catalog?.messages ?? {});
            if (available.includes(state.locale)) {
                state.resolvedLocale = state.locale;
                return;
            }
            if (available.includes(requested.baseName)) {
                state.resolvedLocale = requested.baseName;
                return;
            }
            const script = requested.maximize().script;
            // Match a compatible script, never silently turn Traditional into Simplified Chinese.
            for (const candidate of available){
                try {
                    const parsed = new Intl.Locale(candidate);
                    if (parsed.language === requested.language && parsed.maximize().script === script) {
                        state.resolvedLocale = candidate;
                        return;
                    }
                } catch  {}
            }
            state.resolvedLocale = 'en-US';
        },
        t (key, params) {
            const selected = catalog?.messages[state.resolvedLocale];
            const english = catalog?.messages['en-US'];
            const text = selected && Object.hasOwn(selected, key) ? selected[key] : english && Object.hasOwn(english, key) ? english[key] : key;
            return (typeof text === 'string' ? text : key).replace(/\\{([A-Za-z_][A-Za-z0-9_]*)\\}/g, (placeholder, name)=>{
                if (!params || !Object.hasOwn(params, name)) return placeholder;
                const value = params[name];
                return typeof value === 'string' || typeof value === 'number' ? String(value) : placeholder;
            });
        }
    };
    state.setLocale(requestedLocale);
    return {
        get locale () {
            return state.locale;
        },
        get resolvedLocale () {
            return state.resolvedLocale;
        },
        setLocale: state.setLocale,
        t: state.t
    };
}`,"revision","300ms","</head><body>","label","files","title","openCanvas",'<path fill-rule="evenodd" clip-rule="evenodd" d="M14.5605 3.09961C15.5539 3.09968 16.51 3.47933 17.2334 4.16016L19.6729 6.45605C20.4558 7.19299 20.9003 8.22067 20.9004 9.2959V17C20.9004 19.1539 19.1539 20.9004 17 20.9004H7C4.84609 20.9004 3.09961 19.1539 3.09961 17V7C3.09961 4.84609 4.84609 3.09961 7 3.09961H14.5605ZM7 4.90039C5.8402 4.90039 4.90039 5.8402 4.90039 7V17C4.90039 18.1598 5.8402 19.0996 7 19.0996H7.59961V15.5C7.59961 13.8984 8.89837 12.5996 10.5 12.5996H13.5C15.1016 12.5996 16.4004 13.8984 16.4004 15.5V19.0996H17C18.1598 19.0996 19.0996 18.1598 19.0996 17V9.2959C19.0995 8.71698 18.861 8.16338 18.4395 7.7666L16 5.4707C15.968 5.44055 15.9341 5.41269 15.9004 5.38477V6C15.9004 7.60163 14.6016 8.90039 13 8.90039H11C9.39837 8.90039 8.09961 7.60163 8.09961 6V4.90039H7ZM10.5 14.4004C9.89249 14.4004 9.40039 14.8925 9.40039 15.5V19.0996H14.5996V15.5C14.5996 14.8925 14.1075 14.4004 13.5 14.4004H10.5ZM9.90039 6C9.90039 6.60751 10.3925 7.09961 11 7.09961H13C13.6075 7.09961 14.0996 6.60751 14.0996 6V4.90039H9.90039V6Z" fill="currentColor"/>','<path d="M9.85815 11.957C10.9074 11.957 11.7583 12.8083 11.7585 13.8574V19.8574C11.7585 20.3545 11.3552 20.7578 10.8582 20.7578C10.3611 20.7578 9.95776 20.3545 9.95776 19.8574V13.8574C9.95755 13.8024 9.91325 13.7578 9.85815 13.7578H3.85815C3.3611 13.7578 2.95776 13.3545 2.95776 12.8574C2.95798 12.3605 3.36123 11.957 3.85815 11.957H9.85815Z" fill="currentColor"/><path d="M12.8582 2.95703C13.3551 2.95703 13.7583 3.36054 13.7585 3.85742V9.85742C13.7585 9.91265 13.8029 9.95703 13.8582 9.95703H19.8582C20.3551 9.95703 20.7583 10.3605 20.7585 10.8574C20.7585 11.3545 20.3552 11.7578 19.8582 11.7578H13.8582C12.8088 11.7578 11.9578 10.9068 11.9578 9.85742V3.85742C11.958 3.36054 12.3612 2.95703 12.8582 2.95703Z" fill="currentColor"/>','<path fill-rule="evenodd" clip-rule="evenodd" d="M17.711 2.52188C17.2215 2.43557 16.7547 2.76242 16.6684 3.25192L15.9899 7.1L9.97778 7.1L10.6011 3.56521C10.6874 3.07571 10.3605 2.60892 9.87102 2.5226C9.38151 2.43629 8.91472 2.76314 8.82841 3.25265L8.15002 7.1H4.00001C3.50295 7.1 3.10001 7.50294 3.10001 8C3.10001 8.49705 3.50295 8.9 4.00001 8.9H7.83263L6.7394 15.1H3.00001C2.50295 15.1 2.10001 15.5029 2.10001 16C2.10001 16.4971 2.50295 16.9 3.00001 16.9H6.42201L5.78982 20.4853C5.70351 20.9748 6.03036 21.4416 6.51987 21.5279C7.00937 21.6142 7.47617 21.2874 7.56248 20.7979L8.24978 16.9H14.2619L13.6297 20.4853C13.5434 20.9748 13.8702 21.4416 14.3597 21.5279C14.8492 21.6142 15.316 21.2874 15.4023 20.7979L16.0896 16.9H20C20.4971 16.9 20.9 16.4971 20.9 16C20.9 15.5029 20.4971 15.1 20 15.1H16.407L17.5002 8.9H21C21.4971 8.9 21.9 8.49705 21.9 8C21.9 7.50294 21.4971 7.1 21 7.1H17.8176L18.441 3.56449C18.5273 3.07499 18.2005 2.60819 17.711 2.52188ZM15.6725 8.9L14.5792 15.1L8.56717 15.1L9.6604 8.9L15.6725 8.9Z" fill="currentColor"/>',`', {});
	    };
	  }
	  window.DaimonCanvas.resize = function (nextHeight) {
	    var value = Number(nextHeight);
	    if (isFinite(value) && value > 0) {
	      post({
	        type: '`,"daimon-blueprint-widget:annotation-locate-result","daimon-widget-resource:","img-src ",'<path d="M12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2ZM12 3.7998C7.47126 3.7998 3.7998 7.47126 3.7998 12C3.7998 16.5287 7.47126 20.2002 12 20.2002C16.5287 20.2002 20.2002 16.5287 20.2002 12C20.2002 7.47126 16.5287 3.7998 12 3.7998ZM12 13C13.498 13 14.6799 13.6006 15.4668 14.1729C15.8617 14.4601 16.1672 14.747 16.376 14.9648C16.4808 15.0742 16.5627 15.168 16.6201 15.2363C16.6487 15.2704 16.6719 15.2983 16.6885 15.3193L16.7158 15.3545L16.7178 15.3574L16.7188 15.3594L16.7197 15.3604C17.0179 15.7579 16.9375 16.3219 16.54 16.6201C16.1424 16.9183 15.5785 16.8379 15.2803 16.4404L15.2773 16.4365C15.2708 16.4283 15.2584 16.4131 15.2412 16.3926C15.2068 16.3516 15.1517 16.2887 15.0771 16.2109C14.9266 16.0539 14.7005 15.8405 14.4082 15.6279C13.8201 15.2002 13.002 14.8008 12 14.8008C10.998 14.8008 10.1799 15.2002 9.5918 15.6279C9.29948 15.8405 9.07339 16.0539 8.92285 16.2109C8.84832 16.2887 8.79318 16.3516 8.75879 16.3926C8.74161 16.4131 8.72917 16.4283 8.72266 16.4365C8.72127 16.4383 8.71875 16.4404 8.71875 16.4404C8.42039 16.8375 7.8574 16.9182 7.45996 16.6201C7.06245 16.3219 6.98208 15.7579 7.28027 15.3604L8 15.9004C7.28194 15.3618 7.28125 15.3594 7.28125 15.3594L7.28223 15.3574L7.28418 15.3545L7.31152 15.3193C7.32815 15.2983 7.35129 15.2704 7.37988 15.2363C7.43725 15.168 7.51923 15.0742 7.62402 14.9648C7.83283 14.747 8.1383 14.4601 8.5332 14.1729C9.3201 13.6006 10.502 13 12 13ZM9.00977 8.25C9.70012 8.25 10.2598 8.80964 10.2598 9.5C10.2598 10.1904 9.70012 10.75 9.00977 10.75H9C8.30964 10.75 7.75 10.1904 7.75 9.5C7.75 8.80964 8.30964 8.25 9 8.25H9.00977ZM15.0098 8.25C15.7001 8.25 16.2598 8.80964 16.2598 9.5C16.2598 10.1904 15.7001 10.75 15.0098 10.75H15C14.3096 10.75 13.75 10.1904 13.75 9.5C13.75 8.80964 14.3096 8.25 15 8.25H15.0098Z" fill="currentColor"/>',"#424242","duplicate_locale","<head>","input","daimon-widget:inspect","readOnly","conversations.status","targetKey",'<meta charset="utf-8" /><base href="',"heightMeasure","keys","999px",'<path d="M19.1964 9.37793C20.7432 9.7925 21.6615 11.3828 21.2472 12.9297L19.6945 18.7256C19.28 20.2726 17.6888 21.1908 16.1418 20.7764L11.2316 19.46L14.3244 18.6318C14.4413 18.6005 14.5538 18.5599 14.6632 18.5156L16.6086 19.0371C17.1952 19.194 17.798 18.8464 17.9552 18.2598L19.508 12.4639C19.665 11.8773 19.3171 11.2746 18.7306 11.1172L15.05 10.1309L14.5119 8.12207L19.1964 9.37793Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M10.1789 6.60059C11.7256 6.18648 13.3159 7.1048 13.7306 8.65137L15.2834 14.4473C15.6979 15.9943 14.7795 17.5844 13.2326 17.999L7.43668 19.5527C5.8898 19.9669 4.29941 19.0478 3.88492 17.501L2.33219 11.7061C1.91782 10.1591 2.836 8.56783 4.38297 8.15332L10.1789 6.60059ZM11.9914 9.11816C11.8341 8.53162 11.2313 8.18287 10.6447 8.33984L4.84879 9.89355C4.26222 10.0509 3.9144 10.6536 4.07145 11.2402L5.62418 17.0352C5.78141 17.6219 6.38408 17.9697 6.97086 17.8125L12.7668 16.2598C13.3534 16.1024 13.7013 15.4998 13.5441 14.9131L11.9914 9.11816Z" fill="currentColor"/><path d="M15.0002 3.5293C16.6017 3.52938 17.9005 4.82909 17.9005 6.43066V8.0918L16.0998 7.60938V6.43066C16.0998 5.8232 15.6076 5.33114 15.0002 5.33105H9.00016C8.44441 5.33105 7.98648 5.74306 7.91227 6.27832L6.09977 6.76367V6.43066C6.09977 4.82904 7.39853 3.5293 9.00016 3.5293H15.0002Z" fill="currentColor"/>','<path fill-rule="evenodd" clip-rule="evenodd" d="M14.6357 12.1953C16.4863 12.1953 18.0357 13.4847 18.4355 15.2139C18.4341 15.2077 18.4331 15.2015 18.4316 15.1953H20.0879C20.5846 15.1956 20.9881 15.599 20.9883 16.0957C20.9882 16.5925 20.5846 16.9958 20.0879 16.9961H18.4316C18.4348 16.9825 18.4374 16.9687 18.4404 16.9551C18.0489 18.6956 16.4944 19.9961 14.6357 19.9961C12.7919 19.996 11.2473 18.7159 10.8408 16.9961H3.91309L3.82129 16.9912C3.36764 16.945 3.01379 16.5615 3.01367 16.0957C3.01385 15.6299 3.36765 15.2463 3.82129 15.2002L3.91309 15.1953H10.8408C11.2474 13.4756 12.7919 12.1954 14.6357 12.1953ZM14.6357 13.9961C13.4761 13.9962 12.5362 14.9361 12.5361 16.0957C12.5361 17.2554 13.4761 18.1952 14.6357 18.1953C15.7955 18.1953 16.7354 17.2555 16.7354 16.0957C16.7353 14.936 15.7955 13.9961 14.6357 13.9961Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M9.42285 4.00391C11.2801 4.00391 12.8336 5.30248 13.2266 7.04102C13.2238 7.02868 13.2217 7.0162 13.2188 7.00391H20.0879L20.1797 7.00879C20.6332 7.05513 20.9872 7.43854 20.9873 7.9043C20.9872 8.37001 20.6332 8.75349 20.1797 8.7998L20.0879 8.80469H13.2188C13.2239 8.78307 13.2277 8.76101 13.2324 8.73926C12.8499 10.4918 11.29 11.8047 9.42285 11.8047C7.57901 11.8046 6.03454 10.5244 5.62793 8.80469H3.91309C3.4163 8.80446 3.01184 8.4011 3.01172 7.9043C3.01178 7.40743 3.41626 7.00414 3.91309 7.00391H5.62793C6.03446 5.28407 7.57893 4.00398 9.42285 4.00391ZM9.42285 5.80469C8.26312 5.80477 7.32324 6.74455 7.32324 7.9043C7.32331 9.06399 8.26316 10.0038 9.42285 10.0039C10.5826 10.0039 11.5224 9.06404 11.5225 7.9043C11.5225 6.7445 10.5826 5.80469 9.42285 5.80469Z" fill="currentColor"/>','<path d="M20.0996 12C20.0996 7.52636 16.4736 3.90039 12 3.90039C7.52636 3.90039 3.90039 7.52636 3.90039 12C3.90039 16.4736 7.52636 20.0996 12 20.0996C16.4736 20.0996 20.0996 16.4736 20.0996 12ZM21.9004 12C21.9004 17.4678 17.4678 21.9004 12 21.9004C6.53224 21.9004 2.09961 17.4678 2.09961 12C2.09961 6.53224 6.53224 2.09961 12 2.09961C17.4678 2.09961 21.9004 6.53224 21.9004 12Z" fill="currentColor"/><path d="M15.4359 14.2906C15.7873 14.642 15.7878 15.2118 15.4366 15.5633C15.0852 15.9148 14.5148 15.9148 14.1633 15.5633L8.43668 9.83669C8.08521 9.48522 8.08521 8.91482 8.43668 8.56335C8.78817 8.21215 9.35795 8.21266 9.70933 8.56404L15.4359 14.2906Z" fill="currentColor"/>',"frameARef","Widget files write mimeType must be a non-empty string when provided.","messages.",'<g clip-path="url(#clip0_5601_2151)"><path fill-rule="evenodd" clip-rule="evenodd" d="M13.1719 2.09961C13.9408 2.09969 14.6789 2.40555 15.2227 2.94922L19.0508 6.77734C19.5946 7.32113 19.9003 8.05911 19.9004 8.82812V18C19.9004 20.1539 18.1539 21.9004 16 21.9004H8C5.84626 21.9002 4.09961 20.1538 4.09961 18V6C4.09961 3.84621 5.84626 2.09981 8 2.09961H13.1719ZM8 3.90039C6.84037 3.90059 5.90039 4.84032 5.90039 6V18C5.90039 19.1597 6.84037 20.0994 8 20.0996H16C17.1598 20.0996 18.0996 19.1598 18.0996 18V9.90039H15C13.3985 9.90019 12.0996 8.6015 12.0996 7V3.90039H8ZM13.9004 7C13.9004 7.60739 14.3927 8.09941 15 8.09961H17.8213C17.8068 8.08333 17.7928 8.06626 17.7773 8.05078L13.9492 4.22266C13.9335 4.20696 13.9169 4.19237 13.9004 4.17773V7Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M16.1368 12.2636C16.4882 12.6151 16.4882 13.1849 16.1368 13.5364L12.6974 16.9757C11.7602 17.913 10.2406 17.913 9.30332 16.9757L7.86398 15.5364C7.5125 15.1849 7.5125 14.6151 7.86398 14.2636C8.21545 13.9121 8.7853 13.9121 9.13677 14.2636L10.5761 15.7029C10.8104 15.9373 11.1903 15.9373 11.4246 15.7029L14.864 12.2636C15.2154 11.9121 15.7853 11.9121 16.1368 12.2636Z" fill="currentColor"/></g><defs><clipPath id="clip0_5601_2151"><rect width="24" height="24" fill="white"/></clipPath></defs>',"message","contentHeight",'<path fill-rule="evenodd" clip-rule="evenodd" d="M9.5 12.5C10.6046 12.5 11.5 13.3954 11.5 14.5V19C11.5 20.0357 10.7128 20.887 9.7041 20.9893L9.5 21H5L4.7959 20.9893C3.85435 20.8938 3.1062 20.1457 3.01074 19.2041L3 19V14.5C3 13.3954 3.89543 12.5 5 12.5H9.5ZM5 14.2998C4.88954 14.2998 4.7998 14.3895 4.7998 14.5V19C4.7998 19.1105 4.88954 19.2002 5 19.2002H9.5C9.61046 19.2002 9.7002 19.1105 9.7002 19V14.5C9.7002 14.3895 9.61046 14.2998 9.5 14.2998H5Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M19 12.5C20.1046 12.5 21 13.3954 21 14.5V19C21 20.0357 20.2128 20.887 19.2041 20.9893L19 21H14.5L14.2959 20.9893C13.3543 20.8938 12.6062 20.1457 12.5107 19.2041L12.5 19V14.5C12.5 13.3954 13.3954 12.5 14.5 12.5H19ZM14.5 14.2998C14.3895 14.2998 14.2998 14.3895 14.2998 14.5V19C14.2998 19.1105 14.3895 19.2002 14.5 19.2002H19C19.1105 19.2002 19.2002 19.1105 19.2002 19V14.5C19.2002 14.3895 19.1105 14.2998 19 14.2998H14.5Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M9.5 3C10.6046 3 11.5 3.89543 11.5 5V9.5C11.5 10.5357 10.7128 11.387 9.7041 11.4893L9.5 11.5H5L4.7959 11.4893C3.85435 11.3938 3.1062 10.6457 3.01074 9.7041L3 9.5V5C3 3.89543 3.89543 3 5 3H9.5ZM5 4.7998C4.88954 4.7998 4.7998 4.88954 4.7998 5V9.5C4.7998 9.61046 4.88954 9.7002 5 9.7002H9.5C9.61046 9.7002 9.7002 9.61046 9.7002 9.5V5C9.7002 4.88954 9.61046 4.7998 9.5 4.7998H5Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M19 3C20.1046 3 21 3.89543 21 5V9.5C21 10.5357 20.2128 11.387 19.2041 11.4893L19 11.5H14.5L14.2959 11.4893C13.3543 11.3938 12.6062 10.6457 12.5107 9.7041L12.5 9.5V5C12.5 3.89543 13.3954 3 14.5 3H19ZM14.5 4.7998C14.3895 4.7998 14.2998 4.88954 14.2998 5V9.5C14.2998 9.61046 14.3895 9.7002 14.5 9.7002H19C19.1105 9.7002 19.2002 9.61046 19.2002 9.5V5C19.2002 4.88954 19.1105 4.7998 19 4.7998H14.5Z" fill="currentColor"/>',"Widget latestData","--kimi-color-text-secondary","frame-","#ff9500","about","widgetId","multiple","tel:",'<path d="M12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2ZM12 3.7998C7.47126 3.7998 3.7998 7.47126 3.7998 12C3.7998 16.5287 7.47126 20.2002 12 20.2002C16.5287 20.2002 20.2002 16.5287 20.2002 12C20.2002 7.47126 16.5287 3.7998 12 3.7998ZM16 14.0996C16.4971 14.0996 16.9004 14.5029 16.9004 15C16.9004 15.4971 16.4971 15.9004 16 15.9004H8C7.50294 15.9004 7.09961 15.4971 7.09961 15C7.09961 14.5029 7.50294 14.0996 8 14.0996H16ZM9.00977 8.25C9.70012 8.25 10.2598 8.80964 10.2598 9.5C10.2598 10.1904 9.70012 10.75 9.00977 10.75H9C8.30964 10.75 7.75 10.1904 7.75 9.5C7.75 8.80964 8.30964 8.25 9 8.25H9.00977ZM15.0098 8.25C15.7001 8.25 16.2598 8.80964 16.2598 9.5C16.2598 10.1904 15.7001 10.75 15.0098 10.75H15C14.3096 10.75 13.75 10.1904 13.75 9.5C13.75 8.80964 14.3096 8.25 15 8.25H15.0098Z" fill="currentColor"/>',"invalid_default_locale",`@layer kimi-widget-defaults {
`,'<path fill-rule="evenodd" clip-rule="evenodd" d="M2.09998 11.9799C2.09998 11.7412 2.1948 11.5123 2.36358 11.3435L6.86358 6.84351C7.21505 6.49204 7.7849 6.49204 8.13637 6.84351C8.48784 7.19498 8.48784 7.76483 8.13637 8.1163L5.17277 11.0799H21C21.497 11.0799 21.9 11.4828 21.9 11.9799C21.9 12.477 21.497 12.8799 21 12.8799H5.17277L8.13637 15.8435C8.48784 16.195 8.48784 16.7648 8.13637 17.1163C7.7849 17.4678 7.21505 17.4678 6.86358 17.1163L2.36358 12.6163C2.1948 12.4475 2.09998 12.2186 2.09998 11.9799Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M15.8636 6.80505C16.215 6.45358 16.7849 6.45357 17.1364 6.80505L21.6748 11.3435C21.8436 11.5123 21.9384 11.7412 21.9384 11.9799C21.9384 12.2186 21.8436 12.4475 21.6748 12.6163L17.1364 17.1548C16.7849 17.5062 16.215 17.5062 15.8636 17.1548C15.5121 16.8033 15.5121 16.2334 15.8636 15.882L19.7656 11.9799L15.8636 8.07784C15.5121 7.72637 15.5121 7.15652 15.8636 6.80505Z" fill="currentColor"/>',`<script>
(function () {
  'use strict';
  // 协议白名单必须与宿主 externalUrl
  // （components/message/widget-frame-host/widget-frame-artifact-links.ts）一致。
  function resolveExternalUrl(rawHref) {
    var href = String(rawHref == null ? '' : rawHref);
    if (!href) return null;
    var probe;
    try {
      // <base href="kimi-widget://..."> 下相对 href 解析成 kimi-widget:，自然被白名单排除。
      probe = document.createElement('a');
      probe.href = href;
    } catch (e) { return null; }
    var protocol = String(probe.protocol || '').toLowerCase();
    if (protocol === 'http:' || protocol === 'https:' || protocol === 'mailto:' || protocol === 'tel:') {
      return String(probe.href || href);
    }
    return null;
  }
  // 双重打开防护窗口：同一次事件派发内 widget handler 与本监听只差微秒，而人工
  // 双击间隔远大于 100ms，不会误伤真实的连续两次点击。
  var DUPLICATE_OPEN_WINDOW_MS = 100;
  var lastOpenLinkUrl = null;
  var lastOpenLinkAt = 0;
  function isDuplicateOpenLink(resolved) {
    return resolved !== null && resolved === lastOpenLinkUrl && Date.now() - lastOpenLinkAt < DUPLICATE_OPEN_WINDOW_MS;
  }
  function openExternal(resolved) {
    try {
      var canvas = window.DaimonCanvas;
      if (canvas && typeof canvas.openLink === 'function') {
        var result = canvas.openLink(resolved);
        if (result && typeof result.catch === 'function') result.catch(function () {});
        return true;
      }
    } catch (e) {}
    return false;
  }
  // 包一层 openLink 观察 widget 自己的程序化调用（供 isDuplicateOpenLink 判重）；
  // 两侧 URL 都经 resolveExternalUrl 归一化（'https://x' 与 'https://x/' 视为同一 URL）。
  try {
    var canvasApi = window.DaimonCanvas;
    if (canvasApi && typeof canvasApi.openLink === 'function') {
      var originalOpenLink = canvasApi.openLink;
      canvasApi.openLink = function (url) {
        lastOpenLinkUrl = resolveExternalUrl(url) || String(url == null ? '' : url);
        lastOpenLinkAt = Date.now();
        return originalOpenLink.apply(this, arguments);
      };
    }
  } catch (e) {}
  function onLinkClick(ev) {
    if (!ev || ev.defaultPrevented) return;
    // click 只由主键触发；auxclick 只接管中键（新标签语义 → 外部浏览器）。
    if (ev.type === 'auxclick' && ev.button !== 1) return;
    var target = ev.target;
    if (!target || target.nodeType !== 1 || typeof target.closest !== 'function') return;
    var anchor = target.closest('a[href]');
    if (!anchor) return;
    // download 链接走 sandbox allow-downloads，不接管。
    if (typeof anchor.hasAttribute === 'function' && anchor.hasAttribute('download')) return;
    var rawHref = typeof anchor.getAttribute === 'function' ? anchor.getAttribute('href') : null;
    var resolved = resolveExternalUrl(rawHref);
    if (!resolved) return;
    // widget 自己的 handler 刚用同一 URL 调过 openLink：拦掉默认导航（弹窗/自导航
    // 本来也是坏的）即可，不再重复打开。
    if (isDuplicateOpenLink(resolved)) {
      ev.preventDefault();
      return;
    }
    if (!openExternal(resolved)) return;
    ev.preventDefault();
  }
  // bubble 阶段：widget 自己的 handler 先跑，它 preventDefault 了我们就不接管。
  document.addEventListener('click', onLinkClick);
  document.addEventListener('auxclick', onLinkClick);

  // window.open('https://...') 在 sandbox 里恒被静默拦（无 allow-popups，返回 null）——
  // 外部 URL 改走 openLink；非外部 URL 仍调原生，维持被 sandbox 拒绝返回 null 的既有语义。
  var nativeWindowOpen = typeof window.open === 'function' ? window.open : null;
  window.open = function (url, target, features) {
    var resolved = resolveExternalUrl(url);
    if (resolved && openExternal(resolved)) return null;
    return nativeWindowOpen ? nativeWindowOpen.call(window, url, target, features) : null;
  };
})();
<\/script>`,"boolean",'<path d="M11.1504 16.9189C11.6853 16.6515 12.3147 16.6515 12.8496 16.9189L17.9551 19.4717C18.0216 19.5049 18.0996 19.4562 18.0996 19.3818V5C18.0996 4.94477 18.0552 4.90039 18 4.90039H6C5.94477 4.90039 5.90039 4.94477 5.90039 5V19.3818C5.90039 19.4562 5.97843 19.5049 6.04492 19.4717L11.1504 16.9189ZM19.9004 19.3818C19.9004 20.7943 18.4137 21.7127 17.1504 21.0811L12.0449 18.5283C12.0168 18.5142 11.9832 18.5142 11.9551 18.5283L6.84961 21.0811C5.5863 21.7127 4.09961 20.7943 4.09961 19.3818V5C4.09961 3.95066 4.95066 3.09961 6 3.09961H18C19.0493 3.09961 19.9004 3.95066 19.9004 5V19.3818Z" fill="currentColor"/><path d="M8.59961 10.5V8C8.59961 7.50294 9.00294 7.09961 9.5 7.09961C9.99706 7.09961 10.4004 7.50294 10.4004 8V10.5C10.4004 10.9971 9.99706 11.4004 9.5 11.4004C9.00294 11.4004 8.59961 10.9971 8.59961 10.5Z" fill="currentColor"/><path d="M13.5996 10.5V8C13.5996 7.50294 14.0029 7.09961 14.5 7.09961C14.9971 7.09961 15.4004 7.50294 15.4004 8V10.5C15.4004 10.9971 14.9971 11.4004 14.5 11.4004C14.0029 11.4004 13.5996 10.9971 13.5996 10.5Z" fill="currentColor"/><path d="M13.1133 12.3633C13.4648 12.0118 14.0352 12.0118 14.3867 12.3633C14.7382 12.7147 14.7382 13.2852 14.3867 13.6367C13.9823 14.0412 13.3133 14.3438 12.7217 14.541C12.1 14.7482 11.3758 14.9004 10.75 14.9004C10.2529 14.9004 9.84961 14.497 9.84961 14C9.84961 13.5029 10.2529 13.0996 10.75 13.0996C11.1241 13.0996 11.6501 13.0017 12.1533 12.834C12.6866 12.6562 13.0178 12.4588 13.1133 12.3633Z" fill="currentColor"/>',"Widget iframe document","submitEvent","16px",'<path d="M12.0684 2.03418C12.5654 2.03421 12.9687 2.43755 12.9688 2.93457V11.0996H21.0654C21.5625 11.0996 21.9658 11.503 21.9658 12C21.9658 12.497 21.5625 12.9004 21.0654 12.9004H12.9688V21.0654C12.9687 21.5624 12.5654 21.9658 12.0684 21.9658C11.5713 21.9658 11.168 21.5625 11.168 21.0654V12.9004H2.93457C2.43751 12.9004 2.03418 12.4971 2.03418 12C2.03418 11.5029 2.43751 11.0996 2.93457 11.0996H11.168V2.93457C11.168 2.43753 11.5713 2.03418 12.0684 2.03418Z" fill="currentColor"/>',"action","daimon-blueprint-widget:open-conversation","artifact","wait","create","undefined","Widget files write name must be a non-empty string.","widgetBoundary","port1","map","pipeline","rgba(0,0,0,0.3)","Widget startup timed out.","join","file_not_found","daimon-blueprint-widget:set-conversation-status","inspectMode","invalid_files_contents",";<\/script>",`', { promptKey: promptKey, prompt: prompt });
	    };
	  }
	  if (apiCapabilities.expand === true && boot.canvas) {
	    window.DaimonCanvas.expand = function () {
	      return request('`,"fieldPath",'<path fill-rule="evenodd" clip-rule="evenodd" d="M17.1363 8.56362C17.4878 8.91509 17.4878 9.48494 17.1363 9.83641L11.1489 15.8239C10.7974 16.1754 10.2275 16.1754 9.87606 15.8239L7.15447 13.1023C6.803 12.7508 6.803 12.181 7.15447 11.8295C7.50594 11.4781 8.07579 11.4781 8.42727 11.8295L10.5125 13.9147L15.8635 8.56362C16.215 8.21215 16.7849 8.21215 17.1363 8.56362Z" fill="currentColor"/>',`', { operation: operation, args: args || {} }); }
	  var files = {
	    pick: function (options) { return filesRequest('pick', clone(options || {})); },
	    readText: function (target, options) { return filesRequest('readText', targetArgs(target, options)); },
	    readBytes: function (target, options) { return filesRequest('readBytes', targetArgs(target, options)); },
	    write: function (args) { return normalizeWriteInput(args).then(function (next) { return filesRequest('write', next); }); },
	    writeText: function (path, contents) { return filesRequest('writeText', { path: String(path == null ? '' : path), contents: String(contents == null ? '' : contents) }); },
	    url: function (target) { return filesRequest('url', targetArgs(target)); },
	    download: function (target, options) { return filesRequest('download', targetArgs(target, options)); }
	  };
  function rejectCapability(name) { return Promise.reject(new Error('Widget capability is disabled: ' + name)); }
  function saveInput(input) {
    return capabilities.hostApi.daimonWidget.saveInput ? request('`,"inactive_document",'" />',"runtimeReady","handleFrameRequest","hostApi","200ms","--Bg-Primary","rgba(255,255,255,0.84)","fixedHeight","frameBRef","conversationAction","daimon-blueprint-widget:annotation-hit-test-result","#7eb233","ready","accepted",'<path d="M16.6367 3.3634C16.2852 3.01192 15.7147 3.01192 15.3633 3.3634C15.0119 3.71488 15.0118 4.2854 15.3633 4.63683L17.8262 7.09972H9C5.74155 7.09977 3.09961 9.74166 3.09961 13.0001C3.09968 16.2585 5.7416 18.9005 9 18.9005H17C17.497 18.9005 17.9003 18.4971 17.9004 18.0001C17.9004 17.5031 17.4971 17.0997 17 17.0997H9C6.73571 17.0997 4.90046 15.2644 4.90039 13.0001C4.90039 10.7358 6.73567 8.90055 9 8.90051H17.8262L15.3633 11.3634L15.3018 11.4318C15.0134 11.7853 15.0338 12.3073 15.3633 12.6368C15.6928 12.9663 16.2149 12.9867 16.5684 12.6984L16.6367 12.6368L20.6367 8.63683C20.6691 8.60445 20.6972 8.56908 20.7236 8.53332C20.7441 8.50559 20.764 8.47741 20.7812 8.44738C20.7952 8.42311 20.8079 8.39837 20.8193 8.37316C20.8237 8.36365 20.829 8.35453 20.833 8.34484C20.8374 8.33427 20.8408 8.32331 20.8447 8.31261C20.8706 8.24274 20.8877 8.16872 20.8955 8.09191C20.9075 7.97426 20.8975 7.85446 20.8633 7.74035C20.8573 7.72035 20.8491 7.70114 20.8418 7.68176C20.8384 7.67283 20.8367 7.66325 20.833 7.65441C20.8279 7.64216 20.822 7.63025 20.8164 7.61828C20.8095 7.60356 20.8026 7.58874 20.7949 7.57433C20.753 7.49624 20.6989 7.42556 20.6367 7.3634L16.6367 3.3634Z" fill="currentColor"/>','<path d="M12 6.09961C12.4971 6.09961 12.9004 6.50294 12.9004 7V11.0996H17C17.4971 11.0996 17.9004 11.5029 17.9004 12C17.9004 12.4971 17.4971 12.9004 17 12.9004H12.9004V17C12.9004 17.4971 12.4971 17.9004 12 17.9004C11.5029 17.9004 11.0996 17.4971 11.0996 17V12.9004H7C6.50294 12.9004 6.09961 12.4971 6.09961 12C6.09961 11.5029 6.50294 11.0996 7 11.0996H11.0996V7C11.0996 6.50294 11.5029 6.09961 12 6.09961Z" fill="currentColor"/>',"open",`) return 'expanded';
    return 'regular';
  }
  function installDaimonWidgetSizeTier() {
    var frame = 0;
    var observer = null;
    function measureSizeTier() {
      frame = 0;
      var docEl = document.documentElement;
      if (!docEl) return;
      var width = window.innerWidth || docEl.clientWidth || 0;
      var height = window.innerHeight || docEl.clientHeight || 0;
      docEl.setAttribute('data-daimon-size-tier', resolveDaimonWidgetSizeTier(width, height));
    }
    function scheduleSizeTier() {
      if (frame) return;
      frame = window.requestAnimationFrame(measureSizeTier);
    }
    measureSizeTier();
    window.addEventListener('resize', scheduleSizeTier, { passive: true });
    if (typeof ResizeObserver === 'function' && document.documentElement) {
      observer = new ResizeObserver(scheduleSizeTier);
      observer.observe(document.documentElement);
    }
  }
  installDaimonWidgetSizeTier();
`,"currentHeight","naturalWidth","html_face_too_large","aria-hidden","conversationId","rive-CHuyZiPv.js","Widget files are disabled in Case replay.",`) return 'compact';
    if (inlineSize >= `,"from","removeEventListener","getMountId","download","#121212","rgba(0,0,0,0.9)","wasmUrl","Widget files path must be a non-empty string.",'<path d="M11.8999 6.79965C12.397 6.79965 12.7997 7.20235 12.7997 7.69941V11.7266L14.7359 13.6629C15.0873 14.0143 15.0879 14.584 14.7366 14.9355C14.3852 15.287 13.8148 15.287 13.4633 14.9355L11.2632 12.7355C11.0947 12.5668 11.0002 12.338 11.0001 12.0995V7.69941C11.0001 7.20238 11.4029 6.7997 11.8999 6.79965Z" fill="currentColor"/><path fill-rule="evenodd" clip-rule="evenodd" d="M12 1.89893C17.4677 1.89893 21.9001 6.33147 21.9002 11.7991C21.9002 17.2669 17.4678 21.6993 12 21.6993C6.53228 21.6993 2.09985 17.2669 2.09985 11.7991C2.09998 6.33147 6.53236 1.89893 12 1.89893ZM20.1 11.7998C20.1 7.32616 16.4737 3.69984 12 3.69984C7.5264 3.69984 3.90008 7.32616 3.90008 11.7998C3.90032 16.2732 7.52655 19.8998 12 19.8998C16.4735 19.8998 20.0998 16.2732 20.1 11.7998Z" fill="currentColor"/>',"data-v-4300caed","Canvas iframe input payload must be a JSON object.","arrayBuffer","120ms","inspectSelected",`' &&
      value &&
      typeof value === 'object' &&
      value.artifact &&
      typeof value.artifact === 'object'
    ) {
      rendererOwnsData = true;
    }
    if (ok) p.resolve(clone(value));
    else {
      var requestError = new Error((error && error.message) || 'Widget request failed.');
      if (error && typeof error.code === 'string') requestError.code = error.code;
      if (error && Object.prototype.hasOwnProperty.call(error, 'details')) requestError.details = clone(error.details);
      p.reject(requestError);
    }
  }

  function updateDataGlobals() {
    var artifact = (data && typeof data.main !== 'undefined') ? data.main : data;
    window.__DAIMON_WIDGET_DATA__ = data;
    window.__DAIMON_WIDGET_LATEST_DATA__ = data;
    window.__DAIMON_ARTIFACT__ = artifact;
    window.__DAIMON_INPUT__ = inputState || {};
    window.DaimonWidgetData = artifact;
  }
  function canvasDataDetail() {
    return {
      canvasId: canvas ? String(canvas.canvasId || '') : '',
      mountId: canvas ? String(canvas.mountId || '') : '',
      artifact: clone((data && typeof data.main !== 'undefined') ? data.main : data)
    };
  }
  function canvasStateDetail() {
    var artifact = clone((data && typeof data.main !== 'undefined') ? data.main : data);
    return {
      canvasId: canvas ? String(canvas.canvasId || '') : '',
      mountId: canvas ? String(canvas.mountId || '') : '',
      widgetId: widgetId,
      state: {
        title: host.title,
        status: host.status,
        enabled: true,
        apiCapabilities: {
          saveInput: apiCapabilities.saveInput !== false,
          submitInput: apiCapabilities.submitInput !== false,
          intent: apiCapabilities.intent !== false,
          emit: apiCapabilities.emit !== false
        },
        widgetId: widgetId,
        mountId: canvas ? String(canvas.mountId || '') : '',
        runSummary: host.lastRun,
        latestArtifactSummary: artifact && typeof artifact === 'object' ? artifact : {},
        updatedAt: host.updatedAt
      }
    };
  }
  function updateInputGlobals() { window.__DAIMON_WIDGET_INPUT_STATE__ = inputState; window.__DAIMON_INPUT__ = inputState || {}; }
  updateDataGlobals();
  updateInputGlobals();

  function finiteNumber(value, fallback) {
    var next = Number(value);
    return isFinite(next) ? next : fallback;
  }
  function canScrollElement(element, deltaX, deltaY) {
    if (!element) return false;
    var canY = Math.abs(deltaY) > 0 &&
      (element.scrollHeight || 0) > ((element.clientHeight || 0) + 1) &&
      (deltaY > 0
        ? (element.scrollTop || 0) < ((element.scrollHeight || 0) - (element.clientHeight || 0) - 1)
        : (element.scrollTop || 0) > 0);
    var canX = Math.abs(deltaX) > 0 &&
      (element.scrollWidth || 0) > ((element.clientWidth || 0) + 1) &&
      (deltaX > 0
        ? (element.scrollLeft || 0) < ((element.scrollWidth || 0) - (element.clientWidth || 0) - 1)
        : (element.scrollLeft || 0) > 0);
    return canX || canY;
  }
  function findScrollElement(start, deltaX, deltaY) {
    var element = start && start.nodeType === 1 ? start : null;
    while (element) {
      if (canScrollElement(element, deltaX, deltaY)) return element;
      element = element.parentElement;
    }
    var scrolling = document.scrollingElement || document.documentElement || document.body;
    return scrolling || null;
  }
  function scrollFrameByWheel(data) {
    var deltaX = finiteNumber(data.deltaX, 0);
    var deltaY = finiteNumber(data.deltaY, 0);
    var clientX = finiteNumber(data.clientX, (window.innerWidth || 0) / 2);
    var clientY = finiteNumber(data.clientY, (window.innerHeight || 0) / 2);
    var target = document.elementFromPoint ? document.elementFromPoint(clientX, clientY) : null;
    var element = findScrollElement(target, deltaX, deltaY);
    var beforeLeft = element ? (element.scrollLeft || 0) : 0;
    var beforeTop = element ? (element.scrollTop || 0) : 0;
    if (element) {
      element.scrollLeft = beforeLeft + deltaX;
      element.scrollTop = beforeTop + deltaY;
    }
    var scrolling = document.scrollingElement || document.documentElement || document.body;
    var handled = Boolean(element && ((element.scrollLeft || 0) !== beforeLeft || (element.scrollTop || 0) !== beforeTop));
    post({
      type: '`,"suppressAutomationDuringStartup","empty","--kimi-font-sans","Expected i18n version 1.","payload","sys","rgba(255,255,255,0.56)","1MseAWj","annotation_","bySourceKind","port2","Widget files ","assign","sort","missing_english","url","petMessage","encoding","12px","Canvas widget link must be an external http(s), mailto, or tel URL.","pick"];return e0=function(){return e},e0()}function A0(e){const x=t;if(G2(e[x(439)]))return e.file;throw new Error(x(479))}function R7(e){let x=null;try{x=new URL(e).protocol}catch{x=null}return x!==t0+":"&&y("Widget files readBytes resolved a non-widget resource URL.","validation_failed"),e}async function W7(e,x){const n=t;Object.hasOwn(e,n(438))&&!(typeof e[n(438)]===n(690)||Array[n(883)](e[n(438)])&&e[n(438)][n(820)](C=>typeof C===n(690)))&&y(n(836)),Object.hasOwn(e,"multiple")&&typeof e[n(536)]!="boolean"&&y(n(486));const a=await P1({...e[n(438)]===void 0?{}:{accept:e.accept},...e[n(536)]===void 0?{}:{multiple:e.multiple}});if(a[n(1051)])return[];const l=e[n(536)]===!1?a.files[n(912)](0,1):a.files,r=R2(x),d=[];for(const C of l){const f=J(await z[n(771)]({path:C[n(1047)],owner:r,scope:r}));d[n(716)](A0(f))}return d}async function T7(e,x,n){const a=t,l=l0(e,a(813));Object.hasOwn(e,a(631))&&e[a(631)]!==a(1048)&&y(a(736));const r=B0(e[a(723)],a(764)),d=l[a(1047)];if(d){const f=await gx(()=>X[a(346)](x,d,n));return!f&&y(a(363)),_2(f).file[a(400)]}const C=l.fileRef;return!C&&y(a(871)),D7(J(await z[a(813)]({action:a(813),fileRef:C,...e[a(631)]===void 0?{}:{encoding:a(1048)},...r===void 0?{}:{maxBytes:r},access:W2(x)})))}async function q7(e,x,n){const a=t,l=l0(e,"readBytes"),r=B0(e[a(723)],a(961)),d=l.path;if(d){const p=R7(_2(await X.filesUrl(x,d,n))[a(439)][a(629)]);typeof fetch!="function"&&y(a(700),a(665));const m=await fetch(p);!m.ok&&y(a(877)+String(m.status)+".",a(563));const v=await m[a(610)]();r!==void 0&&v[a(926)]>r&&y("Widget file exceeds the requested readBytes limit.",a(325));const g=m[a(823)][a(903)](a(1046))??void 0;return{encoding:a(1034),data:_x(new Uint8Array(v)),sizeBytes:v[a(926)],...g===void 0?{}:{mimeType:g}}}const C=l[a(456)];!C&&y("Widget files readBytes requires path or fileRef.");const f=J(await z.readBytes({action:a(882),fileRef:C,...r===void 0?{}:{maxBytes:r},access:W2(x)}));return(f[a(631)]!==a(1034)||typeof f[a(415)]!="string"||typeof f.sizeBytes!==a(788))&&y(a(779),"validation_failed"),{encoding:a(1034),data:f[a(415)],sizeBytes:f[a(682)],...w(f.file)&&typeof f[a(439)][a(1017)]===a(690)?{mimeType:f.file[a(1017)]}:{}}}async function N7(e,x){const n=t;(typeof e[n(862)]!==n(690)||e[n(862)][n(735)]===0)&&y(n(555)),Object[n(906)](e,"mimeType")&&(typeof e.mimeType!="string"||e[n(1017)][n(735)]===0)&&y(n(524)),!w(e.data)&&y(n(328),n(566));let a,l;return e[n(415)][n(631)]===n(1048)?(typeof e[n(415)].text!="string"&&y(n(853),n(566)),a=e[n(415)][n(336)],l="utf8"):e[n(415)][n(631)]===n(1034)?(typeof e[n(415)].data!==n(690)&&y(n(661),"invalid_files_contents"),B0(e[n(415)][n(682)],n(711),!0),a=e[n(415)][n(415)],l="base64"):y(n(995),n(566)),A0(J(await z[n(1042)]({action:"writeFile",name:e[n(862)],source:n(425),...typeof e[n(1017)]=="string"?{mimeType:e[n(1017)]}:{},data:a,encoding:l,owner:R2(x),scope:R2(x)})))}async function P7(e,x,n){const a=t,l=Gx(e,!0);return!l&&y(a(606),a(379)),typeof e.contents!="string"&&y(a(868),"invalid_files_contents"),_2(await X.filesWriteText(x,l,e[a(400)],n))}async function j7(e,x,n,a){const l=t,r=l0(e,l(629)),d=r[l(1047)];if(d){const f=_2(await X.filesUrl(x,d,a))[l(439)][l(629)];return ax(f,x,n)}const C=r[l(456)];return!C&&y(l(1018)),ax(S0(J(await z.url({action:l(629),fileRef:C,access:W2(x)}))),x,n)}async function $x(e,x){const n=t,a=l0(e,n(602)),l=a[n(456)];!l&&y(n(640),"invalid_file_ref"),Object[n(906)](e,n(475))&&(typeof e[n(475)]!==n(690)||e[n(475)][n(735)]===0)&&y(n(352));const r=J(await z[n(815)]({fileRef:l,...typeof e[n(475)]===n(690)?{suggestedFilename:e[n(475)]}:{},scope:R2(x)}));return r[n(901)]?{cancelled:!0,reasonCode:r[n(696)]}:{cancelled:!1,fileRef:A0(r)}}function z7(e){function x(l,r,d,C){const f=_;e[f(960)](r?{type:x0,widgetId:e[f(473)](),requestId:l,ok:!0,value:d[f(330)]}:{type:x0,widgetId:e[f(473)](),requestId:l,ok:!1,error:d[f(1052)]??{message:f(1004)}},C)}function n(l,r,d){const C=_;return e[C(559)].runFrameRequest(l,r,d,(f,p,m,v)=>{const g=C;x(f,p,{value:m[g(415)],...m[g(1052)]?{error:{...m.error[g(858)]?{code:m[g(1052)][g(858)]}:{},message:m.error[g(527)]}}:{}},v)})}function a(l,r,d,C,f){const p=_;if(e.isReadOnly()){e[p(559)][p(575)](l,()=>{const v=p;throw Object.assign(new Error(v(597)),{code:v(361)})},C);return}const m=e.currentCapabilities();if(!m[p(576)].daimonWidget[p(497)]&&!m.hostApi.daimonCanvas[p(497)]){x(l,!1,{error:{code:p(361),message:"Widget files capability is disabled."}},C);return}n(l,async()=>{const v=p,g=A7(d),k=e[v(473)]();switch(r){case v(634):return W7(g,k);case v(813):return T7(g,k,e[v(947)]?.());case v(882):return q7(g,k,e[v(947)]?.());case"write":return N7(g,k);case v(833):return P7(g,k,e[v(947)]?.());case v(629):return j7(g,k,f,e[v(947)]?.());case v(602):return $x(g,k);default:throw Object[v(626)](new Error(v(863)+r+v(773)),{code:v(737)})}},C)[p(427)](()=>{})}return{handleFilesRequest:a}}function Qx(e){const x=t;try{const n=new URL(e);return n[x(450)]===x(469)||n.protocol===x(680)||n[x(450)]===x(374)||n.protocol===x(537)?n[x(865)]():null}catch{return null}}const U7=new Set([".csv",t(963),t(798),".txt"]),F7=new Set([t(505),t(469),t(680)]);function K7(e){const x=t,n=typeof e[x(1017)]===x(690)?e[x(1017)][x(726)]().trim():"";return n[x(812)](x(829))||n[x(812)]("text/")||n==="application/pdf"||n==="application/json"?!0:U7[x(433)](A1(e[x(862)]))}function Y7(e){const x=t;try{const n=new URL(e);return F7.has(n[x(450)])?n[x(865)]():null}catch{return null}}const X7=new Set([t(1047),t(936),t(318),t(793)]);function J7(e){try{return decodeURIComponent(e)}catch{return e}}function Y(e){return e[t(966)]().replace(/\\/gu,"/").replace(/\/+/gu,"/")}function vx(e,x,n){const a=t,l=e[a(907)](x);if(l)return l;const r=e[a(907)](n);if(!r)return;const d=Y(r[a(318)]),C=g2(d);return e[a(852)](p=>{const m=Y(p.localPath);return m!==d&&g2(m)===C})?void 0:r}function G7(e){if(/^file:/iu[t(466)](e))try{return xx(new URL(e).href)}catch{return null}return xx(e)}function $7(e){const x=t,n=e[x(966)]();if(!n||n[x(812)]("/")||n.startsWith("#"))return"";try{if(new URL(n)[x(450)])return""}catch{}const a=J7(n);return a.startsWith("/")||a.startsWith("\\")||J2(a)||a.includes("\0")?"":Y(a)}function Q7(e){const x=t;for(const n of X7){const a=e[n];if(typeof a===x(690)&&a[x(966)]())return a[x(966)]()}return""}function x5(e){const x=t;if(G2(e))return e;for(const n of Object[x(707)](e))if(G2(n))return n}function e5(e){const x=[],n=a=>{const l=_;if(Array[l(883)](a)){a[l(377)](n);return}if(!w(a))return;const r=Q7(a);if(r){const d=x5(a);x[l(716)]({localPath:r,url:typeof a[l(629)]===l(690)?a[l(629)].trim():"",...d===void 0?{}:{fileRef:d}})}Object.values(a)[l(377)](n)};return n(e),x}function t5(e){const x=t,n=e5(e[x(551)]),a=[e[x(629)],e[x(946)]??""][x(558)](l=>l[x(966)]())[x(948)](Boolean);for(const l of a){const r=n[x(907)](f=>f.url[x(735)]>0&&f[x(629)]===l);if(r)return r;const d=G7(l);if(d){const f=Y(d),p=vx(n,m=>Y(m.localPath)===f,m=>{const v=x,g=Y(m[v(318)]);return J2(g)&&J2(f)&&g2(g)===g2(f)});if(p)return p}const C=$7(l);if(C){const f="/"+C,p=vx(n,m=>Y(m.localPath)[x(941)](f),m=>{const v=x,g=Y(m[v(318)]);return J2(g)&&g2(g)[v(941)](g2(f))});if(p)return p}}}async function a5(e,x,n,a){const l=t;if(x===i2&&e[l(456)])return $x({fileRef:e[l(456)],suggestedFilename:n||e[l(456)][l(862)]},a);if(e[l(456)]&&K7(e.fileRef)){const r=S0(J(await z[l(629)]({action:"url",fileRef:e[l(456)],access:W2(a)}))),d=Y7(r);if(d)return window[l(589)](d,l(1031),l(366)),{ok:!0,url:d}}if(e[l(318)])return T1(e[l(318)]);if(e[l(456)]){const r=S0(J(await z[l(629)]({action:l(629),fileRef:e.fileRef,access:W2(a)}))),d=Qx(r);if(d)return await yx(d),{ok:!0}}throw Object[l(626)](new Error(l(418)),{code:l(331)})}function x1(e){const x=t;return e===x(692)||e===x(681)||e==="cancelled"||e===x(933)}function n5(e){function x(a){const l=_;return{ok:!1,canvasId:e[l(927)](),mountId:e[l(601)](),widgetId:e.getWidgetId(),...a[l(715)]!==void 0&&w(a[l(715)])?a[l(715)]:{},...a[l(365)]===void 0?{}:{run:a.run},...a.code===void 0?{}:{code:a[l(858)]},error:a.message,message:a[l(527)]}}async function n(a){const l=_;if(e.isReadOnly())throw Object[l(626)](new Error("Widget runtime is disabled in Case replay."),{code:l(361)});if(!e.getCanvasId()||!e[l(601)]())throw Object[l(626)](new Error(l(762)),{code:l(677)});const r=a.payload===void 0?{}:e.cloneJsonCompatible(a[l(618)],l(618));if(!w(r))throw Object.assign(new Error(l(609)),{code:l(443)});const d=await X[l(546)](e.getWidgetId(),l(1015),r,e[l(947)]()),C=a[l(925)]===n2?l(879):l(416);if(!d.ok){const v=d[l(1052)][l(715)],g=k0(v);return e[l(897)]({...x({code:d[l(1052)][l(858)],message:d.error[l(527)],details:v,run:g}),__canvasRequestSource:C,...a.intentName===void 0?{}:{__canvasIntentName:a[l(321)]}})}const f=d.data,p=k0(f),m={...w(f)?f:{value:f},__canvasRequestSource:C,...a.intentName===void 0?{}:{__canvasIntentName:a[l(321)]}};if(e[l(897)](m),p&&x1(p[l(875)])){const v=wx(p)??l(653)+p[l(875)]+".";return x({code:p[l(875)],message:v,details:f,run:p})}return{ok:!0,canvasId:e[l(927)](),mountId:e[l(601)](),widgetId:e[l(473)](),...m}}return{submitCanvasRuntimeEvent:n}}const i5=new Set([t(923),"image-load","image-error","snapshot"]),e1=new Set([t(615),t(415),t(442),t(648),t(1014),t(695),t(468)]);function S(e){return typeof e===t(788)&&Number.isFinite(e)&&e>=0?e:void 0}function _0(e){const x=t;return w(e)?{sourceKind:typeof e[x(337)]===x(690)&&e1[x(433)](e[x(337)])?e[x(337)]:x(909),sourceLength:S(e.sourceLength)??0,complete:e[x(370)]===!0,naturalWidth:S(e[x(592)])??0,naturalHeight:S(e[x(316)])??0}:void 0}function r5(e){const x=t;return typeof e===x(690)&&i5[x(433)](e)?e:x(909)}function o5(e){const x=t;return e==="navigate"||e===x(407)?e:x(727)}function l5(e){if(!w(e))return{};const x={};for(const n of e1){const a=S(e[n]);a!==void 0&&(x[n]=a)}return x}function c5(e){function x(n){const a=_;if(!e.enabled||!w(n)||n[a(826)]!==Tx)return!1;if(n.widgetId!==e.getWidgetId()||n.viewId!==e.getViewId()||!w(n.payload))return!0;const l=n.payload,r=r5(l[a(647)]),d=o5(l[a(704)]),C=Array[a(883)](l[a(952)])?l[a(952)][a(912)](0,100)[a(884)](m=>{const v=a;if(!w(m))return[];const g=_0(m[v(982)]);return g?[{imageIndex:S(m[v(965)])??-1,image:g}]:[]}):[],f=S(l[a(692)]),p=r===a(950)||(f??0)>0||C[a(735)]>0?a(440):a(437);return e[a(355)](a(532)+r,{frameRevision:S(l[a(493)])??0,generation:S(l[a(669)])??0,loadKind:d,...typeof l[a(843)]===a(690)?{documentReadyState:l[a(843)][a(912)](0,32)}:{},...typeof l[a(390)]===a(690)?{phase:l[a(390)][a(912)](0,32)}:{},...S(l.imageIndex)===void 0?{}:{imageIndex:l[a(965)]},..._0(l[a(982)])===void 0?{}:{image:_0(l.image)},...S(l[a(910)])===void 0?{}:{total:l.total},...S(l[a(872)])===void 0?{}:{loaded:l[a(872)]},...f===void 0?{}:{failed:f},...S(l.pending)===void 0?{}:{pending:l[a(753)]},...S(l[a(835)])===void 0?{}:{idle:l.idle},bySourceKind:l5(l[a(623)]),failures:C},p),!0}return{handleImageDiagnosticMessage:x}}const O0=Symbol(t(824));function d5(){const e=new Map;return{remember(x,n,a){e.set(x,{token:n,i18n:a})},resolve(x){const n=_;return e.get(x)?.[n(956)]},translation(x){return e[_(903)](x)?.i18n}}}function O5(){const e=d5();return Y1(O0,e),e}function s5(){const e=t,x=Lx(O0,void 0);return x?x[e(1019)][e(738)](x):void 0}function u5(){const e=t,x=Lx(O0,void 0);return x?x[e(435)][e(738)](x):void 0}async function f5(e,x,n){const a=t,l=await gx(()=>X.filesReadText(e,Y2,n),x);if(!l||!x())return;if(!l.ok){if(l[a(1052)][a(858)]===a(969))return;throw new Error(Y2+": "+l[a(1052)][a(527)])}let r;try{r=JSON[a(953)](l.data.file[a(400)])}catch(C){throw new Error(Y2+": "+(C instanceof Error?C[a(527)]:a(668)))}const d=He(r);if(!d.ok){const C=d[a(701)].map(f=>f[a(569)]+": "+f[a(527)])[a(562)]("; ");throw new Error(Y2+": "+C)}return d.value}const L0=new Map;function C5(e){const x=t,n=L0[x(903)](e);if(n)return n;const a=p5(e).catch(l=>{throw L0[x(671)](e),l});return L0[x(436)](e,a),a}async function p5(e){const x=t,n=await fetch(e,{credentials:x(1010),signal:AbortSignal[x(681)](15e3)});if(!n.ok)throw new Error(x(705)+n[x(875)]+").");const a=new Uint8Array(await n[x(610)]());if(a[0]!==0||a[1]!==97||a[2]!==115||a[3]!==109)throw new Error(x(482));return"data:application/wasm;base64,"+_x(a)}const m5={key:0,class:t(474),role:t(875)},v5=[t(655),t(645),t(430),t(498),t(594),t(725)],h5=[t(655),"sandbox","allow","title","aria-hidden",t(725)],hx=8e3,bx=2,b5=X1({__name:t(892),props:{taskCenterMode:{},widget:{},viewId:{},viewData:{},widgetId:{},face:{},html:{},revision:{},suppressAutomationStartupRevision:{},fixedHeight:{},petFileDrop:{type:Boolean},fill:{type:Boolean},initialHeight:{},canvasId:{},mountId:{},viewState:{},inspectMode:{type:Boolean},inspectSelected:{type:Boolean},preview:{type:Boolean},inspectAnnotatedSelectors:{},conversationStatus:{},readOnly:{type:Boolean},conversationAction:{type:Function},openCanvas:{type:Function},createCanvasWithPrompt:{type:Function},expand:{type:Function}},emits:[t(630),t(585),t(874),t(697),"runtimeError",t(693),t(364),t(517),t(446),t(424),t(324)],setup(e,{expose:x,emit:n}){const a=t,l={scriptUrl:new URL(ae,window[a(656)][a(946)]).href,wasmUrl:new URL(O1,window.location.href).href},r=e,d=n,{t:C,locale:f}=R1(),{currentTheme:p}=U1(),m=q1(),v=s5(),g=u5(),k=()=>p[a(330)]==="dark"?a(1008):a(356),r2=h2(),o2=h2(),T2=h2(""),q2=h2(""),I=h2("a"),l2={a:"",b:""};let L=null;function c0(){const i=a;return r[i(580)]??V0(r[i(691)]??y7)}const q=h2(c0()),t1=J1(()=>r[a(787)]?a(841):q[a(330)]+"px");let Z="",V=0,O=0,N=0,U=-1,L2=!1,k2=null,c2=0,D=!1;const H={widget:0,conversationStatus:0,theme:0,locale:0};let E=null,N2=null,d0=0;const s0=(()=>{try{return D1()}catch{return!1}})(),I2=B7({sendFrameMessage:C2}),{respond:u0,handleFrameRequest:P}=I2,a1=z7({getViewId:()=>r.taskCenterMode?r[a(490)]:void 0,pipeline:I2,sendFrameMessage:C2,getWidgetId:()=>r[a(535)],isReadOnly:()=>r.readOnly===!0,currentCapabilities:m0}),n1=n5({isReadOnly:()=>r[a(513)]===!0,getCanvasId:()=>r[a(1050)],getMountId:()=>r[a(1022)],getWidgetId:()=>r[a(535)],getViewId:()=>r.viewId,cloneJsonCompatible:U2,emitRuntimeWidgetUpdate:F2}),i1=c5({enabled:s0,log:p2,getWidgetId:()=>r[a(535)],getViewId:()=>r[a(490)]});let d2=async i=>{},D0=0;const s2=new Set,f0=W1();function j(){k2!==null&&(window[a(744)](k2),k2=null)}function G(i,o){const c=a;for(const s of s2)(o?s[c(493)]<=i:s[c(493)]===i)&&(window[c(744)](s[c(859)]),s2.delete(s),s[c(1019)](o))}function r1(i){const o=a;return U>=i&&O===N?Promise[o(1019)](!0):new Promise(c=>{const s=o,h={revision:i,resolve:c,timer:window[s(818)](()=>{const b=s;s2[b(671)](h),L?.[b(493)]===i?(j(),H2()):U===i&&O!==N&&M2(),d(b(412),b(741)),c(!1)},hx)};s2[s(1005)](h)})}function o1(){return{...H}}function l1(i){const o=a;return i==="a"?r2[o(330)]:o2[o(330)]}function $(){return l1(I[a(330)])}function u2(i,o){l2[i]=o,i==="a"?T2.value=o:q2.value=o}function R0(i){const o=a;return i===null?null:i===r2.value?.contentWindow?"a":i===o2[o(330)]?.[o(347)]?"b":null}function C0(i){const o=l2[i];u2(i,""),P2(o)}function H2(){const i=a,o=L;L=null,o&&C0(o[i(451)])}function M2(){const i=a;L=null,Z="",O=0,N=0,U=-1,L2=!1,E=null;const o=new Set([l2.a,l2.b][i(948)](Boolean));u2("a",""),u2("b","");for(const c of o)P2(c)}function V2(i){const o=a;d(o(412),i),!(c2>=bx)&&(c2+=1,M2(),I2.resetPending(),D=!1,f2(),d2()[o(427)](()=>{}))}function W0(i,o){const c=a;j(),typeof window!==c(554)&&(k2=window[c(818)](()=>{const s=c;if(k2=null,!(i!==V||c2>=bx)){if(L?.seq===i&&Z){d("runtimeError",s(561)),G(o,!1),H2();return}V2(s(561))}},hx))}function T0(){const i=a;return typeof window>"u"?{}:E7(window[i(851)](document[i(1044)]),k())}function p0(i){const o=a,c=N0(),s=!r[o(513)]&&v2(c,"conversations.status"),h=!r[o(513)]&&v2(c,"conversations.open"),b=u=>!r[o(513)]&&!!r[o(1050)]&&!!r[o(1022)]&&!!u;return{widgetId:c[o(535)],viewId:r[o(490)],face:r[o(999)],title:c[o(498)],...c[o(945)]?{description:c[o(945)]}:{},data:Qe(r[o(394)],c.latestData),status:c[o(875)],...c.error?{error:c[o(1052)]}:{},...c[o(1033)]?{lastRun:c.lastRun}:{},updatedAt:c[o(924)],...c[o(905)]?{inputState:c[o(905)]}:{},...s?{conversationStatus:r.conversationStatus??{conversations:[]}}:{},theme:k(),...c.kind===o(453)?{colorScheme:_7(k(),c[o(488)])}:{},locale:f[o(330)],...i?{i18n:i}:{},tokens:T0(),canSaveInput:!r.readOnly,petFileDrop:!r[o(513)]&&c[o(488)]===o(453)&&r[o(1035)]===!0,apiCapabilities:{saveInput:!r[o(513)],submitInput:!r[o(513)],intent:!r[o(513)],emit:!r[o(513)],openConversation:h,openCanvas:b(r[o(499)]),createCanvasWithPrompt:b(r[o(1039)]),expand:b(r[o(745)]),sendConversation:!r[o(513)]&&!!r[o(582)]&&v2(c,o(887)),cancelConversation:!r[o(513)]&&!!r.conversationAction&&v2(c,"conversations.cancel")},capabilities:{...M0,hostApi:{daimonWidget:{emit:!r[o(513)],saveInput:!r.readOnly,files:!r[o(513)]},daimonCanvas:{...M0[o(576)][o(340)],files:!r[o(513)]}}},...r.canvasId&&r[o(1022)]?{canvas:{canvasId:r[o(1050)],mountId:r[o(1022)],viewState:r[o(697)]??{}}}:{}}}function m0(){return We(p0())}function P2(i){const o=a;i&&j1(i)[o(427)](()=>{})}function f2(){const i=a;if(d0+=1,N2)try{N2[i(557)].close()}catch{}N2=null}function C2(i,o){const c=a;try{ix(i),(o??$()?.[c(347)])?.[c(368)](i,"*")}catch(s){m.error(c(619),c(333),{widgetId:r[c(535)],viewId:r[c(490)],messageType:String(i[c(826)]),reason:E2(s)})}}function p2(i,o={},c=a(437)){const s=a;if(!s0)return;const h=s(968)+JSON.stringify({event:i,widgetId:r[s(535)],viewId:r[s(490)],revision:r[s(493)],...o});c===s(440)?console[s(440)](h):console[s(437)](h)}async function c1(i,o,c){const s=a;try{const h=(await z1(i,{widgetId:r[s(535)],revision:c,resourceRootToken:v?.(r[s(535)])}))[s(629)];return h||(Z?(d(s(412),s(757)),G(c,!1)):V2(s(757)),null)}catch(h){if(o===V){const b=s(445)+E2(h);Z?(d("runtimeError",b),G(c,!1)):V2(b)}return null}}function d1(i=!1){const o=a;return i?o(407):Z&&$()?.[o(347)]?o(1016):o(727)}async function s1(i,o,c){const s=a,h={fill:r[s(787)]===!0,hideScrollbars:r[s(886)]===s(842),...r[s(730)].kind==="pet"?{riveRuntime:{...l,wasmUrl:await C5(l[s(605)])}}:{},...c?{suppressAutomationDuringStartup:!0}:{}};return s0&&(h.imageDiagnostics={revision:r.revision,generation:i,loadKind:o}),h}async function u1(i,o){const c=a;if(g||r[c(513)])return{i18n:g?.(r[c(535)])};try{return{i18n:await f5(r[c(730)][c(535)],()=>i===V,r[c(886)]?r[c(490)]:void 0)}}catch(s){return i===V&&(d(c(412),E2(s)),G(o,!1)),void 0}}function f1(i,o){d(a(412),E2(i)),G(o,!1),!Z&&M2()}d2=async(i={})=>{const o=a;V+=1;const c=V,s=r[o(493)],h=r[o(660)]===s;H2(),!Z&&(D=!1);let b="";const u=d1(i.forceRemount),M=await u1(c,s);if(!M)return;const B=o1();try{const F=await s1(c,u,h);if(c!==V)return;b=S7(r[o(890)],p0(M[o(867)]),F)}catch(F){if(c!==V||(f1(F,s),Ce(F)))return;throw F}p2(o(1027),{generation:c,loadKind:u,sourceHtmlLength:r[o(890)][o(735)],frameHtmlLength:b[o(735)]});const m2=await c1(b,c,s);if(!m2)return;if(c!==V){P2(m2);return}if(!Z){const F=I[o(330)];C0(F),Z=m2,O=c,U=s,L2=h,E=B,u2(F,m2),f2(),W0(c,s);return}const v0=I[o(330)]==="a"?"b":"a";C0(v0),L={slot:v0,url:m2,seq:c,revision:s,suppressAutomationDuringStartup:h,stateVersions:B},u2(v0,m2),p2(o(1013),{generation:c}),W0(c,s)};function q0(){const i=a;f2();const o=$();if(!o?.[i(347)]||typeof MessageChannel===i(554)||typeof MessagePort===i(554)||!(i(902)in MessagePort[i(349)]))return;const c=new MessageChannel,s=d0;c[i(557)][i(462)]("close",()=>{s===d0&&V2("Widget frame closed unexpectedly.")}),c.port1.start();try{o.contentWindow.postMessage({type:Wx,widgetId:r.widgetId},"*",[c[i(624)]]),N2=c}catch{f2()}}d2().catch(()=>{}),A(()=>r[a(890)],()=>{const i=a;d2()[i(427)](()=>{})}),A(()=>[r[a(535)],r[a(490)]],()=>{const i=a;M2(),D=!1,I2[i(794)](),f2(),d2()[i(427)](()=>{})}),A(()=>r.revision,()=>{const i=a;r.preview&&r[i(580)]===void 0?q[i(330)]=Math[i(712)](q[i(330)],c0()):q[i(330)]=c0(),d2({forceRemount:!0}).catch(()=>{})}),A(()=>r[a(580)],i=>{const o=a;i!==void 0&&(q[o(330)]=i)});function W(i){C2(i)}let j2;function N0(){const i=a;return j2?.[i(535)]===r[i(535)]&&j2.viewId===r[i(490)]?{...r[i(730)],inputState:j2[i(905)]}:r[i(730)]}function z2(){const i=a;D&&(W(x9(N0(),r[i(490)],{immutableViewData:r[i(394)]})),E&&(E[i(730)]=H[i(730)]))}function P0(){const i=a;D&&(v2(r[i(730)],i(514))&&W(e9(r[i(967)]??{conversations:[]},r[i(535)],r[i(490)])),E&&(E[i(967)]=H[i(967)]))}function j0(){const i=a;D&&(W(t9(r.widgetId,r[i(490)],k(),T0())),E&&(E[i(1030)]=H[i(1030)]))}function z0(){const i=a;D&&(W(a9(r[i(535)],r[i(490)],f[i(330)])),E&&(E[i(387)]=H[i(387)]))}function U0(){const i=a,o=E;if(!D||!o)return;const c=o.widget!==H[i(730)],s=o.conversationStatus!==H[i(967)],h=o[i(1030)]!==H[i(1030)],b=o[i(387)]!==H[i(387)];c&&z2(),(c||s)&&P0(),(c||h)&&j0(),b&&z0()}function F0(){if(D){U0();return}D=!0,U0()}function C1(i){const o=a;return!$()?.[o(347)]||!r[o(1050)]||!r.mountId?!1:(W({type:zx,widgetId:r[o(535)],viewId:r[o(490)],canvasId:r[o(1050)],mountId:r[o(1022)],deltaX:i[o(698)],deltaY:i[o(406)],clientX:i.clientX,clientY:i[o(1007)]}),!0)}function K0(i,o=1e3){const c=a;if(!$()?.[c(347)])return Promise[c(1019)](null);D0+=1;const h=c(622)+Date[c(962)]()[c(865)](36)+"_"+D0[c(865)](36),b=f0[c(552)](h,{timeoutMs:o,timeoutError:()=>new Error("Widget annotation request timed out.")});return W({...i,widgetId:r[c(535)],viewId:r.viewId,requestId:h}),b}function p1(i){return K0({type:Ex,x:i.x,y:i.y})}function m1(i){return K0({type:Nx,selector:i})}function v1(){requestAnimationFrame(()=>{const i=_;W(rx(r[i(535)],r[i(490)]))})}x({activeFrameWindow:()=>$()?.[a(347)]??null,postToActiveFrame:(i,o)=>{o&&R0(o)===null||C2(i,o)},postCanvasWheel:C1,annotationHitTest:p1,annotationLocate:m1,clearInspectSelection:v1,waitForDocumentActivation:r1}),A(()=>r[a(730)],()=>{const i=a;H[i(730)]+=1,z2()}),A(()=>r.viewData,()=>{const i=a;H[i(730)]+=1,z2()}),A(()=>r[a(967)],()=>{const i=a;H[i(967)]+=1,P0()},{deep:!0}),A(p,()=>{const i=a;H[i(1030)]+=1,j0()}),A(f,()=>{const i=a;H[i(387)]+=1,z0()});function Y0(){const i=a;W(ye(r[i(535)],r.viewId,r[i(565)]===!0))}A(()=>r[a(565)],()=>{Y0()}),A(()=>r[a(612)],(i,o)=>{o&&!i&&requestAnimationFrame(()=>{const c=_;W(rx(r.widgetId,r[c(490)]))})});function X0(){const i=a;W(we(r[i(535)],r.viewId,r[i(918)]??[]))}A(()=>r[a(918)],X0);function U2(i,o="payload"){const c=a;if(i!==void 0)try{return JSON.parse(JSON[c(802)](i))}catch{const s=new Error("Widget "+o+c(795));throw s[c(858)]=c(420),s}}function F2(i){const o=a;return d(o(364),i),w(i)&&N1(i.widget)&&d(o(693),i[o(730)]),i}function h1(i){const o=a;if(i[o(826)]!==qx&&i[o(826)]!==Px)return!1;if(typeof i[o(785)]!==o(690))return!0;const c=f0.get(i[o(785)]);return c&&c[o(1019)](i.ok===!0&&w(i[o(814)])?i[o(814)]:null),!0}function b1(i){const o=a;if(r[o(580)]!==void 0)return q.value;const c=i[o(775)]===!0,s=c&&i.contentHeight!==void 0&&i[o(528)]>0?i[o(528)]:i[o(460)];return Z7({measuredHeight:s,currentHeight:q[o(330)],allowShrink:c&&!r[o(842)]})}function g1(i,o){const c=a;r[c(787)]||d(c(517),{height:o??i[c(460)],...i.width===void 0?{}:{width:i.width},...i.contentHeight===void 0?{}:{contentHeight:i[c(528)]},...i[c(775)]===void 0?{}:{visibleContent:i.visibleContent}})}function J0(i){const o=a;r.fixedHeight===void 0&&(q[o(330)]=b1(i)),g1(i,r[o(580)]===void 0?q[o(330)]:void 0)}function y1(i){L?.slot===i&&j()}function w1(i){const o=a;return i[o(826)]===t2||i[o(826)]===w2||i[o(826)]===a2||i[o(826)]===n2}function _1(i){const o=a;return L?.[o(451)]===i?L[o(614)]:i===I[o(330)]&&O!==N&&L2}function L1(i,o,c){const s=a;return!w1(i)||!_1(o)||!(s(785)in i)?!1:(u0(i.requestId,!1,{error:{code:s(686),message:s(1002)}},c),!0)}function k1(i,o){const c=a;if(o===I.value)return!1;switch(i[c(826)]){case B2:return j(),L?.[c(451)]===o&&(G(L[c(493)],!1),d(c(412),i[c(527)]||c(796)),H2()),!0;case e2:return L?.[c(451)]===o&&(L[c(958)]={height:i[c(460)],...i[c(342)]===void 0?{}:{width:i[c(342)]},...i[c(528)]===void 0?{}:{contentHeight:i[c(528)]},...i[c(775)]===void 0?{}:{visibleContent:i[c(775)]}}),!0;case x2:return y1(o),!0;case D2:case A2:case O2:return!0;default:return!1}}async function I1(i){const o=a;if(!m0()[o(576)][o(708)][o(801)])throw Object[o(626)](new Error(o(891)),{code:o(361)});const c=U2(i,o(511));if(v){const u={...r[o(730)][o(905)],draftInput:c,currentInput:c,updatedAt:new Date().toISOString()};return delete u[o(403)],F2({widget:{...r[o(730)],inputState:u},inputState:u})}const s=r[o(535)],h=r[o(490)],b=_2(await X[o(801)](s,c,h));if(b.viewId!==void 0){if(b[o(490)]!==h)throw new Error("Widget input response belongs to a different view.");return r[o(535)]===s&&r[o(490)]===h&&(j2={widgetId:s,viewId:h,inputState:b.inputState},H[o(730)]+=1,z2()),b}return F2(b)}function H1(i,o,c){const s=a;return i[s(826)]!==t2||o?!1:(u0(i[s(785)],!1,{error:{code:s(572),message:"Conversation actions require an active Widget document."}},c),!0)}function M1(i,o,c){const s=a,h=Me(i);if(h){try{ix(h),d(s(630),{message:h,source:o,active:c})}catch{}return!0}return!1}function V1(i){const o=a,c=R0(i[o(925)]);if(!c)return null;const s=i.source,h=c===I[o(330)],b=l2[c];return{sourceSlot:c,sourceWindow:s,sourceIsActive:h,sourceDocumentUrl:b}}function S1(i,o){return o&&w(i)&&h1(i)}function Z1(i){const o=a;return i!==null&&i[o(490)]===r[o(490)]&&i.widgetId===r[o(535)]}function E1(i,o){const c=a;if(r.taskCenterMode===c(842)){const s=[x2,e2,B2][c(954)](i[c(826)]),h=i.type===y2&&["readText",c(882),"url"][c(954)](i[c(1045)]);if(!s&&!h){const b={code:"permission_denied",message:c(689)};return i[c(826)]===y2?C2({type:x0,widgetId:r[c(535)],requestId:i.requestId,ok:!1,error:b},o):c(785)in i&&u0(i.requestId,!1,{error:b},o),!0}}return!1}function G0(i){const o=a;if(!Te(i.origin))return;const c=V1(i);if(!c)return;const{sourceSlot:s,sourceWindow:h,sourceIsActive:b}=c;if(M1(i[o(415)],h,b)||i1.handleImageDiagnosticMessage(i[o(415)])||S1(i[o(415)],b))return;const u=Ge(i[o(415)]);Z1(u)&&(H1(u,b,h)||E1(u,h)||L1(u,s,h)||k1(u,s)||u.type===x2&&L||B1(u,c))}function B1(i,o){const c=a,{sourceWindow:s,sourceDocumentUrl:h,sourceIsActive:b}=o;switch(i[c(826)]){case i0:P(i[c(785)],async()=>{const u=c;if(!b||O!==N)throw Object[u(626)](new Error(u(360)),{code:u(572)});if(r[u(513)]||!r[u(1050)]||!r.mountId||!r[u(499)])throw Object[u(626)](new Error("Canvas navigation is unavailable on this surface."),{code:"capability_disabled"});return r[u(499)](i[u(515)])},s);break;case r0:P(i[c(785)],async()=>{const u=c;if(!b||O!==N)throw Object.assign(new Error(u(426)),{code:"inactive_document"});if(r[u(513)]||!r[u(1050)]||!r[u(1022)]||!r[u(1039)])throw Object[u(626)](new Error("Canvas creation is unavailable on this surface."),{code:u(361)});return r[u(1039)](i[u(641)],i.prompt)},s);break;case Q2:P(i[c(785)],()=>{const u=c;if(!b||O!==N)throw Object[u(626)](new Error(u(840)),{code:"inactive_document"});if(r[u(513)]||!r[u(1050)]||!r.mountId||!r[u(745)])throw Object[u(626)](new Error(u(637)),{code:u(361)});return r[u(745)](),!0},s);break;case t2:P(i[c(785)],async()=>{const u=c;if(r[u(513)]||!r.conversationAction||!v2(r[u(730)],"conversations."+i[u(549)][u(549)]))throw Object.assign(new Error(u(751)),{code:u(361)});const M=await r[u(582)](i.action);if(!M[u(586)])throw new Error(M[u(898)]||"Conversation action failed.");return M},s);break;case D2:p0().apiCapabilities?.[c(424)]&&d("openConversation",i[c(595)]);break;case B2:j(),V2(i[c(527)]||c(796));break;case e2:J0(i);break;case w2:P(i[c(785)],async()=>{const u=c;if(!m0()[u(576)].daimonWidget.emit)throw Object.assign(new Error(u(739)),{code:"capability_disabled"});if(!Object.hasOwn(r[u(730)][u(417)]??{},i.eventName))throw Object[u(626)](new Error('Widget event "'+i.eventName+u(816)),{code:u(740)});const M=F2(_2(await X[u(546)](r[u(535)],i[u(378)],U2(i.payload),r.viewId))),B=k0(M);if(B&&x1(B[u(875)]))throw Object[u(626)](new Error(wx(B)??"Automation.run finished with status "+B.status+"."),{code:B[u(875)],details:{run:B}});return M},s);break;case a2:case n2:P(i[c(785)],async()=>n1.submitCanvasRuntimeEvent(i),s);break;case a0:P(i.requestId,()=>I1(i.input),s);break;case n0:P(i[c(785)],()=>{const u=c,M=U2(i.viewState,u(697));if(!w(M))throw Object[u(626)](new Error(u(706)),{code:u(986)});return d(u(697),M),{ok:!0}},s);break;case y2:a1[c(811)](i[c(785)],i[c(1045)],i[c(383)],s,h);break;case o0:case i2:P(i[c(785)],async()=>{const u=c;if(r.readOnly&&i[u(826)]===i2)throw Object.assign(new Error(u(768)),{code:"capability_disabled"});const M=t5({artifact:r[u(730)].latestData,url:i[u(629)],...i.href===void 0?{}:{href:i.href}});if(M)return a5(M,i.type,i[u(783)],r.widgetId);const B=Qx(i[u(629)]);if(!B)throw Object[u(626)](new Error(u(633)),{code:u(331)});return await yx(B),{ok:!0}},s);break;case A2:d("inspectPick",{point:i[c(334)],rect:i.rect,selector:i[c(857)],tag:i[c(870)],...i[c(336)]===void 0?{}:{text:i.text}});break;case O2:d(c(324),{deltaX:i.deltaX,deltaY:i[c(406)],deltaMode:i[c(752)]});break;case x2:j(),c2=0,F0(),q0(),p2("host-shim-ready",{generation:V}),d(c(585));break}}function $0(){const i=a;if(I2[i(794)](),O!==N){const o=$()?.contentWindow;o&&(N=O,C2({type:Rx,widgetId:r[i(535)],viewId:r.viewId,revision:U},o),d(i(874),o,U),G(U,!0))}L2=!1,F0(),q0(),p2("host-iframe-load",{generation:V}),r[i(565)]&&(Y0(),X0()),d(i(585))}function Q0(i){const o=a,c=L;if(c?.[o(451)]===i){if(c[o(461)]!==V||l2[i]!==c[o(629)]){H2();return}j();const s=I.value,h=Z,b=c[o(958)];L=null,I[o(330)]=i,Z=c[o(629)],O=c.seq,U=c[o(493)],L2=c[o(614)],E=c.stateVersions,D=!1,b&&J0(b),u2(s,""),h&&h!==Z&&P2(h),c2=0,p2(o(975),{generation:c[o(461)]}),$0();return}i===I[o(330)]&&(!L&&(j(),c2=0),$0())}return G1(()=>{const i=a;window[i(462)](i(527),G0)}),$1(()=>{const i=a;window[i(600)](i(527),G0),V+=1,j(),f2();for(const o of s2)window.clearTimeout(o[i(859)]),o.resolve(!1);s2[i(922)](),f0[i(922)](new Error(i(915))),M2()}),(i,o)=>{const c=a;return S2(),Z2(Q1,null,[b2(w7)(e.widget[c(875)])?(S2(),Z2("div",m5,xe(b2(C)(c(866))),1)):K2("",!0),o[3]||(o[3]=tx()),T2[c(330)]||q2.value?(S2(),Z2(c(885),{key:1,class:h0(["blueprint-widget-frame-stack",{"blueprint-widget-frame-stack--fill":e[c(787)]}]),style:ee({height:t1.value})},[T2[c(330)]?(S2(),Z2(c(848),{key:0,ref_key:c(523),ref:r2,class:h0([c(763),I[c(330)]==="a"?c(864):c(998)]),src:T2[c(330)],sandbox:b2(ux),allow:b2(fx),title:e[c(730)][c(498)]||c(730),"aria-hidden":I[c(330)]!=="a",tabindex:I[c(330)]==="a"?0:-1,onLoad:o[0]||(o[0]=s=>Q0("a"))},null,42,v5)):K2("",!0),o[2]||(o[2]=tx()),q2[c(330)]?(S2(),Z2(c(848),{key:1,ref_key:c(581),ref:o2,class:h0([c(763),I.value==="b"?c(864):c(998)]),src:q2[c(330)],sandbox:b2(ux),allow:b2(fx),title:e.widget[c(498)]||c(730),"aria-hidden":I[c(330)]!=="b",tabindex:I[c(330)]==="b"?0:-1,onLoad:o[1]||(o[1]=s=>Q0("b"))},null,42,h5)):K2("",!0)],6)):K2("",!0)],64)}}}),D5=te(b5,[[t(889),t(608)]]);/*!__KIMI_OBFUSCATED__*/export{D5 as B,Q as D,He as a,O5 as p};
