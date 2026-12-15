import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function CalendarPage() {
  return (
    <Card className="mx-auto max-w-lg">
      <CardHeader>
        <CardTitle>تقویم</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm text-slate-600 dark:text-gh-fg-muted">
        <p>نمای تقویم وظایف با تاریخ سررسید از بخش وظایف قابل دسترسی است.</p>
        <Button asChild variant="outline">
          <Link href="/tasks/board">تابلو وظایف</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
