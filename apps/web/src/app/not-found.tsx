import Link from "next/link";

export default function NotFound() {
  return (
    <main style={{minHeight:"100vh",display:"flex",justifyContent:"center",alignItems:"center",padding:"32px 20px",background:"radial-gradient(circle at center,#2a1910,#090a09 72%)",color:"#f4e3c6",textAlign:"center",fontFamily:"Arial,sans-serif"}}>
      <div style={{maxWidth:600}}>
        <p style={{fontSize:14,letterSpacing:5,color:"#d99856"}}>ERROR 404 · LIAR&apos;S TRUCO</p>
        <h1 style={{fontSize:"clamp(46px,8vw,86px)",lineHeight:1,fontWeight:900,margin:"25px 0"}}>ESA MESA NO EXISTE.</h1>
        <p style={{fontSize:17,lineHeight:1.6,color:"#c8b49b"}}>Parece que alguien se llevó las cartas antes de empezar. Volvé a la pulpería y elegí una mesa real.</p>
        <Link href="/" style={{display:"inline-block",padding:"17px 28px",background:"#e8a363",color:"#211308",textDecoration:"none",fontWeight:800,marginTop:30}}>VOLVER A LA PULPERÍA</Link>
      </div>
    </main>
  );
}
