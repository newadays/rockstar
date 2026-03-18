import { useState, useEffect, useRef } from "react";

/* ─── persistent storage ─── */
const useStorage = () => {
  const save = async (k, v) => { try { await window.storage.set(k, JSON.stringify(v)); } catch (e) { console.error(e); } };
  const load = async (k) => { try { const r = await window.storage.get(k); return r ? JSON.parse(r.value) : null; } catch { return null; } };
  return { save, load };
};

/* ─── Llama Vision API ─── */
async function identifyRockWithLlama(base64Image, apiKey, model) {
  const mediaType = base64Image.startsWith("data:image/png") ? "image/png" : "image/jpeg";
  const dataUri = base64Image.startsWith("data:") ? base64Image : `data:${mediaType};base64,${base64Image}`;
  const systemPrompt = `You are a fun, friendly geologist helping kids learn about rocks! When given an image of a rock, mineral, or gemstone, identify it and return ONLY valid JSON (no markdown, no backticks):
{
  "name": "Rock Name",
  "type": "Category (Mineral, Igneous Rock, Sedimentary Rock, Metamorphic Rock, or Gemstone)",
  "emoji": "one relevant emoji",
  "confidence": "High/Medium/Low",
  "funFact": "One amazing fun fact about this rock written for a 10-year-old",
  "howFormed": "Simple 1-2 sentence explanation of how it formed, for kids",
  "superpower": "A fun imaginary superpower this rock might have",
  "rarityStars": 3,
  "colors": ["list","of","colors"],
  "hardness": "Mohs number",
  "luster": "Luster type",
  "streak": "Streak color",
  "crystal": "Crystal system",
  "formula": "Chemical formula or N/A",
  "whereFound": "Where kids might find this rock",
  "safetyTip": "Any safety tip for handling, kid-friendly language",
  "value": {"low":"$X","high":"$Y"},
  "tags": ["2-3 fun descriptive tags like Sparkly, Smooth, Ancient"]
}`;
  const res = await fetch("https://api.llama.com/compat/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${apiKey}` },
    body: JSON.stringify({
      model, max_tokens: 1200,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: [
          { type: "image_url", image_url: { url: dataUri } },
          { type: "text", text: "Identify this rock for my collection! Return only JSON." },
        ]},
      ],
    }),
  });
  if (!res.ok) { const err = await res.text(); throw new Error(`API Error ${res.status}: ${err}`); }
  const data = await res.json();
  const raw = data.choices?.[0]?.message?.content || "";
  return JSON.parse(raw.replace(/```json\s*/gi, "").replace(/```\s*/g, "").trim());
}

/* ─── fun data ─── */
const ROCK_TYPES = [
  { name: "Igneous", emoji: "🌋", color: "#FF6B4A", desc: "Born from fire!" },
  { name: "Sedimentary", emoji: "🏖️", color: "#4ABFFF", desc: "Made in layers!" },
  { name: "Metamorphic", emoji: "💫", color: "#B44AFF", desc: "Changed by heat!" },
  { name: "Mineral", emoji: "💎", color: "#4AE0A0", desc: "Nature's crystals!" },
];
const ACHIEVEMENTS = [
  { id: "first", emoji: "🏆", name: "First Find!", desc: "Scan your first rock", need: 1 },
  { id: "five", emoji: "⭐", name: "Rock Star", desc: "Collect 5 rocks", need: 5 },
  { id: "ten", emoji: "🧪", name: "Junior Geologist", desc: "Collect 10 rocks", need: 10 },
  { id: "twenty", emoji: "🎓", name: "Rock Professor", desc: "Collect 20 rocks", need: 20 },
];
const TIPS = [
  "Look near rivers and streams for smooth, polished rocks!",
  "Scratch a rock on a white tile to see its streak color!",
  "If it sparkles in the sun, it might have mica in it!",
  "Volcanic rocks sometimes have tiny holes from gas bubbles!",
  "The hardest natural mineral is diamond — it can scratch glass!",
  "Fossils are usually found in sedimentary rocks!",
];

