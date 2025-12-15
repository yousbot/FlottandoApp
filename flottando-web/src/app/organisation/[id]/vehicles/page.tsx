"use client";

import { useParams, useRouter } from "next/navigation";
import { trpc } from "@/utils/trpc";
import { useMemo, useState } from "react";

function Modal({
  open,
  title,
  children,
  onClose,
}: {
  open: boolean;
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded bg-white p-6 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button className="text-gray-500 hover:text-black" onClick={onClose}>
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function OrganisationVehiclesPage() {
  const { id } = useParams();
  const router = useRouter();
  const orgId = Number(id);
  const utils = trpc.useUtils();

  const { data: organisations } = trpc.organisation.listAll.useQuery();
  const { data: org } = trpc.organisation.byId.useQuery(orgId, {
    enabled: !isNaN(orgId),
  });

  const orgVehicleIds = useMemo(
    () => (org?.vehicles_ids ?? []) as number[],
    [org]
  );

  const { data: vehicles } = trpc.vehicle.byIds.useQuery(orgVehicleIds, {
    enabled: orgVehicleIds.length > 0,
  });

  const create = trpc.vehicle.create.useMutation();
  const addToOrg = trpc.vehicle.addToOrganisation.useMutation({
    onSuccess: () => utils.organisation.byId.invalidate(orgId),
  });
  const remove = trpc.vehicle.remove.useMutation({
    onSuccess: () => utils.organisation.byId.invalidate(orgId),
  });
  const removeFromOrg = trpc.vehicle.removeFromOrganisation.useMutation({
    onSuccess: () => utils.organisation.byId.invalidate(orgId),
  });

  const [createOpen, setCreateOpen] = useState(false);

  const [form, setForm] = useState({
    brand: "",
    licensePlate: "",
    Mileage: "",
    dateVehicleFirstRegistered: "",
    freeMilleageAllowance: "",
    reimbursedMilleage: "",
    status: "Operational",
    organisationId: "",
  });

  const createPayload = useMemo(() => {
    const p: any = { licensePlate: form.licensePlate };
    if (form.brand) p.brand = form.brand;
    if (form.Mileage) p.Mileage = Number(form.Mileage);
    if (form.dateVehicleFirstRegistered)
      p.dateVehicleFirstRegistered = form.dateVehicleFirstRegistered;
    if (form.freeMilleageAllowance)
      p.freeMilleageAllowance = Number(form.freeMilleageAllowance);
    if (form.reimbursedMilleage)
      p.reimbursedMilleage = Number(form.reimbursedMilleage);
    if (form.status) p.status = form.status;
    return p;
  }, [form]);

  const [readOpen, setReadOpen] = useState(false);
  const [reading, setReading] = useState<any>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState<any>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const [editForm, setEditForm] = useState({
    brand: "",
    Mileage: "",
    dateVehicleFirstRegistered: "",
    freeMilleageAllowance: "",
    reimbursedMilleage: "",
    status: "Operational",
  });
  const update = trpc.vehicle.update.useMutation({
    onSuccess: () => utils.organisation.byId.invalidate(orgId),
  });

  return (
    <div className="mx-auto max-w-4xl p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">
          Vehicles (organisation {orgId})
        </h1>
        <button
          className="rounded bg-black px-4 py-2 text-white"
          onClick={() => setCreateOpen(true)}
        >
          Create & add vehicle
        </button>
      </div>

      <Modal
        open={createOpen}
        title="Create vehicle"
        onClose={() => setCreateOpen(false)}
      >
        <div className="flex flex-col gap-3">
          <input
            className="rounded border px-3 py-2"
            placeholder="licensePlate *"
            value={form.licensePlate}
            onChange={(e) =>
              setForm((s) => ({ ...s, licensePlate: e.target.value }))
            }
          />

          <input
            className="rounded border px-3 py-2"
            placeholder="brand"
            value={form.brand}
            onChange={(e) =>
              setForm((s) => ({ ...s, brand: e.target.value }))
            }
          />

          <input
            className="rounded border px-3 py-2"
            placeholder="Mileage"
            value={form.Mileage}
            onChange={(e) =>
              setForm((s) => ({ ...s, Mileage: e.target.value }))
            }
          />

          <input
            className="rounded border px-3 py-2"
            placeholder="dateVehicleFirstRegistered YYYY-MM-DD"
            value={form.dateVehicleFirstRegistered}
            onChange={(e) =>
              setForm((s) => ({
                ...s,
                dateVehicleFirstRegistered: e.target.value,
              }))
            }
          />

          <input
            className="rounded border px-3 py-2"
            placeholder="freeMilleageAllowance"
            value={form.freeMilleageAllowance}
            onChange={(e) =>
              setForm((s) => ({
                ...s,
                freeMilleageAllowance: e.target.value,
              }))
            }
          />

          <input
            className="rounded border px-3 py-2"
            placeholder="reimbursedMilleage"
            value={form.reimbursedMilleage}
            onChange={(e) =>
              setForm((s) => ({
                ...s,
                reimbursedMilleage: e.target.value,
              }))
            }
          />

          <select
            className="rounded border px-3 py-2"
            value={form.status}
            onChange={(e) =>
              setForm((s) => ({ ...s, status: e.target.value }))
            }
          >
            <option value="Operational">Operational</option>
            <option value="Maintenance Due">Maintenance Due</option>
            <option value="Out of Service">Out of Service</option>
          </select>

          <div className="mt-4 flex justify-end gap-2">
            <button
              className="rounded bg-gray-200 px-4 py-2"
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </button>
            <button
              className="rounded bg-black px-4 py-2 text-white"
              onClick={async () => {
                if (!form.licensePlate.trim()) return;
                const created = await create.mutateAsync(createPayload);
                await addToOrg.mutateAsync({
                  organisationId: orgId,
                  vehicleId: created.id,
                });
                setCreateOpen(false);
              }}
            >
              Create
            </button>
          </div>
        </div>
      </Modal>
      <Modal
        open={readOpen && reading !== null}
        title="Vehicle details"
        onClose={() => {
          setReadOpen(false);
          setReading(null);
        }}
      >
        {reading && (
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">License plate</span>
              <span className="font-medium">{reading.licensePlate}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-500">Brand</span>
              <span>{reading.brand ?? "—"}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-500">Status</span>
              <span>{reading.status ?? "—"}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-500">Mileage</span>
              <span>{reading.Mileage ?? "—"}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-500">First registered</span>
              <span>{reading.dateVehicleFirstRegistered ?? "—"}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-500">Free mileage allowance</span>
              <span>{reading.freeMilleageAllowance ?? "—"}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-500">Reimbursed mileage</span>
              <span>{reading.reimbursedMilleage ?? "—"}</span>
            </div>
          </div>
        )}
      </Modal>
      <Modal
        open={deleteOpen && deleting !== null}
        title="Confirm deletion"
        onClose={() => {
          setDeleteOpen(false);
          setDeleting(null);
        }}
      >
        <div className="space-y-4 text-sm">
          <p>
            Are you sure you want to permanently delete vehicle{" "}
            <span className="font-semibold">{deleting?.licensePlate}</span>?
          </p>

          <div className="flex justify-end gap-2">
            <button
              className="rounded bg-gray-200 px-4 py-2"
              onClick={() => {
                setDeleteOpen(false);
                setDeleting(null);
              }}
            >
              Cancel
            </button>

            <button
              className="rounded bg-red-600 px-4 py-2 text-white"
              onClick={() => {
                if (!deleting) return;
                remove.mutate(deleting.id);
                setDeleteOpen(false);
                setDeleting(null);
              }}
            >
              Delete
            </button>
          </div>
        </div>
      </Modal>
      <Modal
        open={editOpen && editing !== null}
        title="Update vehicle"
        onClose={() => {
          setEditOpen(false);
          setEditing(null);
        }}
      >
        <div className="flex flex-col gap-3">
          <input
            className="rounded border px-3 py-2"
            placeholder="brand"
            value={editForm.brand}
            onChange={(e) => setEditForm(s => ({ ...s, brand: e.target.value }))}
          />

          <input
            className="rounded border px-3 py-2"
            placeholder="Mileage"
            value={editForm.Mileage}
            onChange={(e) => setEditForm(s => ({ ...s, Mileage: e.target.value }))}
          />

          <input
            className="rounded border px-3 py-2"
            placeholder="dateVehicleFirstRegistered YYYY-MM-DD"
            value={editForm.dateVehicleFirstRegistered}
            onChange={(e) =>
              setEditForm(s => ({ ...s, dateVehicleFirstRegistered: e.target.value }))
            }
          />

          <input
            className="rounded border px-3 py-2"
            placeholder="freeMilleageAllowance"
            value={editForm.freeMilleageAllowance}
            onChange={(e) =>
              setEditForm(s => ({ ...s, freeMilleageAllowance: e.target.value }))
            }
          />

          <input
            className="rounded border px-3 py-2"
            placeholder="reimbursedMilleage"
            value={editForm.reimbursedMilleage}
            onChange={(e) =>
              setEditForm(s => ({ ...s, reimbursedMilleage: e.target.value }))
            }
          />

          <select
            className="rounded border px-3 py-2"
            value={editForm.status}
            onChange={(e) => setEditForm(s => ({ ...s, status: e.target.value }))}
          >
            <option value="Operational">Operational</option>
            <option value="Maintenance Due">Maintenance Due</option>
            <option value="Out of Service">Out of Service</option>
          </select>

          <div className="mt-4 flex justify-end gap-2">
            <button
              className="rounded bg-gray-200 px-4 py-2"
              onClick={() => {
                setEditOpen(false);
                setEditing(null);
              }}
            >
              Cancel
            </button>

            <button
              className="rounded bg-black px-4 py-2 text-white"
              onClick={() => {
                if (!editing) return;

                update.mutate({
                  id: editing.id,
                  data: {
                    brand: editForm.brand || undefined,
                    Mileage: editForm.Mileage ? Number(editForm.Mileage) : undefined,
                    dateVehicleFirstRegistered:
                      editForm.dateVehicleFirstRegistered || undefined,
                    freeMilleageAllowance: editForm.freeMilleageAllowance
                      ? Number(editForm.freeMilleageAllowance)
                      : undefined,
                    reimbursedMilleage: editForm.reimbursedMilleage
                      ? Number(editForm.reimbursedMilleage)
                      : undefined,
                    status: editForm.status,
                  },
                });

                setEditOpen(false);
                setEditing(null);
              }}
            >
              Update
            </button>
          </div>
        </div>
      </Modal>


      <div className="space-y-3">
        {Array.isArray(vehicles) &&
          vehicles.map((v: any) => (
            <div
              key={v.id}
              className="flex items-center justify-between rounded border p-4"
            >
              <div>
                <div className="font-medium">{v.licensePlate}</div>
                <div className="text-sm text-gray-600">{v.brand ?? "—"}</div>
                <div className="text-sm text-gray-600">{v.status ?? "—"}</div>
              </div>

              <div className="flex gap-2">
              <button
                className="rounded border px-3 py-1"
                onClick={() => {
                  setReading(v);
                  setReadOpen(true);
                }}
              >
                See details
              </button>
                <button
                  className="rounded border px-3 py-1"
                  onClick={() =>
                    router.push(`/organisation/${orgId}/vehicles/${v.id}/tasks`)
                  }
                >
                  See tasks
                </button>
                <button
                  className="rounded border px-3 py-1"
                  onClick={() =>
                    router.push(`/organisation/${orgId}/vehicles/${v.id}/fines`)
                  }
                >
                  See fines
                </button>
                <button
                  className="rounded border px-3 py-1"
                  onClick={() => {
                    setEditing(v);
                    setEditForm({
                      brand: v.brand ?? "",
                      Mileage: v.Mileage?.toString() ?? "",
                      dateVehicleFirstRegistered: v.dateVehicleFirstRegistered ?? "",
                      freeMilleageAllowance: v.freeMilleageAllowance?.toString() ?? "",
                      reimbursedMilleage: v.reimbursedMilleage?.toString() ?? "",
                      status: v.status ?? "Operational",
                    });
                    setEditOpen(true);
                  }}
                >
                  Update
                </button>
                {/* <button
                  className="rounded border px-3 py-1"
                  onClick={() =>
                    removeFromOrg.mutate({
                      organisationId: orgId,
                      vehicleId: v.id,
                    })
                  }
                >
                  Remove
                </button> */}
                <button
                  className="rounded border px-3 py-1 text-red-600"
                  onClick={() => {
                    setDeleting(v);
                    setDeleteOpen(true);
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}
