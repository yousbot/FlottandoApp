"use client";

import { useParams } from "next/navigation";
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

export default function OrganisationDriversPage() {
  const { id } = useParams();
  const orgId = Number(id);
  const utils = trpc.useUtils();

  const { data: organisations } = trpc.organisation.listAll.useQuery();
  const { data: orgDrivers } = trpc.driver.listByOrganisation.useQuery(orgId, {
    enabled: !isNaN(orgId),
  });
  const { data: allDrivers } = trpc.driver.listAll.useQuery();

  const create = trpc.driver.create.useMutation();
  const addToOrg = trpc.driver.addToOrganisation.useMutation({
    onSuccess: () => utils.driver.listByOrganisation.invalidate(orgId),
  });
  const update = trpc.driver.update.useMutation({
    onSuccess: () => utils.driver.listByOrganisation.invalidate(orgId),
  });
  const remove = trpc.driver.remove.useMutation({
    onSuccess: () => utils.driver.listByOrganisation.invalidate(orgId),
  });

  const removeFromOrg = async (driverId: number) => {
    await fetch(
      `http://127.0.0.1:8000/organisation/${orgId}/driver/remove/${driverId}`,
      { method: "POST" }
    );
    utils.driver.listByOrganisation.invalidate(orgId);
  };

  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const [form, setForm] = useState({
    name: "",
    region: "",
    phone: "",
    experienceYears: "",
    startingDate: "",
    managerName: "",
    managerPhone: "",
    organisationId: "",
  });

  const [editForm, setEditForm] = useState({
    name: "",
    region: "",
    phone: "",
    experienceYears: "",
    startingDate: "",
    managerName: "",
    managerPhone: "",
  });

  const createPayload = useMemo(() => {
    const p: any = { name: form.name };
    if (form.region) p.region = form.region;
    if (form.phone) p.phone = form.phone;
    if (form.experienceYears) p.experienceYears = Number(form.experienceYears);
    if (form.startingDate) p.startingDate = form.startingDate;
    if (form.managerName) p.managerName = form.managerName;
    if (form.managerPhone) p.managerPhone = form.managerPhone;
    return p;
  }, [form]);

  const updatePayload = useMemo(() => {
    const d: any = {};
    if (editForm.name) d.name = editForm.name;
    if (editForm.region) d.region = editForm.region;
    if (editForm.phone) d.phone = editForm.phone;
    if (editForm.experienceYears)
      d.experienceYears = Number(editForm.experienceYears);
    if (editForm.startingDate) d.startingDate = editForm.startingDate;
    if (editForm.managerName) d.managerName = editForm.managerName;
    if (editForm.managerPhone) d.managerPhone = editForm.managerPhone;
    return d;
  }, [editForm]);

  const [readOpen, setReadOpen] = useState(false);
  const [reading, setReading] = useState<any>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState<any>(null);

  const { data: organisation } = trpc.organisation.byId.useQuery(orgId, {
    enabled: !isNaN(orgId),
  });

  return (
    <div className="mx-auto max-w-4xl p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">
          Drivers <br />
          Organisation : {organisation?.name ?? "—"}
        </h1>
        <button
          className="rounded bg-black px-4 py-2 text-white"
          onClick={() => setCreateOpen(true)}
        >
          Create & add driver
        </button>
      </div>

      {/* CREATE MODAL */}
      <Modal open={createOpen} title="Create driver" onClose={() => setCreateOpen(false)}>
        <div className="flex flex-col gap-3">
          {[
            ["name *", "name"],
            ["region", "region"],
            ["phone", "phone"],
            ["experience years", "experienceYears"],
            ["starting date (YYYY-MM-DD)", "startingDate"],
            ["manager name", "managerName"],
            ["manager phone", "managerPhone"],
          ].map(([ph, key]) => (
            <input
              key={key}
              className="rounded border px-3 py-2"
              placeholder={ph}
              value={(form as any)[key]}
              onChange={(e) =>
                setForm((s) => ({ ...s, [key]: e.target.value }))
              }
            />
          ))}

          <select
            className="rounded border px-3 py-2"
            value={form.organisationId}
            onChange={(e) =>
              setForm((s) => ({ ...s, organisationId: e.target.value }))
            }
          >
            <option value="">— no organisation —</option>
            {(organisations ?? []).map((o: any) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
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
                if (!form.name.trim()) return;
                const created = await create.mutateAsync(createPayload);
                if (form.organisationId) {
                  await addToOrg.mutateAsync({
                    organisationId: Number(form.organisationId),
                    driverId: created.id,
                  });
                }
                setCreateOpen(false);
              }}
            >
              Create
            </button>
          </div>
        </div>
      </Modal>
      <Modal
        open={editOpen && editing !== null}
        title="Update driver"
        onClose={() => {
          setEditOpen(false);
          setEditing(null);
        }}
      >
        <div className="flex flex-col gap-3">
          {[
            ["name", "name"],
            ["region", "region"],
            ["phone", "phone"],
            ["experience years", "experienceYears"],
            ["starting date (YYYY-MM-DD)", "startingDate"],
            ["manager name", "managerName"],
            ["manager phone", "managerPhone"],
          ].map(([ph, key]) => (
            <input
              key={key}
              className="rounded border px-3 py-2"
              placeholder={ph}
              value={(editForm as any)[key]}
              onChange={(e) =>
                setEditForm((s) => ({ ...s, [key]: e.target.value }))
              }
            />
          ))}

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
                  data: updatePayload,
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
          open={readOpen && reading !== null}
          title="Driver details"
          onClose={() => {
            setReadOpen(false);
            setReading(null);
          }}
        >
          {reading && (
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Name</span>
                <span>{reading.name ?? "—"}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-500">Region</span>
                <span>{reading.region ?? "—"}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-500">Phone</span>
                <span>{reading.phone ?? "—"}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-500">Experience (years)</span>
                <span>{reading.experienceYears ?? "—"}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-500">Starting date</span>
                <span>{reading.startingDate ?? "—"}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-500">Manager</span>
                <span>{reading.managerName ?? "—"}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-500">Manager phone</span>
                <span>{reading.managerPhone ?? "—"}</span>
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
              Are you sure you want to permanently delete{" "}
              <span className="font-semibold">{deleting?.name}</span>?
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


      {/* DRIVERS LIST */}
      <div className="space-y-3">
        {(orgDrivers ?? []).length === 0 && (
          <div className="text-gray-500">
            No drivers assigned to this organisation
          </div>
        )}

        {(orgDrivers ?? []).map((d: any) => (
          <div
            key={d.id}
            className="flex items-center justify-between rounded border p-4"
          >
            <div>
              <div className="font-medium">{d.name}</div>
              <div className="text-sm text-gray-600">{d.phone ?? "—"}</div>
            </div>

            <div className="flex gap-2">
              <button
                className="rounded border px-3 py-1"
                onClick={() => {
                  setReading(d);
                  setReadOpen(true);
                }}
              >
                See details
              </button>
              
              <button
                className="rounded border px-3 py-1"
                onClick={() => {
                  setEditing(d);
                  setEditForm({
                    name: d.name ?? "",
                    region: d.region ?? "",
                    phone: d.phone ?? "",
                    experienceYears: d.experienceYears?.toString?.() ?? "",
                    startingDate: d.startingDate ?? "",
                    managerName: d.managerName ?? "",
                    managerPhone: d.managerPhone ?? "",
                  });
                  setEditOpen(true);
                }}
              >
                Update
              </button>
              <button
                className="rounded border px-3 py-1"
                onClick={() => removeFromOrg(d.id)}
              >
                Remove
              </button>
              <button
                className="rounded border px-3 py-1 text-red-600"
                onClick={() => {
                  setDeleting(d);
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
