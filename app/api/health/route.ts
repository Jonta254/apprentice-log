import { hasSupabaseConfiguration } from "../../lib/server/env";
import { privateJson } from "../../lib/server/request-security";
export async function GET(){const configured=hasSupabaseConfiguration();return privateJson({status:configured?"ready":"degraded",serverPersistence:configured,timestamp:new Date().toISOString()},{status:configured?200:503})}
