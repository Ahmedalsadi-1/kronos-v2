import{A as S,ar as D,V as j,a as L,z as W,D as _}from"./three-core-B5UgGojR.js";(function(){try{var m=typeof window<"u"?window:typeof global<"u"?global:typeof globalThis<"u"?globalThis:typeof self<"u"?self:{};m.SENTRY_RELEASE={id:"3.2.28+e69611da7c"};var v=new m.Error().stack;v&&(m._sentryDebugIds=m._sentryDebugIds||{},m._sentryDebugIds[v]="223a9294-c069-4331-b125-f7e8ddb55598",m._sentryDebugIdIdentifier="sentry-dbid-223a9294-c069-4331-b125-f7e8ddb55598")}catch{}})();class N{parse(v){let n="",a=0,w=0,M=0;const o=new j,y=new S,p=new j,V=new L,A=[];function z(e){let d=0,b=0,l=0;const f=e.geometry,t=new D,i=f.getAttribute("position"),s=f.getAttribute("normal"),x=f.getAttribute("uv"),B=f.getIndex();if(n+="o "+e.name+`
`,e.material&&e.material.name&&(n+="usemtl "+e.material.name+`
`),i!==void 0)for(let r=0,u=i.count;r<u;r++,d++)o.fromBufferAttribute(i,r),o.applyMatrix4(e.matrixWorld),n+="v "+o.x+" "+o.y+" "+o.z+`
`;if(x!==void 0)for(let r=0,u=x.count;r<u;r++,l++)V.fromBufferAttribute(x,r),n+="vt "+V.x+" "+V.y+`
`;if(s!==void 0){t.getNormalMatrix(e.matrixWorld);for(let r=0,u=s.count;r<u;r++,b++)p.fromBufferAttribute(s,r),p.applyMatrix3(t).normalize(),n+="vn "+p.x+" "+p.y+" "+p.z+`
`}if(B!==null)for(let r=0,u=B.count;r<u;r+=3){for(let c=0;c<3;c++){const g=B.getX(r+c)+1;A[c]=a+g+(s||x?"/"+(x?w+g:"")+(s?"/"+(M+g):""):"")}n+="f "+A.join(" ")+`
`}else for(let r=0,u=i.count;r<u;r+=3){for(let c=0;c<3;c++){const g=r+c+1;A[c]=a+g+(s||x?"/"+(x?w+g:"")+(s?"/"+(M+g):""):"")}n+="f "+A.join(" ")+`
`}a+=d,w+=l,M+=b}function E(e){let d=0;const b=e.geometry,l=e.type,f=b.getAttribute("position");if(n+="o "+e.name+`
`,f!==void 0)for(let t=0,i=f.count;t<i;t++,d++)o.fromBufferAttribute(f,t),o.applyMatrix4(e.matrixWorld),n+="v "+o.x+" "+o.y+" "+o.z+`
`;if(l==="Line"){n+="l ";for(let t=1,i=f.count;t<=i;t++)n+=a+t+" ";n+=`
`}if(l==="LineSegments")for(let t=1,i=t+1,s=f.count;t<s;t+=2,i=t+1)n+="l "+(a+t)+" "+(a+i)+`
`;a+=d}function I(e){let d=0;const b=e.geometry,l=b.getAttribute("position"),f=b.getAttribute("color");if(n+="o "+e.name+`
`,l!==void 0){for(let t=0,i=l.count;t<i;t++,d++)o.fromBufferAttribute(l,t),o.applyMatrix4(e.matrixWorld),n+="v "+o.x+" "+o.y+" "+o.z,f!==void 0&&(y.fromBufferAttribute(f,t),W.workingToColorSpace(y,_),n+=" "+y.r+" "+y.g+" "+y.b),n+=`
`;n+="p ";for(let t=1,i=l.count;t<=i;t++)n+=a+t+" ";n+=`
`}a+=d}return v.traverse(function(e){e.isMesh===!0&&z(e),e.isLine===!0&&E(e),e.isPoints===!0&&I(e)}),n}}export{N as OBJExporter};
