import { VehicleHistory } from "../view";

export default async function VehiclePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <VehicleHistory id={id} />;
}
