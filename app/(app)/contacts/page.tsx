import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ContactsPage() {
  return (
    <Card className="mx-auto max-w-lg">
      <CardHeader>
        <CardTitle>مخاطبین</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm text-slate-600 dark:text-gh-fg-muted">
        <p>
          مدیریت منابع درآمد (مشتری، سرمایه‌گذار و ...) از بخش درآمد در دسترس است. صفحه مستقل مخاطبین
          به‌زودی اضافه می‌شود.
        </p>
        <Button asChild variant="outline">
          <Link href="/income">رفتن به درآمد</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
