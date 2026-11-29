import{p as ht}from"./chunk-JWPE2WC7-hwJ4WUsv.js";import{s as xt,g as bt,p as $t,o as wt,a as Ct,b as Dt,_ as i,l as O,F as vt,d as Tt,q as kt,B as U,z as Q,D as At,G as at}from"./mermaid.core-8GcwLyku.js";import{p as Bt}from"./cynefin-OW5HDTMX-CiI4IrFF.js";import"./preload-helper-iYsV7Td0.js";import"./vendor-commonjs-DFMG9Txe.js";import"./purify.es-Du-7kqS6.js";import"./transform-BX7tyP2i.js";import"./point-DGA2AnC-.js";import"./string-Cl6NZD5f.js";import"./step-DBLaoAjW.js";import"./natural-CKCiH1pH.js";import"./bump-DzHTydOb.js";import"./common-BcTYvZEY.js";import"./runtime-dom.esm-bundler-nXSwDPIR.js";import"./attachment-markup-mcLcrenl.js";import"./index-DS1CPqPb.js";import"./index-CUwmY5bQ.js";import"./attachment-utils-CYCXhbPD.js";import"./ar-DZRy1cck.js";import"./de-BYy5ie7a.js";import"./en-US-BrAzvu02.js";import"./es-419-BxwztX67.js";import"./fr-BGwfGAci.js";import"./id-CJ2WE202.js";import"./it-CHEVAvaR.js";import"./ja-Dub91Bv9.js";import"./ko-DWHnK79c.js";import"./pt-BR-BZz8_lpF.js";import"./ru-BBDch0yC.js";import"./th-gX7RFqxZ.js";import"./tr-C3ZC9WsD.js";import"./vi-CauFZwAW.js";import"./zh-CN-BgsmKvAT.js";import"./zh-TW-CBaI5clH.js";import"./scientific-selection-BbnfOnFB.js";import"./scientific-annotation-registry-C1b1mYpF.js";import"./floating-ui.dom-CaQN3phj.js";import"./model-component-reference-B-uHTmrD.js";import"./tiff-profile-p8dKlzsG.js";import"./_plugin-vue_export-helper-CCkhhtke.js";import"./app-flavor-DR9DRK0c.js";import"./error-message-D5NGE4bP.js";(function(){try{var t=typeof window<"u"?window:typeof global<"u"?global:typeof globalThis<"u"?globalThis:typeof self<"u"?self:{};t.SENTRY_RELEASE={id:"3.2.28+e69611da7c"};var e=new t.Error().stack;e&&(t._sentryDebugIds=t._sentryDebugIds||{},t._sentryDebugIds[e]="a544803e-b029-4fb0-8829-fd09fd870ce7",t._sentryDebugIdIdentifier="sentry-dbid-a544803e-b029-4fb0-8829-fd09fd870ce7")}catch{}})();var rt=i(()=>({domains:new Map,transitions:[]}),"createDefaultData"),G=rt(),St=i(()=>G.domains,"getDomains"),It=i(()=>G.transitions,"getTransitions"),Mt=i(t=>{if(t)for(const e of t){const n=e.domain,o=(e.items??[]).map(c=>({label:c.label}));G.domains.set(n,{name:n,items:o})}},"setDomains"),zt=i(t=>{t&&(G.transitions=t.filter(e=>e.from===e.to?(O.warn(`Cynefin: self-loop transition on domain "${e.from}" is not meaningful and will be skipped.`),!1):!0).map(e=>({from:e.from,to:e.to,label:e.label||void 0})))},"setTransitions"),Lt=i(()=>U({...At.cynefin,...Q().cynefin}),"getConfig"),_t=i(()=>{kt(),G=rt()},"clear"),Y={getDomains:St,getTransitions:It,setDomains:Mt,setTransitions:zt,getConfig:Lt,clear:_t,setAccTitle:Dt,getAccTitle:Ct,setDiagramTitle:wt,getDiagramTitle:$t,getAccDescription:bt,setAccDescription:xt},Et=i(t=>{ht(t,Y),Y.setDomains(t.domains),Y.setTransitions(t.transitions)},"populate"),Nt={parse:i(async t=>{const e=await Bt("cynefin",t);O.debug(e),Et(e)},"parse")};function V(t){let e=t+1831565813|0;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}i(V,"seededRandom");function it(t){let e=0;for(let n=0;n<t.length;n++){const o=t.charCodeAt(n);e=(e<<5)-e+o,e|=0}return e}i(it,"hashString");function st(t,e){return typeof t=="number"&&Number.isFinite(t)&&t!==0?t:it(e)}i(st,"resolveSeed");function ct(t,e,n,o){const c=t/2,m=o??t*.015,D=7,N=e/D,d=[];for(let a=0;a<=D;a++){const p=V(n+a*17)*m*2-m;d.push({x:c+p,y:a*N})}let v=`M${d[0].x},${d[0].y}`;for(let a=0;a<d.length-1;a++){const p=d[a],s=d[a+1],f=(p.y+s.y)/2,$=a%2===0?1:-1,g=m*1.5*$*V(n+a*31+7),P=p.x+g,R=f,W=s.x-g;v+=` C${P},${R} ${W},${f} ${s.x},${s.y}`}return v}i(ct,"generateFoldPath");function lt(t,e,n,o){const c=e/2,m=o??e*.015,D=7,N=t/D,d=[];for(let a=0;a<=D;a++){const p=V(n+a*23)*m*2-m;d.push({x:a*N,y:c+p})}let v=`M${d[0].x},${d[0].y}`;for(let a=0;a<d.length-1;a++){const p=d[a],s=d[a+1],f=(p.x+s.x)/2,$=a%2===0?1:-1,g=m*1.5*$*V(n+a*37+11),P=f,R=p.y+g,W=f,M=s.y-g;v+=` C${P},${R} ${W},${M} ${s.x},${s.y}`}return v}i(lt,"generateHorizontalBoundary");function dt(t,e){const n=t/2,o=e*.5,c=e,m=t*.03;return[`M${n},${o}`,`C${n+m},${o+(c-o)*.2}`,`${n-m*1.5},${o+(c-o)*.55}`,`${n+m*.5},${o+(c-o)*.75}`,`C${n-m},${o+(c-o)*.85}`,`${n+m*.3},${o+(c-o)*.95}`,`${n},${c}`].join(" ")}i(dt,"generateCliffPath");function ft(t,e,n,o){return[`M${t-n},${e}`,`A${n},${o} 0 1,1 ${t+n},${e}`,`A${n},${o} 0 1,1 ${t-n},${e}`,"Z"].join(" ")}i(ft,"generateConfusionPath");var ot={complex:{model:"Probe → Sense → Respond",practice:"Emergent Practices"},complicated:{model:"Sense → Analyse → Respond",practice:"Good Practices"},clear:{model:"Sense → Categorise → Respond",practice:"Best Practices"},chaotic:{model:"Act → Sense → Respond",practice:"Novel Practices"},confusion:{model:"",practice:"Disorder"}},Pt=i((t,e)=>{const n=t/2,o=e/2;return{complex:{cx:n/2,cy:o/2,x:0,y:0,w:n,h:o},complicated:{cx:n+n/2,cy:o/2,x:n,y:0,w:n,h:o},chaotic:{cx:n/2,cy:o+o/2,x:0,y:o,w:n,h:o},clear:{cx:n+n/2,cy:o+o/2,x:n,y:o,w:n,h:o},confusion:{cx:n,cy:o,x:n*.7,y:o*.7,w:n*.6,h:o*.6}}},"getDomainLayouts"),Rt=i(()=>{const t=at(),e=Q();return U(t,e.themeVariables).cynefin},"getCynefinDomainColors"),q=3,Wt=i((t,e,n,o)=>{const c=o.db,m=c.getDomains(),D=c.getTransitions(),N=c.getDiagramTitle(),d=c.getAccTitle(),v=c.getAccDescription(),a=c.getConfig(),p=Rt();O.debug("Rendering Cynefin diagram");const s=a.width,f=a.height,$=a.padding,g=a.showDomainDescriptions,P=a.boundaryAmplitude,R=s+$*2,W=f+$*2,M={complex:p.complexBg,complicated:p.complicatedBg,clear:p.clearBg,chaotic:p.chaoticBg,confusion:p.confusionBg},T=vt(e);Tt(T,W,R,a.useMaxWidth??!0),T.attr("viewBox",`0 0 ${R} ${W}`),d&&T.append("title").text(d),v&&T.append("desc").text(v);const k=T.append("g").attr("transform",`translate(${$}, ${$})`),F=Pt(s,f),Z=st(a.seed,e),mt=k.append("g").attr("class","cynefin-backgrounds"),X=["complex","complicated","chaotic","clear"];for(const l of X){const r=F[l];mt.append("rect").attr("class","cynefinDomain").attr("x",r.x).attr("y",r.y).attr("width",r.w).attr("height",r.h).attr("fill",M[l]).attr("fill-opacity",.4).attr("stroke","none")}const j=k.append("g").attr("class","cynefin-boundaries");j.append("path").attr("class","cynefinBoundary").attr("d",ct(s,f,Z,P)).attr("fill","none"),j.append("path").attr("class","cynefinBoundary").attr("d",lt(s,f,Z+100,P)).attr("fill","none"),j.append("path").attr("class","cynefinCliff").attr("d",dt(s,f)).attr("fill","none");const pt=s*.15,yt=f*.15;k.append("path").attr("class","cynefinConfusion").attr("d",ft(s/2,f/2,pt,yt)).attr("fill",M.confusion).attr("fill-opacity",.5);const J=k.append("g").attr("class","cynefin-labels");for(const l of X){const r=F[l];J.append("text").attr("class","cynefinDomainLabel").attr("x",r.cx).attr("y",g?r.cy-30:r.cy).attr("text-anchor","middle").attr("dominant-baseline","middle").text(l.charAt(0).toUpperCase()+l.slice(1))}if(J.append("text").attr("class","cynefinDomainLabel").attr("x",s/2).attr("y",g?f/2-10:f/2).attr("text-anchor","middle").attr("dominant-baseline","middle").text("Confusion"),g){const l=k.append("g").attr("class","cynefin-subtitles");for(const r of X){const u=F[r],y=ot[r];l.append("text").attr("class","cynefinSubtitle").attr("x",u.cx).attr("y",u.cy-10).attr("text-anchor","middle").attr("dominant-baseline","middle").text(y.model),l.append("text").attr("class","cynefinSubtitle").attr("x",u.cx).attr("y",u.cy+5).attr("text-anchor","middle").attr("dominant-baseline","middle").text(y.practice)}l.append("text").attr("class","cynefinSubtitle").attr("x",s/2).attr("y",f/2+8).attr("text-anchor","middle").attr("dominant-baseline","middle").text(ot.confusion.practice)}const K=k.append("g").attr("class","cynefin-items"),A=26,tt=10,ut=["complex","complicated","chaotic","clear","confusion"];for(const l of ut){const r=m.get(l);if(!r||r.items.length===0)continue;const u=F[l],y=l==="confusion";let z=r.items,L=0;y&&r.items.length>q&&(L=r.items.length-q,z=r.items.slice(0,q));let B;if(y){const x=g?22:14;B=u.cy+x}else B=u.cy+(g?25:15);if([...z].forEach((x,S)=>{const w=B+S*(A+4),I=K.append("g"),_=I.append("text").attr("class","cynefinItemText").attr("x",0).attr("y",A/2).attr("text-anchor","middle").attr("dominant-baseline","central").text(x.label);let b=x.label.length*7;const h=_.node();if(h&&typeof h.getBBox=="function"){const H=h.getBBox();H.width>0&&(b=H.width)}const C=b+tt*2,E=u.cx-C/2;I.attr("transform",`translate(${E}, ${w})`),I.insert("rect","text").attr("class","cynefinItem").attr("x",0).attr("y",0).attr("width",C).attr("height",A).attr("rx",4).attr("ry",4).attr("fill",M[l]).attr("fill-opacity",.95),_.attr("x",C/2).attr("y",A/2)}),L>0){const x=B+z.length*(A+4),S=`+${L} more`,w=K.append("g"),I=w.append("text").attr("class","cynefinItemText").attr("x",0).attr("y",A/2).attr("text-anchor","middle").attr("dominant-baseline","central").text(S);let _=S.length*7;const b=I.node();if(b&&typeof b.getBBox=="function"){const E=b.getBBox();E.width>0&&(_=E.width)}const h=_+tt*2,C=u.cx-h/2;w.attr("transform",`translate(${C}, ${x})`),w.insert("rect","text").attr("class","cynefinItemOverflow").attr("x",0).attr("y",0).attr("width",h).attr("height",A).attr("rx",4).attr("ry",4).attr("fill",M[l]).attr("fill-opacity",.6),I.attr("x",h/2).attr("y",A/2)}}if(D.length>0){const l=T.select("defs").empty()?T.append("defs"):T.select("defs"),r=`cynefin-arrow-${e}`;l.append("marker").attr("id",r).attr("viewBox","0 0 10 10").attr("refX",9).attr("refY",5).attr("markerWidth",6).attr("markerHeight",6).attr("orient","auto-start-reverse").append("path").attr("d","M 0 0 L 10 5 L 0 10 z").attr("class","cynefinArrowHead");const u=k.append("g").attr("class","cynefin-arrows");D.forEach(y=>{const z=F[y.from],L=F[y.to];if(!z||!L)return;if(y.from===y.to){O.warn(`Cynefin renderer: skipping self-loop on domain "${y.from}"`);return}const B=z.cx,x=z.cy,S=L.cx,w=L.cy,I=(B+S)/2,_=(x+w)/2,b=S-B,h=w-x,C=Math.sqrt(b*b+h*h),E=C*.15,H=-h/C,gt=b/C,et=I+H*E,nt=_+gt*E;u.append("path").attr("class","cynefinArrowLine").attr("d",`M${B},${x} Q${et},${nt} ${S},${w}`).attr("fill","none").attr("marker-end",`url(#${r})`),y.label&&u.append("text").attr("class","cynefinArrowLabel").attr("x",et).attr("y",nt-6).attr("text-anchor","middle").attr("dominant-baseline","auto").text(y.label)})}N&&k.append("text").attr("class","cynefinTitle").attr("x",s/2).attr("y",-$/2).attr("text-anchor","middle").attr("dominant-baseline","middle").text(N)},"draw"),Ft={draw:Wt},Vt=i(()=>{const t=at(),e=Q();return U(t,e.themeVariables).cynefin},"getCynefinTheme"),Gt=i(()=>{const t=Vt();return`
	.cynefinDomain {
		stroke: none;
	}
	.cynefinDomainLabel {
		font-size: ${t.domainFontSize}px;
		font-weight: bold;
		fill: ${t.labelColor};
	}
	.cynefinSubtitle {
		font-size: ${t.itemFontSize-1}px;
		fill: ${t.textColor};
		font-style: italic;
	}
	.cynefinItem {
		fill-opacity: 0.95;
		stroke: ${t.boundaryColor};
		stroke-width: 1;
	}
	.cynefinItemText {
		font-size: ${t.itemFontSize}px;
		fill: ${t.textColor};
	}
	.cynefinItemOverflow {
		fill-opacity: 0.6;
		stroke: ${t.boundaryColor};
		stroke-width: 1;
		stroke-dasharray: 3 2;
	}
	.cynefinBoundary {
		stroke: ${t.boundaryColor};
		stroke-width: ${t.boundaryWidth};
		stroke-dasharray: 6 3;
	}
	.cynefinCliff {
		stroke: ${t.cliffColor};
		stroke-width: ${t.cliffWidth};
	}
	.cynefinConfusion {
		stroke: ${t.boundaryColor};
		stroke-width: 1.5;
		stroke-dasharray: 4 2;
	}
	.cynefinArrowLine {
		stroke: ${t.arrowColor};
		stroke-width: ${t.arrowWidth};
		fill: none;
	}
	.cynefinArrowHead {
		fill: ${t.arrowColor};
		stroke: none;
	}
	.cynefinArrowLabel {
		font-size: ${t.itemFontSize-1}px;
		fill: ${t.textColor};
	}
	.cynefinTitle {
		font-size: ${t.domainFontSize+2}px;
		font-weight: bold;
		fill: ${t.labelColor};
	}
	`},"styles"),Ht=Gt,ze={parser:Nt,db:Y,renderer:Ft,styles:Ht};export{ze as diagram};
