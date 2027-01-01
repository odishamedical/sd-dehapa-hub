import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { AdminAuthError, getAdminDb, verifySignedInUser } from "@/lib/v3AdminServer";

export async function POST(req: NextRequest) {
  try {
    const user = await verifySignedInUser(req);
    const body = await req.json();
    const db = getAdminDb();

    const adminSnap = await db.collection("admin_users").doc(user.uid).get();
    const adminRole = adminSnap.exists ? (adminSnap.data() as any)?.role : null;
    const isVerifiedAdmin = adminRole === "super_admin" || adminRole === "platform_admin";

    const title = String(body.title || "").trim();
    const shopName = String(body.shopName || "").trim();
    if (!title || !shopName) {
      return NextResponse.json({ error: "title and shopName are required." }, { status: 400 });
    }

    const docRef = await db.collection("shyamdash_jobs").add({
      ...body,
      title,
      shopName,
      postedByUid: user.uid,
      status: isVerifiedAdmin && body.status === "Active" ? "Active" : "Pending",
      isDraft: false,
      createdAt: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({ id: docRef.id, status: isVerifiedAdmin ? "Active" : "Pending" }, { status: 201 });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to create job." }, { status: 500 });
  }
}
