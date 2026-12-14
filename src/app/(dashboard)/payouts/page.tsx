import { PayoutsView } from "./view";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ reference?: string | string[] }>;
}) {
  const { reference } = await searchParams;
  const initialReference = typeof reference === "string" ? reference.trim().slice(0, 150) : "";
  return <PayoutsView key={initialReference} initialReference={initialReference} />;
}
