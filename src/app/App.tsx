import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import {
  LayoutDashboard, DoorOpen, CalendarDays, History, Search, Bell,
  ChevronRight, Plus, Pencil, Trash2, X, Check, Camera, Monitor,
  Mic, Wifi, Users, Clock, CheckCircle2, AlertCircle, ChevronLeft,
  Menu, Video, RefreshCw, AlertTriangle, LogIn, Zap,
  CheckCheck, Circle, BarChart2, Link2, ChevronDown, Loader2,
  ShieldCheck, UserCircle2, Radio, Plug, PenLine, Glasses, Tablet,
  CalendarCheck, QrCode, Zap as ZapIcon,
} from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from "recharts";

// ─── Types ────────────────────────────────────────────────────────────────────

type Equipment =
  | "Camera"
  | "Máy chiếu"
  | "Micro"
  | "Bảng trắng"
  | "Wi-Fi"
  | "Màn hình VR"
  | "Bảng vẽ Wacom"
  | "Hybrid Camera"
  | "Thiết bị Livestream"
  | "Thunderbolt";
type HealthStatus = "Healthy" | "Warning" | "Fault";
type RoomStatus = "Available" | "Occupied" | "Maintenance";
type View = "dashboard" | "rooms" | "availability" | "history" | "kiosk";
type RepeatOption = "Không" | "Hàng ngày" | "Hàng tuần" | "Hàng tháng";
type UserRole = "Room Manager" | "Host";

interface EquipmentItem {
  name: Equipment;
  health: HealthStatus;
}

interface Room {
  id: string;
  name: string;
  capacity: number;
  floor: string;
  equipment: EquipmentItem[];
  status: RoomStatus;
}

interface Booking {
  id: string;
  roomId: string;
  roomName: string;
  organizer: string;
  title: string;
  date: string;
  start: string;
  end: string;
  attendees: number;
  status: "Confirmed" | "Pending" | "Cancelled" | "Completed";
  virtualLink?: string;
  repeat?: RepeatOption;
  checkedIn?: boolean;
}

interface Notification {
  id: string;
  type: "approval" | "reminder" | "conflict";
  title: string;
  body: string;
  time: string;
  read: boolean;
}

// ─── Date helpers (relative to real today) ─────────────────────────────────────

function getDateStr(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}
const TODAY = getDateStr(0);
const YESTERDAY = getDateStr(-1);
const TOMORROW = getDateStr(1);

// ─── Seed Data ────────────────────────────────────────────────────────────────

const ALL_EQUIPMENT: Equipment[] = [
  "Camera", "Máy chiếu", "Micro", "Bảng trắng", "Wi-Fi",
  "Màn hình VR", "Bảng vẽ Wacom", "Hybrid Camera", "Thiết bị Livestream", "Thunderbolt",
];

const mkEquip = (names: Equipment[], faults: Partial<Record<Equipment, HealthStatus>> = {}): EquipmentItem[] =>
  names.map((n) => ({ name: n, health: faults[n] ?? "Healthy" }));

const initialRooms: Room[] = [
  {
    id: "r1", name: "Phòng Sprint Planning", capacity: 20, floor: "Tầng 5",
    equipment: mkEquip(["Hybrid Camera", "Máy chiếu", "Micro", "Bảng trắng", "Thunderbolt"], { "Máy chiếu": "Warning" }),
    status: "Available",
  },
  {
    id: "r2", name: "Phòng Tech Review", capacity: 12, floor: "Tầng 4",
    equipment: mkEquip(["Hybrid Camera", "Màn hình VR", "Wi-Fi", "Thunderbolt"], { "Hybrid Camera": "Fault" }),
    status: "Available",
  },
  {
    id: "r3", name: "Phòng Scrum Daily", capacity: 8, floor: "Tầng 3",
    equipment: mkEquip(["Camera", "Micro", "Wi-Fi", "Thunderbolt"]),
    status: "Available",
  },
  {
    id: "r4", name: "Phòng DevOps Lab", capacity: 10, floor: "Tầng 2",
    equipment: mkEquip(["Hybrid Camera", "Máy chiếu", "Micro", "Wi-Fi", "Thunderbolt"]),
    status: "Occupied",
  },
  {
    id: "r5", name: "Phòng UX Design Studio", capacity: 6, floor: "Tầng 3",
    equipment: mkEquip(["Bảng vẽ Wacom", "Màn hình VR", "Bảng trắng", "Wi-Fi"], { "Bảng vẽ Wacom": "Warning", "Màn hình VR": "Fault" }),
    status: "Maintenance",
  },
  {
    id: "r6", name: "Phòng Podcast & Livestream", capacity: 4, floor: "Tầng 1",
    equipment: mkEquip(["Thiết bị Livestream", "Micro", "Camera", "Thunderbolt"]),
    status: "Available",
  },
];

const initialBookings: Booking[] = [
  {
    id: "b1", roomId: "r1", roomName: "Phòng Sprint Planning",
    organizer: "Ban Quản Trị IT Company", title: "Sprint Planning — Q3 Release v2.4",
    date: YESTERDAY, start: "09:00", end: "11:00", attendees: 14, status: "Completed",
  },
  {
    id: "b2", roomId: "r4", roomName: "Phòng DevOps Lab",
    organizer: "Nguyen Van An", title: "Architecture Review — Microservices Migration",
    date: YESTERDAY, start: "14:00", end: "16:00", attendees: 8, status: "Completed",
  },
  {
    id: "b3", roomId: "r5", roomName: "Phòng UX Design Studio",
    organizer: "Tran Thi Bich", title: "UI/UX Design Hand-off — Mobile App v3",
    date: YESTERDAY, start: "10:00", end: "13:00", attendees: 6, status: "Completed",
  },
  {
    id: "b4", roomId: "r3", roomName: "Phòng Scrum Daily",
    organizer: "Le Minh Duc", title: "Code Review & Refactoring Session",
    date: TODAY, start: "11:00", end: "12:30", attendees: 5, status: "Confirmed",
    virtualLink: "https://meet.google.com/itc-dev-review",
  },
  {
    id: "b5", roomId: "r1", roomName: "Phòng Sprint Planning",
    organizer: "Ban Quản Trị IT Company", title: "Daily Scrum — Project DevOps & Software Engineering",
    date: TODAY, start: "08:00", end: "22:00", attendees: 9, status: "Confirmed",
    virtualLink: "https://zoom.us/j/itcompany-scrum", repeat: "Hàng ngày",
  },
  {
    id: "b6", roomId: "r4", roomName: "Phòng DevOps Lab",
    organizer: "Pham Quoc Bao", title: "System Deployment & Go-Live — Prod v2.4",
    date: TODAY, start: "14:00", end: "16:00", attendees: 4, status: "Confirmed",
    virtualLink: "https://zoom.us/j/itcompany-deploy",
  },
  {
    id: "b7", roomId: "r2", roomName: "Phòng Tech Review",
    organizer: "Hoang Thi Lan", title: "Sprint Retrospective — Backend Team",
    date: TODAY, start: "10:00", end: "12:00", attendees: 7, status: "Confirmed",
    repeat: "Hàng tuần",
  },
  {
    id: "b8", roomId: "r6", roomName: "Phòng Podcast & Livestream",
    organizer: "Vo Thanh Tung", title: "Tech Talk Livestream — AI trong Phát triển Phần mềm",
    date: TOMORROW, start: "19:00", end: "21:00", attendees: 3, status: "Confirmed",
    virtualLink: "https://youtube.com/live/itcompany-tech",
  },
  {
    id: "b9", roomId: "r3", roomName: "Phòng Scrum Daily",
    organizer: "Nguyen Thi Hoa", title: "Onboarding Engineers — Batch Q3/2026",
    date: YESTERDAY, start: "09:00", end: "17:00", attendees: 8, status: "Cancelled",
  },
];

const initialNotifications: Notification[] = [
  { id: "n1", type: "approval", title: "Đặt phòng được duyệt", body: "Phòng Sprint Planning · Daily Scrum ngày 06/07", time: "2 phút trước", read: false },
  { id: "n2", type: "reminder", title: "Cuộc họp sau 15 phút", body: "Code Review & Refactoring · Phòng Scrum Daily · 11:00", time: "12 phút trước", read: false },
  { id: "n3", type: "conflict", title: "Xung đột lịch đặt phòng", body: "Phòng Tech Review · Sprint Retrospective chồng lịch lúc 10:50", time: "1 giờ trước", read: false },
  { id: "n4", type: "reminder", title: "Nhắc nhở: Deploy tối nay", body: "System Deployment Go-Live · Phòng DevOps Lab · 20:00", time: "3 giờ trước", read: true },
  { id: "n5", type: "approval", title: "Chờ phê duyệt", body: "Sprint Retrospective Backend · đang chờ Team Lead xác nhận", time: "5 giờ trước", read: true },
];

const PIE_COLORS = ["#1a56db", "#f59e0b", "#dc2626"];

const PEAK_HOURS = ["08:00","09:00","10:00","11:00","12:00","13:00","14:00","15:00","16:00","17:00","18:00"];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const timeToMin = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

const overlaps = (aStart: string, aEnd: string, bStart: string, bEnd: string) =>
  timeToMin(aStart) < timeToMin(bEnd) && timeToMin(aEnd) > timeToMin(bStart);

// ─── Real-time helpers ───────────────────────────────────────────────────────

function getNow() {
  const d = new Date();
  return {
    nowDate: d.toISOString().slice(0, 10),
    nowMinutes: d.getHours() * 60 + d.getMinutes(),
  };
}

// Returns true if date+time is in the past OR within the 10-minute buffer window
const isStartTimeTooSoon = (date: string, time: string, nowDate: string, nowMinutes: number): boolean => {
  if (!date || !time) return false;
  if (date < nowDate) return true;
  if (date === nowDate && timeToMin(time) < nowMinutes + 10) return true;
  return false;
};

const canCheckIn = (b: Booking, nowDate: string, nowMinutes: number) =>
  b.date === nowDate &&
  b.status === "Confirmed" &&
  !b.checkedIn &&
  timeToMin(b.start) - nowMinutes <= 15 &&
  nowMinutes < timeToMin(b.end);

// ─── Equipment icons ──────────────────────────────────────────────────────────

const equipmentIcon: Record<Equipment, React.ReactNode> = {
  Camera: <Camera size={11} />,
  "Máy chiếu": <Monitor size={11} />,
  Micro: <Mic size={11} />,
  "Bảng trắng": <Check size={11} />,
  "Wi-Fi": <Wifi size={11} />,
  "Màn hình VR": <Glasses size={11} />,
  "Bảng vẽ Wacom": <PenLine size={11} />,
  "Hybrid Camera": <Video size={11} />,
  "Thiết bị Livestream": <Radio size={11} />,
  "Thunderbolt": <Plug size={11} />,
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: RoomStatus }) {
  const labelVi: Record<RoomStatus, string> = {
    Available: "Trống",
    Occupied: "Đang sử dụng",
    Maintenance: "Bảo trì",
  };
  const cfg: Record<RoomStatus, string> = {
    Available: "bg-emerald-50 text-emerald-700 border-emerald-200",
    Occupied: "bg-amber-50 text-amber-700 border-amber-200",
    Maintenance: "bg-slate-100 text-slate-600 border-slate-200",
  };
  const dot: Record<RoomStatus, string> = {
    Available: "bg-emerald-500",
    Occupied: "bg-amber-500",
    Maintenance: "bg-slate-400",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-medium border ${cfg[status]}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dot[status]}`} />
      {labelVi[status]}
    </span>
  );
}

function BookingStatusBadge({ status }: { status: Booking["status"] }) {
  const labelVi: Record<string, string> = {
    Confirmed: "Đã xác nhận",
    Completed: "Hoàn thành",
    Cancelled: "Đã hủy",
    Pending: "Chờ xác nhận",
  };
  const cfg: Record<string, string> = {
    Confirmed: "bg-blue-50 text-blue-700 border-blue-200",
    Completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
    Cancelled: "bg-red-50 text-red-700 border-red-200",
    Pending: "bg-amber-50 text-amber-700 border-amber-200",
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium border ${cfg[status]}`}>
      {labelVi[status]}
    </span>
  );
}

function HealthDot({ health }: { health: HealthStatus }) {
  const cfg: Record<HealthStatus, string> = {
    Healthy: "bg-emerald-500",
    Warning: "bg-amber-400",
    Fault: "bg-red-500",
  };
  const label: Record<HealthStatus, string> = {
    Healthy: "Hoạt động tốt",
    Warning: "Hoạt động kém",
    Fault: "Hỏng",
  };
  return (
    <span title={label[health]} className={`inline-block w-2 h-2 rounded-full flex-shrink-0 ${cfg[health]}`} />
  );
}

function EquipmentHealthTag({ item }: { item: EquipmentItem }) {
  const borderCfg: Record<HealthStatus, string> = {
    Healthy: "border-[#c7d9f8] text-[#1a56db] bg-[#e4eaf5]",
    Warning: "border-amber-200 text-amber-700 bg-amber-50",
    Fault: "border-red-200 text-red-700 bg-red-50",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium rounded border ${borderCfg[item.health]}`}>
      <HealthDot health={item.health} />
      {equipmentIcon[item.name]}
      {item.name}
    </span>
  );
}

function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className={`relative bg-card rounded-lg shadow-2xl w-full border border-border max-h-[90vh] flex flex-col ${wide ? "max-w-2xl" : "max-w-lg"}`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-border flex-shrink-0">
          <h2 className="text-base font-semibold text-foreground">{title}</h2>
          <button onClick={onClose} className="p-1.5 rounded hover:bg-muted transition-colors text-muted-foreground">
            <X size={16} />
          </button>
        </div>
        <div className="px-6 py-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

function StatCard({ label, value, sub, icon, color }: { label: string; value: string | number; sub: string; icon: React.ReactNode; color: string }) {
  return (
    <div className="bg-card rounded-lg border border-border p-5 flex items-start gap-4">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${color}`}>
        {icon}
      </div>
      <div>
        <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-bold text-foreground font-mono mt-0.5">{value}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
      </div>
    </div>
  );
}

// ─── Gợi ý phòng thông minh ───────────────────────────────────────────────────

