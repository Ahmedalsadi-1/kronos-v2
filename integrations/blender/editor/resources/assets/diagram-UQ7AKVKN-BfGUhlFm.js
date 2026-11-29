import{p as E}from"./chunk-JWPE2WC7-hwJ4WUsv.js";import{s as O,g as R,p as D,o as F,a as z,b as G,_ as c,F as P,q as B,B as b,z as w,D as W,l as C,G as V,d as H}from"./mermaid.core-8GcwLyku.js";import{p as j}from"./cynefin-OW5HDTMX-CiI4IrFF.js";import"./preload-helper-iYsV7Td0.js";import"./vendor-commonjs-DFMG9Txe.js";import"./purify.es-Du-7kqS6.js";import"./transform-BX7tyP2i.js";import"./point-DGA2AnC-.js";import"./string-Cl6NZD5f.js";import"./step-DBLaoAjW.js";import"./natural-CKCiH1pH.js";import"./bump-DzHTydOb.js";import"./common-BcTYvZEY.js";import"./runtime-dom.esm-bundler-nXSwDPIR.js";import"./attachment-markup-mcLcrenl.js";import"./index-DS1CPqPb.js";import"./index-CUwmY5bQ.js";import"./attachment-utils-CYCXhbPD.js";import"./ar-DZRy1cck.js";import"./de-BYy5ie7a.js";import"./en-US-BrAzvu02.js";import"./es-419-BxwztX67.js";import"./fr-BGwfGAci.js";import"./id-CJ2WE202.js";import"./it-CHEVAvaR.js";import"./ja-Dub91Bv9.js";import"./ko-DWHnK79c.js";import"./pt-BR-BZz8_lpF.js";import"./ru-BBDch0yC.js";import"./th-gX7RFqxZ.js";import"./tr-C3ZC9WsD.js";import"./vi-CauFZwAW.js";import"./zh-CN-BgsmKvAT.js";import"./zh-TW-CBaI5clH.js";import"./scientific-selection-BbnfOnFB.js";import"./scientific-annotation-registry-C1b1mYpF.js";import"./floating-ui.dom-CaQN3phj.js";import"./model-component-reference-B-uHTmrD.js";import"./tiff-profile-p8dKlzsG.js";import"./_plugin-vue_export-helper-CCkhhtke.js";import"./app-flavor-DR9DRK0c.js";import"./error-message-D5NGE4bP.js";(function(){try{var e=typeof window<"u"?window:typeof global<"u"?global:typeof globalThis<"u"?globalThis:typeof self<"u"?self:{};e.SENTRY_RELEASE={id:"3.2.28+e69611da7c"};var t=new e.Error().stack;t&&(e._sentryDebugIds=e._sentryDebugIds||{},e._sentryDebugIds[t]="1357b278-3697-4117-ab2f-457054fab9e7",e._sentryDebugIdIdentifier="sentry-dbid-1357b278-3697-4117-ab2f-457054fab9e7")}catch{}})();var x={showLegend:!0,ticks:5,max:null,min:0,graticule:"circle"},$=32,A={axes:[],curves:[],options:x},g=structuredClone(A),N=W.radar,U=c(()=>b({...N,...w().radar}),"getConfig"),M=c(()=>g.axes,"getAxes"),X=c(()=>g.curves,"getCurves"),Y=c(()=>g.options,"getOptions"),q=c(e=>{g.axes=e.map(t=>({name:t.name,label:t.label??t.name}))},"setAxes"),K=c(e=>{g.curves=e.map(t=>({name:t.name,label:t.label??t.name,entries:Z(t.entries)}))},"setCurves"),Z=c(e=>{if(e[0].axis==null)return e.map(a=>a.value);const t=M();if(t.length===0)throw new Error("Axes must be populated before curves for reference entries");return t.map(a=>{const r=e.find(o=>o.axis?.$refText===a.name);if(r===void 0)throw new Error("Missing entry for axis "+a.label);return r.value})},"computeCurveEntries"),J=c(e=>{const t=e.reduce((a,r)=>(a[r.name]=r,a),{});g.options={showLegend:t.showLegend?.value??x.showLegend,ticks:t.ticks?.value??x.ticks,max:t.max?.value??x.max,min:t.min?.value??x.min,graticule:t.graticule?.value??x.graticule},g.options.ticks>$&&(C.warn(`Radar diagram ticks (${g.options.ticks}) exceeds maximum allowed (${$}). Using ${$} instead.`),g.options.ticks=$)},"setOptions"),Q=c(()=>{B(),g=structuredClone(A)},"clear"),f={getAxes:M,getCurves:X,getOptions:Y,setAxes:q,setCurves:K,setOptions:J,getConfig:U,clear:Q,setAccTitle:G,getAccTitle:z,setDiagramTitle:F,getDiagramTitle:D,getAccDescription:R,setAccDescription:O},tt=c(e=>{E(e,f);const{axes:t,curves:a,options:r}=e;f.setAxes(t),f.setCurves(a),f.setOptions(r)},"populate"),et={parse:c(async e=>{const t=await j("radar",e);C.debug(t),tt(t)},"parse")},at=c((e,t,a,r)=>{const o=r.db,i=o.getAxes(),l=o.getCurves(),s=o.getOptions(),n=o.getConfig(),d=o.getDiagramTitle(),m=P(t),p=rt(m,n),u=s.max??Math.max(...l.map(y=>Math.max(...y.entries))),h=s.min,v=Math.min(n.width,n.height)/2;ot(p,i,v,s.ticks,s.graticule),st(p,i,v,n),L(p,i,l,h,u,s.graticule,n),k(p,l,s.showLegend,n),p.append("text").attr("class","radarTitle").text(d).attr("x",0).attr("y",-n.height/2-n.marginTop)},"draw"),rt=c((e,t)=>{const a=t.width+t.marginLeft+t.marginRight,r=t.height+t.marginTop+t.marginBottom,o={x:t.marginLeft+t.width/2,y:t.marginTop+t.height/2};return H(e,r,a,t.useMaxWidth??!0),e.attr("viewBox",`0 0 ${a} ${r}`).attr("overflow","visible"),e.append("g").attr("transform",`translate(${o.x}, ${o.y})`)},"drawFrame"),ot=c((e,t,a,r,o)=>{if(o==="circle")for(let i=0;i<r;i++){const l=a*(i+1)/r;e.append("circle").attr("r",l).attr("class","radarGraticule")}else if(o==="polygon"){const i=t.length;for(let l=0;l<r;l++){const s=a*(l+1)/r,n=t.map((d,m)=>{const p=2*m*Math.PI/i-Math.PI/2,u=s*Math.cos(p),h=s*Math.sin(p);return`${u},${h}`}).join(" ");e.append("polygon").attr("points",n).attr("class","radarGraticule")}}},"drawGraticule"),st=c((e,t,a,r)=>{const o=t.length;for(let i=0;i<o;i++){const l=t[i].label,s=2*i*Math.PI/o-Math.PI/2,n=Math.cos(s),d=Math.sin(s);e.append("line").attr("x1",0).attr("y1",0).attr("x2",a*r.axisScaleFactor*n).attr("y2",a*r.axisScaleFactor*d).attr("class","radarAxisLine");const m=n>.01?"start":n<-.01?"end":"middle",p=d>.01?"hanging":d<-.01?"auto":"central",u=4;e.append("text").text(l).attr("x",a*r.axisLabelFactor*n+u*n).attr("y",a*r.axisLabelFactor*d+u*d).attr("text-anchor",m).attr("dominant-baseline",p).attr("class","radarAxisLabel")}},"drawAxes");function L(e,t,a,r,o,i,l){const s=t.length,n=Math.min(l.width,l.height)/2;a.forEach((d,m)=>{if(d.entries.length!==s)return;const p=d.entries.map((u,h)=>{const v=2*Math.PI*h/s-Math.PI/2,y=T(u,r,o,n),I=y*Math.cos(v),_=y*Math.sin(v);return{x:I,y:_}});i==="circle"?e.append("path").attr("d",S(p,l.curveTension)).attr("class",`radarCurve-${m}`):i==="polygon"&&e.append("polygon").attr("points",p.map(u=>`${u.x},${u.y}`).join(" ")).attr("class",`radarCurve-${m}`)})}c(L,"drawCurves");function T(e,t,a,r){const o=Math.min(Math.max(e,t),a);return r*(o-t)/(a-t)}c(T,"relativeRadius");function S(e,t){const a=e.length;let r=`M${e[0].x},${e[0].y}`;for(let o=0;o<a;o++){const i=e[(o-1+a)%a],l=e[o],s=e[(o+1)%a],n=e[(o+2)%a],d={x:l.x+(s.x-i.x)*t,y:l.y+(s.y-i.y)*t},m={x:s.x-(n.x-l.x)*t,y:s.y-(n.y-l.y)*t};r+=` C${d.x},${d.y} ${m.x},${m.y} ${s.x},${s.y}`}return`${r} Z`}c(S,"closedRoundCurve");function k(e,t,a,r){if(!a)return;const o=(r.width/2+r.marginRight)*3/4,i=-(r.height/2+r.marginTop)*3/4,l=20;t.forEach((s,n)=>{const d=e.append("g").attr("transform",`translate(${o}, ${i+n*l})`);d.append("rect").attr("width",12).attr("height",12).attr("class",`radarLegendBox-${n}`),d.append("text").attr("x",16).attr("y",0).attr("class","radarLegendText").text(s.label)})}c(k,"drawLegend");var nt={draw:at},it=c((e,t)=>{let a="";for(let r=0;r<e.THEME_COLOR_LIMIT;r++){const o=e[`cScale${r}`];a+=`
		.radarCurve-${r} {
			color: ${o};
			fill: ${o};
			fill-opacity: ${t.curveOpacity};
			stroke: ${o};
			stroke-width: ${t.curveStrokeWidth};
		}
		.radarLegendBox-${r} {
			fill: ${o};
			fill-opacity: ${t.curveOpacity};
			stroke: ${o};
		}
		`}return a},"genIndexStyles"),lt=c(e=>{const t=V(),a=w(),r=b(t,a.themeVariables),o=b(r.radar,e);return{themeVariables:r,radarOptions:o}},"buildRadarStyleOptions"),ct=c(({radar:e}={})=>{const{themeVariables:t,radarOptions:a}=lt(e);return`
	.radarTitle {
		font-size: ${t.fontSize};
		color: ${t.titleColor};
		dominant-baseline: hanging;
		text-anchor: middle;
	}
	.radarAxisLine {
		stroke: ${a.axisColor};
		stroke-width: ${a.axisStrokeWidth};
	}
	.radarAxisLabel {
		font-size: ${a.axisLabelFontSize}px;
		color: ${a.axisColor};
	}
	.radarGraticule {
		fill: ${a.graticuleColor};
		fill-opacity: ${a.graticuleOpacity};
		stroke: ${a.graticuleColor};
		stroke-width: ${a.graticuleStrokeWidth};
	}
	.radarLegendText {
		text-anchor: start;
		font-size: ${a.legendFontSize}px;
		dominant-baseline: hanging;
	}
	${it(t,a)}
	`},"styles"),Jt={parser:et,db:f,renderer:nt,styles:ct};export{Jt as diagram};
