// Excel (.xlsx) / CSV পড়া ও লেখার সহায়ক (শুধু ব্রাউজারে, প্রয়োজনে লোড হয়)

let xlsxPromise = null;
export const loadXlsx = () => {
  if (!xlsxPromise) xlsxPromise = import("xlsx");
  return xlsxPromise;
};

// rows: [{ "বাংলা হেডার": মান, ... }] → .xlsx ডাউনলোড
export async function downloadXlsx(rows, filename, sheetName = "তথ্য") {
  const XLSX = await loadXlsx();
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  XLSX.writeFile(workbook, filename);
}

// .xlsx/.csv ফাইল → প্রথম শিটের সারিগুলো (হেডার অনুযায়ী অবজেক্ট)
export async function readSpreadsheet(file) {
  const XLSX = await loadXlsx();
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  return XLSX.utils.sheet_to_json(sheet, { defval: "" });
}

// সারি থেকে বাংলা/ইংরেজি যেকোনো হেডারে মান খোঁজা
export const pick = (row, aliases) => {
  for (const alias of aliases) {
    if (row[alias] !== undefined && String(row[alias]).trim() !== "") {
      return String(row[alias]).trim();
    }
  }
  return "";
};

// bulk আমদানির উত্তরে inserted/skipped সংখ্যা বের করা (নানা আকার সহ্য করে)
export const bulkCounts = (data) => {
  const inserted =
    data?.insertedCount ??
    data?.inserted ??
    data?.created ??
    (Array.isArray(data?.insertedIds) ? data.insertedIds.length : undefined);
  const skippedRaw = data?.skippedCount ?? data?.skipped;
  const skipped = Array.isArray(skippedRaw)
    ? skippedRaw.length
    : skippedRaw;
  return { inserted, skipped };
};
