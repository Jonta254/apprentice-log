import { describe, expect, it } from "vitest";
import { createEmptyEnvelope, type WorkEntry } from "../app/lib/data-model";
import { csvCell, displayReportDate, localCalendarDate, entriesForReport, reportCompetencyTotals, reportDateRange } from "../app/lib/reporting";
function entry(id:string,workDate:string,status:WorkEntry["status"],competencyIds:string[]=[]):WorkEntry{return{id,reference:id,workDate,task:"Task",site:"Site",durationMinutes:90,category:"Technical",classification:"on-the-job",responsibility:"Worked safely",methods:"Tools",safety:"Isolation",learning:"Learning",challenge:"",resolution:"",improvement:"",supportRequired:false,notes:"",competencyIds,evidence:[],status,contentVersion:1,history:[],reviews:[],createdAt:`${workDate}T08:00:00.000Z`,updatedAt:`${workDate}T09:00:00.000Z`}}
describe("portable report output", () => {
  it.each(["=1+1", "+123", "-123", "@SUM(A1)", "  =1+1", "\tvalue", "\rvalue", "\nvalue", "＝1+1"])("escapes formula-like text: %j", (value) => {
    expect(csvCell(value)).toBe(`"'${value}"`);
  });
  it("keeps normal numbers, Unicode and quotes intact", () => {
    expect(csvCell(90)).toBe('"90"');
    expect(csvCell('Kisii, "site"')).toBe('"Kisii, ""site"""');
    expect(csvCell(undefined)).toBe('""');
    expect(csvCell('Māori')).toBe('"Māori"');
  });
  it("uses the local calendar date, not the UTC timestamp date", () => {
    expect(localCalendarDate(new Date(2026, 11, 31, 23, 59))).toBe("2026-12-31");
  });
  it("handles imported calendar dates that would otherwise crash a report", () => {
    expect(displayReportDate("2026-99-01")).toBe("Invalid date");
    expect(displayReportDate("2026-02-31")).toBe("Invalid date");
    expect(displayReportDate("2026-12-31")).toBe("31 Dec 2026");
    expect(displayReportDate("")).toBe("Not set");
  });
});
describe("reporting",()=>{const entries=[entry("AL-2","2026-08-22","approved",["competency-el-install"]),entry("AL-1","2026-08-21","draft")];it("filters a day without mutation",()=>{expect(entriesForReport(entries,"day","2026-08-21","all").map((item)=>item.id)).toEqual(["AL-1"]);expect(entries.map((item)=>item.id)).toEqual(["AL-2","AL-1"])});it("filters status",()=>expect(entriesForReport(entries,"full","","approved").map((item)=>item.id)).toEqual(["AL-2"]));it("reports ranges",()=>{expect(reportDateRange(entries)).toBe("2026-08-21 to 2026-08-22");expect(reportDateRange([])).toBe("No entries in this selection")});it("totals competencies",()=>expect(reportCompetencyTotals(createEmptyEnvelope(),entries)).toEqual([expect.objectContaining({code:"EL-INSTALL",entryCount:1,minutes:90})]))});
