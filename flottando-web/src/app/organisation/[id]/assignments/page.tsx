"use client";

import { trpc } from "@/utils/trpc";
import { useMemo, useState } from "react";
import { useParams } from "next/navigation";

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
        className="w-full max-w-lg rounded bg-white p-6 shadow-lg"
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

export default function AssignmentsPage() {
  const { id } = useParams();
  const orgId = Number(id);
  const utils = trpc.useUtils();

  const { data: assignments } = trpc.assignment.listAll.useQuery();
  const { data: drivers } = trpc.driver.listAll.useQuery();
  const { data: vehicles } = trpc.vehicle.listAll.useQuery();
  const { data: organisation } = trpc.organisation.byId.useQuery(orgId, {
    enabled: !isNaN(orgId),
  });

  const orgVehicleIds = useMemo(
    () => new Set<number>(organisation?.vehicles_ids ?? []),
    [organisation]
  );

  const orgDriverIds = useMemo(
    () => new Set<number>(organisation?.drivers_ids ?? []),
    [organisation]
  );

  const filteredAssignments = useMemo(
    () =>
      (assignments ?? []).filter((a: any) =>
        orgVehicleIds.has(a.vehicle_id)
      ),
    [assignments, orgVehicleIds]
  );

  const assignedDriverIds = useMemo(
    () => new Set(filteredAssignments.map((a: any) => a.driver_id)),
    [filteredAssignments]
  );

  const assignedVehicleIds = useMemo(
    () => new Set(filteredAssignments.map((a: any) => a.vehicle_id)),
    [filteredAssignments]
  );

  const availableDrivers = useMemo(
    () =>
      (drivers ?? []).filter(
        (d: any) =>
          orgDriverIds.has(d.id) && !assignedDriverIds.has(d.id)
      ),
    [drivers, orgDriverIds, assignedDriverIds]
  );

  const availableVehicles = useMemo(
    () =>
      (vehicles ?? []).filter(
        (v: any) =>
          orgVehicleIds.has(v.id) && !assignedVehicleIds.has(v.id)
      ),
    [vehicles, orgVehicleIds, assignedVehicleIds]
  );

  const create = trpc.assignment.create.useMutation({
    onSuccess: () => utils.assignment.listAll.invalidate(),
  });

  const update = trpc.assignment.update.useMutation({
    onSuccess: () => utils.assignment.listAll.invalidate(),
  });

  const remove = trpc.assignment.remove.useMutation({
    onSuccess: () => utils.assignment.listAll.invalidate(),
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const [form, setForm] = useState({
    driver_id: "",
    vehicle_id: "",
    details: "",
    assignmentDate: "",
    status: "Open" as "Open" | "Closed",
  });

  const [editForm, setEditForm] = useState({
    driver_id: "",
    vehicle_id: "",
    details: "",
    assignmentDate: "",
    status: "Open" as "Open" | "Closed",
  });

  const createPayload = useMemo(
    () => ({
      driver_id: Number(form.driver_id),
      vehicle_id: Number(form.vehicle_id),
      details: form.details || undefined,
      assignmentDate: form.assignmentDate || undefined,
      status: form.status,
    }),
    [form]
  );

  const editableDrivers = useMemo(
    () =>
      (drivers ?? []).filter(
        (d: any) =>
          orgDriverIds.has(d.id) &&
          (!assignedDriverIds.has(d.id) || d.id === editing?.driver_id)
      ),
    [drivers, orgDriverIds, assignedDriverIds, editing]
  );
  
  const editableVehicles = useMemo(
    () =>
      (vehicles ?? []).filter(
        (v: any) =>
          orgVehicleIds.has(v.id) &&
          (!assignedVehicleIds.has(v.id) || v.id === editing?.vehicle_id)
      ),
    [vehicles, orgVehicleIds, assignedVehicleIds, editing]
  );

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState<any>(null);


  return (
    <div className="mx-auto max-w-4xl p-6">
      <div className="mb-6 flex items-center justify-between">
      <h1 className="text-2xl font-semibold">
          Assignments <br />
          Organisation : {organisation?.name ?? "—"}
        </h1>
        <button
          className="rounded bg-black px-4 py-2 text-white"
          onClick={() => setCreateOpen(true)}
        >
          Create assignment
        </button>
      </div>

      {/* CREATE MODAL */}
      <Modal open={createOpen} title="Create assignment" onClose={() => setCreateOpen(false)}>
        <div className="flex flex-col gap-3">
          <select
            className="rounded border px-3 py-2"
            value={form.driver_id}
            onChange={(e) => setForm(s => ({ ...s, driver_id: e.target.value }))}
          >
            <option value="">Select driver</option>
            {availableDrivers.map((d: any) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>

          <select
            className="rounded border px-3 py-2"
            value={form.vehicle_id}
            onChange={(e) => setForm(s => ({ ...s, vehicle_id: e.target.value }))}
          >
            <option value="">Select vehicle</option>
            {availableVehicles.map((v: any) => (
              <option key={v.id} value={v.id}>{v.licensePlate}</option>
            ))}
          </select>

          <input
            className="rounded border px-3 py-2"
            placeholder="details"
            value={form.details}
            onChange={(e) =>
              setForm((s) => ({ ...s, details: e.target.value }))
            }
          />

          <input
            className="rounded border px-3 py-2"
            placeholder="assignment date (YYYY-MM-DD)"
            value={form.assignmentDate}
            onChange={(e) =>
              setForm((s) => ({ ...s, assignmentDate: e.target.value }))
            }
          />

          <select
            className="rounded border px-3 py-2"
            value={form.status}
            onChange={(e) =>
              setForm((s) => ({
                ...s,
                status: e.target.value as "Open" | "Closed",
              }))
            }
          >
            <option value="Open">Open</option>
            <option value="Closed">Closed</option>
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
                if (!form.driver_id || !form.vehicle_id) return;
                await create.mutateAsync(createPayload);
                setCreateOpen(false);
              }}
            >
              Create
            </button>
          </div>
        </div>
      </Modal>

      {/* UPDATE MODAL */}
      <Modal open={editOpen} title="Update assignment" onClose={() => setEditOpen(false)}>
          <div className="flex flex-col gap-3">
          <select
            className="rounded border px-3 py-2"
            value={editForm.driver_id}
            onChange={(e) =>
              setEditForm((s) => ({ ...s, driver_id: e.target.value }))
            }
          >
            {editableDrivers.map((d: any) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            className="rounded border px-3 py-2"
            value={editForm.vehicle_id}
            onChange={(e) =>
              setEditForm((s) => ({ ...s, vehicle_id: e.target.value }))
            }
          >
            {editableVehicles.map((v: any) => (
              <option key={v.id} value={v.id}>
                {v.licensePlate}
              </option>
            ))}
          </select>

          <input
            className="rounded border px-3 py-2"
            placeholder="details"
            value={editForm.details}
            onChange={(e) =>
              setEditForm(s => ({ ...s, details: e.target.value }))
            }
          />

          <input
            className="rounded border px-3 py-2"
            placeholder="assignment date YYYY-MM-DD"
            value={editForm.assignmentDate}
            onChange={(e) =>
              setEditForm(s => ({ ...s, assignmentDate: e.target.value }))
            }
          />

          <select
            className="rounded border px-3 py-2"
            value={editForm.status}
            onChange={(e) =>
              setEditForm(s => ({ ...s, status: e.target.value as "Open" | "Closed" }))
            }
          >
            <option value="Open">Open</option>
            <option value="Closed">Closed</option>
          </select>

          <div className="flex justify-end gap-2">
            <button onClick={() => setEditOpen(false)}>Cancel</button>
            <button
              onClick={async () => {
                if (!editing) return;
                await update.mutateAsync({
                  id: editing.id,
                  data: {
                    driver_id: Number(editForm.driver_id),
                    vehicle_id: Number(editForm.vehicle_id),
                    details: editForm.details || undefined,
                    assignmentDate: editForm.assignmentDate || undefined,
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
      <Modal
        open={deleteOpen && deleting !== null}
        title="Confirm deletion"
        onClose={() => {
          setDeleteOpen(false);
          setDeleting(null);
        }}
      >
        <div className="space-y-4">
          <p>
            Are you sure you want to delete assignment{" "}
            <strong>#{deleting?.id}</strong>?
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
              onClick={async () => {
                if (!deleting) return;
                await remove.mutateAsync(deleting.id);
                setDeleteOpen(false);
                setDeleting(null);
              }}
            >
              Delete
            </button>
          </div>
        </div>
      </Modal>

      {/* LIST */}
      <div className="space-y-3">
        {filteredAssignments.map((a: any) => (
          <div
            key={a.id}
            className="flex items-center justify-between rounded border p-4"
          >
            <div>
              <div className="font-medium">#{a.id}</div>
              <div className="text-sm text-gray-600">Driver: {a.driver_id}</div>
              <div className="text-sm text-gray-600">Vehicle: {a.vehicle_id}</div>
              <div className="text-sm text-gray-600">Status: {a.status}</div>
            </div>

            <div className="flex gap-2">
              <button
              className="rounded border px-3 py-1 text-black"
                onClick={() => {
                  setEditing(a);
                  setEditForm({
                    driver_id: a.driver_id.toString(),
                    vehicle_id: a.vehicle_id.toString(),
                    details: a.details ?? "",
                    assignmentDate: a.assignmentDate ?? "",
                    status: a.status,
                  });
                  setEditOpen(true);
                }}
              >
                Update
              </button>
              <button
                className="rounded border px-3 py-1 text-red-600"
                onClick={() => {
                  setDeleting(a);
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
