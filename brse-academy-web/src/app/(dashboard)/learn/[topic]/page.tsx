import { notFound } from "next/navigation";
import { topics, Topic } from "@/academy/nav";
import { Academy } from "@/academy/Academy";
export default async function Page({
  params,
}: {
  params: Promise<{ topic: string }>;
}) {
  const { topic } = await params;
  if (!Object.hasOwn(topics, topic)) notFound();
  return <Academy key={topic} topic={topic as Topic} />;
}
