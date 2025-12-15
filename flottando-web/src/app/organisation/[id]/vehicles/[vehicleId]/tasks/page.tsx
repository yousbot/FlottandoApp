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

export default function VehicleTasksPage() {
  const { vehicleId } = useParams();
  const vId = Number(vehicleId);
  const utils = trpc.useUtils();

  const { data: tasks } = trpc.task.listByVehicle.useQuery(vId, {
    enabled: !isNaN(vId),
  });

  const createTask = trpc.task.create.useMutation({
    onSuccess: () => utils.task.listByVehicle.invalidate(vId),
  });
  const updateTask = trpc.task.update.useMutation({
    onSuccess: () => utils.task.listByVehicle.invalidate(vId),
  });
  const deleteTask = trpc.task.remove.useMutation({
    onSuccess: () => utils.task.listByVehicle.invalidate(vId),
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [readOpen, setReadOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [active, setActive] = useState<any>(null);

  const [form, setForm] = useState({
    status: "Open",
    dateOpened: "",
    dateToBeDone: "",
    contractType: "",
    contractInfo: "",
    detailsType: "",
    detailsInfo: "",
    projectedCost: "",
    realCost: "",
  });

  const payload = {
    ...form,
    vehicle_id: vId,
    projectedCost: form.projectedCost ? Number(form.projectedCost) : undefined,
    realCost: form.realCost ? Number(form.realCost) : undefined,
  };

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState<any>(null);

  return (
    <div className="mx-auto max-w-4xl p-6">
      <div className="mb-6 flex justify-between">
        <h1 className="text-2xl font-semibold">Tasks</h1>
        <button
          className="rounded bg-black px-4 py-2 text-white"
          onClick={() => {
            setForm({
              status: "Open",
              dateOpened: "",
              dateToBeDone: "",
              contractType: "",
              contractInfo: "",
              detailsType: "",
              detailsInfo: "",
              projectedCost: "",
              realCost: "",
            });
            setCreateOpen(true);
          }}
        >
          Create task
        </button>
      </div>

      {(tasks ?? []).map((t: any) => (
        <div key={t.id} className="flex justify-between border p-3 mb-2">
          <div>
            <div><b>Status:</b> {t.status}</div>
            <div><b>Type:</b>  {t.contractType}</div>
            <div><b>To Be Done:</b> {t.dateToBeDone}</div>


            <div className="text-sm text-gray-500">{t.detailsType ?? "—"}</div>
          </div>
          <div className="flex gap-2">
            <button
              className="border px-2"
              onClick={() => {
                setActive(t);
                setReadOpen(true);
              }}
            >
              Read
            </button>
            <button
              className="border px-2"
              onClick={() => {
                setActive(t);
                setForm({
                  status: t.status ?? "",
                  dateOpened: t.dateOpened ?? "",
                  dateToBeDone: t.dateToBeDone ?? "",
                  contractType: t.contractType ?? "",
                  contractInfo: t.contractInfo ?? "",
                  detailsType: t.detailsType ?? "",
                  detailsInfo: t.detailsInfo ?? "",
                  projectedCost: t.projectedCost?.toString() ?? "",
                  realCost: t.realCost?.toString() ?? "",
                });
                setEditOpen(true);
              }}
            >
              Update
            </button>
            <button
              className="border px-2 text-red-600"
              onClick={() => {
                setDeleting(t);
                setDeleteOpen(true);
              }}
            >
              Delete
            </button>
          </div>
        </div>
      ))}

      <Modal open={createOpen} title="Create task" onClose={() => setCreateOpen(false)}>
        <input className="border p-2 w-full mb-2" placeholder="dateOpened YYYY-MM-DD" value={form.dateOpened} onChange={e => setForm(s => ({ ...s, dateOpened: e.target.value }))} />
        <input className="border p-2 w-full mb-2" placeholder="dateToBeDone YYYY-MM-DD" value={form.dateToBeDone} onChange={e => setForm(s => ({ ...s, dateToBeDone: e.target.value }))} />
        <select
          className="border p-2 w-full mb-2"
          value={form.contractType}
          onChange={(e) =>
            setForm((s) => ({ ...s, contractType: e.target.value }))
          }
        >
          <option value="">— select contract type —</option>
          <option value="Fuel">Fuel</option>
          <option value="Maintenance">Maintenance</option>
          <option value="Inspection">Inspection</option>
          <option value="Delivery">Delivery</option>
          <option value="Replacement">Replacement</option>
          <option value="Contract Expiration">Contract Expiration</option>
          <option value="Repairs">Repairs</option>
          <option value="Others">Others</option>
        </select>

        <input className="border p-2 w-full mb-2" placeholder="contractInfo" value={form.contractInfo} onChange={e => setForm(s => ({ ...s, contractInfo: e.target.value }))} />
        <input className="border p-2 w-full mb-2" placeholder="detailsType" value={form.detailsType} onChange={e => setForm(s => ({ ...s, detailsType: e.target.value }))} />
        <input className="border p-2 w-full mb-2" placeholder="detailsInfo" value={form.detailsInfo} onChange={e => setForm(s => ({ ...s, detailsInfo: e.target.value }))} />
        <input className="border p-2 w-full mb-2" placeholder="projectedCost" value={form.projectedCost} onChange={e => setForm(s => ({ ...s, projectedCost: e.target.value }))} />

        <button
          className="bg-black text-white px-4 py-2"
          onClick={() => {
            createTask.mutate(payload);
            setCreateOpen(false);
          }}
        >
          Create
        </button>
      </Modal>

      <Modal open={readOpen} title="Task details" onClose={() => setReadOpen(false)}>
        {active && (
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Status</span>
              <span className="font-medium">{active.status ?? "—"}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-500">Date opened</span>
              <span>{active.dateOpened ?? "—"}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-500">Due date</span>
              <span>{active.dateToBeDone ?? "—"}</span>
            </div>

            <div className="border-t pt-2">
              <div className="text-gray-500 mb-1">Contract</div>
              <div className="flex justify-between">
                <span>Type</span>
                <span>{active.contractType ?? "—"}</span>
              </div>
              <div className="flex justify-between">
                <span>Info</span>
                <span>{active.contractInfo ?? "—"}</span>
              </div>
            </div>

            <div className="border-t pt-2">
              <div className="text-gray-500 mb-1">Details</div>
              <div className="flex justify-between">
                <span>Type</span>
                <span>{active.detailsType ?? "—"}</span>
              </div>
              <div className="flex justify-between">
                <span>Info</span>
                <span>{active.detailsInfo ?? "—"}</span>
              </div>
            </div>

            <div className="border-t pt-2">
              <div className="flex justify-between">
                <span className="text-gray-500">Projected cost</span>
                <span>{active.projectedCost ?? "—"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Real cost</span>
                <span>{active.realCost ?? "—"}</span>
              </div>
            </div>
          </div>
        )}
      </Modal>


      <Modal
        open={editOpen && active !== null}
        title="Update task"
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
          <option value="Open">Open</option>
          <option value="Closed">Closed</option>
        </select>

        <input
          className="border p-2 w-full mb-2"
          placeholder="dateOpened YYYY-MM-DD"
          value={form.dateOpened}
          onChange={e => setForm(s => ({ ...s, dateOpened: e.target.value }))}
        />

        <input
          className="border p-2 w-full mb-2"
          placeholder="dateToBeDone YYYY-MM-DD"
          value={form.dateToBeDone}
          onChange={e => setForm(s => ({ ...s, dateToBeDone: e.target.value }))}
        />

        <select
          className="border p-2 w-full mb-2"
          value={form.contractType}
          onChange={(e) => setForm(s => ({ ...s, contractType: e.target.value }))}
        >
          <option value="">— select contract type —</option>
          <option value="Fuel">Fuel</option>
          <option value="Maintenance">Maintenance</option>
          <option value="Inspection">Inspection</option>
          <option value="Delivery">Delivery</option>
          <option value="Replacement">Replacement</option>
          <option value="Contract Expiration">Contract Expiration</option>
          <option value="Repairs">Repairs</option>
          <option value="Others">Others</option>
        </select>

        <input
          className="border p-2 w-full mb-2"
          placeholder="contractInfo"
          value={form.contractInfo}
          onChange={e => setForm(s => ({ ...s, contractInfo: e.target.value }))}
        />

        <input
          className="border p-2 w-full mb-2"
          placeholder="detailsType"
          value={form.detailsType}
          onChange={e => setForm(s => ({ ...s, detailsType: e.target.value }))}
        />

        <input
          className="border p-2 w-full mb-2"
          placeholder="detailsInfo"
          value={form.detailsInfo}
          onChange={e => setForm(s => ({ ...s, detailsInfo: e.target.value }))}
        />

        <input
          className="border p-2 w-full mb-2"
          placeholder="realCost"
          value={form.realCost}
          onChange={e => setForm(s => ({ ...s, realCost: e.target.value }))}
        />

        <button
          className="bg-black text-white px-4 py-2"
          onClick={() => {
            if (!active) return;
            updateTask.mutate({ id: active.id, data: payload });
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
            Are you sure you want to delete this task?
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
                deleteTask.mutate(deleting.id);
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
