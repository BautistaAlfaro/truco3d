export default function Loading() {
  return (
    <div role="status" aria-live="polite" aria-label="Cargando Liar's Truco"
      style={{minHeight:"100vh",background:"#100b08",color:"#f2dfbe",display:"grid",placeItems:"center",padding:24,textAlign:"center",fontFamily:"Arial,sans-serif"}}>
      <div>
        <p style={{color:"#db9e63",letterSpacing:5,fontSize:13,marginBottom:20}}>LIAR&apos;S TRUCO</p>
        <p style={{fontSize:"clamp(23px,5vw,44px)",fontWeight:800,margin:0}}>PREPARANDO LA MESA...</p>
        <p style={{marginTop:16,fontSize:13,color:"#bba48c"}}>Acomodando las cartas para la próxima mano.</p>
      </div>
    </div>
  );
}