/* ─── CSS ─── */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&family=Quicksand:wght@400;500;600;700&display=swap');
*{box-sizing:border-box;margin:0;padding:0}
body{background:#F5EDE0;margin:0}
::-webkit-scrollbar{width:8px}
::-webkit-scrollbar-track{background:transparent}
::-webkit-scrollbar-thumb{background:#D4C4A8;border-radius:10px}
@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
@keyframes pop{0%{transform:scale(0.8);opacity:0}60%{transform:scale(1.05)}100%{transform:scale(1);opacity:1}}
@keyframes wiggle{0%,100%{transform:rotate(0)}25%{transform:rotate(-3deg)}75%{transform:rotate(3deg)}}
@keyframes shimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}
@keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-12px)}}
@keyframes scan{0%{top:8%}100%{top:88%}}
@keyframes pulse{0%,100%{opacity:.4;transform:scale(1)}50%{opacity:1;transform:scale(1.08)}}
`;

const ff = "'Fredoka', 'Quicksand', sans-serif";
const qs = "'Quicksand', 'Fredoka', sans-serif";

/* ─── COMPONENTS ─── */

// ── Nav Bar ──
const NavBar = ({ active, setScreen, rockCount }) => (
  <div style={{position:"fixed",bottom:0,left:0,right:0,zIndex:100,display:"flex",justifyContent:"center"}}>
    <div style={{width:"100%",maxWidth:1024,background:"#FFF9F0",borderTop:"3px solid #E8DCC8",display:"flex",justifyContent:"space-around",alignItems:"center",padding:"6px 20px 18px",boxShadow:"0 -4px 20px rgba(0,0,0,.06)"}}>
      {[
        {id:"home",emoji:"🏠",label:"Home"},
        {id:"explore",emoji:"🗺️",label:"Explore"},
        {id:"camera",emoji:"📸",label:"Scan",special:true},
        {id:"collection",emoji:"🎒",label:`My Rocks${rockCount?` (${rockCount})`:""}`},
        {id:"badges",emoji:"🏅",label:"Badges"},
      ].map(t=>(
        <button key={t.id} onClick={()=>setScreen(t.id)} style={{
          background:t.special?"linear-gradient(135deg,#FF8C42,#FF6B4A)":active===t.id?"#FFF0DB":"none",
          border:t.special?"none":active===t.id?"2px solid #FFD166":"2px solid transparent",
          borderRadius:t.special?24:16, padding:t.special?"12px 28px":"8px 16px",
          display:"flex",flexDirection:t.special?"row":"column",alignItems:"center",gap:t.special?8:2,
          cursor:"pointer",transform:t.special?"translateY(-14px)":"none",
          boxShadow:t.special?"0 6px 20px rgba(255,107,74,.35)":"none",
          transition:"all .2s",minWidth:t.special?undefined:70,
        }}>
          <span style={{fontSize:t.special?26:22}}>{t.emoji}</span>
          <span style={{fontSize:t.special?15:10,fontWeight:t.special?700:600,fontFamily:ff,color:t.special?"#fff":active===t.id?"#C67B1E":"#A09480"}}>{t.label}</span>
        </button>
      ))}
    </div>
  </div>
);

// ── Home Screen ──
const HomeScreen = ({ setScreen, collection, apiKey, tipIdx }) => {
  const earned = ACHIEVEMENTS.filter(a => collection.length >= a.need);
  return (
    <div style={{padding:"24px 28px 120px",maxWidth:1024,margin:"0 auto"}}>
      {/* Header */}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:24}}>
        <div>
          <h1 style={{fontFamily:ff,fontSize:34,fontWeight:700,color:"#3D2C1E",margin:0,lineHeight:1.1}}>
            <span style={{animation:"wiggle 3s ease-in-out infinite",display:"inline-block"}}>🪨</span> Rock Star
          </h1>
          <p style={{fontFamily:qs,fontSize:15,color:"#A09480",marginTop:4,fontWeight:500}}>Your pocket geology adventure!</p>
        </div>
        <button onClick={()=>setScreen("settings")} style={{width:48,height:48,borderRadius:16,background:"#FFF0DB",border:"2px solid #FFD166",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,cursor:"pointer",transition:"transform .2s"}} onMouseEnter={e=>e.currentTarget.style.transform="scale(1.1)"} onMouseLeave={e=>e.currentTarget.style.transform="scale(1)"}>⚙️</button>
      </div>

      {/* API Key Banner */}
      {!apiKey && (
        <button onClick={()=>setScreen("settings")} style={{width:"100%",background:"linear-gradient(135deg,#FFE5B4,#FFD166)",border:"3px dashed #E8A849",borderRadius:20,padding:"18px 24px",display:"flex",alignItems:"center",gap:16,cursor:"pointer",marginBottom:24,textAlign:"left"}}>
          <span style={{fontSize:36,animation:"bounce 2s ease-in-out infinite"}}>🔑</span>
          <div><div style={{fontFamily:ff,fontSize:16,fontWeight:700,color:"#6B4E1E"}}>Set up your AI Rock Scanner!</div><div style={{fontFamily:qs,fontSize:13,color:"#8B6E3E",marginTop:2}}>Add a Llama API key to identify real rocks with AI</div></div>
          <span style={{fontSize:22,marginLeft:"auto"}}>→</span>
        </button>
      )}

      {/* Quick Scan CTA */}
      <button onClick={()=>setScreen("camera")} style={{
        width:"100%",background:"linear-gradient(135deg,#6BCB77,#44A05A)",borderRadius:24,padding:"24px 28px",
        border:"none",cursor:"pointer",display:"flex",alignItems:"center",gap:20,marginBottom:28,
        boxShadow:"0 8px 30px rgba(107,203,119,.3)",transition:"transform .15s",position:"relative",overflow:"hidden"
      }} onMouseEnter={e=>e.currentTarget.style.transform="scale(1.02)"} onMouseLeave={e=>e.currentTarget.style.transform="scale(1)"}>
        <div style={{position:"absolute",right:-20,top:-20,fontSize:120,opacity:.12,transform:"rotate(15deg)"}}>🔬</div>
        <div style={{width:64,height:64,borderRadius:20,background:"rgba(255,255,255,.25)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:34,animation:"float 3s ease-in-out infinite"}}>📸</div>
        <div style={{textAlign:"left",zIndex:1}}>
          <div style={{fontFamily:ff,fontSize:22,fontWeight:700,color:"#fff"}}>Scan a Rock!</div>
          <div style={{fontFamily:qs,fontSize:14,color:"rgba(255,255,255,.85)",marginTop:2}}>Take a photo and AI will identify it</div>
        </div>
      </button>

      {/* Stats Row */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:12,marginBottom:28}}>
        {[
          {emoji:"🪨",label:"Rocks Found",value:collection.length,bg:"#FFF5EB",border:"#FFD4A8"},
          {emoji:"🏅",label:"Badges Earned",value:earned.length,bg:"#FFF0F5",border:"#FFBDD6"},
          {emoji:"🌍",label:"Types Found",value:[...new Set(collection.map(c=>c.rockData?.type))].filter(Boolean).length,bg:"#F0F5FF",border:"#BDD6FF"},
        ].map((s,i)=>(
          <div key={i} style={{background:s.bg,border:`2px solid ${s.border}`,borderRadius:20,padding:"18px 16px",textAlign:"center"}}>
            <span style={{fontSize:28,display:"block"}}>{s.emoji}</span>
            <div style={{fontFamily:ff,fontSize:28,fontWeight:700,color:"#3D2C1E",marginTop:4}}>{s.value}</div>
            <div style={{fontFamily:qs,fontSize:11,color:"#A09480",fontWeight:600}}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Rock Types */}
      <h2 style={{fontFamily:ff,fontSize:20,fontWeight:700,color:"#3D2C1E",marginBottom:14}}>🌍 Types of Rocks</h2>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:12,marginBottom:28}}>
        {ROCK_TYPES.map(r=>(
          <div key={r.name} style={{background:"#fff",borderRadius:20,padding:"20px 14px",textAlign:"center",border:`2px solid ${r.color}30`,boxShadow:`0 4px 15px ${r.color}15`,transition:"transform .15s",cursor:"default"}}
            onMouseEnter={e=>e.currentTarget.style.transform="translateY(-4px)"} onMouseLeave={e=>e.currentTarget.style.transform="translateY(0)"}>
            <span style={{fontSize:36,display:"block"}}>{r.emoji}</span>
            <div style={{fontFamily:ff,fontSize:15,fontWeight:700,color:r.color,marginTop:8}}>{r.name}</div>
            <div style={{fontFamily:qs,fontSize:11,color:"#A09480",marginTop:2,fontWeight:500}}>{r.desc}</div>
          </div>
        ))}
      </div>

      {/* Fun Tip */}
      <div style={{background:"linear-gradient(135deg,#E8F4FD,#D5ECFA)",borderRadius:20,padding:"20px 24px",display:"flex",alignItems:"center",gap:16,marginBottom:28,border:"2px solid #B5D9F0"}}>
        <span style={{fontSize:34,animation:"float 4s ease-in-out infinite"}}>💡</span>
        <div>
          <div style={{fontFamily:ff,fontSize:14,fontWeight:700,color:"#2B6CB0"}}>Did you know?</div>
          <div style={{fontFamily:qs,fontSize:13,color:"#3D6B9E",marginTop:2,lineHeight:1.5}}>{TIPS[tipIdx % TIPS.length]}</div>
        </div>
      </div>

      {/* Recent Finds */}
      {collection.length > 0 && (<>
        <h2 style={{fontFamily:ff,fontSize:20,fontWeight:700,color:"#3D2C1E",marginBottom:14}}>🕵️ Recent Finds</h2>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill, minmax(180px, 1fr))",gap:14}}>
          {collection.slice(-6).reverse().map((item,i)=>(
            <div key={item.id||i} style={{background:"#fff",borderRadius:20,overflow:"hidden",border:"2px solid #E8DCC8",boxShadow:"0 4px 15px rgba(0,0,0,.05)",animation:`pop .4s ease ${i*0.08}s both`,cursor:"default"}}>
              <div style={{height:120,background:"linear-gradient(135deg,#E8DCC8,#D4C4A8)",display:"flex",alignItems:"center",justifyContent:"center"}}>
                {item.image?<img src={item.image} alt={item.name} style={{width:"100%",height:"100%",objectFit:"cover"}}/>:<span style={{fontSize:48}}>{item.rockData?.emoji||"🪨"}</span>}
              </div>
              <div style={{padding:"12px 14px"}}>
                <div style={{fontFamily:ff,fontSize:14,fontWeight:700,color:"#3D2C1E"}}>{item.rockData?.emoji} {item.name}</div>
                <div style={{fontFamily:qs,fontSize:11,color:"#A09480",marginTop:2}}>{item.rockData?.type}</div>
              </div>
            </div>
          ))}
        </div>
      </>)}
    </div>
  );
};

// ── Explore Screen ──
const ExploreScreen = ({ tipIdx }) => (
  <div style={{padding:"24px 28px 120px",maxWidth:1024,margin:"0 auto"}}>
    <h1 style={{fontFamily:ff,fontSize:30,fontWeight:700,color:"#3D2C1E",marginBottom:20}}>🗺️ Rock Explorer</h1>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:28}}>
      {ROCK_TYPES.map(r=>(
        <div key={r.name} style={{background:"#fff",borderRadius:24,padding:24,border:`3px solid ${r.color}25`,position:"relative",overflow:"hidden"}}>
          <div style={{position:"absolute",right:-10,top:-10,fontSize:80,opacity:.08}}>{r.emoji}</div>
          <span style={{fontSize:44,display:"block",marginBottom:12}}>{r.emoji}</span>
          <div style={{fontFamily:ff,fontSize:22,fontWeight:700,color:r.color}}>{r.name} Rocks</div>
          <div style={{fontFamily:qs,fontSize:13,color:"#7B6E5E",marginTop:6,lineHeight:1.5}}>
            {r.name==="Igneous"&&"Formed when hot melted rock (magma or lava) cools down and hardens. Like granite and obsidian!"}
            {r.name==="Sedimentary"&&"Made from tiny pieces of rock, sand, and shells that pile up in layers over millions of years. Like sandstone and limestone!"}
            {r.name==="Metamorphic"&&"Rocks that got changed by extreme heat and pressure deep underground. Like marble and slate!"}
            {r.name==="Mineral"&&"Natural crystals that form inside the Earth. They can be sparkly, colorful, and sometimes super rare! Like quartz and amethyst!"}
          </div>
        </div>
      ))}
    </div>
    <h2 style={{fontFamily:ff,fontSize:22,fontWeight:700,color:"#3D2C1E",marginBottom:14}}>💡 Rock Detective Tips</h2>
    <div style={{display:"flex",flexDirection:"column",gap:12}}>
      {TIPS.map((t,i)=>(
        <div key={i} style={{background:"#fff",borderRadius:16,padding:"16px 20px",display:"flex",alignItems:"center",gap:14,border:"2px solid #E8DCC8",animation:`pop .3s ease ${i*0.06}s both`}}>
          <div style={{width:40,height:40,borderRadius:12,background:["#FFE5B4","#D5ECFA","#E8F8E0","#F5E0FF","#FFE0E0","#E0F5FF"][i],display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0}}>
            {["🔍","🧪","✨","🌋","💎","🦴"][i]}
          </div>
          <span style={{fontFamily:qs,fontSize:14,color:"#5C4E3C",fontWeight:500,lineHeight:1.5}}>{t}</span>
        </div>
      ))}
    </div>
  </div>
);

// ── Camera Screen ──
const CameraScreen = ({ setScreen, onImageSelected, apiKey }) => {
  const fileRef = useRef(null);
  return (
    <div style={{position:"fixed",inset:0,background:"linear-gradient(180deg,#2B1E12 0%,#4A3425 100%)",zIndex:200,display:"flex",flexDirection:"column",alignItems:"center",maxWidth:1024,margin:"0 auto"}}>
      <div style={{width:"100%",display:"flex",justifyContent:"space-between",alignItems:"center",padding:"20px 28px"}}>
        <button onClick={()=>setScreen("home")} style={{background:"rgba(255,255,255,.12)",border:"none",borderRadius:14,padding:"10px 18px",cursor:"pointer",display:"flex",alignItems:"center",gap:6}}>
          <span style={{fontSize:18}}>←</span><span style={{fontFamily:ff,fontSize:14,fontWeight:600,color:"#fff"}}>Back</span>
        </button>
        <div style={{fontFamily:ff,fontSize:18,fontWeight:700,color:"#fff"}}>📸 Rock Scanner</div>
        <div style={{width:80}}/>
      </div>
      <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:24,padding:"0 40px"}}>
        <div style={{width:280,height:280,borderRadius:40,background:"rgba(255,255,255,.06)",border:"3px dashed rgba(255,255,255,.2)",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:16}}>
          <span style={{fontSize:72,animation:"float 3s ease-in-out infinite"}}>🔬</span>
          <div style={{fontFamily:qs,fontSize:14,color:"rgba(255,255,255,.5)",textAlign:"center",padding:"0 20px"}}>Point your camera at a rock or choose a photo</div>
        </div>
        {!apiKey && <div style={{background:"rgba(255,200,50,.15)",borderRadius:14,padding:"12px 18px",display:"flex",alignItems:"center",gap:10}}>
          <span>⚠️</span><span style={{fontFamily:qs,fontSize:13,color:"#FFD166"}}>Set up your API key first in Settings!</span>
        </div>}
      </div>
      <input ref={fileRef} type="file" accept="image/*" style={{display:"none"}} onChange={e=>{const f=e.target.files?.[0];if(f){const r=new FileReader();r.onload=ev=>{onImageSelected(ev.target.result);setScreen("crop");};r.readAsDataURL(f);}}}/>
      <div style={{padding:"20px 40px 40px",display:"flex",gap:16,width:"100%",maxWidth:500}}>
        <button onClick={()=>fileRef.current?.click()} style={{flex:1,background:"linear-gradient(135deg,#6BCB77,#44A05A)",border:"none",borderRadius:20,padding:"18px",display:"flex",alignItems:"center",justifyContent:"center",gap:10,cursor:"pointer",boxShadow:"0 6px 20px rgba(107,203,119,.3)"}}>
          <span style={{fontSize:22}}>🖼️</span><span style={{fontFamily:ff,fontSize:16,fontWeight:700,color:"#fff"}}>Choose Photo</span>
        </button>
        <button onClick={()=>fileRef.current?.click()} style={{flex:1,background:"linear-gradient(135deg,#FF8C42,#FF6B4A)",border:"none",borderRadius:20,padding:"18px",display:"flex",alignItems:"center",justifyContent:"center",gap:10,cursor:"pointer",boxShadow:"0 6px 20px rgba(255,107,74,.3)"}}>
          <span style={{fontSize:22}}>📷</span><span style={{fontFamily:ff,fontSize:16,fontWeight:700,color:"#fff"}}>Take Photo</span>
        </button>
      </div>
    </div>
  );
};

// ── Crop Screen ──
const CropScreen = ({ image, setScreen, onConfirm }) => (
  <div style={{position:"fixed",inset:0,background:"linear-gradient(180deg,#2B1E12,#4A3425)",zIndex:200,display:"flex",flexDirection:"column",alignItems:"center",maxWidth:1024,margin:"0 auto"}}>
    <div style={{width:"100%",padding:"20px 28px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
      <button onClick={()=>setScreen("camera")} style={{background:"rgba(255,255,255,.12)",border:"none",borderRadius:14,padding:"10px 18px",cursor:"pointer",fontFamily:ff,fontSize:14,fontWeight:600,color:"#fff"}}>← Back</button>
      <div style={{fontFamily:ff,fontSize:16,fontWeight:700,color:"#fff"}}>Frame Your Rock</div>
      <div style={{width:80}}/>
    </div>
    <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",padding:30}}>
      <div style={{width:360,height:360,position:"relative",borderRadius:24,overflow:"hidden",boxShadow:"0 12px 40px rgba(0,0,0,.4)"}}>
        <img src={image} alt="rock" style={{width:"100%",height:"100%",objectFit:"cover"}}/>
        <div style={{position:"absolute",inset:0,display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gridTemplateRows:"1fr 1fr 1fr"}}>{Array.from({length:9}).map((_,i)=><div key={i} style={{border:".5px solid rgba(255,255,255,.15)"}}/>)}</div>
        {[{top:0,left:0},{top:0,right:0},{bottom:0,left:0},{bottom:0,right:0}].map((pos,i)=>(<div key={i} style={{position:"absolute",...pos,width:28,height:28,borderColor:"#6BCB77",borderStyle:"solid",borderWidth:0,...(pos.top===0?{borderTopWidth:3}:{borderBottomWidth:3}),...(pos.left===0?{borderLeftWidth:3}:{borderRightWidth:3}),borderRadius:pos.top===0&&pos.left===0?8:pos.top===0&&pos.right===0?8:pos.bottom===0&&pos.left===0?8:8}}/>))}
      </div>
    </div>
    <div style={{fontFamily:qs,fontSize:14,color:"rgba(255,255,255,.6)",marginBottom:16,textAlign:"center"}}>Make sure the rock fills the frame!</div>
    <div style={{padding:"0 40px 40px",width:"100%",maxWidth:420}}>
      <button onClick={()=>{onConfirm();setScreen("scanning");}} style={{width:"100%",background:"linear-gradient(135deg,#6BCB77,#44A05A)",border:"none",borderRadius:20,padding:"18px",fontFamily:ff,fontSize:18,fontWeight:700,color:"#fff",cursor:"pointer",boxShadow:"0 6px 20px rgba(107,203,119,.3)",display:"flex",alignItems:"center",justifyContent:"center",gap:10}}>
        <span style={{fontSize:24}}>🔬</span> Identify This Rock!
      </button>
    </div>
  </div>
);

// ── Scanning Screen ──
const ScanningScreen = ({ image, apiKey, modelName, onResult, onError }) => {
  const msgs=["Sending photo to AI...","Looking at colors & patterns...","Checking the mineral database...","Almost there..."];
  const [idx,setIdx]=useState(0);
  const called=useRef(false);
  useEffect(()=>{
    if(called.current)return; called.current=true;
    const iv=setInterval(()=>setIdx(p=>Math.min(p+1,msgs.length-1)),2200);
    identifyRockWithLlama(image,apiKey,modelName).then(r=>{clearInterval(iv);onResult(r);}).catch(e=>{clearInterval(iv);onError(e.message);});
    return()=>clearInterval(iv);
  },[]);
  return(
    <div style={{position:"fixed",inset:0,background:"linear-gradient(180deg,#1A120B,#2B1E12)",zIndex:200,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",maxWidth:1024,margin:"0 auto"}}>
      <style>{`@keyframes rockSpin{0%{transform:rotate(0)}100%{transform:rotate(360deg)}}`}</style>
      <div style={{width:200,height:200,position:"relative",marginBottom:40}}>
        <div style={{position:"absolute",inset:0,border:"3px solid rgba(107,203,119,.15)",borderRadius:"50%",borderTopColor:"#6BCB77",animation:"rockSpin 1.5s linear infinite"}}/>
        <div style={{position:"absolute",inset:12,border:"3px solid rgba(255,209,102,.15)",borderRadius:"50%",borderBottomColor:"#FFD166",animation:"rockSpin 2s linear infinite reverse"}}/>
        <div style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center"}}>
          <span style={{fontSize:64,animation:"pulse 2s ease-in-out infinite"}}>🔬</span>
        </div>
      </div>
      <div style={{fontFamily:ff,fontSize:20,fontWeight:700,color:"#6BCB77",textAlign:"center"}}>{msgs[idx]}</div>
      <div style={{fontFamily:qs,fontSize:13,color:"rgba(255,255,255,.35)",marginTop:8}}>Llama 4 Maverick AI</div>
      <div style={{display:"flex",gap:8,marginTop:20}}>{msgs.map((_,i)=>(<div key={i} style={{width:10,height:10,borderRadius:"50%",background:i<=idx?"#6BCB77":"rgba(255,255,255,.1)",transition:"background .4s"}}/>))}</div>
    </div>
  );
};

// ── Result Screen ──
const ResultScreen = ({ rockData:d, image, setScreen, collection, setCollection, storage }) => {
  const [added,setAdded]=useState(false);
  const [showConfetti,setShowConfetti]=useState(false);
  const addToCollection = async () => {
    const item={id:Date.now().toString(),name:d.name,image,date:new Date().toISOString(),rockData:d};
    const updated=[...collection,item]; setCollection(updated);
    await storage.save("rock-collection",updated);
    setAdded(true); setShowConfetti(true);
    setTimeout(()=>setShowConfetti(false),3000);
  };
  const stars = d.rarityStars || 3;
  return (
    <div style={{position:"fixed",inset:0,background:"#F5EDE0",zIndex:200,overflowY:"auto",maxWidth:1024,margin:"0 auto"}}>
      {/* confetti */}
      {showConfetti&&<div style={{position:"fixed",inset:0,pointerEvents:"none",zIndex:999,overflow:"hidden"}}>{Array.from({length:30}).map((_,i)=>(<div key={i} style={{position:"absolute",top:-20,left:`${Math.random()*100}%`,width:10+Math.random()*8,height:10+Math.random()*8,borderRadius:Math.random()>.5?"50%":"2px",background:["#FF6B4A","#6BCB77","#FFD166","#4ABFFF","#B44AFF","#FF69B4"][i%6],animation:`confettiFall ${2+Math.random()*2}s ease-in ${Math.random()*.8}s forwards`,transform:`rotate(${Math.random()*360}deg)`}}/>))}<style>{`@keyframes confettiFall{to{top:110vh;transform:rotate(720deg)}}`}</style></div>}
      {/* header */}
      <div style={{position:"relative",height:300,overflow:"hidden"}}>
        {image?<img src={image} alt={d.name} style={{width:"100%",height:"100%",objectFit:"cover"}}/>:<div style={{width:"100%",height:"100%",background:"linear-gradient(135deg,#E8DCC8,#D4C4A8)",display:"flex",alignItems:"center",justifyContent:"center"}}><span style={{fontSize:100}}>{d.emoji||"🪨"}</span></div>}
        <div style={{position:"absolute",inset:0,background:"linear-gradient(transparent 50%,rgba(245,237,224,.95) 100%)"}}/>
        <button onClick={()=>setScreen("home")} style={{position:"absolute",top:20,left:20,background:"rgba(255,255,255,.85)",border:"none",borderRadius:14,padding:"10px 16px",cursor:"pointer",fontFamily:ff,fontSize:14,fontWeight:600,color:"#3D2C1E",boxShadow:"0 2px 10px rgba(0,0,0,.1)"}}>← Back</button>
        <div style={{position:"absolute",top:20,right:20,background:d.confidence==="High"?"#6BCB77":d.confidence==="Medium"?"#FFD166":"#FF6B4A",borderRadius:14,padding:"8px 16px",fontFamily:ff,fontSize:13,fontWeight:700,color:"#fff",boxShadow:"0 2px 10px rgba(0,0,0,.15)"}}>{d.confidence||"Best"} Match ✓</div>
      </div>
      {/* body */}
      <div style={{padding:"0 28px 120px",marginTop:-40,position:"relative"}}>
        {/* name card */}
        <div style={{background:"#fff",borderRadius:24,padding:"24px 28px",boxShadow:"0 6px 25px rgba(0,0,0,.08)",marginBottom:20,border:"2px solid #E8DCC8"}}>
          <div style={{display:"flex",alignItems:"center",gap:12}}>
            <span style={{fontSize:40}}>{d.emoji||"🪨"}</span>
            <div>
              <h1 style={{fontFamily:ff,fontSize:28,fontWeight:700,color:"#3D2C1E",margin:0}}>{d.name}</h1>
              <span style={{fontFamily:qs,fontSize:14,color:"#A09480",fontWeight:500}}>{d.type}</span>
            </div>
            <div style={{marginLeft:"auto",display:"flex",gap:2}}>{Array.from({length:5}).map((_,i)=>(<span key={i} style={{fontSize:20,opacity:i<stars?1:.2}}>⭐</span>))}</div>
          </div>
          <div style={{display:"flex",gap:8,marginTop:14,flexWrap:"wrap"}}>
            {(d.tags||[]).map((t,i)=>(<span key={i} style={{background:"#FFF5EB",border:"2px solid #FFE4C4",borderRadius:12,padding:"5px 14px",fontFamily:qs,fontSize:12,fontWeight:600,color:"#C67B1E"}}>{t}</span>))}
          </div>
        </div>
        {/* fun fact */}
        <div style={{background:"linear-gradient(135deg,#FFF9E6,#FFF0CC)",borderRadius:20,padding:"20px 24px",marginBottom:16,border:"2px solid #FFE4A8",display:"flex",gap:14,alignItems:"flex-start"}}>
          <span style={{fontSize:32,flexShrink:0}}>🤯</span>
          <div><div style={{fontFamily:ff,fontSize:15,fontWeight:700,color:"#8B6E1E"}}>Fun Fact!</div><div style={{fontFamily:qs,fontSize:14,color:"#6B5420",marginTop:4,lineHeight:1.6}}>{d.funFact}</div></div>
        </div>
        {/* superpower + how formed */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginBottom:16}}>
          <div style={{background:"#fff",borderRadius:20,padding:"18px 20px",border:"2px solid #E0D0F5"}}>
            <span style={{fontSize:28}}>⚡</span>
            <div style={{fontFamily:ff,fontSize:13,fontWeight:700,color:"#7B4ABA",marginTop:8}}>Superpower</div>
            <div style={{fontFamily:qs,fontSize:13,color:"#5C4E3C",marginTop:4,lineHeight:1.5}}>{d.superpower}</div>
          </div>
          <div style={{background:"#fff",borderRadius:20,padding:"18px 20px",border:"2px solid #B5D9F0"}}>
            <span style={{fontSize:28}}>🌍</span>
            <div style={{fontFamily:ff,fontSize:13,fontWeight:700,color:"#2B6CB0",marginTop:8}}>How It Formed</div>
            <div style={{fontFamily:qs,fontSize:13,color:"#5C4E3C",marginTop:4,lineHeight:1.5}}>{d.howFormed}</div>
          </div>
        </div>
        {/* where + safety */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginBottom:16}}>
          <div style={{background:"#fff",borderRadius:20,padding:"18px 20px",border:"2px solid #C5E8C5"}}>
            <span style={{fontSize:28}}>📍</span>
            <div style={{fontFamily:ff,fontSize:13,fontWeight:700,color:"#3A8A3A",marginTop:8}}>Where to Find</div>
            <div style={{fontFamily:qs,fontSize:13,color:"#5C4E3C",marginTop:4,lineHeight:1.5}}>{d.whereFound}</div>
          </div>
          <div style={{background:"#fff",borderRadius:20,padding:"18px 20px",border:"2px solid #FFD4A8"}}>
            <span style={{fontSize:28}}>🛡️</span>
            <div style={{fontFamily:ff,fontSize:13,fontWeight:700,color:"#C67B1E",marginTop:8}}>Safety Tip</div>
            <div style={{fontFamily:qs,fontSize:13,color:"#5C4E3C",marginTop:4,lineHeight:1.5}}>{d.safetyTip}</div>
          </div>
        </div>
        {/* science card */}
        <div style={{background:"#fff",borderRadius:20,padding:"20px 24px",border:"2px solid #E8DCC8",marginBottom:20}}>
          <div style={{fontFamily:ff,fontSize:16,fontWeight:700,color:"#3D2C1E",marginBottom:14}}>🔬 Science Stuff</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            {Object.entries({Hardness:d.hardness,Luster:d.luster,Streak:d.streak,Crystal:d.crystal,Formula:d.formula,Colors:(d.colors||[]).join(", ")}).filter(([,v])=>v&&v!=="N/A").map(([k,v])=>(
              <div key={k} style={{background:"#FAFAF5",borderRadius:12,padding:"10px 14px"}}>
                <div style={{fontFamily:qs,fontSize:11,color:"#A09480",fontWeight:600}}>{k}</div>
                <div style={{fontFamily:ff,fontSize:14,fontWeight:600,color:"#3D2C1E",marginTop:2}}>{v}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* bottom bar */}
      <div style={{position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:1024,background:"linear-gradient(transparent,#F5EDE0 30%)",padding:"24px 28px 28px",display:"flex",gap:12}}>
        <button onClick={()=>setScreen("camera")} style={{width:56,height:56,borderRadius:18,background:"#fff",border:"2px solid #E8DCC8",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",fontSize:24,flexShrink:0}}>📸</button>
        <button onClick={addToCollection} disabled={added} style={{flex:1,background:added?"linear-gradient(135deg,#6BCB77,#44A05A)":"linear-gradient(135deg,#FF8C42,#FF6B4A)",border:"none",borderRadius:18,padding:"16px",fontFamily:ff,fontSize:17,fontWeight:700,color:"#fff",cursor:"pointer",boxShadow:added?"0 6px 20px rgba(107,203,119,.3)":"0 6px 20px rgba(255,107,74,.3)",display:"flex",alignItems:"center",justifyContent:"center",gap:10,transition:"all .3s"}}>
          {added?<><span>✅</span> Added to My Rocks!</>:<><span>🎒</span> Add to My Collection!</>}
        </button>
      </div>
    </div>
  );
};

// ── Error Screen ──
const ErrorScreen = ({ error, setScreen }) => (
  <div style={{position:"fixed",inset:0,background:"#F5EDE0",zIndex:200,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",maxWidth:1024,margin:"0 auto",padding:40}}>
    <span style={{fontSize:72,marginBottom:20}}>😕</span>
    <h2 style={{fontFamily:ff,fontSize:22,fontWeight:700,color:"#3D2C1E",marginBottom:8,textAlign:"center"}}>Oops! Something went wrong</h2>
    <p style={{fontFamily:qs,fontSize:14,color:"#A09480",textAlign:"center",lineHeight:1.6,marginBottom:6,maxWidth:400}}>{error}</p>
    <p style={{fontFamily:qs,fontSize:13,color:"#C0B098",textAlign:"center",marginBottom:28}}>Check your API key in Settings and try again!</p>
    <div style={{display:"flex",gap:12}}>
      <button onClick={()=>setScreen("settings")} style={{background:"#fff",border:"2px solid #E8DCC8",borderRadius:16,padding:"14px 28px",fontFamily:ff,fontSize:15,fontWeight:600,color:"#3D2C1E",cursor:"pointer"}}>⚙️ Settings</button>
      <button onClick={()=>setScreen("camera")} style={{background:"linear-gradient(135deg,#6BCB77,#44A05A)",border:"none",borderRadius:16,padding:"14px 28px",fontFamily:ff,fontSize:15,fontWeight:700,color:"#fff",cursor:"pointer"}}>📸 Try Again</button>
    </div>
  </div>
);

// ── Collection Screen ──
const CollectionScreen = ({ collection, setScreen, setDetailItem }) => (
  <div style={{padding:"24px 28px 120px",maxWidth:1024,margin:"0 auto"}}>
    <h1 style={{fontFamily:ff,fontSize:30,fontWeight:700,color:"#3D2C1E",marginBottom:6}}>🎒 My Rock Collection</h1>
    <p style={{fontFamily:qs,fontSize:14,color:"#A09480",marginBottom:24}}>{collection.length} rock{collection.length!==1?"s":""} found so far!</p>
    {collection.length===0?(
      <div style={{textAlign:"center",padding:"60px 20px"}}>
        <span style={{fontSize:80,display:"block",marginBottom:16,animation:"float 3s ease-in-out infinite"}}>🪨</span>
        <h3 style={{fontFamily:ff,fontSize:22,fontWeight:700,color:"#A09480"}}>No rocks yet!</h3>
        <p style={{fontFamily:qs,fontSize:14,color:"#C0B098",marginTop:6}}>Go outside and scan your first rock!</p>
        <button onClick={()=>setScreen("camera")} style={{marginTop:24,background:"linear-gradient(135deg,#6BCB77,#44A05A)",border:"none",borderRadius:20,padding:"16px 36px",fontFamily:ff,fontSize:16,fontWeight:700,color:"#fff",cursor:"pointer",boxShadow:"0 6px 20px rgba(107,203,119,.3)"}}>📸 Scan a Rock!</button>
      </div>
    ):(
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill, minmax(200px, 1fr))",gap:16}}>
        {collection.map((item,i)=>(
          <button key={item.id||i} onClick={()=>{setDetailItem(item);setScreen("detail");}} style={{background:"#fff",borderRadius:22,overflow:"hidden",border:"2px solid #E8DCC8",boxShadow:"0 4px 15px rgba(0,0,0,.05)",cursor:"pointer",textAlign:"left",animation:`pop .4s ease ${i*0.05}s both`,transition:"transform .15s"}}
            onMouseEnter={e=>e.currentTarget.style.transform="translateY(-4px)"} onMouseLeave={e=>e.currentTarget.style.transform="translateY(0)"}>
            <div style={{height:140,background:"linear-gradient(135deg,#E8DCC8,#D4C4A8)",display:"flex",alignItems:"center",justifyContent:"center"}}>
              {item.image?<img src={item.image} alt={item.name} style={{width:"100%",height:"100%",objectFit:"cover"}}/>:<span style={{fontSize:52}}>{item.rockData?.emoji||"🪨"}</span>}
            </div>
            <div style={{padding:"14px 16px"}}>
              <div style={{fontFamily:ff,fontSize:15,fontWeight:700,color:"#3D2C1E"}}>{item.rockData?.emoji||"🪨"} {item.name}</div>
              <div style={{fontFamily:qs,fontSize:12,color:"#A09480",marginTop:3}}>{item.rockData?.type}</div>
              <div style={{fontFamily:qs,fontSize:11,color:"#C0B098",marginTop:4}}>{new Date(item.date).toLocaleDateString()}</div>
              <div style={{display:"flex",gap:2,marginTop:6}}>{Array.from({length:5}).map((_,j)=>(<span key={j} style={{fontSize:12,opacity:j<(item.rockData?.rarityStars||3)?1:.2}}>⭐</span>))}</div>
            </div>
          </button>
        ))}
      </div>
    )}
  </div>
);

// ── Detail Screen ──
const DetailScreen = ({ item, setScreen }) => {
  const d=item?.rockData||{};
  const download=()=>{if(item?.image){const a=document.createElement("a");a.href=item.image;a.download=`${d.name||"rock"}.jpg`;a.click();}};
  return (
    <div style={{position:"fixed",inset:0,background:"#F5EDE0",zIndex:200,overflowY:"auto",maxWidth:1024,margin:"0 auto"}}>
      <div style={{padding:"20px 28px",display:"flex",alignItems:"center",gap:12}}>
        <button onClick={()=>setScreen("collection")} style={{background:"#fff",border:"2px solid #E8DCC8",borderRadius:14,padding:"10px 16px",cursor:"pointer",fontFamily:ff,fontSize:14,fontWeight:600,color:"#3D2C1E"}}>← Back</button>
      </div>
      <div style={{padding:"0 28px 40px"}}>
        <div style={{background:"#fff",borderRadius:24,overflow:"hidden",marginBottom:20,border:"2px solid #E8DCC8",boxShadow:"0 6px 25px rgba(0,0,0,.06)"}}>
          <div style={{height:300,position:"relative"}}>{item?.image?<img src={item.image} alt={d.name} style={{width:"100%",height:"100%",objectFit:"cover"}}/>:<div style={{width:"100%",height:"100%",background:"linear-gradient(135deg,#E8DCC8,#D4C4A8)",display:"flex",alignItems:"center",justifyContent:"center"}}><span style={{fontSize:80}}>{d.emoji||"🪨"}</span></div>}</div>
          <div style={{padding:24,textAlign:"center"}}>
            <h2 style={{fontFamily:ff,fontSize:26,fontWeight:700,color:"#3D2C1E",margin:0}}>{d.emoji} {d.name}</h2>
            <div style={{fontFamily:qs,fontSize:14,color:"#A09480",marginTop:4}}>{d.type}</div>
            {d.funFact&&<div style={{fontFamily:qs,fontSize:14,color:"#6B5420",marginTop:12,background:"#FFF9E6",borderRadius:12,padding:"12px 16px",border:"1px solid #FFE4A8",lineHeight:1.5}}>🤯 {d.funFact}</div>}
          </div>
        </div>
        <div style={{display:"flex",gap:12}}>
          <button onClick={download} style={{flex:1,background:"#fff",border:"2px solid #E8DCC8",borderRadius:18,padding:"16px",fontFamily:ff,fontSize:15,fontWeight:600,color:"#3D2C1E",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>💾 Download</button>
          <button style={{flex:1,background:"#fff",border:"2px solid #E8DCC8",borderRadius:18,padding:"16px",fontFamily:ff,fontSize:15,fontWeight:600,color:"#3D2C1E",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>📤 Share</button>
        </div>
      </div>
    </div>
  );
};

// ── Badges Screen ──
const BadgesScreen = ({ collection }) => {
  const count = collection.length;
  return (
    <div style={{padding:"24px 28px 120px",maxWidth:1024,margin:"0 auto"}}>
      <h1 style={{fontFamily:ff,fontSize:30,fontWeight:700,color:"#3D2C1E",marginBottom:6}}>🏅 My Badges</h1>
      <p style={{fontFamily:qs,fontSize:14,color:"#A09480",marginBottom:24}}>Collect more rocks to unlock badges!</p>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
        {ACHIEVEMENTS.map((a,i)=>{
          const earned = count >= a.need;
          return (
            <div key={a.id} style={{background:earned?"#fff":"#F5F0E8",borderRadius:24,padding:24,textAlign:"center",border:earned?"3px solid #FFD166":"3px dashed #D4C4A8",boxShadow:earned?"0 6px 25px rgba(255,209,102,.2)":"none",opacity:earned?1:.55,animation:earned?`pop .4s ease ${i*.1}s both`:"none",transition:"all .3s"}}>
              <span style={{fontSize:52,display:"block",filter:earned?"none":"grayscale(1)"}}>{a.emoji}</span>
              <div style={{fontFamily:ff,fontSize:18,fontWeight:700,color:earned?"#3D2C1E":"#A09480",marginTop:10}}>{a.name}</div>
              <div style={{fontFamily:qs,fontSize:13,color:earned?"#8B6E3E":"#C0B098",marginTop:4}}>{a.desc}</div>
              {!earned&&<div style={{fontFamily:qs,fontSize:12,color:"#D4C4A8",marginTop:8,background:"#EDE6D9",borderRadius:10,padding:"4px 10px",display:"inline-block"}}>{a.need - count} more to go!</div>}
              {earned&&<div style={{fontFamily:ff,fontSize:13,color:"#6BCB77",marginTop:8,fontWeight:600}}>✅ Unlocked!</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ── Settings Screen ──
const SettingsScreen = ({ apiKey, setApiKey, modelName, setModelName, onSave, onClose }) => {
  const [key,setKey]=useState(apiKey||""); const [model,setModel]=useState(modelName||"Llama-4-Maverick-17B-128E-Instruct-FP8");
  return (
    <div style={{position:"fixed",inset:0,background:"#F5EDE0",zIndex:300,overflowY:"auto",maxWidth:1024,margin:"0 auto",padding:"24px 28px 40px"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:28}}>
        <h2 style={{fontFamily:ff,fontSize:26,fontWeight:700,color:"#3D2C1E"}}>⚙️ Settings</h2>
        {onClose&&<button onClick={onClose} style={{background:"#fff",border:"2px solid #E8DCC8",borderRadius:14,padding:"10px 18px",cursor:"pointer",fontFamily:ff,fontSize:14,fontWeight:600,color:"#3D2C1E"}}>✕ Close</button>}
      </div>
      <div style={{background:"#fff",borderRadius:24,padding:28,border:"2px solid #E8DCC8",marginBottom:20}}>
        <label style={{display:"block",fontFamily:ff,fontSize:14,fontWeight:700,color:"#C67B1E",marginBottom:8}}>🔑 LLAMA_API_KEY</label>
        <input value={key} onChange={e=>setKey(e.target.value)} placeholder="Paste your Llama API key here"
          style={{width:"100%",background:"#FAFAF5",border:"2px solid #E8DCC8",borderRadius:14,padding:"14px 16px",color:"#3D2C1E",fontSize:15,fontFamily:qs,outline:"none",boxSizing:"border-box"}}/>
        <p style={{fontFamily:qs,fontSize:12,color:"#A09480",marginTop:6}}>Get your key from llama.developer.meta.com</p>
      </div>
      <div style={{background:"#fff",borderRadius:24,padding:28,border:"2px solid #E8DCC8",marginBottom:28}}>
        <label style={{display:"block",fontFamily:ff,fontSize:14,fontWeight:700,color:"#C67B1E",marginBottom:8}}>🧠 LLAMA_MODEL</label>
        <input value={model} onChange={e=>setModel(e.target.value)}
          style={{width:"100%",background:"#FAFAF5",border:"2px solid #E8DCC8",borderRadius:14,padding:"14px 16px",color:"#3D2C1E",fontSize:14,fontFamily:"monospace",outline:"none",boxSizing:"border-box"}}/>
      </div>
      <button onClick={()=>{setApiKey(key);setModelName(model);onSave(key,model);}} disabled={!key.trim()}
        style={{width:"100%",background:key.trim()?"linear-gradient(135deg,#6BCB77,#44A05A)":"#D4C4A8",border:"none",borderRadius:18,padding:"18px",fontFamily:ff,fontSize:17,fontWeight:700,color:key.trim()?"#fff":"#A09480",cursor:"pointer",boxShadow:key.trim()?"0 6px 20px rgba(107,203,119,.3)":"none",transition:"all .2s"}}>
        Save & Start Exploring! 🚀
      </button>
      <div style={{marginTop:24,background:"linear-gradient(135deg,#E8F4FD,#D5ECFA)",borderRadius:20,padding:"20px 24px",border:"2px solid #B5D9F0"}}>
        <div style={{fontFamily:ff,fontSize:15,fontWeight:700,color:"#2B6CB0",marginBottom:6}}>🧠 Powered by Llama 4 Maverick</div>
        <div style={{fontFamily:qs,fontSize:13,color:"#3D6B9E",lineHeight:1.6}}>This app uses Meta's AI to look at your rock photos and tell you exactly what kind of rock it is — plus fun facts, where to find more, and cool science info!</div>
      </div>
    </div>
  );
};

/* ============================================================
   MAIN APP
   ============================================================ */
export default function RockStarApp() {
  const [screen,setScreen]=useState("home");
  const [currentImage,setCurrentImage]=useState(null);
  const [rockData,setRockData]=useState(null);
  const [collection,setCollection]=useState([]);
  const [detailItem,setDetailItem]=useState(null);
  const [apiKey,setApiKey]=useState("");
  const [modelName,setModelName]=useState("Llama-4-Maverick-17B-128E-Instruct-FP8");
  const [apiError,setApiError]=useState(null);
  const [tipIdx]=useState(Math.floor(Math.random()*TIPS.length));
  const storage=useStorage();

  useEffect(()=>{(async()=>{
    const s=await storage.load("rock-collection"); if(s&&Array.isArray(s))setCollection(s);
    const k=await storage.load("llama-api-key"); if(k)setApiKey(k);
    const m=await storage.load("llama-model"); if(m)setModelName(m);
  })();},[]);

  const handleSaveSettings=async(k,m)=>{await storage.save("llama-api-key",k);await storage.save("llama-model",m);setScreen("home");};
  const handleImageSelected=(img)=>{setCurrentImage(img);setRockData(null);setApiError(null);};
  const goCamera=()=>{if(!apiKey.trim()){setScreen("settings");return;}setScreen("camera");};

  const navScreen=(s)=>{if(s==="camera")goCamera();else setScreen(s);};
  const showNav=["home","explore","collection","badges"].includes(screen);

  return (
    <div style={{minHeight:"100vh",background:"#F5EDE0",position:"relative"}}>
      <style>{CSS}</style>
      {screen==="home"&&<HomeScreen setScreen={navScreen} collection={collection} apiKey={apiKey} tipIdx={tipIdx}/>}
      {screen==="explore"&&<ExploreScreen tipIdx={tipIdx}/>}
      {screen==="camera"&&<CameraScreen setScreen={setScreen} onImageSelected={handleImageSelected} apiKey={apiKey}/>}
      {screen==="crop"&&<CropScreen image={currentImage} setScreen={setScreen} onConfirm={()=>{}}/>}
      {screen==="scanning"&&<ScanningScreen image={currentImage} apiKey={apiKey} modelName={modelName} onResult={r=>{setRockData(r);setScreen("result");}} onError={e=>{setApiError(e);setScreen("error");}}/>}
      {screen==="result"&&rockData&&<ResultScreen rockData={rockData} image={currentImage} setScreen={navScreen} collection={collection} setCollection={setCollection} storage={storage}/>}
      {screen==="error"&&<ErrorScreen error={apiError} setScreen={navScreen}/>}
      {screen==="collection"&&<CollectionScreen collection={collection} setScreen={navScreen} setDetailItem={setDetailItem}/>}
      {screen==="detail"&&<DetailScreen item={detailItem} setScreen={navScreen}/>}
      {screen==="badges"&&<BadgesScreen collection={collection}/>}
      {screen==="settings"&&<SettingsScreen apiKey={apiKey} setApiKey={setApiKey} modelName={modelName} setModelName={setModelName} onSave={handleSaveSettings} onClose={apiKey.trim()?()=>setScreen("home"):null}/>}
      {showNav&&<NavBar active={screen} setScreen={navScreen} rockCount={collection.length}/>}
    </div>
  );
}
