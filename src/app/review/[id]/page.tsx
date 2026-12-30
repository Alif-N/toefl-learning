import Link from "next/link";
import { ReviewClient } from "@/components/ReviewClient";
import { readHistory, readQuestions } from "@/lib/storage";

export const dynamic = "force-dynamic";

interface ReviewPageProps {
  params: Promise<{ id: string }>;
}

export default async function ReviewPage({ params }: ReviewPageProps) {
  const { id } = await params;
  const [history, bank] = await Promise.all([readHistory(), readQuestions()]);
  const session = history.find((item) => item.id === id);

  if (!session) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-lg font-bold text-slate-900">Sesi tidak ditemukan</h1>
        <p className="mt-1 text-sm text-slate-600">
          Riwayat sesi dengan ID <code>{id}</code> tidak ada di <code>data/history.json</code>.
        </p>
        <Link
          href="/"
          className="mt-4 inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Kembali ke Dashboard
        </Link>
      </div>
    );
  }

  return <ReviewClient session={session} bank={bank} />;
}
