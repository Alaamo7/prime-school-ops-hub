import type { Asset } from "@/types/desk";

type Row = [
  id: string,
  tag: string,
  name: string,
  categoryId: string,
  brand: string,
  model: string,
  serial: string,
  departmentId: string,
  locationId: string,
  assignedUserId: string | null,
  status: Asset["status"],
];

const rows: Row[] = [
  ["a01", "HIS-LT-0142", "Teacher laptop – Chemistry", "laptop", "Lenovo", "ThinkPad E14 Gen 5", "PF4KX2Q9", "science", "sci-lab3", "u07", "in_use"],
  ["a02", "HIS-LT-0157", "Teacher laptop – Mathematics", "laptop", "Dell", "Latitude 5440", "7HRT2X3", "math", "main-2", "u08", "in_use"],
  ["a03", "HIS-PJ-0021", "Classroom projector 2.14", "projector", "Epson", "EB-992F", "X5KJ0412776", "math", "main-2", null, "in_repair"],
  ["a04", "HIS-ID-0008", "Interactive display – Year 3", "display", "Promethean", "ActivPanel 9 75\"", "AP9-75-220871", "primary", "primary-wing", "u10", "in_use"],
  ["a05", "HIS-PR-0011", "Staffroom printer", "printer", "HP", "LaserJet Enterprise M611", "PHB8L41923", "administration", "main-1", null, "in_use"],
  ["a06", "HIS-PR-0014", "Library MFP", "printer", "Canon", "imageRUNNER 2630i", "3BXK04877", "library", "library", "u14", "in_use"],
  ["a07", "HIS-DT-0063", "Admissions front desk PC", "desktop", "HP", "ProDesk 400 G9", "8CG3110QXZ", "admissions", "admin-office", "u11", "in_use"],
  ["a08", "HIS-DT-0071", "Finance workstation", "desktop", "Dell", "OptiPlex 7010", "BQ4N2W3", "finance", "admin-office", "u13", "in_use"],
  ["a09", "HIS-TB-0204", "iPad cart unit 04", "tablet", "Apple", "iPad (10th gen)", "F9KXQ1M2P4", "primary", "primary-wing", null, "in_use"],
  ["a10", "HIS-TB-0219", "iPad cart unit 19", "tablet", "Apple", "iPad (10th gen)", "F9KXQ3R7T1", "primary", "primary-wing", null, "in_stock"],
  ["a11", "HIS-NW-0005", "Wi-Fi access point – Sports Hall", "network", "Ubiquiti", "UniFi U6 Pro", "E063DA4C21F0", "it", "sports-hall", null, "in_use"],
  ["a12", "HIS-NW-0002", "Core switch", "network", "Cisco", "Catalyst 9300-48P", "FOC2534X1QA", "it", "server-room", null, "in_use"],
  ["a13", "HIS-SV-0001", "File & print server", "server", "Dell", "PowerEdge R650", "4MZK9P3", "it", "server-room", "u01", "in_use"],
  ["a14", "HIS-LT-0188", "Spare laptop pool #3", "laptop", "Lenovo", "ThinkPad E14 Gen 5", "PF4KZ8N1", "it", "server-room", null, "in_stock"],
  ["a15", "HIS-PJ-0030", "Auditorium projector", "projector", "Panasonic", "PT-VMZ61", "DA2310457", "arts", "auditorium", "u17", "in_use"],
  ["a16", "HIS-DT-0012", "Computer Lab A – Station 12", "desktop", "Lenovo", "ThinkCentre M70q", "MJ0GH12K", "it", "comp-lab-a", null, "in_repair"],
  ["a17", "HIS-LT-0098", "Teacher laptop – French", "laptop", "HP", "ProBook 440 G8", "5CD1234ABC", "languages", "main-1", "u15", "in_use"],
  ["a18", "HIS-LT-0044", "Legacy laptop – Arabic Dept", "laptop", "Dell", "Latitude 5490", "2JK8LM2", "arabic", "main-1", null, "retired"],
  ["a19", "HIS-ID-0015", "Interactive display – Arabic 1.05", "display", "Samsung", "Flip Pro 75\"", "0LQK3HAT500219", "arabic", "main-1", "u09", "in_use"],
  ["a20", "HIS-LT-0161", "PE coordinator laptop", "laptop", "Apple", "MacBook Air 13\" M2", "C02GK1AXQ6L4", "pe", "sports-hall", "u12", "in_use"],
];

export const ASSETS: Asset[] = rows.map(
  ([id, tag, name, categoryId, brand, model, serialNumber, departmentId, locationId, assignedUserId, status]) => ({
    id,
    schoolId: "sch-001",
    tag,
    name,
    categoryId,
    brand,
    model,
    serialNumber,
    departmentId,
    locationId,
    assignedUserId,
    status,
  }),
);
