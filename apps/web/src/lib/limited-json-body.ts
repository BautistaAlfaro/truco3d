export class RequestBodyTooLargeError extends Error {
  constructor() { super("Request body exceeds configured limit"); this.name="RequestBodyTooLargeError"; }
}

/** Bound uploads even when a client omits or falsifies Content-Length. */
export async function readLimitedJsonBody(request: Request, maxBytes=8192): Promise<unknown> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) throw new Error("Invalid request body budget");
  const reader=request.body?.getReader();
  if (!reader) throw new SyntaxError("Missing request body");
  let total=0;
  const chunks: Uint8Array[]=[];
  try {
    while(true) {
      const {value,done}=await reader.read();
      if(done) break;
      total+=value.byteLength;
      if(total>maxBytes) {
        await reader.cancel("Request too large").catch(()=>undefined);
        throw new RequestBodyTooLargeError();
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes=new Uint8Array(total);
  let offset=0;
  for(const chunk of chunks) {bytes.set(chunk,offset);offset+=chunk.byteLength;}
  return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
}
