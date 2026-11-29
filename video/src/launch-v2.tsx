import React from "react";
import { AbsoluteFill, Audio, Easing, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";

const Ink = "#202022";
const Paper = "#f3f0eb";
const Accent = "#8a705c";
const asset = (name: string) => staticFile(`launch-v2/${name}`);
const enter = (f: number, delay = 0, duration = 24) => interpolate(f, [delay, delay + duration], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.exp) });
const Label: React.FC<{children: React.ReactNode}> = ({children}) => <div style={{fontSize: 17, letterSpacing: 3, textTransform: "uppercase", fontWeight: 600, opacity: .6}}>{children}</div>;
const Reveal: React.FC<{children: React.ReactNode; delay?: number; style?: React.CSSProperties}> = ({children, delay=0, style}) => {
    const p=enter(useCurrentFrame(),delay);
    return <div style={{opacity:p, transform:`translateY(${(1-p)*45}px)`, filter:`blur(${(1-p)*6}px)`,...style}}>{children}</div>;
};
const Window: React.FC<{file?: string; video?: boolean; delay?: number; style?: React.CSSProperties; zoom?: number}> = ({file="home.png",video=false,delay=0,style,zoom=1}) => {
    const p=enter(useCurrentFrame(),delay,36);
    return <div style={{position:"absolute",left:180,top:230,width:1560,height:760,borderRadius:22,overflow:"hidden",border:"1px solid #ffffff30",background:"#202022",boxShadow:"0 35px 80px #00000035, 0 5px 15px #00000020",opacity:p,transform:`perspective(1800px) translateY(${(1-p)*140}px) rotateX(${(1-p)*19}deg) scale(${.95+p*.05})`,...style}}>
        <div style={{width:"100%",height:"100%",transform:`scale(${zoom})`,transformOrigin:"50% 45%"}}>{video?<OffthreadVideo muted src={asset(file)} style={{width:"100%",height:"100%",objectFit:"contain"}}/>:<Img src={asset(file)} style={{width:"100%",height:"100%",objectFit:"cover"}}/>}</div>
    </div>;
};
const Heading: React.FC<{children: React.ReactNode; delay?: number}> = ({children,delay=0}) => <Reveal delay={delay} style={{fontSize:76,fontWeight:650,letterSpacing:-4,lineHeight:1.05}}>{children}</Reveal>;
const Mark = ({size=100}:{size?:number}) => <Img src={asset("mark.svg")} style={{width:size,height:size}}/>;
const Scene: React.FC<{id:number}> = ({id}) => {
    const f=useCurrentFrame();
    const dark=id===0||id===6;
    return <AbsoluteFill style={{background:dark?"#171719":Paper,color:dark?Paper:Ink,fontFamily:"Arial, Helvetica, sans-serif",overflow:"hidden"}}>
        <div style={{position:"absolute",top:55,left:82,right:82,display:"flex",justifyContent:"space-between",alignItems:"center",fontSize:20,fontWeight:600,opacity:.65}}><span>KronOS <span style={{fontWeight:400,opacity:.6}}> / v2</span></span><span style={{fontSize:13,letterSpacing:2}}>YOUR WORKSPACE, CONNECTED</span></div>
        {id===0&&<>
            {["chat.png","browser.png","sidebar.png"].map((file,i)=><Window key={file} file={file} delay={i*15+10} style={{left:[-150,1380,1420][i],top:[390,170,650][i],width:650,height:410,opacity:enter(f,i*15+10)*.42,transform:`rotate(${[-8,8,-5][i]}deg) scale(${1-enter(f,102,18)*.7})`}}/>)}
            <div style={{position:"absolute",left:430,top:260}}>{["Chat here.","Browser there.","Tabs everywhere."].map((s,i)=><Reveal key={s} delay={i*30} style={{fontSize:105,fontWeight:700,letterSpacing:-6,lineHeight:1.2,opacity:enter(f,i*30)*(1-enter(f,105,15))}}>{s}</Reveal>)}</div>
            <div style={{position:"absolute",left:950,top:530,width:20,height:20,borderRadius:"50%",background:Paper,opacity:enter(f,110,9)}}/>
        </>}
        {id===1&&<div style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:27}}>
            <Reveal><Mark size={130}/></Reveal><Reveal delay={15}><Label>Introducing KronOS v2</Label></Reveal>
            <div style={{textAlign:"center",fontSize:93,lineHeight:1.1,letterSpacing:-5,fontWeight:650}}>{["Your tools.","Your agent.","One workspace."].map((t,i)=><Reveal key={t} delay={30+i*15} style={{color:i===2?Accent:Ink}}>{t}</Reveal>)}</div>
        </div>}
        {id===2&&<><div style={{position:"absolute",top:130,left:0,right:0,textAlign:"center"}}><Heading>Everything in its place.</Heading></div><Window delay={15} file="home.png" style={{top:255,height:755}}/><Reveal delay={100} style={{position:"absolute",right:160,top:222,padding:"15px 22px",background:Ink,color:Paper,borderRadius:9,fontSize:20}}>Chat beside your workspace.</Reveal></>}
        {id===3&&<><div style={{position:"absolute",left:100,top:310,width:570}}><Reveal><Label>One connected space</Label></Reveal><div style={{marginTop:30}}><Heading>Keep your<br/>work together.</Heading></div><Reveal delay={75} style={{fontSize:25,color:"#726b64",marginTop:30,lineHeight:1.5}}>A conversation.<br/>A browser. A place to work.</Reveal></div><Window file="browser.png" delay={15} style={{left:740,top:180,width:1080,height:700}}/><Window file="sidebar.png" delay={75} style={{left:640,top:650,width:470,height:300}}/></>}
        {id===4&&<><div style={{position:"absolute",top:135,left:100}}><Heading>From request to result.</Heading></div><Window file="request.png" delay={15} style={{left:220,top:280,width:1480,height:700}}/><Reveal delay={60} style={{position:"absolute",left:460,top:480,width:1000,padding:"35px 45px",background:"#28282b",border:"1px solid #555",color:Paper,borderRadius:18,fontSize:36,lineHeight:1.4,boxShadow:"0 15px 70px #0008"}}>“use our browser to open google maps and find a restaurant in nyc downtown maybe something chinese”</Reveal><Reveal delay={135} style={{position:"absolute",bottom:75,left:0,right:0,textAlign:"center",fontSize:19,color:"#726b64"}}>An actual request in KronOS Agent.</Reveal></>}
        {id===5&&<><div style={{position:"absolute",top:130,left:100}}><Heading>See the work happen.</Heading></div><Window file={f < 148 ? "request.png" : "result.png"} delay={0} style={{top:250,height:760}}/>
            <Sequence from={24} durationInFrames={124}><Window file="browser-task.mp4" video style={{top:250,height:760}}/></Sequence>
            <Reveal delay={150} style={{position:"absolute",right:135,top:190,padding:"15px 24px",background:Ink,color:Paper,fontSize:22,borderRadius:8}}>Found on Google Maps.</Reveal>
        </>}
        {id===6&&<><div style={{position:"absolute",left:130,top:250}}><Label>Less switching. More doing.</Label><div style={{fontSize:70,letterSpacing:-3,marginTop:35}}>One workspace to</div><div style={{fontSize:155,fontWeight:700,letterSpacing:-8,marginTop:10}}>{["Ask.","Browse.","Find.","Create."][Math.min(3,Math.floor(f/30))]}</div></div><Window file={["chat.png","browser.png","result.png","blend.png"][Math.min(3,Math.floor(f/30))]} style={{left:1090,top:270,width:740,height:510}}/></>}
        {id===7&&<><div style={{position:"absolute",top:130,left:0,right:0,textAlign:"center"}}><Heading>Bring it all together.</Heading></div>
            {f<90?<>{["chat.png","browser.png","blend.png"].map((file,i)=><Window key={file} file={file} delay={i*15} style={{left:95+i*580,top:330+(i===1?-30:30),width:565,height:440}}/>)}</>:<Window file="result.png" delay={90} style={{top:255,height:755}}/>}
        </>}
        {id===8&&<div style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column"}}><Reveal><Mark size={145}/></Reveal><Reveal delay={15} style={{fontSize:130,fontWeight:650,letterSpacing:-7,marginTop:20}}>KronOS <span style={{color:Accent,fontWeight:400}}>v2</span></Reveal><Reveal delay={30} style={{fontSize:35,letterSpacing:-1,marginTop:27}}>Your tools. Your agent. One workspace.</Reveal><Reveal delay={45} style={{marginTop:50}}><Label>A workspace for what comes next.</Label></Reveal></div>}
    </AbsoluteFill>;
};
export const KronOSLaunchV2: React.FC = () => <AbsoluteFill><Audio src={asset("score.wav")}/>{[0,4,8,14,20,26,32,36,42].map((start,id)=><Sequence key={id} from={start*30} durationInFrames={([4,8,14,20,26,32,36,42,46][id]-start)*30}><Scene id={id}/></Sequence>)}</AbsoluteFill>;
