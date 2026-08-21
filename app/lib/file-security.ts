import { normalizeFilename } from "./server/request-security";

const allowed:Record<string,{extensions:string[];signatures:number[][]}>={
 "image/jpeg":{extensions:["jpg","jpeg"],signatures:[[0xff,0xd8,0xff]]},
 "image/png":{extensions:["png"],signatures:[[0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]]},
 "image/webp":{extensions:["webp"],signatures:[[0x52,0x49,0x46,0x46]]},
 "application/pdf":{extensions:["pdf"],signatures:[[0x25,0x50,0x44,0x46,0x2d]]},
};
export type FileInspection={ok:true;filename:string;mimeType:keyof typeof allowed}|{ok:false;reason:string};
export function inspectEvidenceFile(filename:string,claimedMime:string,bytes:Uint8Array,maxBytes=10*1024*1024):FileInspection{
 if(bytes.byteLength<4||bytes.byteLength>maxBytes)return{ok:false,reason:"File size is not allowed."};
 const safe=normalizeFilename(filename),parts=safe.toLowerCase().split(".");if(parts.length!==2)return{ok:false,reason:"Use one supported file extension."};
 const rule=allowed[claimedMime];if(!rule||!rule.extensions.includes(parts[1]))return{ok:false,reason:"File extension and media type do not match."};
 const headerMatches=rule.signatures.some((signature)=>signature.every((byte,index)=>bytes[index]===byte));
 const webp=claimedMime==="image/webp"&&bytes.length>=12&&String.fromCharCode(...bytes.slice(8,12))==="WEBP";
 if(!headerMatches||(claimedMime==="image/webp"&&!webp))return{ok:false,reason:"File contents do not match the supported media type."};
 return{ok:true,filename:safe,mimeType:claimedMime};
}
export function evidenceStorageKey(organizationId:string,apprenticeshipId:string,entryId:string,randomId:string,filename:string){return`${organizationId}/${apprenticeshipId}/${entryId}/${randomId}-${normalizeFilename(filename)}`}
