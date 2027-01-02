import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import {
  AdminAuthError,
  getAdminDb,
  verifyAdminRequest,
  writeAuditEvent,
} from "@/lib/v3AdminServer";
import { V3_PROVIDER_CATEGORIES } from "@/lib/v3ProviderSchema";
import {
  detectProviderDuplicate,
  normalizePhone,
  normalizeText,
} from "@/lib/v3BatchCSchema";

const VALID_CATEGORIES = new Set<string>(V3_PROVIDER_CATEGORIES);

async function recalcBatchCounts(db: FirebaseFirestore.Firestore, batchId: string) {
  if (!batchId) return;
  const snap = await db
    .collection("stagedRecords")
    .where("batchId", "==", batchId)
    .get();
  let pendingCount = 0;
  let approvedCount = 0;
  let rejectedCount = 0;
  let skippedCount = 0;
  let duplicateCount = 0;
  for (const doc of snap.docs) {
    const d = doc.data() as any;
    if (d.duplicateMatch) duplicateCount += 1;
    if (d.status === "approved") approvedCount += 1;
    else if (d.status === "rejected") rejectedCount += 1;
    else if (d.status === "skipped") skippedCount += 1;
    else pendingCount += 1;
  }
  await db.collection("importBatches").doc(batchId).set(
    {
      totalRecords: snap.size,
      pendingCount,
      approvedCount,
      rejectedCount,
      skippedCount,
      duplicateCount,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await verifyAdminRequest(req, [
      "super_admin",
      "platform_admin",
      "district_manager",
    ]);
    const { id } = await context.params;
    const body = await req.json();
    const db = getAdminDb();

    const ref = db.collection("stagedRecords").doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Staged record not found." }, { status: 404 });
    }
    const current = snap.data() as any;

    if (
      ctx.role === "district_manager" &&
      !ctx.assignedDistricts.includes(current.district || "")
    ) {
      return NextResponse.json(
        { error: "Forbidden: Record is outside your assigned district." },
        { status: 403 }
      );
    }

    const nextDistrict =
      body.district !== undefined ? String(body.district).trim() : current.district || "";
    if (
      ctx.role === "district_manager" &&
      !ctx.assignedDistricts.includes(nextDistrict)
    ) {
      return NextResponse.json(
        { error: "Forbidden: Cannot reassign record outside your assigned district." },
        { status: 403 }
      );
    }

    const mappedCategory =
      body.category !== undefined ? String(body.category).trim() : current.category;
    if (!VALID_CATEGORIES.has(mappedCategory)) {
      return NextResponse.json(
        { error: `Unsupported category: ${mappedCategory}` },
        { status: 400 }
      );
    }

    const mergedRecord = {
      name: body.name !== undefined ? String(body.name).trim() : current.name,
      category: mappedCategory,
      subCategory:
        body.subCategory !== undefined ? String(body.subCategory).trim() : current.subCategory || "",
      country: body.country !== undefined ? String(body.country).trim() : current.country || "India",
      state: body.state !== undefined ? String(body.state).trim() : current.state || "Odisha",
      district: nextDistrict,
      city: body.city !== undefined ? String(body.city).trim() : current.city || "",
      locality: body.locality !== undefined ? String(body.locality).trim() : current.locality || "",
      pin: body.pin !== undefined ? String(body.pin).trim() : current.pin || "",
      address: body.address !== undefined ? String(body.address).trim() : current.address || "",
      phone: body.phone !== undefined ? String(body.phone).trim() : current.phone || "",
      email: body.email !== undefined ? String(body.email).trim() : current.email || "",
      registrationNumber:
        body.registrationNumber !== undefined
          ? String(body.registrationNumber).trim()
          : current.registrationNumber || "",
    };

    // Recompute duplicate match against current directory
    const dirSnap = await db.collection("directory").get();
    const existingProviders = dirSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as any),
    }));
    const duplicateMatch = detectProviderDuplicate(
      {
        sourceId: current.sourceId,
        phone: mergedRecord.phone,
        name: mergedRecord.name,
        district: mergedRecord.district,
        city: mergedRecord.city,
      },
      existingProviders
    );

    const action = body.action as "approve" | "reject" | "skip" | "update_mapping" | undefined;
    const reviewNote = String(body.reviewNote || "").trim();

    if (!action || action === "update_mapping") {
      await ref.set(
        {
          ...mergedRecord,
          normalizedName: normalizeText(mergedRecord.name),
          normalizedPhone: normalizePhone(mergedRecord.phone),
          duplicateMatch,
          updatedBy: ctx.email,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
      await recalcBatchCounts(db, current.batchId);
      return NextResponse.json({ id, status: current.status, duplicateMatch });
    }

    if (current.status === "approved" && action === "approve") {
      return NextResponse.json(
        { error: "This staged record has already been approved into the directory." },
        { status: 409 }
      );
    }

    if (action === "reject" || action === "skip") {
      const nextStatus = action === "reject" ? "rejected" : "skipped";
      await ref.set(
        {
          ...mergedRecord,
          duplicateMatch,
          status: nextStatus,
          reviewedBy: ctx.email,
          reviewedUid: ctx.uid,
          reviewedAt: FieldValue.serverTimestamp(),
          reviewNote,
        },
        { merge: true }
      );
      await recalcBatchCounts(db, current.batchId);
      await writeAuditEvent({
        actorUid: ctx.uid,
        actorEmail: ctx.email,
        actorRole: ctx.role,
        action: action === "reject" ? "REJECT_STAGED_IMPORT" : "SKIP_STAGED_IMPORT",
        targetType: "stagedRecords",
        targetId: id,
        reason: reviewNote || `Marked staged import as ${nextStatus}`,
        metadata: { batchId: current.batchId, name: mergedRecord.name },
      });
      return NextResponse.json({ id, status: nextStatus });
    }

    if (action === "approve") {
      const resolution = body.resolution as "create" | "merge" | undefined;
      const mergeIntoProviderId = String(
        body.mergeIntoProviderId || duplicateMatch?.matchedProviderId || ""
      ).trim();

      // Prevent accidental duplicate creation when a duplicate is detected
      if (duplicateMatch && resolution !== "merge") {
        return NextResponse.json(
          {
            error: `Duplicate detected (${duplicateMatch.matchReason} match with "${duplicateMatch.matchedProviderName}"). Choose Merge into existing provider or Skip.`,
            duplicateMatch,
          },
          { status: 409 }
        );
      }

      let targetProviderId = "";
      const publishNow = Boolean(body.publishOnApprove);

      if (resolution === "merge" && mergeIntoProviderId) {
        if (body.confirmMerge !== true) {
          return NextResponse.json(
            {
              error:
                "Explicit reviewer confirmation (confirmMerge: true) is required after comparing existing vs. incoming values.",
            },
            { status: 400 }
          );
        }

        const provRef = db.collection("directory").doc(mergeIntoProviderId);
        const provSnap = await provRef.get();
        if (!provSnap.exists) {
          return NextResponse.json(
            { error: "Target provider for merge not found." },
            { status: 404 }
          );
        }
        const provData = provSnap.data() as any;
        if (
          ctx.role === "district_manager" &&
          !ctx.assignedDistricts.includes(provData.district || "")
        ) {
          return NextResponse.json(
            { error: "Forbidden: Cannot merge into a provider outside your assigned district." },
            { status: 403 }
          );
        }

        // Non-destructive enrichment: ONLY fill missing contact/geo fields; NEVER overwrite existing contact, legacy fields, claimStatus, or credentialStatus.
        const mergeUpdate: Record<string, any> = {
          lastImportBatchId: current.batchId,
          updatedBy: ctx.email,
          updatedAt: FieldValue.serverTimestamp(),
          version: FieldValue.increment(1),
        };
        const mergedFields: string[] = [];
        const enrichableKeys: Array<[string, string]> = [
          ["subCategory", mergedRecord.subCategory],
          ["locality", mergedRecord.locality],
          ["pin", mergedRecord.pin],
          ["address", mergedRecord.address],
          ["phone", mergedRecord.phone],
          ["email", mergedRecord.email],
          ["sourceId", current.sourceId || ""],
        ];
        for (const [key, incomingVal] of enrichableKeys) {
          const existingVal = String(provData[key] || "").trim();
          if (!existingVal && incomingVal) {
            mergeUpdate[key] = incomingVal;
            mergedFields.push(key);
          }
        }

        await provRef.set(mergeUpdate, { merge: true });

        await provRef.collection("history").add({
          action: "IMPORT_MERGED",
          actorUid: ctx.uid,
          actorEmail: ctx.email,
          actorRole: ctx.role,
          stagedRecordId: id,
          batchId: current.batchId,
          mergedFields,
          createdAt: FieldValue.serverTimestamp(),
        });

        targetProviderId = mergeIntoProviderId;
      } else {
        const slugBase = mergedRecord.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 40);
        targetProviderId = `dir-${slugBase || "provider"}-${Date.now().toString(36)}`;
        const provRef = db.collection("directory").doc(targetProviderId);

        await provRef.set({
          name: mergedRecord.name,
          category: mergedRecord.category,
          subCategory: mergedRecord.subCategory,
          primarySpecialty: mergedRecord.subCategory,
          country: mergedRecord.country,
          state: mergedRecord.state,
          district: mergedRecord.district,
          city: mergedRecord.city,
          locality: mergedRecord.locality,
          pin: mergedRecord.pin,
          address: mergedRecord.address,
          phone: mergedRecord.phone,
          email: mergedRecord.email,
          website: "",
          opdTimings: "",
          registrationNumber: mergedRecord.registrationNumber,
          publicationStatus: publishNow ? "published" : "draft",
          claimStatus: "unclaimed",
          credentialStatus: "unverified",
          isClaimed: false,
          verifiedByDoctor: false,
          verified: false,
          source: current.sourceType || "import_staging",
          sourceId: current.sourceId || id,
          importBatchId: current.batchId,
          version: 1,
          isDeleted: false,
          createdBy: ctx.email,
          updatedBy: ctx.email,
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        });

        await provRef.collection("history").add({
          action: "IMPORT_APPROVED_CREATE",
          actorUid: ctx.uid,
          actorEmail: ctx.email,
          actorRole: ctx.role,
          stagedRecordId: id,
          batchId: current.batchId,
          publicationStatus: publishNow ? "published" : "draft",
          createdAt: FieldValue.serverTimestamp(),
        });
      }

      await ref.set(
        {
          ...mergedRecord,
          duplicateMatch,
          status: "approved",
          createdProviderId: targetProviderId,
          reviewedBy: ctx.email,
          reviewedUid: ctx.uid,
          reviewedAt: FieldValue.serverTimestamp(),
          reviewNote,
        },
        { merge: true }
      );

      await recalcBatchCounts(db, current.batchId);

      await writeAuditEvent({
        actorUid: ctx.uid,
        actorEmail: ctx.email,
        actorRole: ctx.role,
        action:
          resolution === "merge" ? "MERGE_STAGED_IMPORT" : "APPROVE_STAGED_IMPORT",
        targetType: "directory",
        targetId: targetProviderId,
        reason: reviewNote || `Approved staged import ${id}`,
        metadata: {
          stagedRecordId: id,
          batchId: current.batchId,
          published: publishNow,
          resolution: resolution || "create",
        },
      });

      return NextResponse.json({
        id,
        status: "approved",
        providerId: targetProviderId,
        publicationStatus: resolution === "merge" ? "preserved" : publishNow ? "published" : "draft",
      });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch (err: any) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to process staged import." }, { status: 500 });
  }
}
