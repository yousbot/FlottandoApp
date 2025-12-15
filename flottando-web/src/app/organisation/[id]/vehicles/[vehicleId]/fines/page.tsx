"use client";

import { useParams } from "next/navigation";
import { trpc } from "@/utils/trpc";
import { useState } from "react";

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
        className="w-full max-w-xl rounded bg-white p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex justify-between">
          <h2 className="font-semibold">{title}</h2>
          <button onClick={onClose}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function VehicleFinesPage() {

  const { id, vehicleId } = useParams();
  const orgId = Number(id);
  const vId = Number(vehicleId);
  const utils = trpc.useUtils();

  const { data: fines } = trpc.fine.listByVehicle.useQuery(vId, {
    enabled: !isNaN(vId),
  });

  // const { data: drivers } = trpc.driver.listAll.useQuery();

  const createFine = trpc.fine.create.useMutation({
    onSuccess: () => utils.fine.listByVehicle.invalidate(vId),
  });
  const updateFine = trpc.fine.update.useMutation({
    onSuccess: () => utils.fine.listByVehicle.invalidate(vId),
  });
  const deleteFine = trpc.fine.remove.useMutation({
    onSuccess: () => utils.fine.listByVehicle.invalidate(vId),
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [readOpen, setReadOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [active, setActive] = useState<any>(null);

  const [form, setForm] = useState({
    status: "Not Paid",
    cost: "",
    incidentAddress: "",
    driver_id: "",
  });

  const payload = {
    status: form.status,
    cost: form.cost ? Number(form.cost) : undefined,
    incidentAddress: form.incidentAddress || undefined,
    driver_id: form.driver_id ? Number(form.driver_id) : undefined,
    vehicle_id: vId,
  };

  const { data: drivers } = trpc.driver.listByOrganisation.useQuery(orgId, {
    enabled: !isNaN(orgId),
  });

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState<any>(null);
  


  return (
    <div className="mx-auto max-w-4xl p-6">
      <div className="mb-6 flex justify-between">
        <h1 className="text-2xl font-semibold">Fines</h1>
        <button
          className="rounded bg-black px-4 py-2 text-white"
          onClick={() => {
            setForm({
              status: "Not Paid",
              cost: "",
              incidentAddress: "",
              driver_id: "",
            });
            setCreateOpen(true);
          }}
        >
          Create fine
        </button>
      </div>

      {(fines ?? []).map((f: any) => (
        <div key={f.id} className="mb-2 flex justify-between border p-3">
          <div>
            <div>Status: {f.status}</div>
            <div className="text-sm text-gray-500">
              {f.incidentAddress ?? "—"}
            </div>
          </div>
          <div className="flex gap-2">
            <button
              className="border px-2"
              onClick={() => {
                setActive(f);
                setReadOpen(true);
              }}
            >
              Read
            </button>
            <button
              className="border px-2"
              onClick={() => {
                setActive(f);
                setForm({
                  status: f.status ?? "",
                  cost: f.cost?.toString() ?? "",
                  incidentAddress: f.incidentAddress ?? "",
                  driver_id: f.driver_id?.toString() ?? "",
                });
                setEditOpen(true);
              }}
            >
              Update
            </button>
            <button
              className="border px-2 text-red-600"
              onClick={() => {
                setDeleting(f);
                setDeleteOpen(true);
              }}
            >
              Delete
            </button>
          </div>
        </div>
      ))}

      <Modal open={createOpen} title="Create fine" onClose={() => setCreateOpen(false)}>
        <select
          className="border p-2 w-full mb-2"
          value={form.status}
          onChange={(e) => setForm(s => ({ ...s, status: e.target.value }))}
        >
          <option value="Not Paid">Not Paid</option>
          <option value="Paid">Paid</option>
          <option value="Closed">Closed</option>
          <option value="Forwarded">Forwarded</option>
        </select>

        <input
          className="border p-2 w-full mb-2"
          placeholder="cost"
          value={form.cost}
          onChange={e => setForm(s => ({ ...s, cost: e.target.value }))}
        />

        <input
          className="border p-2 w-full mb-2"
          placeholder="incident address"
          value={form.incidentAddress}
          onChange={e =>
            setForm(s => ({ ...s, incidentAddress: e.target.value }))
          }
        />

        <select
          className="border p-2 w-full mb-4"
          value={form.driver_id}
          onChange={(e) =>
            setForm(s => ({ ...s, driver_id: e.target.value }))
          }
        >
          <option value="">— select driver —</option>
          {(drivers ?? []).map((d: any) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>

        <button
          className="bg-black text-white px-4 py-2"
          onClick={() => {
            createFine.mutate(payload);
            setCreateOpen(false);
          }}
        >
          Create
        </button>
      </Modal>

      <Modal open={readOpen} title="Fine details" onClose={() => setReadOpen(false)}>
        {active && (
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Status</span>
              <span className="font-medium">{active.status}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Cost</span>
              <span>{active.cost ?? "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Address</span>
              <span>{active.incidentAddress ?? "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Driver</span>
              <span>
                {(drivers ?? []).find((d: any) => d.id === active.driver_id)
                  ?.name ?? "—"}
              </span>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={editOpen && active !== null}
        title="Update fine"
        onClose={() => {
          setEditOpen(false);
          setActive(null);
        }}
      >
        <select
          className="border p-2 w-full mb-2"
          value={form.status}
          onChange={(e) => setForm(s => ({ ...s, status: e.target.value }))}
        >
          <option value="Not Paid">Not Paid</option>
          <option value="Paid">Paid</option>
          <option value="Closed">Closed</option>
          <option value="Forwarded">Forwarded</option>
        </select>

        <input
          className="border p-2 w-full mb-2"
          placeholder="cost"
          value={form.cost}
          onChange={e => setForm(s => ({ ...s, cost: e.target.value }))}
        />

        <input
          className="border p-2 w-full mb-2"
          placeholder="incident address"
          value={form.incidentAddress}
          onChange={e =>
            setForm(s => ({ ...s, incidentAddress: e.target.value }))
          }
        />

        <select
          className="border p-2 w-full mb-4"
          value={form.driver_id}
          onChange={(e) =>
            setForm(s => ({ ...s, driver_id: e.target.value }))
          }
        >
          <option value="">— select driver —</option>
          {(drivers ?? []).map((d: any) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>

        <button
          className="bg-black text-white px-4 py-2"
          onClick={() => {
            if (!active) return;
            updateFine.mutate({
              id: active.id,
              data: {
                status: form.status,
                cost: payload.cost,
                incidentAddress: payload.incidentAddress,
                driver_id: payload.driver_id,
              },
            });
            setEditOpen(false);
            setActive(null);
          }}
        >
          Update
        </button>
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
            Are you sure you want to permanently delete this fine?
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
                deleteFine.mutate({ vehicleId: vId, fineId: deleting.id });
                setDeleteOpen(false);
                setDeleting(null);
              }}
            >
              Delete
            </button>
          </div>
        </div>
      </Modal>

    </div>
  );
}
