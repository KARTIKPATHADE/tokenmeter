export interface AuditFeedRow {
  id: string;
  report_slug: string;
  workload_summary: string;
  primary_model: string;
  recommended_model: string;
  monthly_savings_usd: number;
  savings_percent: number;
  created_at: Date;
}
