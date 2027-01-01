import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import {
  DEFAULT_MASTER_DATA,
  DoorprizeWinner,
  MemberSurvey,
  SiteMasterData,
} from "@/lib/event-data";

const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "local-db.json");

interface LocalDb {
  masterData: SiteMasterData;
  surveys: MemberSurvey[];
  winners: DoorprizeWinner[];
  feedback: Record<string, unknown>[];
}

const EMPTY_DB: LocalDb = {
  masterData: DEFAULT_MASTER_DATA,
  surveys: [],
  winners: [],
  feedback: [],
};

async function readDb(): Promise<LocalDb> {
  try {
    const raw = await fs.readFile(DB_FILE, "utf-8");
    const parsed = JSON.parse(raw) as Partial<LocalDb>;
    return {
      masterData: {
        ...DEFAULT_MASTER_DATA,
        ...(parsed.masterData ?? {}),
        eventMeta: {
          ...DEFAULT_MASTER_DATA.eventMeta,
          ...(parsed.masterData?.eventMeta ?? {}),
        },
      },
      surveys: Array.isArray(parsed.surveys) ? parsed.surveys : [],
      winners: Array.isArray(parsed.winners) ? parsed.winners : [],
      feedback: Array.isArray(parsed.feedback) ? parsed.feedback : [],
    };
  } catch {
    return { ...EMPTY_DB };
  }
}

async function writeDb(db: LocalDb): Promise<void> {
  await fs.mkdir(DB_DIR, { recursive: true });
  await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
}

export async function GET(req: NextRequest) {
  const key = req.nextUrl.searchParams.get("key") || "all";
  const db = await readDb();
  if (key === "masterData") return NextResponse.json(db.masterData);
  if (key === "surveys") return NextResponse.json(db.surveys);
  if (key === "winners") return NextResponse.json(db.winners);
  if (key === "feedback") return NextResponse.json(db.feedback);
  return NextResponse.json(db);
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      action: string;
      payload?: unknown;
      ticketCode?: string;
      ticketCodes?: string[];
      nextState?: boolean;
      id?: string;
      status?: "Sudah Diambil" | "Menunggu Pengambilan";
    };

    const db = await readDb();

    switch (body.action) {
      case "saveMasterData": {
        db.masterData = body.payload as SiteMasterData;
        await writeDb(db);
        return NextResponse.json({ ok: true });
      }
      case "submitSurvey": {
        const payload = body.payload as Omit<MemberSurvey, "id" | "created_at">;
        const newItem: MemberSurvey = {
          ...payload,
          id: `local-${Date.now()}`,
          created_at: new Date().toISOString(),
        };
        db.surveys = [newItem, ...db.surveys];
        await writeDb(db);
        return NextResponse.json({ data: newItem, error: null });
      }
      case "toggleCheckIn": {
        const checkedInAt = body.nextState ? new Date().toISOString() : null;
        db.surveys = db.surveys.map((s) =>
          s.ticket_code === body.ticketCode
            ? { ...s, is_checked_in: Boolean(body.nextState), checked_in_at: checkedInAt }
            : s
        );
        await writeDb(db);
        return NextResponse.json({ ok: true });
      }
      case "bulkToggleCheckIn": {
        const codeSet = new Set(body.ticketCodes || []);
        const checkedInAt = body.nextState ? new Date().toISOString() : null;
        db.surveys = db.surveys.map((s) =>
          codeSet.has(s.ticket_code)
            ? { ...s, is_checked_in: Boolean(body.nextState), checked_in_at: checkedInAt }
            : s
        );
        await writeDb(db);
        return NextResponse.json({ ok: true, count: codeSet.size });
      }
      case "addWinner": {
        const payload = body.payload as Omit<DoorprizeWinner, "id" | "drawn_at">;
        const newWinner: DoorprizeWinner = {
          ...payload,
          id: `win-${Date.now()}`,
          drawn_at: new Date().toISOString(),
        };
        db.winners = [newWinner, ...db.winners];
        await writeDb(db);
        return NextResponse.json({ data: newWinner });
      }
      case "updateWinnerClaimStatus": {
        db.winners = db.winners.map((w) =>
          w.id === body.id ? { ...w, claim_status: body.status! } : w
        );
        await writeDb(db);
        return NextResponse.json({ ok: true });
      }
      case "deleteWinner": {
        db.winners = db.winners.filter((w) => w.id !== body.id);
        await writeDb(db);
        return NextResponse.json({ ok: true });
      }
      case "clearAllSurveys": {
        db.surveys = [];
        await writeDb(db);
        return NextResponse.json({ ok: true });
      }
      case "clearAllWinners": {
        db.winners = [];
        await writeDb(db);
        return NextResponse.json({ ok: true });
      }
      case "clearAllOperationalData": {
        db.surveys = [];
        db.winners = [];
        db.feedback = [];
        await writeDb(db);
        return NextResponse.json({ ok: true });
      }
      case "clearAllFeedback": {
        db.feedback = [];
        await writeDb(db);
        return NextResponse.json({ ok: true });
      }
      case "submitFeedback": {
        db.feedback = [
          {
            ...(body.payload as Record<string, unknown>),
            id: `fb-${Date.now()}`,
            created_at: new Date().toISOString(),
          },
          ...db.feedback,
        ];
        await writeDb(db);
        return NextResponse.json({ ok: true });
      }
      default:
        return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Server error" },
      { status: 500 }
    );
  }
}
