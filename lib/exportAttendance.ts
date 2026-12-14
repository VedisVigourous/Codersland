import ExcelJS from "exceljs";

export interface ExportAttendanceTeam {
  id: string;
  teamName: string;
  clubName: string;
  members?: Array<{
    name: string;
    domain: string;
    isLeader: boolean;
  }>;
}

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: "FF94A3B8" } },
  left: { style: "thin", color: { argb: "FF94A3B8" } },
  bottom: { style: "thin", color: { argb: "FF94A3B8" } },
  right: { style: "thin", color: { argb: "FF94A3B8" } },
};

const ABSENT_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FFFEE2E2" },
};

const PRESENT_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FFF0FDF4" },
};

const HEADER_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FF7F1D1D" },
};

const SUMMARY_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FFF8FAFC" },
};

export async function exportAttendanceWorkbook(
  teams: ExportAttendanceTeam[],
  attendance: Record<string, boolean[]>
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Technovation · Coderlands 2026";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Attendance", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  sheet.columns = [
    { header: "Team Name", key: "teamName", width: 24 },
    { header: "All Present", key: "allPresent", width: 12 },
    { header: "Member 1", key: "m1", width: 22 },
    { header: "P/A", key: "s1", width: 8 },
    { header: "Member 2", key: "m2", width: 22 },
    { header: "P/A", key: "s2", width: 8 },
    { header: "Member 3", key: "m3", width: 22 },
    { header: "P/A", key: "s3", width: 8 },
    { header: "Member 4", key: "m4", width: 22 },
    { header: "P/A", key: "s4", width: 8 },
    { header: "Total", key: "total", width: 10 },
  ];

  // Style header row
  const headerRow = sheet.getRow(1);
  headerRow.height = 26;
  headerRow.eachCell((cell) => {
    cell.fill = HEADER_FILL;
    cell.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = THIN_BORDER;
  });

  let grandPresent = 0;
  let grandTotal = 0;
  let fullTeams = 0;

  teams.forEach((team) => {
    const members = team.members || [];
    const checks = attendance[team.id] || members.map(() => false);
    const memberCount = Math.max(members.length, 4);
    const allPresent = members.length > 0 && members.every((_, idx) => Boolean(checks[idx]));
    const presentCount = members.filter((_, idx) => Boolean(checks[idx])).length;

    grandPresent += presentCount;
    grandTotal += members.length;
    if (allPresent) fullTeams += 1;

    const getName = (idx: number) => members[idx]?.name?.trim() || "—";
    const getMark = (idx: number) => {
      if (!members[idx]) return "—";
      return checks[idx] ? "✓" : "✗";
    };

    const row = sheet.addRow([
      team.teamName,
      allPresent ? "✓" : "—",
      getName(0),
      getMark(0),
      getName(1),
      getMark(1),
      getName(2),
      getMark(2),
      getName(3),
      getMark(3),
      `${presentCount}/${members.length || 4}`,
    ]);
    row.height = 22;

    // Style every cell with borders + conditional formatting
    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      cell.border = THIN_BORDER;
      cell.font = { name: "Calibri", size: 10, color: { argb: "FF0F172A" } };
      cell.alignment = {
        vertical: "middle",
        horizontal: colNumber === 1 || colNumber === 3 || colNumber === 5 || colNumber === 7 || colNumber === 9 ? "left" : "center",
      };
    });

    // Team Name bold
    row.getCell(1).font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF0F172A" } };

    // All Present cell
    const allCell = row.getCell(2);
    if (allPresent) {
      allCell.fill = PRESENT_FILL;
      allCell.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FF166534" } };
    } else if (presentCount === 0 && members.length > 0) {
      allCell.fill = ABSENT_FILL;
      allCell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF991B1B" } };
    }

    // Style each Member + Status pair (cols 3/4, 5/6, 7/8, 9/10)
    for (let i = 0; i < 4; i++) {
      const nameCol = 3 + i * 2;
      const statusCol = nameCol + 1;
      const nameCell = row.getCell(nameCol);
      const statusCell = row.getCell(statusCol);

      if (i >= members.length) continue;

      const isPresent = Boolean(checks[i]);
      if (isPresent) {
        statusCell.fill = PRESENT_FILL;
        statusCell.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FF166534" } };
      } else {
        // Light red filled cell for absent student & status
        nameCell.fill = ABSENT_FILL;
        nameCell.font = { name: "Calibri", size: 10, color: { argb: "FF991B1B" } };
        statusCell.fill = ABSENT_FILL;
        statusCell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF991B1B" } };
      }
    }

    // Total cell
    const totalCell = row.getCell(11);
    totalCell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF334155" } };
    if (presentCount === memberCount && memberCount > 0) {
      totalCell.fill = PRESENT_FILL;
      totalCell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF166534" } };
    } else if (presentCount === 0 && members.length > 0) {
      totalCell.fill = ABSENT_FILL;
      totalCell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF991B1B" } };
    }
  });

  // Summary Footer Row
  const summaryRow = sheet.addRow([
    `TOTAL (${teams.length} Teams)`,
    `${fullTeams} Full`,
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    `${grandPresent}/${grandTotal}`,
  ]);
  summaryRow.height = 24;
  summaryRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
    cell.fill = SUMMARY_FILL;
    cell.border = THIN_BORDER;
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF0F172A" } };
    cell.alignment = {
      vertical: "middle",
      horizontal: colNumber === 1 ? "left" : "center",
    };
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `Coderlands_Attendance_${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