function RoomSuggestionWidget({ rooms }: { rooms: Room[] }) {
  const [count, setCount] = useState("");
  const suggestions = useMemo(() => {
    const n = Number(count);
    if (!n || n < 1) return [];
    return rooms
      .filter((r) => r.status === "Available" && r.capacity >= n)
      .sort((a, b) => a.capacity - b.capacity)
      .slice(0, 4);
  }, [count, rooms]);

  return (
    <div className="bg-card rounded-lg border border-border p-5">
      <div className="flex items-center gap-2 mb-3">
        <Zap size={15} className="text-[#1a56db]" />
        <h3 className="text-sm font-semibold text-foreground">Gợi ý phòng thông minh</h3>
      </div>
      <div className="flex items-center gap-2 mb-3">
        <div className="relative flex-1">
          <Users size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="number"
            min={1}
            value={count}
            onChange={(e) => setCount(e.target.value)}
            placeholder="Số người tham dự…"
            className="w-full pl-8 pr-3 py-2 text-sm bg-input-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-ring/40 focus:border-primary transition-colors"
          />
        </div>
      </div>
      {count && Number(count) > 0 && (
        suggestions.length === 0 ? (
          <p className="text-xs text-muted-foreground py-2">Không có phòng trống nào đủ chỗ cho {count} người lúc này.</p>
        ) : (
          <div className="space-y-2">
            {suggestions.map((r, i) => (
              <div key={r.id} className={`flex items-center gap-3 p-3 rounded-lg border ${i === 0 ? "bg-[#dbeafe] border-[#93c5fd]" : "bg-muted/40 border-border"}`}>
                {i === 0 && <span className="text-[10px] font-bold text-[#1a56db] bg-white px-1.5 py-0.5 rounded border border-[#93c5fd] font-mono">PHÙ HỢP NHẤT</span>}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-foreground truncate">{r.name}</p>
                  <p className="text-[10px] text-muted-foreground">{r.floor} · tối đa {r.capacity} chỗ</p>
                </div>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </div>
        )
      )}
      {!count && (
        <p className="text-xs text-muted-foreground">Nhập số người tham dự để tìm phòng phù hợp nhất.</p>
      )}
    </div>
  );
}

// ─── Room Card (mobile) ───────────────────────────────────────────────────────

function RoomCard({ room, role, onEdit, onDelete }: {
  room: Room;
  role: UserRole;
  onEdit: (r: Room) => void;
  onDelete: (r: Room) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const isManager = role === "Room Manager";

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const hasFault = room.equipment.some((e) => e.health === "Fault");
  const hasWarn  = room.equipment.some((e) => e.health === "Warning");

  const statusDot: Record<RoomStatus, string> = {
    Available: "bg-emerald-500",
    Occupied: "bg-amber-500",
    Maintenance: "bg-slate-400",
  };
  const statusBg: Record<RoomStatus, string> = {
    Available: "bg-emerald-50 border-emerald-200 text-emerald-700",
    Occupied: "bg-amber-50 border-amber-200 text-amber-700",
    Maintenance: "bg-slate-100 border-slate-200 text-slate-600",
  };
  const statusLabel: Record<RoomStatus, string> = {
    Available: "Trống",
    Occupied: "Đang sử dụng",
    Maintenance: "Bảo trì",
  };

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm active:shadow-none transition-shadow">

      {/* ── Card header strip: status colour accent ── */}
      <div className={`h-1 w-full ${statusDot[room.status]}`} />

      <div className="px-4 pt-3.5 pb-4 space-y-3">

        {/* Row 1: Name + 3-dot menu */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-sm font-semibold text-foreground leading-snug">{room.name}</p>
              {hasFault && (
                <span className="text-[10px] font-bold bg-red-50 text-red-600 border border-red-200 px-1.5 py-0.5 rounded font-mono tracking-wide">HỎNG</span>
              )}
              {!hasFault && hasWarn && (
                <span className="text-[10px] font-bold bg-amber-50 text-amber-600 border border-amber-200 px-1.5 py-0.5 rounded font-mono tracking-wide">CẢNH BÁO</span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5 font-mono">{room.floor}</p>
          </div>

          {/* 3-dot action menu */}
          <div ref={menuRef} className="relative flex-shrink-0">
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              aria-label="Tùy chọn"
            >
              {/* 3-dot icon */}
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <circle cx="8" cy="3" r="1.4"/>
                <circle cx="8" cy="8" r="1.4"/>
                <circle cx="8" cy="13" r="1.4"/>
              </svg>
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-full mt-1.5 w-40 bg-card border border-border rounded-xl shadow-xl z-20 overflow-hidden py-1">
                <button
                  onClick={() => { if (isManager) { onEdit(room); setMenuOpen(false); } }}
                  disabled={!isManager}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-left hover:bg-muted/60 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Pencil size={13} className="text-blue-500 flex-shrink-0" />
                  <span>Chỉnh sửa</span>
                </button>
                <div className="h-px bg-border mx-3" />
                <button
                  onClick={() => { if (isManager) { onDelete(room); setMenuOpen(false); } }}
                  disabled={!isManager}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-left hover:bg-red-50 hover:text-red-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Trash2 size={13} className="text-red-500 flex-shrink-0" />
                  <span>Xóa phòng</span>
                </button>
                {!isManager && (
                  <p className="px-3.5 pt-1 pb-2.5 text-[10px] text-muted-foreground flex items-center gap-1">
                    <ShieldCheck size={9} />Yêu cầu quyền Quản lý
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Row 2: Sức chứa + Trạng thái */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700">
            <Users size={11} className="text-slate-400" />
            {room.capacity} chỗ ngồi
          </span>
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium ${statusBg[room.status]}`}>
            <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${statusDot[room.status]}`} />
            {statusLabel[room.status]}
          </span>
        </div>

        {/* Row 3: Trang thiết bị */}
        {room.equipment.length > 0 && (
          <div>
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">Trang thiết bị</p>
            <div className="flex flex-wrap gap-1.5">
              {room.equipment.map((e) => <EquipmentHealthTag key={e.name} item={e} />)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Empty States ─────────────────────────────────────────────────────────────

function EmptyBookingHistory() {
  return (
    <tr>
      <td colSpan={7}>
        <div className="flex flex-col items-center justify-center py-16 px-6 select-none">
          {/* Illustration */}
          <div className="relative mb-5">
            {/* Outer ring */}
            <div className="w-20 h-20 rounded-2xl bg-slate-100 border-2 border-slate-200 flex items-center justify-center shadow-inner">
              {/* Calendar body */}
              <svg width="38" height="40" viewBox="0 0 38 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                {/* Calendar frame */}
                <rect x="1" y="5" width="36" height="34" rx="4" fill="white" stroke="#CBD5E1" strokeWidth="2"/>
                {/* Top bar */}
                <rect x="1" y="5" width="36" height="10" rx="4" fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="2"/>
                {/* Binding pegs */}
                <rect x="10" y="1" width="4" height="9" rx="2" fill="#94A3B8"/>
                <rect x="24" y="1" width="4" height="9" rx="2" fill="#94A3B8"/>
                {/* Grid lines - rows */}
                <line x1="7" y1="23" x2="31" y2="23" stroke="#E2E8F0" strokeWidth="1.5"/>
                <line x1="7" y1="30" x2="31" y2="30" stroke="#E2E8F0" strokeWidth="1.5"/>
                {/* Grid lines - cols */}
                <line x1="13" y1="18" x2="13" y2="36" stroke="#E2E8F0" strokeWidth="1.5"/>
                <line x1="19" y1="18" x2="19" y2="36" stroke="#E2E8F0" strokeWidth="1.5"/>
                <line x1="25" y1="18" x2="25" y2="36" stroke="#E2E8F0" strokeWidth="1.5"/>
                {/* Question mark */}
                <text x="19" y="29" textAnchor="middle" fontSize="11" fontWeight="600" fill="#94A3B8" fontFamily="system-ui">?</text>
              </svg>
            </div>
            {/* Small decorative dot */}
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-slate-200 border-2 border-white flex items-center justify-center">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            </span>
          </div>

          <h3 className="text-sm font-semibold text-slate-600 mb-1">Chưa có lịch họp nào</h3>
          <p className="text-xs text-slate-400 text-center max-w-xs leading-relaxed">
            Các cuộc họp được đặt trong ngày sẽ xuất hiện tại đây.
          </p>

          {/* Decorative dashed divider */}
          <div className="flex items-center gap-2 mt-5">
            {[...Array(5)].map((_, i) => (
              <span key={i} className="w-5 h-px bg-slate-200" />
            ))}
          </div>
        </div>
      </td>
    </tr>
  );
}

function EmptyRoomSearch({ query }: { query: string }) {
  return (
    <tr>
      <td colSpan={6}>
        <div className="flex flex-col items-center justify-center py-14 px-6 select-none">
          {/* Illustration */}
          <div className="relative mb-5">
            <div className="w-20 h-20 rounded-2xl bg-blue-50 border-2 border-blue-100 flex items-center justify-center shadow-inner">
              <svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                {/* Magnifier circle */}
                <circle cx="15" cy="15" r="10" stroke="#93C5FD" strokeWidth="2.5" fill="white"/>
                {/* Magnifier handle */}
                <line x1="22.5" y1="22.5" x2="33" y2="33" stroke="#93C5FD" strokeWidth="2.5" strokeLinecap="round"/>
                {/* X cross — "not found" */}
                <line x1="10" y1="10" x2="20" y2="20" stroke="#EF4444" strokeWidth="2" strokeLinecap="round"/>
                <line x1="20" y1="10" x2="10" y2="20" stroke="#EF4444" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            </div>
            {/* Red dot indicator */}
            <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-100 border-2 border-white flex items-center justify-center">
              <span className="w-2 h-2 rounded-full bg-red-400" />
            </span>
          </div>

          <h3 className="text-sm font-semibold text-slate-700 mb-1">Không tìm thấy phòng phù hợp</h3>
          <p className="text-xs text-slate-400 text-center max-w-xs leading-relaxed">
            Vui lòng kiểm tra lại từ khóa tìm kiếm hoặc thay đổi tiêu chí bộ lọc.
          </p>

          {/* Keyword pill */}
          {query && (
            <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 border border-blue-200 rounded-full">
              <Search size={10} className="text-blue-400" />
              <span className="text-[11px] text-blue-600 font-medium">"{query}"</span>
              <span className="text-[10px] text-blue-400">— không có kết quả</span>
            </div>
          )}

          <div className="flex items-center gap-2 mt-5">
            {[...Array(5)].map((_, i) => (
              <span key={i} className="w-5 h-px bg-slate-200" />
            ))}
          </div>
        </div>
      </td>
    </tr>
  );
}

// ─── Cảnh báo xung đột lịch ───────────────────────────────────────────────────

function ConflictWarning({ conflicts }: { conflicts: Booking[] }) {
  if (conflicts.length === 0) return null;
  return (
    <div className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
      <AlertTriangle size={15} className="text-amber-600 flex-shrink-0 mt-0.5" />
      <div>
        <p className="text-xs font-semibold text-amber-800">Phát hiện xung đột lịch đặt phòng</p>
        {conflicts.map((c) => (
          <p key={c.id} className="text-xs text-amber-700 mt-0.5">
            &ldquo;{c.title}&rdquo; đã được đặt {c.start}–{c.end} bởi {c.organizer}
          </p>
        ))}
      </div>
    </div>
  );
}

// ─── Trạng thái kiểm tra lịch trùng ──────────────────────────────────────────

function AvailabilityCheckingBanner({ state }: { state: "idle" | "checking" | "clear" | "conflict" }) {
  if (state === "idle") return null;
  if (state === "checking") {
    return (
      <div className="flex items-center gap-3 px-4 py-3 bg-blue-50 border border-blue-200 rounded-lg">
        <div className="flex-shrink-0 w-7 h-7 rounded-full bg-blue-100 border border-blue-200 flex items-center justify-center">
          <Loader2 size={14} className="text-[#1a56db] animate-spin" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-blue-900">Đang kiểm tra lịch trùng... Vui lòng chờ trong giây lát.</p>
          <p className="text-[10px] text-blue-600 mt-0.5">Hệ thống đang quét toàn bộ lịch đặt phòng để phát hiện xung đột.</p>
        </div>
        <span className="flex-shrink-0 text-[10px] font-mono text-blue-500 bg-blue-100 px-1.5 py-0.5 rounded">ĐANG XỬ LÝ</span>
      </div>
    );
  }
  if (state === "clear") {
    return (
      <div className="flex items-center gap-2.5 px-3 py-2.5 bg-emerald-50 border border-emerald-200 rounded-lg">
        <CheckCircle2 size={14} className="text-emerald-600 flex-shrink-0" />
        <p className="text-xs font-semibold text-emerald-800">Khung giờ trống — không có lịch trùng.</p>
      </div>
    );
  }
  return null;
}

// ─── Modal Tạo lịch họp ──────────────────────────────────────────────────────

interface MeetingPrefill {
  roomId?: string;
  date?: string;
  start?: string;
}

function CreateMeetingModal({
  open, onClose, rooms, bookings, onSave, prefill, nowDate, nowMinutes,
}: {
  open: boolean;
  onClose: () => void;
  rooms: Room[];
  bookings: Booking[];
  onSave: (b: Booking) => void;
  prefill?: MeetingPrefill;
  nowDate: string;
  nowMinutes: number;
}) {
  const [title, setTitle] = useState("");
  const [roomId, setRoomId] = useState(prefill?.roomId ?? "");
  const [date, setDate] = useState(prefill?.date ?? TODAY);
  const [start, setStart] = useState(prefill?.start ?? "09:00");
  const [end, setEnd] = useState(() => {
    if (prefill?.start) {
      const h = Number(prefill.start.split(":")[0]);
      return `${String(h + 1).padStart(2, "0")}:00`;
    }
    return "10:00";
  });
  const [attendees, setAttendees] = useState("");
  const [repeat, setRepeat] = useState<RepeatOption>("Không");
  const [virtualLink, setVirtualLink] = useState("");
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [availCheck, setAvailCheck] = useState<"idle" | "checking" | "clear" | "conflict">("idle");
  const [sendRsvp, setSendRsvp] = useState(true);
  const [syncCalendar, setSyncCalendar] = useState(true);
  // Technical support chips
  const [techSupport, setTechSupport] = useState<string[]>([]);
  // Catering checkboxes
  const [cateringWater, setCateringWater] = useState(false);
  const [cateringTeabreak, setCateringTeabreak] = useState(false);

  useEffect(() => {
    if (open && prefill) {
      if (prefill.roomId) setRoomId(prefill.roomId);
      if (prefill.date) setDate(prefill.date);
      if (prefill.start) {
        setStart(prefill.start);
        const h = Number(prefill.start.split(":")[0]);
        setEnd(`${String(h + 1).padStart(2, "0")}:00`);
      }
    }
  }, [open, prefill]);

  useEffect(() => {
    if (!open) {
      setTitle(""); setRoomId(""); setDate(TODAY); setStart("09:00"); setEnd("10:00");
      setAttendees(""); setRepeat("Không"); setVirtualLink("");
      setTouched({}); setAvailCheck("idle");
      setSendRsvp(true); setSyncCalendar(true);
      setTechSupport([]); setCateringWater(false); setCateringTeabreak(false);
    }
  }, [open]);

  useEffect(() => {
    if (!roomId || !start || !end || start >= end) {
      setAvailCheck("idle");
      return;
    }
    setAvailCheck("checking");
    const timer = setTimeout(() => {
      const hasConflict = bookings.some(
        (b) => b.roomId === roomId && b.date === date && b.status !== "Cancelled" && overlaps(start, end, b.start, b.end)
      );
      setAvailCheck(hasConflict ? "conflict" : "clear");
    }, 900);
    return () => clearTimeout(timer);
  }, [roomId, date, start, end, bookings]);

  const conflicts = useMemo(() => {
    if (!roomId || !start || !end) return [];
    return bookings.filter(
      (b) => b.roomId === roomId && b.date === date && b.status !== "Cancelled" && overlaps(start, end, b.start, b.end)
    );
  }, [roomId, date, start, end, bookings]);

  const selectedRoom = rooms.find((r) => r.id === roomId);
  const startTooSoon = isStartTimeTooSoon(date, start, nowDate, nowMinutes);
  const endNotAfterStart = start && end && end <= start;
  const overCapacity = selectedRoom && Number(attendees) > 0 && Number(attendees) > selectedRoom.capacity;
  const missingAttendees = !attendees || Number(attendees) < 1;

  const errors = {
    title: touched.title && !title.trim() ? "Vui lòng nhập tên cuộc họp." : null,
    room: touched.room && !roomId ? "Vui lòng chọn phòng họp." : null,
    attendees: touched.attendees && missingAttendees ? "Phải có ít nhất 1 người tham dự." : null,
    startTooSoon: touched.start && startTooSoon
      ? "Thời gian bắt đầu không hợp lệ (phải cách hiện tại ít nhất 10 phút)."
      : null,
    endOrder: endNotAfterStart ? "Thời gian kết thúc phải lớn hơn thời gian bắt đầu!" : null,
    overCapacity: overCapacity ? `Vượt quá sức chứa phòng (${selectedRoom!.capacity} chỗ ngồi).` : null,
  };

  const canBook =
    title.trim().length > 0 &&
    roomId !== "" &&
    !startTooSoon &&
    !endNotAfterStart &&
    !missingAttendees &&
    !overCapacity &&
    conflicts.length === 0 &&
    availCheck !== "checking";

  const mark = (field: string) => setTouched((p) => ({ ...p, [field]: true }));

  const handleSave = () => {
    setTouched({ title: true, room: true, attendees: true, start: true, end: true });
    if (!canBook || !selectedRoom) return;
    onSave({
      id: `b${Date.now()}`,
      roomId,
      roomName: selectedRoom.name,
      organizer: "Ban Quản Trị IT Company",
      title: title.trim(),
      date,
      start,
      end,
      attendees: Number(attendees),
      status: "Confirmed",
      virtualLink: virtualLink.trim() || undefined,
      repeat: repeat !== "Không" ? repeat : undefined,
    });
  };

  const fieldBase = "w-full px-3 py-2 text-sm bg-input-background border rounded-md focus:outline-none focus:ring-2 transition-colors";
  const fieldOk = "border-border focus:ring-ring/40 focus:border-primary";
  const fieldErr = "border-red-400 bg-red-50/40 focus:ring-red-200 focus:border-red-400";

  return (
    <Modal open={open} onClose={onClose} title="Lên lịch họp" wide>
      <div className="space-y-4">

        {/* Ràng buộc nghiệp vụ */}
        <div className="flex items-start gap-2.5 px-3 py-2.5 bg-muted/60 border border-border rounded-lg">
          <ShieldCheck size={13} className="text-muted-foreground flex-shrink-0 mt-0.5" />
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            <span className="font-semibold text-foreground">Ràng buộc nghiệp vụ: </span>
            Giờ bắt đầu phải là tương lai · Giờ kết thúc phải sau giờ bắt đầu · Số người không vượt sức chứa · Không được đặt chồng lịch.
          </p>
        </div>

        {/* Tên cuộc họp */}
        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5">
            Tên cuộc họp <span className="text-red-500">*</span>
          </label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={() => mark("title")}
            placeholder="VD: Đánh giá chiến lược Quý 4"
            className={`${fieldBase} ${errors.title ? fieldErr : fieldOk}`}
          />
          {errors.title && <p className="mt-1 text-xs text-red-600 flex items-center gap-1"><AlertCircle size={11} />{errors.title}</p>}
        </div>

        {/* ── Hàng 1: Phòng họp (full width) + Equipment health panel ── */}
        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5">
            Phòng họp <span className="text-red-500">*</span>
          </label>
          <select
            value={roomId}
            onChange={(e) => { setRoomId(e.target.value); mark("room"); }}
            onBlur={() => mark("room")}
            className={`${fieldBase} ${errors.room ? fieldErr : fieldOk}`}
          >
            <option value="">Chọn phòng họp…</option>
            {rooms.map((r) => (
              <option key={r.id} value={r.id} disabled={r.status === "Maintenance"}>
                {r.name} ({r.capacity} chỗ){r.status === "Maintenance" ? " — Đang bảo trì" : ""}
              </option>
            ))}
          </select>
          {errors.room && <p className="mt-1 text-xs text-red-600 flex items-center gap-1"><AlertCircle size={11} />{errors.room}</p>}

          {/* Equipment health panel — hiển thị ngay khi chọn phòng */}
          {selectedRoom && (
            <div className="mt-2.5 p-3 bg-slate-50 border border-slate-200 rounded-lg">
              <p className="text-[11px] font-semibold text-slate-600 mb-2 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400 inline-block" />
                Tình trạng thiết bị trong phòng:
              </p>
              {selectedRoom.equipment.length === 0 ? (
                <p className="text-[10px] text-muted-foreground">Không có thiết bị nào.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {selectedRoom.equipment.map((item) => {
                    const healthLabel: Record<HealthStatus, string> = {
                      Healthy: "Hoạt động tốt",
                      Warning: "Kết nối chập chờn",
                      Fault: "Hỏng",
                    };
                    const dotCfg: Record<HealthStatus, string> = {
                      Healthy: "bg-emerald-500",
                      Warning: "bg-amber-400",
                      Fault: "bg-red-500",
                    };
                    const tagCfg: Record<HealthStatus, string> = {
                      Healthy: "bg-emerald-50 border-emerald-200 text-emerald-800",
                      Warning: "bg-amber-50 border-amber-200 text-amber-800",
                      Fault: "bg-red-50 border-red-200 text-red-800",
                    };
                    return (
                      <span key={item.name} className={`inline-flex items-center gap-1.5 px-2 py-1 rounded border text-[11px] font-medium ${tagCfg[item.health]}`}>
                        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${dotCfg[item.health]}`} />
                        {equipmentIcon[item.name]}
                        {item.name}
                        <span className="opacity-70">· {healthLabel[item.health]}</span>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          {/* Số người tham dự */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Số người tham dự <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Users size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="number"
                min={1}
                value={attendees}
                onChange={(e) => setAttendees(e.target.value)}
                onBlur={() => mark("attendees")}
                placeholder="VD: 8"
                className={`${fieldBase} pl-8 ${(errors.attendees || errors.overCapacity) ? fieldErr : fieldOk}`}
              />
            </div>
            {errors.attendees && <p className="mt-1 text-xs text-red-600 flex items-center gap-1"><AlertCircle size={11} />{errors.attendees}</p>}
            {errors.overCapacity && <p className="mt-1 text-xs text-red-600 flex items-center gap-1"><AlertCircle size={11} />{errors.overCapacity}</p>}
          </div>

          {/* ── Tùy chọn thông báo & Đồng bộ ── */}
          <div className="col-span-2">
            <div className="border border-dashed border-slate-300 rounded-xl p-4 bg-slate-50/60 space-y-3">
              {/* Header */}
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-md bg-[#dbeafe] flex items-center justify-center flex-shrink-0">
                  <Bell size={11} className="text-[#1a56db]" />
                </div>
                <p className="text-xs font-semibold text-[#374151]">Tùy chọn thông báo &amp; Đồng bộ</p>
                <span className="ml-auto text-[10px] text-slate-400 font-medium bg-slate-200 px-1.5 py-0.5 rounded">Mặc định: Bật</span>
              </div>

              {/* Divider */}
              <div className="h-px bg-slate-200" />

              {/* Checkbox 1 — RSVP */}
              <label className="flex items-start gap-3 cursor-pointer group">
                <div className="relative mt-0.5 flex-shrink-0">
                  <input
                    type="checkbox"
                    checked={sendRsvp}
                    onChange={(e) => setSendRsvp(e.target.checked)}
                    className="sr-only"
                  />
                  <div className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors ${
                    sendRsvp
                      ? "bg-[#1a56db] border-[#1a56db]"
                      : "bg-white border-slate-300 group-hover:border-[#1a56db]"
                  }`}>
                    {sendRsvp && <Check size={9} className="text-white stroke-[3]" />}
                  </div>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium leading-snug" style={{ color: "#4b5563" }}>
                    Gửi email thông báo kèm nút xác nhận tham gia
                  </p>
                  <p className="text-[10px] mt-0.5 leading-relaxed" style={{ color: "#6b7280" }}>
                    RSVP:{" "}
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded font-medium">
                      <Check size={8} />Tham gia
                    </span>{" "}
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-red-50 text-red-600 border border-red-200 rounded font-medium">
                      <X size={8} />Từ chối
                    </span>{" "}
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 rounded font-medium">
                      <AlertCircle size={8} />Phân vân
                    </span>
                  </p>
                </div>
              </label>

              {/* Checkbox 2 — Calendar sync */}
              <label className="flex items-start gap-3 cursor-pointer group">
                <div className="relative mt-0.5 flex-shrink-0">
                  <input
                    type="checkbox"
                    checked={syncCalendar}
                    onChange={(e) => setSyncCalendar(e.target.checked)}
                    className="sr-only"
                  />
                  <div className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors ${
                    syncCalendar
                      ? "bg-[#1a56db] border-[#1a56db]"
                      : "bg-white border-slate-300 group-hover:border-[#1a56db]"
                  }`}>
                    {syncCalendar && <Check size={9} className="text-white stroke-[3]" />}
                  </div>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium leading-snug" style={{ color: "#4b5563" }}>
                    Tự động tạo sự kiện và đồng bộ lên lịch cá nhân
                  </p>
                  <p className="text-[10px] mt-0.5 leading-relaxed" style={{ color: "#6b7280" }}>
                    Hỗ trợ:{" "}
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded font-medium">
                      <CalendarDays size={8} />Google Calendar
                    </span>{" "}
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded font-medium">
                      <CalendarDays size={8} />Microsoft Outlook
                    </span>
                  </p>
                </div>
              </label>

              {/* Summary line */}
              {(sendRsvp || syncCalendar) && (
                <div className="flex items-center gap-1.5 pt-1 border-t border-dashed border-slate-200">
                  <CheckCircle2 size={11} className="text-emerald-500 flex-shrink-0" />
                  <p className="text-[10px]" style={{ color: "#6b7280" }}>
                    {[sendRsvp && "Gửi RSVP", syncCalendar && "Đồng bộ lịch"].filter(Boolean).join(" · ")} sẽ được thực hiện sau khi đặt phòng thành công.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Ngày */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Ngày họp</label>
            <input
              type="date"
              value={date}
              onChange={(e) => { setDate(e.target.value); mark("start"); }}
              className={`${fieldBase} ${fieldOk}`}
            />
          </div>

          {/* Giờ bắt đầu */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Giờ bắt đầu <span className="text-red-500">*</span>
            </label>
            <input
              type="time"
              value={start}
              onChange={(e) => { setStart(e.target.value); mark("start"); }}
              onBlur={() => mark("start")}
              className={`${fieldBase} ${errors.startTooSoon ? fieldErr : fieldOk}`}
            />
            {/* Buffer time helper text — luôn hiển thị */}
            {!errors.startTooSoon && (
              <p className="mt-1 text-[10px] text-muted-foreground flex items-center gap-1">
                <AlertCircle size={10} className="text-slate-400 flex-shrink-0" />
                Lưu ý: Cuộc họp phải được đặt trước ít nhất 10 phút so với thời gian hiện tại.
              </p>
            )}
            {errors.startTooSoon && (
              <p className="mt-1 text-xs text-red-600 flex items-start gap-1.5 leading-snug">
                <AlertCircle size={11} className="flex-shrink-0 mt-0.5" />
                <span>{errors.startTooSoon}</span>
              </p>
            )}
          </div>

          {/* Giờ kết thúc */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Giờ kết thúc <span className="text-red-500">*</span>
            </label>
            <input
              type="time"
              value={end}
              onChange={(e) => { setEnd(e.target.value); mark("end"); }}
              onBlur={() => mark("end")}
              className={`${fieldBase} ${errors.endOrder ? fieldErr : fieldOk}`}
            />
            {errors.endOrder && (
              <p className="mt-1.5 text-xs text-red-600 flex items-start gap-1.5 leading-snug">
                <AlertCircle size={11} className="flex-shrink-0 mt-0.5" />
                <span>{errors.endOrder}</span>
              </p>
            )}
          </div>

          {/* Lặp lại */}
          <div className="col-span-2">
            <label className="block text-sm font-medium text-foreground mb-1.5">Lặp lại</label>
            <div className="flex gap-1.5 flex-wrap">
              {(["Không", "Hàng ngày", "Hàng tuần", "Hàng tháng"] as RepeatOption[]).map((r) => (
                <button key={r} type="button" onClick={() => setRepeat(r)}
                  className={`px-2.5 py-1.5 rounded border text-xs font-medium transition-colors ${repeat === r ? "bg-[#1a56db] text-white border-[#1a56db]" : "bg-card text-muted-foreground border-border hover:border-primary hover:text-primary"}`}>
                  {r === "Không"
                    ? <span className="flex items-center gap-1"><X size={10} />Không lặp lại</span>
                    : <span className="flex items-center gap-1"><RefreshCw size={10} />{r}</span>}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── Trạng thái kiểm tra lịch trùng ── */}
        <AvailabilityCheckingBanner state={availCheck} />
        {availCheck !== "checking" && <ConflictWarning conflicts={conflicts} />}

        {/* ── Dịch vụ & Thiết bị bổ sung ── */}
        {(() => {
          const techItems: { id: string; label: string; icon: React.ReactNode }[] = [
            { id: "hdmi", label: "Setup cổng chuyển đổi (HDMI → Type-C)", icon: <Plug size={11} /> },
            { id: "chairs", label: "Mượn thêm ghế phụ (Tối đa 5 ghế)", icon: <Users size={11} /> },
            { id: "tech", label: "Hỗ trợ kỹ thuật viên trực phòng trực tuyến", icon: <Zap size={11} /> },
          ];

          const toggleTech = (id: string) =>
            setTechSupport((prev) =>
              prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
            );

          const anySelected = techSupport.length > 0 || cateringWater || cateringTeabreak;

          return (
            <div className="border border-dashed border-[#93c5fd] rounded-xl overflow-hidden">
              {/* Header */}
              <div className="flex items-center gap-2.5 px-4 py-3 bg-[#eff6ff] border-b border-dashed border-[#93c5fd]">
                <div className="w-6 h-6 rounded-lg bg-[#1a56db] flex items-center justify-center flex-shrink-0">
                  <Zap size={12} className="text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-[#1e40af]">Dịch vụ &amp; Thiết bị bổ sung</p>
                  <p className="text-[10px] text-[#3b82f6]">Các yêu cầu sẽ được ghi nhận và xử lý trước giờ họp.</p>
                </div>
                {anySelected && (
                  <span className="text-[10px] font-bold text-[#1a56db] bg-white border border-[#93c5fd] px-1.5 py-0.5 rounded-full whitespace-nowrap">
                    {techSupport.length + (cateringWater ? 1 : 0) + (cateringTeabreak ? 1 : 0)} đã chọn
                  </span>
                )}
              </div>

              <div className="px-4 py-4 space-y-4 bg-white">

                {/* ── Nhóm 1: Yêu cầu kỹ thuật ── */}
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-widest mb-2.5 flex items-center gap-1.5" style={{ color: "#6b7280" }}>
                    <span className="w-3.5 h-px bg-slate-300 inline-block" />
                    Hỗ trợ kỹ thuật (Technical Support)
                    <span className="flex-1 h-px bg-slate-200 inline-block" />
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {techItems.map((item) => {
                      const active = techSupport.includes(item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => toggleTech(item.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-all duration-150 select-none
                            ${active
                              ? "bg-[#dbeafe] border-[#1a56db] text-[#1e40af] shadow-sm"
                              : "bg-slate-50 border-slate-200 text-[#4b5563] hover:border-[#93c5fd] hover:bg-[#eff6ff] hover:text-[#1d4ed8]"
                            }`}
                        >
                          <span className={`flex-shrink-0 ${active ? "text-[#1a56db]" : "text-slate-400"}`}>
                            {item.icon}
                          </span>
                          {item.label}
                          {active && (
                            <span className="ml-0.5 w-3.5 h-3.5 rounded-full bg-[#1a56db] flex items-center justify-center flex-shrink-0">
                              <Check size={8} className="text-white stroke-[3]" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Divider */}
                <div className="h-px bg-slate-100" />

                {/* ── Nhóm 2: Yêu cầu hậu cần ── */}
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-widest mb-2.5 flex items-center gap-1.5" style={{ color: "#6b7280" }}>
                    <span className="w-3.5 h-px bg-slate-300 inline-block" />
                    Yêu cầu hậu cần (Catering)
                    <span className="flex-1 h-px bg-slate-200 inline-block" />
                  </p>
                  <div className="space-y-2.5">

                    {/* Catering checkbox 1 */}
                    <label className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all duration-150 ${
                      cateringWater
                        ? "bg-[#dbeafe] border-[#1a56db]"
                        : "bg-slate-50 border-slate-200 hover:border-[#93c5fd] hover:bg-[#eff6ff]"
                    }`}>
                      <div className="relative mt-0.5 flex-shrink-0">
                        <input type="checkbox" checked={cateringWater} onChange={(e) => setCateringWater(e.target.checked)} className="sr-only" />
                        <div className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors ${
                          cateringWater ? "bg-[#1a56db] border-[#1a56db]" : "bg-white border-slate-300"
                        }`}>
                          {cateringWater && <Check size={9} className="text-white stroke-[3]" />}
                        </div>
                      </div>
                      <div className="flex items-start gap-2 min-w-0 flex-1">
                        <span className="text-lg leading-none flex-shrink-0 mt-0.5">💧</span>
                        <div>
                          <p className="text-xs font-medium leading-snug" style={{ color: "#4b5563" }}>
                            Đặt nước suối đóng chai
                          </p>
                          <p className="text-[10px] mt-0.5" style={{ color: "#9ca3af" }}>
                            Theo số lượng người tham dự
                            {attendees && Number(attendees) > 0 ? ` — ${attendees} chai` : ""}
                          </p>
                        </div>
                      </div>
                    </label>

                    {/* Catering checkbox 2 */}
                    <label className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all duration-150 ${
                      cateringTeabreak
                        ? "bg-[#dbeafe] border-[#1a56db]"
                        : "bg-slate-50 border-slate-200 hover:border-[#93c5fd] hover:bg-[#eff6ff]"
                    }`}>
                      <div className="relative mt-0.5 flex-shrink-0">
                        <input type="checkbox" checked={cateringTeabreak} onChange={(e) => setCateringTeabreak(e.target.checked)} className="sr-only" />
                        <div className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors ${
                          cateringTeabreak ? "bg-[#1a56db] border-[#1a56db]" : "bg-white border-slate-300"
                        }`}>
                          {cateringTeabreak && <Check size={9} className="text-white stroke-[3]" />}
                        </div>
                      </div>
                      <div className="flex items-start gap-2 min-w-0 flex-1">
                        <span className="text-lg leading-none flex-shrink-0 mt-0.5">☕</span>
                        <div>
                          <p className="text-xs font-medium leading-snug" style={{ color: "#4b5563" }}>
                            Đặt Teabreak nhẹ
                          </p>
                          <p className="text-[10px] mt-0.5" style={{ color: "#9ca3af" }}>
                            Trà, cà phê, bánh ngọt &amp; bánh mặn
                          </p>
                        </div>
                      </div>
                    </label>

                  </div>
                </div>

                {/* Summary footer */}
                {anySelected && (
                  <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-100">
                    {techSupport.map((id) => {
                      const item = techItems.find((t) => t.id === id)!;
                      return (
                        <span key={id} className="inline-flex items-center gap-1 text-[10px] font-medium text-[#1e40af] bg-[#dbeafe] border border-[#93c5fd] px-2 py-1 rounded-full">
                          {item.icon}{item.label.split("(")[0].trim()}
                          <button type="button" onClick={() => toggleTech(id)} className="ml-0.5 hover:text-red-500 transition-colors"><X size={8} /></button>
                        </span>
                      );
                    })}
                    {cateringWater && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#1e40af] bg-[#dbeafe] border border-[#93c5fd] px-2 py-1 rounded-full">
                        💧 Nước suối
                        <button type="button" onClick={() => setCateringWater(false)} className="ml-0.5 hover:text-red-500 transition-colors"><X size={8} /></button>
                      </span>
                    )}
                    {cateringTeabreak && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#1e40af] bg-[#dbeafe] border border-[#93c5fd] px-2 py-1 rounded-full">
                        ☕ Teabreak
                        <button type="button" onClick={() => setCateringTeabreak(false)} className="ml-0.5 hover:text-red-500 transition-colors"><X size={8} /></button>
                      </span>
                    )}
                  </div>
                )}

              </div>
            </div>
          );
        })()}

        {/* ── Link họp trực tuyến — cuối form ── */}
        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
          <label className="block text-sm font-medium text-foreground mb-1.5">
            <span className="flex items-center gap-1.5">
              <Link2 size={13} className="text-[#1a56db]" />
              Link họp trực tuyến (Zoom / Google Meet)
              <span className="text-[10px] font-normal text-muted-foreground ml-1">Không bắt buộc</span>
            </span>
          </label>
          <input
            value={virtualLink}
            onChange={(e) => setVirtualLink(e.target.value)}
            placeholder="Nhập đường dẫn cuộc họp nếu có..."
            className={`${fieldBase} ${fieldOk}`}
          />
          {virtualLink && (
            <div className="mt-2 flex items-center gap-2 px-2.5 py-1.5 bg-white border border-slate-200 rounded">
              {virtualLink.includes("zoom")
                ? <Video size={11} className="text-blue-500 flex-shrink-0" />
                : <Video size={11} className="text-green-500 flex-shrink-0" />}
              <span className="text-[11px] text-foreground font-medium">
                {virtualLink.includes("zoom") ? "Zoom Meeting" : virtualLink.includes("meet.google") ? "Google Meet" : "Liên kết ngoài"}
              </span>
              <span className="text-[10px] text-muted-foreground truncate">{virtualLink}</span>
            </div>
          )}
        </div>

        {/* Nút hành động */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
            {!canBook && availCheck !== "checking" && (
              <><AlertCircle size={11} className="text-amber-500" />Điền đầy đủ &amp; hợp lệ để mở khóa nút đặt phòng</>
            )}
          </div>
          <div className="flex gap-2">
            <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-muted-foreground bg-card border border-border rounded-md hover:bg-muted transition-colors">
              Hủy
            </button>
            <button
              onClick={handleSave}
              disabled={!canBook}
              title={availCheck === "checking" ? "Đang kiểm tra lịch trùng, vui lòng chờ..." : !canBook ? "Điền đầy đủ thông tin hợp lệ để đặt phòng" : undefined}
              className={`inline-flex items-center gap-2 px-5 py-2 text-sm font-medium rounded-md transition-all duration-200 ${
                availCheck === "checking"
                  ? "bg-slate-300 text-slate-500 opacity-50 cursor-not-allowed"
                  : !canBook
                    ? "bg-slate-300 text-slate-500 cursor-not-allowed"
                    : "bg-[#1a56db] text-white hover:bg-blue-700 shadow-sm hover:shadow-md"
              }`}
            >
              {availCheck === "checking" ? (
                <><Loader2 size={13} className="animate-spin" />Đang kiểm tra…</>
              ) : (
                <><CheckCircle2 size={13} />Đặt phòng ngay</>
              )}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

// ─── Form Phòng họp ───────────────────────────────────────────────────────────

function RoomForm({ initial, onSave, onCancel }: {
  initial?: Partial<Room>;
  onSave: (data: Omit<Room, "id">) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [capacity, setCapacity] = useState(String(initial?.capacity ?? ""));
  const [floor, setFloor] = useState(initial?.floor ?? "");
  const [equipment, setEquipment] = useState<Equipment[]>(initial?.equipment?.map((e) => e.name) ?? []);
  const [status, setStatus] = useState<RoomStatus>(initial?.status ?? "Available");
  const valid = name.trim().length > 0 && Number(capacity) > 0 && floor.trim().length > 0;
  const toggle = (e: Equipment) => setEquipment((p) => p.includes(e) ? p.filter((x) => x !== e) : [...p, e]);
  const handleSave = () => {
    if (!valid) return;
    onSave({ name: name.trim(), capacity: Number(capacity), floor: floor.trim(), equipment: mkEquip(equipment), status });
  };

  const statusLabelVi: Record<RoomStatus, string> = {
    Available: "Trống",
    Occupied: "Đang sử dụng",
    Maintenance: "Bảo trì",
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className="block text-sm font-medium text-foreground mb-1.5">Tên phòng <span className="text-red-500">*</span></label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="VD: Phòng Hội đồng Alpha"
            className="w-full px-3 py-2 text-sm bg-input-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-ring/40 focus:border-primary transition-colors" />
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5">Sức chứa <span className="text-red-500">*</span></label>
          <input type="number" min={1} value={capacity} onChange={(e) => setCapacity(e.target.value)} placeholder="VD: 20"
            className="w-full px-3 py-2 text-sm bg-input-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-ring/40 focus:border-primary transition-colors" />
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5">Tầng <span className="text-red-500">*</span></label>
          <input value={floor} onChange={(e) => setFloor(e.target.value)} placeholder="VD: Tầng 12"
            className="w-full px-3 py-2 text-sm bg-input-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-ring/40 focus:border-primary transition-colors" />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-foreground mb-2">Trang thiết bị</label>
        <div className="flex flex-wrap gap-2">
          {ALL_EQUIPMENT.map((e) => (
            <button key={e} type="button" onClick={() => toggle(e)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-medium transition-colors ${equipment.includes(e) ? "bg-[#1a56db] text-white border-[#1a56db]" : "bg-card text-muted-foreground border-border hover:border-primary hover:text-primary"}`}>
              {equipmentIcon[e]} {e}
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-foreground mb-2">Trạng thái</label>
        <div className="flex gap-2 flex-wrap">
          {(["Available", "Occupied", "Maintenance"] as RoomStatus[]).map((s) => (
            <button key={s} type="button" onClick={() => setStatus(s)}
              className={`px-3 py-1.5 rounded border text-xs font-medium transition-colors ${status === s ? "bg-[#1a56db] text-white border-[#1a56db]" : "bg-card text-muted-foreground border-border hover:border-primary hover:text-primary"}`}>
              {statusLabelVi[s]}
            </button>
          ))}
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2 border-t border-border">
        <button onClick={onCancel} className="px-4 py-2 text-sm font-medium text-muted-foreground bg-card border border-border rounded-md hover:bg-muted transition-colors">Hủy</button>
        <button onClick={handleSave} disabled={!valid}
          className="px-4 py-2 text-sm font-medium bg-[#1a56db] text-white rounded-md hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
          Lưu phòng
        </button>
      </div>
    </div>
  );
}

// ─── Dropdown Thông báo ───────────────────────────────────────────────────────

function NotificationDropdown({ notifications, onRead, onMarkAllRead, onClose }: {
  notifications: Notification[];
  onRead: (id: string) => void;
  onMarkAllRead: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onClose(); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClose]);

  const iconCfg: Record<Notification["type"], { icon: React.ReactNode; color: string }> = {
    approval: { icon: <CheckCheck size={13} />, color: "text-emerald-600 bg-emerald-50" },
    reminder: { icon: <Clock size={13} />, color: "text-blue-600 bg-blue-50" },
    conflict: { icon: <AlertTriangle size={13} />, color: "text-amber-600 bg-amber-50" },
  };

  return (
    <div ref={ref} className="absolute right-0 top-full mt-2 w-80 bg-card border border-border rounded-lg shadow-xl z-50">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
        <p className="text-sm font-semibold text-foreground">Thông báo</p>
        <span className="text-xs text-muted-foreground font-mono">{notifications.filter((n) => !n.read).length} chưa đọc</span>
      </div>
      <div className="max-h-72 overflow-y-auto divide-y divide-border">
        {notifications.map((n) => {
          const { icon, color } = iconCfg[n.type];
          return (
            <div key={n.id} onClick={() => onRead(n.id)}
              className={`px-4 py-3 flex items-start gap-3 cursor-pointer transition-colors ${n.read ? "opacity-60 hover:bg-muted/30" : "hover:bg-muted/50 bg-blue-50/40"}`}>
              <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${color}`}>{icon}</div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-foreground">{n.title}</p>
                <p className="text-xs text-muted-foreground mt-0.5 truncate">{n.body}</p>
              </div>
              <div className="flex flex-col items-end gap-1 flex-shrink-0">
                <span className="text-[10px] text-muted-foreground font-mono">{n.time}</span>
                {!n.read && <span className="w-2 h-2 rounded-full bg-[#1a56db]" />}
              </div>
            </div>
          );
        })}
      </div>
      <div className="px-4 py-2.5 border-t border-border">
        <button onClick={onMarkAllRead} className="text-xs text-[#1a56db] font-medium hover:underline">Đánh dấu tất cả đã đọc</button>
      </div>
    </div>
  );
}

// ─── Dropdown chuyển vai trò ──────────────────────────────────────────────────

function RoleDropdown({ role, onChange }: { role: UserRole; onChange: (r: UserRole) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const roles: { value: UserRole; labelVi: string; desc: string; icon: React.ReactNode }[] = [
    { value: "Room Manager", labelVi: "Quản lý phòng họp", desc: "Toàn quyền quản trị phòng họp", icon: <ShieldCheck size={13} className="text-[#1a56db]" /> },
    { value: "Host", labelVi: "Nhân viên (Host)", desc: "Đặt phòng & quản lý lịch cá nhân", icon: <UserCircle2 size={13} className="text-emerald-600" /> },
  ];

  const current = roles.find((r) => r.value === role)!;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 text-[10px] text-sidebar-foreground/70 hover:text-white transition-colors"
      >
        {current.icon}
        <span className="font-medium">{current.labelVi}</span>
        <ChevronDown size={10} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute bottom-full mb-2 left-0 w-60 bg-[#1b2845] border border-white/10 rounded-lg shadow-2xl z-50 overflow-hidden">
          <p className="px-3 py-2 text-[10px] font-semibold text-sidebar-foreground/40 uppercase tracking-widest border-b border-white/10">
            Chuyển vai trò
          </p>
          {roles.map((r) => (
            <button
              key={r.value}
              onClick={() => { onChange(r.value); setOpen(false); }}
              className={`w-full flex items-start gap-2.5 px-3 py-2.5 text-left transition-colors hover:bg-white/10 ${role === r.value ? "bg-white/8" : ""}`}
            >
              <div className="mt-0.5">{r.icon}</div>
              <div>
                <p className="text-xs font-semibold text-white">{r.labelVi}</p>
                <p className="text-[10px] text-sidebar-foreground/50">{r.desc}</p>
              </div>
              {role === r.value && <Check size={12} className="ml-auto text-[#1a56db] flex-shrink-0 mt-1" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── QR Code SVG (decorative — no external dependency) ───────────────────────

function QRCodeSVG({ size = 120 }: { size?: number }) {
  // 9×9 module grid — position detection squares + random data modules
  const modules: [number, number][] = [
    // Top-left finder
    [0,0],[0,1],[0,2],[0,3],[0,4],[0,5],[0,6],
    [1,0],[1,6],[2,0],[2,2],[2,3],[2,4],[2,6],
    [3,0],[3,2],[3,4],[3,6],[4,0],[4,2],[4,3],[4,4],[4,6],
    [5,0],[5,6],[6,0],[6,1],[6,2],[6,3],[6,4],[6,5],[6,6],
    // Top-right finder
    [0,12],[0,13],[0,14],[0,15],[0,16],[0,17],[0,18],
    [1,12],[1,18],[2,12],[2,14],[2,15],[2,16],[2,18],
    [3,12],[3,14],[3,16],[3,18],[4,12],[4,14],[4,15],[4,16],[4,18],
    [5,12],[5,18],[6,12],[6,13],[6,14],[6,15],[6,16],[6,17],[6,18],
    // Bottom-left finder
    [12,0],[12,1],[12,2],[12,3],[12,4],[12,5],[12,6],
    [13,0],[13,6],[14,0],[14,2],[14,3],[14,4],[14,6],
    [15,0],[15,2],[15,4],[15,6],[16,0],[16,2],[16,3],[16,4],[16,6],
    [17,0],[17,6],[18,0],[18,1],[18,2],[18,3],[18,4],[18,5],[18,6],
    // Data modules
    [8,2],[8,4],[8,6],[8,8],[8,10],[8,12],[8,14],[8,16],[8,18],
    [9,1],[9,3],[9,5],[9,8],[9,11],[9,13],[9,15],[9,17],
    [10,0],[10,2],[10,4],[10,6],[10,8],[10,10],[10,12],[10,14],[10,16],
    [11,1],[11,3],[11,6],[11,9],[11,12],[11,15],[11,18],
    [12,8],[12,10],[12,12],[12,14],[12,16],[12,18],
    [13,8],[13,10],[13,13],[13,16],[13,18],
    [14,8],[14,10],[14,12],[14,15],[14,17],
    [15,8],[15,11],[15,13],[15,16],[15,18],
    [16,8],[16,10],[16,12],[16,14],[16,17],
    [17,9],[17,11],[17,14],[17,16],[17,18],
    [18,8],[18,10],[18,12],[18,15],[18,17],
  ];
  const cell = size / 20;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none" aria-label="QR Code đặt phòng">
      <rect width={size} height={size} rx="6" fill="white" />
      {modules.map(([r, c]) => (
        <rect key={`${r}-${c}`} x={c * cell + cell * 0.5} y={r * cell + cell * 0.5} width={cell * 0.85} height={cell * 0.85} rx="1" fill="#0f172a" />
      ))}
    </svg>
  );
}

// ─── Kiosk View (Tablet 1024×768 landscape) ──────────────────────────────────

function KioskView({ rooms, bookings, onQuickBook, onSave }: {
  rooms: Room[];
  bookings: Booking[];
  onQuickBook: () => void;
  onSave: (b: Booking) => void;
}) {
  const [selectedRoomId, setSelectedRoomId] = useState(rooms[0]?.id ?? "");
  const [demoOccupied, setDemoOccupied] = useState(true);
  const [zoomModalOpen, setZoomModalOpen] = useState(false);

  const room = rooms.find((r) => r.id === selectedRoomId);

  const todayRoomBookings = useMemo(() =>
    bookings
      .filter((b) => b.roomId === selectedRoomId && b.date === TODAY && b.status !== "Cancelled")
      .sort((a, b) => timeToMin(a.start) - timeToMin(b.start)),
    [bookings, selectedRoomId]
  );

  // Live clock — updates every second
  const [clockTick, setClockTick] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setClockTick(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const nowH = String(clockTick.getHours()).padStart(2, "0");
  const nowM = String(clockTick.getMinutes()).padStart(2, "0");
  const kioskDateStr = clockTick.toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" });

  const kioskMinutes = clockTick.getHours() * 60 + clockTick.getMinutes();

  const activeBooking = todayRoomBookings.find(
    (b) => timeToMin(b.start) <= kioskMinutes && kioskMinutes < timeToMin(b.end)
  );

  const upcomingBookings = todayRoomBookings.filter((b) => timeToMin(b.start) > kioskMinutes);
  const isOccupied = demoOccupied;

  return (
    <div className="flex flex-col h-full bg-[#0f172a] overflow-hidden select-none" style={{ fontFamily: "'Inter','Segoe UI',system-ui,sans-serif" }}>

      {/* ── Top bar ── */}
      <div className="flex items-center justify-between px-6 py-3 bg-[#0f172a] border-b border-white/10 flex-shrink-0">
        {/* Room name */}
        <div className="flex items-center gap-3 min-w-0">
          <DoorOpen size={20} className="text-white/60 flex-shrink-0" />
          <div>
            <h1 className="text-lg font-black text-white tracking-widest uppercase leading-tight truncate">
              {room?.name ?? "—"} ({room?.floor ?? "—"})
            </h1>
            <p className="text-[11px] text-white/40 font-mono tracking-wider uppercase">IT Company · Meeting Room Display</p>
          </div>
        </div>

        {/* Right side: clock + logo + room picker */}
        <div className="flex items-center gap-4 flex-shrink-0">
          {/* Room selector — for demo navigation */}
          <select
            value={selectedRoomId}
            onChange={(e) => setSelectedRoomId(e.target.value)}
            className="text-xs bg-white/10 text-white border border-white/20 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-white/20"
          >
            {rooms.map((r) => (
              <option key={r.id} value={r.id} className="bg-[#1e293b] text-white">{r.name}</option>
            ))}
          </select>

          {/* Demo state toggle */}
          <div className="flex items-center gap-1 bg-white/10 rounded-xl p-1">
            <button
              onClick={() => setDemoOccupied(false)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${!isOccupied ? "bg-emerald-500 text-white shadow" : "text-white/50 hover:text-white"}`}
            >Trống</button>
            <button
              onClick={() => setDemoOccupied(true)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${isOccupied ? "bg-red-500 text-white shadow" : "text-white/50 hover:text-white"}`}
            >Đang họp</button>
          </div>

          {/* Live clock */}
          <div className="text-right">
            <p className="text-2xl font-black text-white font-mono tracking-wider">{nowH}:{nowM}</p>
            <p className="text-[10px] text-white/40 font-mono">{kioskDateStr}</p>
          </div>

          {/* IT Company logo mark */}
          <div className="w-10 h-10 rounded-xl bg-[#1a56db] flex items-center justify-center flex-shrink-0 shadow-lg">
            <DoorOpen size={18} className="text-white" />
          </div>
        </div>
      </div>

      {/* ── Main body: 70% status | 30% timeline ── */}
      <div className="flex flex-1 min-h-0">

        {/* ═══════════════════════ STATUS BLOCK (70%) ═══════════════════════ */}
        <div className={`flex-none w-[70%] flex flex-col items-center justify-center relative overflow-hidden transition-colors duration-700 ${isOccupied ? "bg-gradient-to-br from-red-700 via-red-600 to-red-800" : "bg-gradient-to-br from-emerald-700 via-emerald-600 to-emerald-800"}`}>

          {/* Background texture rings */}
          <div className={`absolute inset-0 flex items-center justify-center pointer-events-none ${isOccupied ? "opacity-10" : "opacity-10"}`}>
            <div className="w-[600px] h-[600px] rounded-full border-[80px] border-white/20" />
            <div className="absolute w-[400px] h-[400px] rounded-full border-[40px] border-white/20" />
          </div>

          {isOccupied ? (
            /* ── OCCUPIED STATE ── */
            <div className="relative z-10 flex flex-col items-center text-center px-12">
              {/* Status dot */}
              <div className="flex items-center gap-3 mb-6">
                <span className="w-4 h-4 rounded-full bg-white animate-pulse" />
                <span className="text-sm font-bold text-white/70 uppercase tracking-[0.3em]">Trạng thái phòng</span>
                <span className="w-4 h-4 rounded-full bg-white animate-pulse" />
              </div>

              {/* BIG STATUS TEXT */}
              <h2 className="text-8xl font-black text-white uppercase tracking-widest leading-none mb-6"
                style={{ textShadow: "0 4px 24px rgba(0,0,0,0.4)" }}>
                ĐANG HỌP
              </h2>

              {/* Meeting details card */}
              <div className="bg-black/25 backdrop-blur-sm border border-white/20 rounded-2xl px-8 py-5 w-full max-w-lg space-y-3">
                <div className="flex items-start gap-3">
                  <span className="text-[11px] text-white/50 uppercase tracking-wider w-28 flex-shrink-0 pt-0.5">Cuộc họp</span>
                  <span className="text-base font-bold text-white leading-snug text-left">
                    {activeBooking?.title ?? "Code Review & Refactoring Session"}
                  </span>
                </div>
                <div className="h-px bg-white/10" />
                <div className="flex items-center gap-3">
                  <span className="text-[11px] text-white/50 uppercase tracking-wider w-28 flex-shrink-0">Chủ trì</span>
                  <span className="text-sm font-semibold text-white/90">
                    {activeBooking?.organizer ?? "Ban Quản Trị IT Company"}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[11px] text-white/50 uppercase tracking-wider w-28 flex-shrink-0">Thời gian</span>
                  <span className="text-sm font-bold text-white font-mono">
                    {activeBooking ? `${activeBooking.start} – ${activeBooking.end}` : "20:00 – 21:30"}
                  </span>
                </div>
                {activeBooking?.attendees && (
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] text-white/50 uppercase tracking-wider w-28 flex-shrink-0">Số người</span>
                    <span className="text-sm text-white/90 flex items-center gap-1.5">
                      <Users size={13} className="text-white/50" />{activeBooking.attendees} người tham dự
                    </span>
                  </div>
                )}
              </div>

              {/* End time countdown hint */}
              {activeBooking && (
                <p className="mt-5 text-sm text-white/50 font-mono">
                  Kết thúc lúc <span className="text-white font-bold">{activeBooking.end}</span>
                </p>
              )}
            </div>

          ) : (
            /* ── AVAILABLE STATE ── */
            <div className="relative z-10 flex flex-col items-center text-center px-10 gap-7 w-full max-w-2xl">
              {/* Status dot */}
              <div className="flex items-center gap-3">
                <span className="w-4 h-4 rounded-full bg-white animate-pulse" />
                <span className="text-sm font-bold text-white/70 uppercase tracking-[0.3em]">Trạng thái phòng</span>
                <span className="w-4 h-4 rounded-full bg-white animate-pulse" />
              </div>

              {/* BIG STATUS TEXT */}
              <h2 className="text-8xl font-black text-white uppercase tracking-widest leading-none"
                style={{ textShadow: "0 4px 24px rgba(0,0,0,0.4)" }}>
                PHÒNG TRỐNG
              </h2>

              {/* Action row */}
              <div className="flex items-stretch gap-6 w-full">

                {/* Quick Book CTA */}
                <button
                  onClick={onQuickBook}
                  className="flex-1 flex flex-col items-center justify-center gap-3 bg-white text-emerald-800 rounded-2xl py-6 px-6 shadow-2xl hover:bg-emerald-50 active:scale-[0.98] transition-all duration-150 group"
                >
                  <div className="w-14 h-14 rounded-2xl bg-emerald-600 flex items-center justify-center group-hover:bg-emerald-700 transition-colors shadow-lg">
                    <Zap size={28} className="text-white" />
                  </div>
                  <div>
                    <p className="text-xl font-black text-emerald-800 leading-tight">Đặt nhanh tại chỗ</p>
                    <p className="text-sm font-semibold text-emerald-600 mt-0.5">15 phút · 30 phút · 60 phút</p>
                    <p className="text-[11px] text-emerald-500 mt-1 font-mono">Nhấn để mở form đặt phòng</p>
                  </div>
                </button>

                {/* QR Code */}
                <button
                  onClick={() => setZoomModalOpen(true)}
                  className="flex flex-col items-center justify-center gap-3 bg-black/20 backdrop-blur-sm border border-white/20 rounded-2xl py-5 px-6 hover:bg-black/35 hover:scale-[1.02] active:scale-[0.98] transition-all duration-150 text-left"
                >
                  <QRCodeSVG size={110} />
                  <div className="text-center">
                    <p className="text-xs font-bold text-white/90">Quét để đặt phòng</p>
                    <p className="text-[10px] text-white/50 mt-0.5 font-mono">itcompany.com/book</p>
                  </div>
                </button>

              </div>

              {/* Capacity hint */}
              {room && (
                <div className="flex items-center gap-2 text-white/60 text-sm">
                  <Users size={14} />
                  <span>Sức chứa tối đa <strong className="text-white">{room.capacity} người</strong></span>
                  <span className="mx-2 text-white/30">·</span>
                  <span>{room.floor}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ═══════════════════════ TIMELINE (30%) ═══════════════════════════ */}
        <div className="flex-1 bg-[#0f172a] border-l border-white/10 flex flex-col overflow-hidden">

          {/* Timeline header */}
          <div className="px-5 py-4 border-b border-white/10 flex-shrink-0">
            <p className="text-[10px] font-bold text-white/40 uppercase tracking-[0.25em]">Lịch họp hôm nay</p>
            <p className="text-sm font-semibold text-white mt-0.5">{kioskDateStr}</p>
          </div>

          {/* Scrollable timeline */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-1">
            {todayRoomBookings.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full gap-3 py-10">
                <CalendarCheck size={32} className="text-white/20" />
                <p className="text-xs text-white/30 text-center">Không có lịch nào<br />trong ngày hôm nay</p>
              </div>
            )}
            {todayRoomBookings.map((b, idx) => {
              const isPast = timeToMin(b.end) < kioskMinutes;
              const isNow = timeToMin(b.start) <= kioskMinutes && kioskMinutes < timeToMin(b.end);
              const isFuture = timeToMin(b.start) > kioskMinutes;
              const isLast = idx === todayRoomBookings.length - 1;

              return (
                <div key={b.id} className="flex gap-3">
                  {/* Timeline spine */}
                  <div className="flex flex-col items-center flex-shrink-0 pt-1">
                    <div className={`w-3 h-3 rounded-full flex-shrink-0 border-2 ${
                      isNow ? "bg-red-500 border-red-300 shadow-lg shadow-red-500/40 animate-pulse"
                      : isPast ? "bg-white/20 border-white/10"
                      : "bg-[#1a56db] border-blue-400"
                    }`} />
                    {!isLast && <div className="w-px flex-1 mt-1 mb-1 min-h-[24px] bg-white/10" />}
                  </div>

                  {/* Card */}
                  <div className={`flex-1 rounded-xl px-3.5 py-3 mb-2 border transition-all ${
                    isNow
                      ? "bg-red-500/20 border-red-500/40"
                      : isPast
                        ? "bg-white/4 border-white/8 opacity-50"
                        : "bg-white/8 border-white/12 hover:bg-white/12"
                  }`}>
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-xs font-semibold leading-snug ${isNow ? "text-red-200" : isPast ? "text-white/40" : "text-white/90"}`}>
                        {b.title}
                      </p>
                      {isNow && (
                        <span className="flex-shrink-0 text-[9px] font-black text-red-300 bg-red-500/30 border border-red-500/40 px-1.5 py-0.5 rounded-full uppercase tracking-wide">
                          Đang diễn ra
                        </span>
                      )}
                    </div>
                    <p className={`text-[11px] font-mono mt-1 ${isNow ? "text-red-300" : isPast ? "text-white/30" : "text-white/50"}`}>
                      {b.start} – {b.end}
                    </p>
                    <div className="flex items-center gap-1.5 mt-1.5">
                      <Users size={9} className={isPast ? "text-white/25" : "text-white/40"} />
                      <span className={`text-[10px] ${isPast ? "text-white/25" : "text-white/40"}`}>{b.attendees} người</span>
                      {b.virtualLink && (
                        <>
                          <span className="text-white/20 mx-0.5">·</span>
                          <Video size={9} className="text-sky-400/60" />
                          <span className="text-[10px] text-sky-400/60">{b.virtualLink.includes("zoom") ? "Zoom" : "Meet"}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer: room equipment */}
          {room && room.equipment.length > 0 && (
            <div className="px-5 py-3 border-t border-white/10 flex-shrink-0">
              <p className="text-[10px] text-white/30 uppercase tracking-wider font-semibold mb-2">Trang thiết bị</p>
              <div className="flex flex-wrap gap-1.5">
                {room.equipment.map((e) => {
                  const dot = e.health === "Healthy" ? "bg-emerald-400" : e.health === "Warning" ? "bg-amber-400" : "bg-red-400";
                  return (
                    <span key={e.name} className="inline-flex items-center gap-1 text-[10px] text-white/50 bg-white/8 border border-white/10 px-2 py-0.5 rounded-full">
                      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${dot}`} />
                      {e.name}
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
      {/* Zoom / QR Modal */}
      {zoomModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-[4px]" onClick={() => setZoomModalOpen(false)} />
          <div className="relative bg-[#1e293b] border border-white/10 rounded-2xl shadow-2xl w-full max-w-md p-6 flex flex-col items-center text-center text-white">
            <button
              onClick={() => setZoomModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-white/10 text-white/60 hover:text-white transition-colors"
            >
              <X size={18} />
            </button>

            {/* Icon Zoom */}
            <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center mb-4 shadow-lg">
              <Video size={24} className="text-white" />
            </div>

            <h3 className="text-lg font-bold">Quét mã QR đặt phòng trực tuyến</h3>
            <p className="text-xs text-white/60 mt-2 mb-4 leading-relaxed">
              Bạn có thể sử dụng điện thoại để quét mã bên dưới để đặt phòng tức thì, hoặc nhấn nút kết nối Zoom bên dưới để tạo ngay cuộc họp trực tuyến.
            </p>

            {/* QR code phóng to */}
            <div className="bg-white p-3 rounded-xl mb-5 shadow-inner">
              <QRCodeSVG size={160} />
            </div>

            {/* Nút bấm kết nối Zoom */}
            <div className="w-full space-y-2">
              <button
                onClick={() => {
                  const randomMeetingId = Math.floor(100000000 + Math.random() * 900000000);
                  const zoomLink = `https://zoom.us/j/${randomMeetingId}`;
                  
                  // Kết thúc sau 30 phút
                  const startHour = clockTick.getHours();
                  const startMin = clockTick.getMinutes();
                  const endMinTotal = startHour * 60 + startMin + 30;
                  const endH = String(Math.floor(endMinTotal / 60) % 24).padStart(2, "0");
                  const endM = String(endMinTotal % 60).padStart(2, "0");

                  const newBooking: Booking = {
                    id: `b${Date.now()}`,
                    roomId: selectedRoomId,
                    roomName: room?.name ?? "",
                    organizer: "Kiosk Display Panel",
                    title: `Cuộc họp Zoom khẩn cấp · ${room?.name}`,
                    date: TODAY,
                    start: `${String(startHour).padStart(2, "0")}:${String(startMin).padStart(2, "0")}`,
                    end: `${endH}:${endM}`,
                    attendees: 5,
                    status: "Confirmed",
                    virtualLink: zoomLink,
                  };

                  onSave(newBooking);
                  setDemoOccupied(true); // Tự động chuyển Kiosk sang "Đang họp"
                  setZoomModalOpen(false);

                  // Mở tab Zoom mới
                  window.open(zoomLink, "_blank");
                }}
                className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 active:scale-[0.98] transition-all text-sm font-semibold rounded-xl flex items-center justify-center gap-2 shadow-md cursor-pointer"
              >
                <Video size={16} />
                Khởi tạo cuộc họp & Kết nối Zoom
              </button>
              <button
                onClick={() => setZoomModalOpen(false)}
                className="w-full py-2.5 px-4 bg-white/5 hover:bg-white/10 transition-all text-sm font-semibold rounded-xl"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── App chính ────────────────────────────────────────────────────────────────

// ─── Toast component ─────────────────────────────────────────────────────────

function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t); }, [onClose]);
  return (
    <div className="fixed bottom-6 right-6 z-[100] flex items-center gap-3 px-4 py-3 bg-emerald-600 text-white rounded-xl shadow-2xl animate-bounce-in" style={{ animation: "slideUp 0.3s ease" }}>
      <CheckCircle2 size={18} />
      <span className="text-sm font-semibold">{message}</span>
      <button onClick={onClose} className="ml-2 opacity-70 hover:opacity-100"><X size={14} /></button>
    </div>
  );
}

export default function App() {
  const [view, setView] = useState<View>("dashboard");
  const [rooms, setRooms] = useState<Room[]>(() => {
    try { const s = localStorage.getItem("mrm_rooms"); return s ? JSON.parse(s) : initialRooms; } catch { return initialRooms; }
  });
  const [bookings, setBookings] = useState<Booking[]>(() => {
    try { const s = localStorage.getItem("mrm_bookings"); return s ? JSON.parse(s) : initialBookings; } catch { return initialBookings; }
  });
  const [notifications, setNotifications] = useState<Notification[]>(initialNotifications);
  const [search, setSearch] = useState("");
  const [historySearch, setHistorySearch] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [role, setRole] = useState<UserRole>("Room Manager");
  const [toast, setToast] = useState<string | null>(null);

  const [addRoomModal, setAddRoomModal] = useState(false);
  const [editRoom, setEditRoom] = useState<Room | null>(null);
  const [deleteRoom, setDeleteRoom] = useState<Room | null>(null);
  const [meetingModal, setMeetingModal] = useState(false);
  const [meetingPrefill, setMeetingPrefill] = useState<MeetingPrefill | undefined>();

  const [calDate, setCalDate] = useState(() => new Date());
  const [checkingSlot, setCheckingSlot] = useState<{ roomId: string; time: string } | null>(null);
  const [historyFilter, setHistoryFilter] = useState("all");

  // ── Real-time clock ──
  const [now, setNow] = useState(getNow());
  useEffect(() => {
    const id = setInterval(() => setNow(getNow()), 30000);
    return () => clearInterval(id);
  }, []);

  // ── localStorage persistence ──
  useEffect(() => { localStorage.setItem("mrm_rooms", JSON.stringify(rooms)); }, [rooms]);
  useEffect(() => { localStorage.setItem("mrm_bookings", JSON.stringify(bookings)); }, [bookings]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const filteredRooms = useMemo(() =>
    rooms.filter((r) => r.name.toLowerCase().includes(search.toLowerCase()) || r.floor.toLowerCase().includes(search.toLowerCase())),
    [rooms, search]
  );

  const stats = useMemo(() => ({
    total: rooms.length,
    available: rooms.filter((r) => r.status === "Available").length,
    occupied: rooms.filter((r) => r.status === "Occupied").length,
    maintenance: rooms.filter((r) => r.status === "Maintenance").length,
  }), [rooms]);

  const pieData = useMemo(() => {
    const confirmed = bookings.filter((b) => b.status === "Confirmed").length;
    const pending = bookings.filter((b) => b.status === "Pending").length;
    const cancelled = bookings.filter((b) => b.status === "Cancelled").length;
    return [
      { name: "Đã xác nhận", value: confirmed },
      { name: "Chờ xác nhận", value: pending },
      { name: "Đã hủy", value: cancelled },
    ];
  }, [bookings]);

  // ── Compute peak hours from actual bookings ──
  const peakHoursData = useMemo(() => {
    return PEAK_HOURS.map((hour) => ({
      hour,
      bookings: bookings.filter((b) =>
        b.status !== "Cancelled" && overlaps(hour, `${String(Number(hour.split(":")[0]) + 1).padStart(2, "0")}:00`, b.start, b.end)
      ).length,
    }));
  }, [bookings]);

  const todayBookings = useMemo(() =>
    bookings.filter((b) => b.date === now.nowDate && b.status !== "Cancelled"),
    [bookings, now.nowDate]
  );

  const filteredBookings = useMemo(() => {
    let list = historyFilter === "all" ? bookings : bookings.filter((b) => b.status === historyFilter);
    if (historySearch.trim()) {
      const q = historySearch.toLowerCase();
      list = list.filter((b) =>
        b.title.toLowerCase().includes(q) ||
        b.roomName.toLowerCase().includes(q) ||
        b.organizer.toLowerCase().includes(q)
      );
    }
    return list.slice().sort((a, b) => b.date.localeCompare(a.date) || b.start.localeCompare(a.start));
  }, [bookings, historyFilter, historySearch]);

  const addRoom = (data: Omit<Room, "id">) => { setRooms((p) => [...p, { ...data, id: `r${Date.now()}` }]); setAddRoomModal(false); };
  const saveEdit = (data: Omit<Room, "id">) => { if (!editRoom) return; setRooms((p) => p.map((r) => r.id === editRoom.id ? { ...data, id: r.id } : r)); setEditRoom(null); };
  const confirmDelete = () => {
    if (!deleteRoom) return;
    setRooms((p) => p.filter((r) => r.id !== deleteRoom.id));
    // Cascade: cancel all bookings for deleted room
    setBookings((p) => p.map((b) => b.roomId === deleteRoom.id ? { ...b, status: "Cancelled" as const } : b));
    setDeleteRoom(null);
    setToast(`Đã xóa phòng "${deleteRoom.name}" và hủy các lịch liên quan.`);
  };
  const saveMeeting = (b: Booking) => {
    setBookings((p) => [...p, b]);
    setMeetingModal(false);
    setToast(`Đặt phòng thành công: "${b.title}"`);
  };
  const cancelBooking = (id: string) => {
    setBookings((p) => p.map((b) => b.id === id ? { ...b, status: "Cancelled" as const } : b));
    setToast("Đã hủy lịch đặt phòng.");
  };
  const checkIn = (id: string) => {
    setBookings((p) => p.map((b) => b.id === id ? { ...b, checkedIn: true } : b));
    setToast("Check-in thành công!");
  };
  const markRead = (id: string) => setNotifications((p) => p.map((n) => n.id === id ? { ...n, read: true } : n));
  const markAllRead = () => setNotifications((p) => p.map((n) => ({ ...n, read: true })));

  const openNewMeeting = useCallback((prefill?: MeetingPrefill) => {
    setMeetingPrefill(prefill);
    setMeetingModal(true);
  }, []);

  const formatDate = (d: Date) => d.toLocaleDateString("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" });
  const shiftDay = (n: number) => { const d = new Date(calDate); d.setDate(d.getDate() + n); setCalDate(d); };

  const timeSlots = ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00"];

  const availabilityData: Record<string, Record<string, string>> = useMemo(() => {
    const result: Record<string, Record<string, string>> = {};
    for (const room of rooms) result[room.id] = {};
    for (const b of bookings) {
      if (b.date === calDate.toISOString().slice(0, 10) && b.status !== "Cancelled") {
        for (const t of timeSlots) {
          if (overlaps(t, `${String(Number(t.split(":")[0]) + 1).padStart(2, "0")}:00`, b.start, b.end)) {
            if (result[b.roomId]) result[b.roomId][t] = "busy";
          }
        }
      }
    }
    return result;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookings, calDate, rooms]);

  const handleSlotClick = (roomId: string, time: string) => {
    setCheckingSlot({ roomId, time });
    setTimeout(() => {
      setCheckingSlot(null);
      openNewMeeting({ roomId, date: calDate.toISOString().slice(0, 10), start: time });
    }, 1000);
  };

  const navItems: { label: string; icon: React.ReactNode; view: View }[] = [
    { label: "Tổng quan", icon: <LayoutDashboard size={16} />, view: "dashboard" },
    { label: "Quản lý phòng họp", icon: <DoorOpen size={16} />, view: "rooms" },
    { label: "Lịch trống phòng", icon: <CalendarDays size={16} />, view: "availability" },
    { label: "Lịch sử đặt phòng", icon: <History size={16} />, view: "history" },
    { label: "Màn hình cửa phòng", icon: <Tablet size={16} />, view: "kiosk" },
  ];

  const viewTitle: Record<View, string> = {
    dashboard: "Tổng quan",
    rooms: "Quản lý phòng họp",
    availability: "Lịch trống phòng",
    history: "Lịch sử đặt phòng",
    kiosk: "Màn hình cửa phòng",
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden" style={{ fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif" }}>

      {/* ── Thanh bên ───────────────────────────────────────── */}
      <aside className={`flex-shrink-0 w-62 bg-sidebar text-sidebar-foreground flex flex-col border-r border-sidebar-border z-30 fixed inset-y-0 left-0 transition-transform duration-200 lg:relative lg:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}
        style={{ width: "15.5rem" }}>
        <div className="px-5 py-5 border-b border-sidebar-border">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#1a56db] flex items-center justify-center">
              <DoorOpen size={16} className="text-white" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white leading-tight">IT Company</p>
              <p className="text-[10px] text-sidebar-foreground/60 font-mono">Meeting Room Manager</p>
            </div>
          </div>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-0.5">
          <p className="px-2 pb-2 text-[10px] font-semibold text-sidebar-foreground/40 uppercase tracking-widest">Điều hướng</p>
          {navItems.map((item) => (
            <button key={item.view} onClick={() => { setView(item.view); setSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors text-left ${view === item.view ? "bg-sidebar-accent text-white" : "text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-white"}`}>
              {item.icon}
              <span className="truncate">{item.label}</span>
              {view === item.view && <ChevronRight size={12} className="ml-auto flex-shrink-0 opacity-60" />}
            </button>
          ))}
        </nav>

        {/* Hồ sơ người dùng + Chuyển vai trò */}
        <div className="px-4 py-4 border-t border-sidebar-border">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-lg bg-[#1a56db] flex items-center justify-center flex-shrink-0 select-none">
              <DoorOpen size={15} className="text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">Ban Quản Trị IT Company</p>
              <p className="text-[10px] text-sidebar-foreground/50 truncate">admin@itcompany.com</p>
            </div>
          </div>
          <div className="mb-1">
            <span className="text-[10px] text-sidebar-foreground/40 uppercase tracking-widest font-semibold">Vai trò</span>
          </div>
          <RoleDropdown role={role} onChange={setRole} />
          {role === "Room Manager" && (
            <div className="mt-2 flex items-center gap-1 text-[10px] text-emerald-400">
              <ShieldCheck size={10} />
              <span>Quyền quản trị đang bật</span>
            </div>
          )}
          {role === "Host" && (
            <div className="mt-2 flex items-center gap-1 text-[10px] text-amber-400">
              <AlertTriangle size={10} />
              <span>Quyền hạn giới hạn (Host)</span>
            </div>
          )}
        </div>
      </aside>

      {sidebarOpen && <div className="fixed inset-0 bg-black/40 z-20 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* ── Nội dung chính ──────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Thanh tiêu đề */}
        <header className="flex-shrink-0 h-14 bg-card border-b border-border flex items-center px-3 sm:px-6 gap-2 sm:gap-4">

          {/* Hamburger — mobile only, large touch target */}
          <button
            className="lg:hidden flex items-center justify-center w-9 h-9 rounded-xl hover:bg-muted active:bg-muted/80 transition-colors flex-shrink-0"
            onClick={() => setSidebarOpen(true)}
            aria-label="Mở menu điều hướng"
          >
            <Menu size={20} className="text-foreground" />
          </button>

          {/* Breadcrumb — desktop */}
          <div className="hidden sm:flex items-center gap-1.5 text-sm text-muted-foreground">
            <span>Hệ thống</span>
            <ChevronRight size={12} />
            <span className="text-foreground font-medium">{viewTitle[view]}</span>
          </div>

          {/* Page title — mobile only */}
          <span className="sm:hidden text-sm font-semibold text-foreground truncate">{viewTitle[view]}</span>

          <div className="flex-1" />

          {/* Search — desktop */}
          <div className="relative hidden sm:block">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm kiếm phòng…"
              className="pl-8 pr-3 py-1.5 text-sm bg-input-background border border-border rounded-md w-52 focus:outline-none focus:ring-2 focus:ring-ring/40 focus:border-primary transition-colors" />
          </div>

          {/* New meeting — desktop */}
          <button onClick={() => openNewMeeting()}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1a56db] text-white text-xs font-medium rounded-md hover:bg-blue-700 transition-colors">
            <Plus size={13} />Cuộc họp mới
          </button>

          {/* New meeting icon — mobile */}
          <button onClick={() => openNewMeeting()}
            className="sm:hidden flex items-center justify-center w-9 h-9 rounded-xl bg-[#1a56db] text-white hover:bg-blue-700 active:bg-blue-800 transition-colors flex-shrink-0"
            aria-label="Tạo cuộc họp mới">
            <Plus size={18} />
          </button>

          {/* User identity chip — desktop only */}
          <div className="hidden sm:flex items-center gap-2 pl-1 pr-2.5 py-1 bg-slate-50 border border-border rounded-full">
            {/* Initials avatar */}
            <div className="w-6 h-6 rounded-md bg-[#1a56db] flex items-center justify-center flex-shrink-0 select-none">
              <span className="text-[9px] font-black text-white tracking-tighter">BQT</span>
            </div>
            <div className="leading-none">
              <p className="text-xs font-semibold text-foreground whitespace-nowrap">Ban Quản Trị IT Company</p>
              <p className="text-[10px] text-muted-foreground whitespace-nowrap">admin@itcompany.com</p>
            </div>
            {/* Role dot */}
            <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ml-0.5 ${role === "Room Manager" ? "bg-[#1a56db]" : "bg-emerald-500"}`}
              title={role === "Room Manager" ? "Quản lý phòng họp" : "Nhân viên (Host)"} />
          </div>

          {/* Notification bell */}
          <div className="relative flex-shrink-0">
            <button onClick={() => setNotifOpen((v) => !v)}
              className="relative flex items-center justify-center w-9 h-9 rounded-xl hover:bg-muted transition-colors"
              aria-label="Thông báo">
              <Bell size={18} className="text-muted-foreground" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center font-mono">
                  {unreadCount}
                </span>
              )}
            </button>
            {notifOpen && <NotificationDropdown notifications={notifications} onRead={markRead} onMarkAllRead={markAllRead} onClose={() => setNotifOpen(false)} />}
          </div>
        </header>

        {/* Nội dung trang */}
        <main className={`flex-1 overflow-y-auto ${view === "kiosk" ? "overflow-hidden h-full flex flex-col" : "p-4 lg:p-6"}`}>

          {/* ── TỔNG QUAN ────────────────────────────────────── */}
          {view === "dashboard" && (
            <div className="space-y-6 max-w-6xl">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <h1 className="text-xl font-bold text-foreground">Tổng quan hệ thống</h1>
                  <p className="text-sm text-muted-foreground mt-0.5">{new Date().toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · {String(new Date().getHours()).padStart(2,"0")}:{String(new Date().getMinutes()).padStart(2,"0")}</p>
                </div>
                <button onClick={() => openNewMeeting()}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#1a56db] text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors">
                  <Plus size={15} />Lên lịch họp
                </button>
              </div>

              {/* Thẻ số liệu */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard label="Tổng số phòng" value={stats.total} sub="trên tất cả các tầng" icon={<DoorOpen size={18} className="text-blue-600" />} color="bg-blue-50" />
                <StatCard label="Phòng trống" value={stats.available} sub="có thể đặt ngay" icon={<CheckCircle2 size={18} className="text-emerald-600" />} color="bg-emerald-50" />
                <StatCard label="Đang sử dụng" value={stats.occupied} sub="đang được sử dụng" icon={<Users size={18} className="text-amber-600" />} color="bg-amber-50" />
                <StatCard label="Đang bảo trì" value={stats.maintenance} sub="đang được sửa chữa" icon={<AlertCircle size={18} className="text-slate-500" />} color="bg-slate-100" />
              </div>

              {/* Biểu đồ */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 bg-card rounded-lg border border-border p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <BarChart2 size={15} className="text-[#1a56db]" />
                    <h3 className="text-sm font-semibold text-foreground">Xu hướng sử dụng — Giờ cao điểm</h3>
                  </div>
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={peakHoursData} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
                      <CartesianGrid key="lc-grid" strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" />
                      <XAxis key="lc-xaxis" dataKey="hour" tick={{ fontSize: 10, fontFamily: "monospace", fill: "#5a6a84" }} />
                      <YAxis key="lc-yaxis" tick={{ fontSize: 10, fontFamily: "monospace", fill: "#5a6a84" }} />
                      <Tooltip key="lc-tooltip" contentStyle={{ fontSize: 12, border: "1px solid #e8ecf4", borderRadius: 6 }} labelStyle={{ fontWeight: 600, color: "#0e1a2e" }} />
                      <Line key="lc-line-bookings" type="monotone" dataKey="bookings" stroke="#1a56db" strokeWidth={2.5} dot={{ r: 3, fill: "#1a56db" }} activeDot={{ r: 5 }} name="Lịch đặt" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <div className="bg-card rounded-lg border border-border p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <Circle size={15} className="text-[#1a56db]" />
                    <h3 className="text-sm font-semibold text-foreground">Phản hồi cuộc họp</h3>
                  </div>
                  <ResponsiveContainer width="100%" height={160}>
                    <PieChart>
                      <Pie key="pc-pie" data={pieData} cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={3} dataKey="value">
                        {pieData.map((entry, i) => <Cell key={`pc-cell-${entry.name}`} fill={PIE_COLORS[i]} />)}
                      </Pie>
                      <Tooltip key="pc-tooltip" contentStyle={{ fontSize: 11, border: "1px solid #e8ecf4", borderRadius: 6 }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-1 mt-2">
                    {pieData.map((entry, i) => (
                      <div key={entry.name} className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-sm" style={{ background: PIE_COLORS[i] }} />
                          <span className="text-muted-foreground">{entry.name}</span>
                        </span>
                        <span className="font-mono font-medium text-foreground">{entry.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Cuộc họp hôm nay + Gợi ý phòng */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 bg-card rounded-lg border border-border">
                  <div className="px-5 py-4 border-b border-border flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-semibold text-foreground">Cuộc họp đang diễn ra &amp; sắp tới hôm nay</h2>
                      <p className="text-xs text-muted-foreground mt-0.5">Giờ hệ thống: {String(Math.floor(now.nowMinutes / 60)).padStart(2,"0")}:{String(now.nowMinutes % 60).padStart(2,"0")} · Nhận phòng mở trước 15 phút</p>
                    </div>
                    <Clock size={15} className="text-muted-foreground" />
                  </div>
                  {/* ── Ghost Meeting Prevention Banner ── */}
                  <div className="mx-4 mt-3 mb-1 flex items-start gap-3 px-3.5 py-3 bg-amber-50 border border-amber-200 rounded-xl">
                    {/* Icon container */}
                    <div className="flex-shrink-0 mt-0.5">
                      <div className="w-6 h-6 rounded-lg bg-amber-100 border border-amber-300 flex items-center justify-center">
                        <AlertTriangle size={13} className="text-amber-600" />
                      </div>
                    </div>
                    {/* Text */}
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-semibold text-amber-800 mb-0.5">Quy định hệ thống — Ghost Meeting Prevention</p>
                      <p className="text-[10px] text-amber-700 leading-relaxed">
                        Vui lòng bấm nút{" "}
                        <span className="inline-flex items-center gap-0.5 font-bold bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded text-amber-900">
                          <LogIn size={9} />Check-in
                        </span>{" "}
                        trong vòng <span className="font-bold">15 phút</span> kể từ thời điểm bắt đầu cuộc họp.
                        Sau 15 phút nếu không có hoạt động check-in, hệ thống sẽ tự động giải phóng phòng
                        về trạng thái{" "}
                        <span className="inline-flex items-center gap-1 font-bold bg-emerald-50 border border-emerald-300 px-1.5 py-0.5 rounded text-emerald-700">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />Trống
                        </span>{" "}
                        để tối ưu hiệu suất sử dụng.
                      </p>
                    </div>
                  </div>

                  <div className="divide-y divide-border mt-2">
                    {todayBookings.length === 0 && (
                      <p className="px-5 py-8 text-sm text-muted-foreground text-center">Không có cuộc họp nào hôm nay.</p>
                    )}
                    {todayBookings.map((b) => {
                      const eligible = canCheckIn(b, now.nowDate, now.nowMinutes);
                      const ci = b.checkedIn;
                      return (
                        <div key={b.id} className="px-5 py-3.5 flex items-center gap-3 hover:bg-muted/30 transition-colors">
                          <div className={`w-1.5 h-10 rounded-full flex-shrink-0 ${ci ? "bg-emerald-500" : eligible ? "bg-amber-500" : "bg-[#1a56db]"}`} />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="text-sm font-medium text-foreground truncate">{b.title}</p>
                              {eligible && !ci && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-300 px-1.5 py-0.5 rounded animate-pulse">
                                  <AlertTriangle size={8} />Cần check-in ngay!
                                </span>
                              )}
                              {b.repeat && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-purple-700 bg-purple-50 border border-purple-200 px-1.5 py-0.5 rounded font-mono">
                                  <RefreshCw size={9} />{b.repeat}
                                </span>
                              )}
                              {b.virtualLink && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-sky-700 bg-sky-50 border border-sky-200 px-1.5 py-0.5 rounded">
                                  <Video size={9} />{b.virtualLink.includes("zoom") ? "Zoom" : "Meet"}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground">{b.roomName} · {b.organizer}</p>
                          </div>
                          <div className="flex items-center gap-3 flex-shrink-0">
                            <div className="text-right">
                              <p className="text-xs font-mono font-medium text-foreground">{b.start}–{b.end}</p>
                              <BookingStatusBadge status={b.status} />
                            </div>
                            {ci ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium rounded-md">
                                <CheckCheck size={12} />Đã nhận phòng
                              </span>
                            ) : eligible ? (
                              /* Glowing pulse button */
                              <div className="relative flex-shrink-0">
                                <span className="absolute inset-0 rounded-md bg-[#1a56db] opacity-40 animate-ping" />
                                <button
                                  onClick={() => checkIn(b.id)}
                                  className="relative inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1a56db] text-white text-xs font-semibold rounded-md hover:bg-blue-700 active:bg-blue-800 transition-colors shadow-md"
                                  style={{ boxShadow: "0 0 0 0 rgba(26,86,219,0.5)" }}
                                >
                                  <LogIn size={12} />Check-in
                                </button>
                              </div>
                            ) : (
                              <button
                                disabled
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-muted text-muted-foreground text-xs font-medium rounded-md cursor-not-allowed border border-border"
                                title="Check-in mở trước 15 phút khi đến giờ họp"
                              >
                                <LogIn size={12} />Check-in
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <RoomSuggestionWidget rooms={rooms} />
              </div>
            </div>
          )}

          {/* ── QUẢN LÝ PHÒNG HỌP ────────────────────────────── */}
          {view === "rooms" && (
            <div className="space-y-4 max-w-6xl">

              {/* Page header */}
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h1 className="text-xl font-bold text-foreground">Quản lý phòng họp</h1>
                  <p className="text-sm text-muted-foreground mt-0.5">{rooms.length} phòng tổng cộng</p>
                </div>
                {role === "Room Manager" ? (
                  <button onClick={() => setAddRoomModal(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-[#1a56db] text-white text-sm font-medium rounded-xl hover:bg-blue-700 active:bg-blue-800 transition-colors shadow-sm">
                    <Plus size={15} />Thêm phòng mới
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-2 bg-muted text-muted-foreground text-xs font-medium rounded-xl border border-border cursor-not-allowed">
                    <ShieldCheck size={13} />Chỉ dành cho Quản lý
                  </span>
                )}
              </div>

              {/* Mobile search bar — visible only on small screens */}
              <div className="relative sm:hidden">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm kiếm tên phòng…"
                  className="w-full pl-9 pr-4 py-2.5 text-sm bg-input-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-ring/40 focus:border-primary transition-colors"
                />
              </div>

              {role === "Host" && (
                <div className="flex items-start gap-2.5 px-3 py-2.5 bg-amber-50 border border-amber-200 rounded-xl">
                  <AlertTriangle size={13} className="text-amber-600 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-amber-800">
                    Vai trò <span className="font-semibold">Nhân viên (Host)</span> — không thể thêm hoặc xóa phòng. Chuyển vai trò ở thanh bên trái.
                  </p>
                </div>
              )}

              {/* Equipment health legend */}
              <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                <span className="font-medium text-foreground">Tình trạng:</span>
                <span className="flex items-center gap-1.5"><HealthDot health="Healthy" />Hoạt động tốt</span>
                <span className="flex items-center gap-1.5"><HealthDot health="Warning" />Hoạt động kém</span>
                <span className="flex items-center gap-1.5"><HealthDot health="Fault" />Hỏng</span>
              </div>

              {/* ── MOBILE: Card grid (< sm) ── */}
              <div className="sm:hidden space-y-3">
                {filteredRooms.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-14 px-4 bg-card border border-border rounded-2xl">
                    <div className="w-16 h-16 rounded-2xl bg-blue-50 border-2 border-blue-100 flex items-center justify-center mb-4">
                      <svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
                        <circle cx="15" cy="15" r="10" stroke="#93C5FD" strokeWidth="2.5" fill="white"/>
                        <line x1="22.5" y1="22.5" x2="33" y2="33" stroke="#93C5FD" strokeWidth="2.5" strokeLinecap="round"/>
                        <line x1="10" y1="10" x2="20" y2="20" stroke="#EF4444" strokeWidth="2" strokeLinecap="round"/>
                        <line x1="20" y1="10" x2="10" y2="20" stroke="#EF4444" strokeWidth="2" strokeLinecap="round"/>
                      </svg>
                    </div>
                    <p className="text-sm font-semibold text-slate-600 mb-1">Không tìm thấy phòng phù hợp</p>
                    <p className="text-xs text-slate-400 text-center leading-relaxed max-w-[220px]">Vui lòng kiểm tra lại từ khóa tìm kiếm.</p>
                    {search && (
                      <button onClick={() => setSearch("")}
                        className="mt-3 text-xs text-[#1a56db] font-medium hover:underline">
                        Xóa tìm kiếm
                      </button>
                    )}
                  </div>
                ) : (
                  filteredRooms.map((room) => (
                    <RoomCard
                      key={room.id}
                      room={room}
                      role={role}
                      onEdit={setEditRoom}
                      onDelete={setDeleteRoom}
                    />
                  ))
                )}
                <p className="text-[11px] text-muted-foreground text-center font-mono pb-1">
                  {filteredRooms.length} / {rooms.length} phòng
                </p>
              </div>

              {/* ── DESKTOP: Table (≥ sm) ── */}
              <div className="hidden sm:block bg-card rounded-lg border border-border overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted/60 border-b border-border">
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Tên phòng</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Tầng</th>
                        <th className="text-center px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Sức chứa</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Trang thiết bị</th>
                        <th className="text-center px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Trạng thái</th>
                        <th className="text-center px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredRooms.length === 0 && <EmptyRoomSearch query={search} />}
                      {filteredRooms.map((room) => {
                        const hasFault = room.equipment.some((e) => e.health === "Fault");
                        const hasWarn  = room.equipment.some((e) => e.health === "Warning");
                        return (
                          <tr key={room.id} className="hover:bg-muted/30 transition-colors">
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-2">
                                <p className="font-medium text-foreground">{room.name}</p>
                                {hasFault && <span className="text-[10px] font-medium bg-red-50 text-red-600 border border-red-200 px-1.5 py-0.5 rounded font-mono">HỎNG</span>}
                                {!hasFault && hasWarn && <span className="text-[10px] font-medium bg-amber-50 text-amber-600 border border-amber-200 px-1.5 py-0.5 rounded font-mono">CẢNH BÁO</span>}
                              </div>
                            </td>
                            <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">{room.floor}</td>
                            <td className="px-4 py-3.5 text-center">
                              <span className="inline-flex items-center gap-1 font-mono text-xs font-medium text-foreground">
                                <Users size={11} className="text-muted-foreground" />{room.capacity} chỗ
                              </span>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex flex-wrap gap-1">
                                {room.equipment.map((e) => <EquipmentHealthTag key={e.name} item={e} />)}
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-center"><StatusBadge status={room.status} /></td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  onClick={() => role === "Room Manager" ? setEditRoom(room) : null}
                                  disabled={role !== "Room Manager"}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-blue-50 hover:text-blue-600 text-muted-foreground transition-colors disabled:opacity-30 disabled:cursor-not-allowed text-xs"
                                  title={role === "Room Manager" ? "Sửa phòng" : "Yêu cầu vai trò Quản lý"}>
                                  <Pencil size={12} />Sửa
                                </button>
                                <button
                                  onClick={() => role === "Room Manager" ? setDeleteRoom(room) : null}
                                  disabled={role !== "Room Manager"}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-red-50 hover:text-red-600 text-muted-foreground transition-colors disabled:opacity-30 disabled:cursor-not-allowed text-xs"
                                  title={role === "Room Manager" ? "Xóa phòng" : "Yêu cầu vai trò Quản lý"}>
                                  <Trash2 size={12} />Xóa
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="px-4 py-3 border-t border-border bg-muted/30">
                  <p className="text-xs text-muted-foreground font-mono">Hiển thị {filteredRooms.length} / {rooms.length} phòng</p>
                </div>
              </div>
            </div>
          )}

          {/* ── LỊCH TRỐNG PHÒNG ─────────────────────────────── */}
          {view === "availability" && (
            <div className="space-y-4 max-w-6xl">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <h1 className="text-xl font-bold text-foreground">Lịch trống phòng</h1>
                  <p className="text-sm text-muted-foreground mt-0.5">Nhấn vào ô trống để đặt phòng · Hệ thống tự động kiểm tra lịch trùng</p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-2">
                    <button onClick={() => shiftDay(-1)} className="p-1 rounded hover:bg-muted transition-colors"><ChevronLeft size={14} /></button>
                    <span className="text-sm font-medium text-foreground px-2 min-w-48 text-center">{formatDate(calDate)}</span>
                    <button onClick={() => shiftDay(1)} className="p-1 rounded hover:bg-muted transition-colors"><ChevronRight size={14} /></button>
                  </div>
                  <button onClick={() => openNewMeeting()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#1a56db] text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors">
                    <Plus size={14} />Đặt phòng
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-emerald-50 border border-emerald-300 inline-block" />Trống (nhấn để đặt)</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-amber-100 border border-amber-300 inline-block" />Đang sử dụng</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-blue-100 border border-blue-300 inline-block" />Đang kiểm tra…</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-slate-100 border border-slate-300 inline-block" />Bảo trì</span>
              </div>

              <div className="bg-card rounded-lg border border-border overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-muted/60 border-b border-border">
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground min-w-[180px]">Phòng</th>
                        {timeSlots.map((t) => (
                          <th key={t} className="text-center px-2 py-3 text-xs font-semibold text-muted-foreground font-mono min-w-[52px]">{t}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {rooms.map((room) => (
                        <tr key={room.id} className="hover:bg-muted/20 transition-colors">
                          <td className="px-4 py-2.5">
                            <p className="font-medium text-foreground">{room.name}</p>
                            <p className="text-muted-foreground font-mono text-[10px]">{room.floor} · {room.capacity} chỗ</p>
                          </td>
                          {timeSlots.map((t) => {
                            const isBusy = (availabilityData[room.id] ?? {})[t] === "busy";
                            const isMaint = room.status === "Maintenance";
                            const isChecking = checkingSlot?.roomId === room.id && checkingSlot?.time === t;
                            return (
                              <td key={t} className="px-1 py-2.5 text-center">
                                <div
                                  className={`mx-auto w-9 h-7 rounded flex items-center justify-center text-[10px] font-medium transition-all duration-200
                                    ${isMaint
                                      ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed"
                                      : isBusy
                                        ? "bg-amber-100 text-amber-700 border border-amber-200"
                                        : isChecking
                                          ? "bg-blue-100 text-blue-600 border border-blue-300 animate-pulse"
                                          : "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 hover:scale-105 cursor-pointer"
                                    }`}
                                  title={isMaint ? "Đang bảo trì" : isBusy ? "Đang sử dụng" : isChecking ? "Đang kiểm tra lịch trùng…" : "Nhấn để đặt phòng này"}
                                  onClick={() => { if (!isMaint && !isBusy && !isChecking) handleSlotClick(room.id, t); }}
                                >
                                  {isMaint ? "—" : isBusy ? "●" : isChecking ? <Loader2 size={10} className="animate-spin" /> : "○"}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ── LỊCH SỬ ĐẶT PHÒNG ───────────────────────────── */}
          {view === "history" && (
            <div className="space-y-4 max-w-5xl">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <h1 className="text-xl font-bold text-foreground">Lịch sử đặt phòng</h1>
                  <p className="text-sm text-muted-foreground mt-0.5">{filteredBookings.length} / {bookings.length} bản ghi</p>
                </div>
                {/* Bộ lọc trạng thái */}
                <div className="flex items-center gap-1 bg-muted/60 border border-border rounded-lg p-1">
                  {([
                    { key: "all", label: "Tất cả" },
                    { key: "Confirmed", label: "Đã xác nhận" },
                    { key: "Completed", label: "Hoàn thành" },
                    { key: "Pending", label: "Chờ xác nhận" },
                    { key: "Cancelled", label: "Đã hủy" },
                  ] as { key: string; label: string }[]).map((f) => (
                    <button key={f.key} onClick={() => setHistoryFilter(f.key)}
                      className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap ${historyFilter === f.key ? "bg-card shadow-sm text-foreground border border-border" : "text-muted-foreground hover:text-foreground"}`}>
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
              {/* Thanh tìm kiếm lịch sử */}
              <div className="relative">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Tìm kiếm theo tên cuộc họp, phòng, người tổ chức…"
                  className="w-full pl-9 pr-4 py-2 text-sm bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-ring/40 focus:border-primary transition-colors"
                />
              </div>
              <div className="bg-card rounded-lg border border-border overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted/60 border-b border-border">
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Cuộc họp</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Phòng</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Người tổ chức</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Ngày &amp; Giờ</th>
                        <th className="text-center px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Số người</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Tiện ích thêm</th>
                        <th className="text-center px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredBookings.length === 0 && <EmptyBookingHistory />}
                      {filteredBookings.map((b) => (
                        <tr key={b.id} className="hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-3.5 font-medium text-foreground">{b.title}</td>
                          <td className="px-4 py-3.5 text-muted-foreground">{b.roomName}</td>
                          <td className="px-4 py-3.5 text-muted-foreground">{b.organizer}</td>
                          <td className="px-4 py-3.5 font-mono text-xs text-foreground">
                            <p>{b.date}</p>
                            <p className="text-muted-foreground">{b.start}–{b.end}</p>
                          </td>
                          <td className="px-4 py-3.5 text-center font-mono text-xs font-medium text-foreground">{b.attendees}</td>
                          <td className="px-4 py-3.5">
                            <div className="flex flex-wrap gap-1">
                              {b.repeat && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-purple-700 bg-purple-50 border border-purple-200 px-1.5 py-0.5 rounded font-mono">
                                  <RefreshCw size={9} />{b.repeat}
                                </span>
                              )}
                              {b.virtualLink && (
                                <a href={b.virtualLink} target="_blank" rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[10px] font-medium text-sky-700 bg-sky-50 border border-sky-200 px-1.5 py-0.5 rounded hover:bg-sky-100 transition-colors">
                                  <Video size={9} />{b.virtualLink.includes("zoom") ? "Zoom" : "Meet"}
                                </a>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-center"><BookingStatusBadge status={b.status} /></td>
                          <td className="px-4 py-3.5 text-center">
                            {(b.status === "Confirmed" || b.status === "Pending") && (
                              <button
                                onClick={() => cancelBooking(b.id)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium text-red-600 hover:bg-red-50 border border-red-200 transition-colors"
                                title="Hủy lịch đặt phòng này"
                              >
                                <X size={11} />Hủy
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ── MÀN HÌNH CỬA PHÒNG (KIOSK) ──────────────────── */}
          {view === "kiosk" && (
            <KioskView
              rooms={rooms}
              bookings={bookings}
              onQuickBook={() => openNewMeeting()}
              onSave={saveMeeting}
            />
          )}

        </main>
      </div>

      {/* ── Modals ──────────────────────────────────────────── */}
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      <CreateMeetingModal
        open={meetingModal}
        onClose={() => setMeetingModal(false)}
        rooms={rooms}
        bookings={bookings}
        onSave={saveMeeting}
        prefill={meetingPrefill}
        nowDate={now.nowDate}
        nowMinutes={now.nowMinutes}
      />

      <Modal open={addRoomModal} onClose={() => setAddRoomModal(false)} title="Thêm phòng mới">
        <RoomForm onSave={addRoom} onCancel={() => setAddRoomModal(false)} />
      </Modal>

      <Modal open={!!editRoom} onClose={() => setEditRoom(null)} title="Chỉnh sửa phòng">
        {editRoom && <RoomForm initial={editRoom} onSave={saveEdit} onCancel={() => setEditRoom(null)} />}
      </Modal>

      <Modal open={!!deleteRoom} onClose={() => setDeleteRoom(null)} title="Xóa phòng">
        {deleteRoom && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 p-4 bg-red-50 rounded-lg border border-red-100">
              <AlertCircle size={18} className="text-red-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-red-800">Hành động này không thể hoàn tác.</p>
                <p className="text-sm text-red-700 mt-1">
                  Bạn đang xóa vĩnh viễn phòng <span className="font-semibold">{deleteRoom.name}</span> ({deleteRoom.floor}, {deleteRoom.capacity} chỗ ngồi).
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setDeleteRoom(null)} className="px-4 py-2 text-sm font-medium text-muted-foreground bg-card border border-border rounded-md hover:bg-muted transition-colors">Hủy</button>
              <button onClick={confirmDelete} className="px-4 py-2 text-sm font-medium bg-red-600 text-white rounded-md hover:bg-red-700 active:bg-red-800 transition-colors">Xóa phòng</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
