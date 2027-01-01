import { NextRequest, NextResponse } from "next/server";

const COOKIE_NAME = "garteks_admin_session";

function getCredentials() {
  return {
    username: process.env.ADMIN_USERNAME || "admin_garteks",
    password: process.env.ADMIN_PASSWORD || "Garteks20!",
  };
}

export async function GET(req: NextRequest) {
  const token = req.cookies.get(COOKIE_NAME)?.value;
  const creds = getCredentials();
  if (token === creds.username) {
    return NextResponse.json({ authenticated: true, username: creds.username });
  }
  return NextResponse.json({ authenticated: false }, { status: 401 });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      username?: string;
      password?: string;
    };
    const creds = getCredentials();

    if (
      (body.username || "").trim() === creds.username &&
      (body.password || "") === creds.password
    ) {
      const res = NextResponse.json({
        ok: true,
        username: creds.username,
      });
      res.cookies.set(COOKIE_NAME, creds.username, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 12, // 12 jam
      });
      return res;
    }

    return NextResponse.json(
      { ok: false, error: "Username atau password salah." },
      { status: 401 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Permintaan login tidak valid." },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
