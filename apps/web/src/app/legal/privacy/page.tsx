import { MarketingLayout } from "@/components/marketing/marketing-layout";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function PrivacyPage() {
  return (
    <MarketingLayout>
      <div className="py-14">
        <Badge
          variant="secondary"
          className="border-zinc-800 bg-zinc-900/50 text-zinc-300"
        >
          Legal
        </Badge>

        <Card className="mt-6 rounded-3xl border-zinc-800 bg-zinc-950/60 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-zinc-100">Privacy Policy</CardTitle>
          </CardHeader>

          <CardContent className="space-y-4 text-sm text-zinc-300">
            <p>
              This is a placeholder Privacy Policy page for OrionOps. Replace
              with your final policy before production launch.
            </p>

            <p>
              We store account identifiers and workspace data to provide the
              service. We do not sell personal data.
            </p>

            <p>Contact: add your privacy email here.</p>

            <p className="text-xs text-zinc-600">
              Note: This is not legal advice.
            </p>
          </CardContent>
        </Card>
      </div>
    </MarketingLayout>
  );
}
