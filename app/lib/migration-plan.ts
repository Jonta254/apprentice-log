import { z } from "zod";
import { DATA_SCHEMA_VERSION, type AppDataEnvelope, type WorkEntry } from "./data-model";

export const migrationTargetSchema=z.object({organizationId:z.string().uuid(),apprenticeshipId:z.string().uuid(),batchId:z.string().uuid()});
export type MigrationTarget=z.infer<typeof migrationTargetSchema>;
export type MigrationEntry={localId:string;entry:WorkEntry;productionStatus:"draft"|"submitted"|"returned";legacyAcknowledgements:number;requiresReverification:boolean};
export type MigrationPlan={schemaVersion:number;entries:MigrationEntry[];counts:{entries:number;competencyMappings:number;evidenceReferences:number;legacyAcknowledgements:number};warnings:string[]};

export function createMigrationPlan(data:AppDataEnvelope):MigrationPlan{
 const entries=data.entries.map((entry)=>{const legacyAcknowledgements=entry.reviews.filter((review)=>review.decision==="approved").length;return{localId:entry.id,entry,productionStatus:entry.status==="draft"?"draft":entry.status==="returned"?"returned":"submitted",legacyAcknowledgements,requiresReverification:legacyAcknowledgements>0} satisfies MigrationEntry});
 const legacyAcknowledgements=entries.reduce((sum,item)=>sum+item.legacyAcknowledgements,0);
 return{schemaVersion:DATA_SCHEMA_VERSION,entries,counts:{entries:entries.length,competencyMappings:entries.reduce((sum,item)=>sum+new Set(item.entry.competencyIds).size,0),evidenceReferences:entries.reduce((sum,item)=>sum+item.entry.evidence.length,0),legacyAcknowledgements},warnings:[...(legacyAcknowledgements?[`${legacyAcknowledgements} local supervisor acknowledgement(s) will require authenticated re-verification.`]:[]),...(data.entries.some((entry)=>entry.evidence.length)?["Local evidence references do not upload binary files."]:[])]};
}

export function stableMigrationBatchInput(plan:MigrationPlan,target:MigrationTarget){return JSON.stringify({schemaVersion:plan.schemaVersion,target,entries:plan.entries.map(({localId,entry,productionStatus})=>({localId,updatedAt:entry.updatedAt,contentVersion:entry.contentVersion,productionStatus}))});}
