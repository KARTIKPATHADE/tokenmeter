import { connection } from "next/server";
import {
  getPublicRealtimeUrl,
  isRealtimeConfigured,
  loadInitialAuditFeed,
} from "@/lib/realtime/server";
import { LiveAuditFeed } from "./LiveAuditFeed";
import { RealtimeRoot } from "./RealtimeRoot";

export async function LiveAuditFeedSection() {
  await connection();

  const realtimeUrl = getPublicRealtimeUrl();
  if (!isRealtimeConfigured() || !realtimeUrl) {
    return null;
  }

  const { initialData, sealedQuery } = await loadInitialAuditFeed();

  return (
    <RealtimeRoot realtimeUrl={realtimeUrl}>
      <LiveAuditFeed
        key={sealedQuery.queryFingerprint}
        initialData={initialData}
        sealedQuery={sealedQuery}
      />
    </RealtimeRoot>
  );
}
