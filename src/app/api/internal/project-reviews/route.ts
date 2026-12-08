import { timingSafeEqual } from "node:crypto";
import { after, NextResponse } from "next/server";
import { processProjectReviews } from "@/lib/review-submission";
export const maxDuration = 120;
export async function POST(request: Request) {
 const secret = process.env.PROJECT_REVIEW_CRON_SECRET;
 const supplied = request.headers.get("authorization") ?? "";
 const expected = `Bearer ${secret}`;
 const actualBytes = Buffer.from(supplied); const expectedBytes = Buffer.from(expected);
 if (!secret || actualBytes.length !== expectedBytes.length || !timingSafeEqual(actualBytes,expectedBytes)) return NextResponse.json({ error: "Not authorized" },{status:401});
 after(async () => {
  // Bounded independent jobs; SKIP LOCKED prevents scheduler/submit overlap.
  await Promise.allSettled(Array.from({length:3},()=>processProjectReviews()));
 });
 return NextResponse.json({ queued: true },{status:202});
}
