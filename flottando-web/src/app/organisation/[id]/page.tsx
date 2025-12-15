"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { trpc } from "@/utils/trpc";

export default function OrganisationPage() {
  const { id } = useParams();
  const orgId = Number(id);

  const { data } = trpc.organisation.byId.useQuery(orgId, {
    enabled: !isNaN(orgId),
  });

  if (!data) return null;

  return (
    <div className="mx-auto max-w-3xl p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">{data.name}</h1>
        <p className="mt-1 text-sm text-gray-600">
          Organisation details
        </p>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-4 rounded border p-4 sm:grid-cols-2">
        <div>
          <span className="text-sm text-gray-500">Representative</span>
          <p className="font-medium">
            {data.representativeName || "—"}
          </p>
        </div>

        <div>
          <span className="text-sm text-gray-500">Phone</span>
          <p className="font-medium">{data.phone || "—"}</p>
        </div>

        <div>
          <span className="text-sm text-gray-500">Email</span>
          <p className="font-medium">{data.email || "—"}</p>
        </div>

        <div>
          <span className="text-sm text-gray-500">Address</span>
          <p className="font-medium">{data.address || "—"}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href={`/organisation/${orgId}/drivers`}>
          <button className="rounded border px-4 py-2 hover:bg-gray-100">
            See Drivers
          </button>
        </Link>
        <Link href={`/organisation/${orgId}/vehicles`}>
          <button className="rounded border px-4 py-2 hover:bg-gray-100">
            See Vehicles
          </button>
        </Link>
        <Link href={`/organisation/${orgId}/assignments`}>
          <button className="rounded border px-4 py-2 hover:bg-gray-100">
            See Assignments
          </button>
        </Link>
        <Link href={`/organisation/${orgId}/suborganisations`}>
          <button className="rounded border px-4 py-2 hover:bg-gray-100">
            See Suborganisations
          </button>
        </Link>
      </div>
    </div>
  );
}
