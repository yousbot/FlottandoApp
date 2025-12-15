"use client";

import { trpc } from "@/utils/trpc";
import { useState, useMemo } from "react";
import Link from "next/link";

export default function Home() {
  const utils = trpc.useUtils();
  const { data } = trpc.organisation.listAll.useQuery();

  const create = trpc.organisation.create.useMutation({
    onSuccess: () => {
      utils.organisation.listAll.invalidate();
      setCreateOpen(false);
      resetForm();
    },
  });

  const update = trpc.organisation.update.useMutation({
    onSuccess: () => {
      utils.organisation.listAll.invalidate();
      setEditOpen(false);
      setEditing(null);
    },
  });

  const remove = trpc.organisation.remove.useMutation({
    onSuccess: () => {
      utils.organisation.listAll.invalidate();
      setDeleteOpen(false);
      setDeleting(null);
    },
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [deleting, setDeleting] = useState<any>(null);

  const [form, setForm] = useState({
    name: "",
    representativeName: "",
    phone: "",
    email: "",
    address: "",
  });

  const resetForm = () =>
    setForm({
      name: "",
      representativeName: "",
      phone: "",
      email: "",
      address: "",
    });

  const organisations = useMemo(() => {
    if (!data) return [];
    const byId = new Map<number, any>();
    data.forEach((o: any) => byId.set(o.id, { ...o, suborgs: [] }));
    data.forEach((o: any) => {
      (o.suborganisations_ids ?? []).forEach((sid: number) => {
        const sub = byId.get(sid);
        if (sub) byId.get(o.id)?.suborgs.push(sub);
      });
    });
    return Array.from(byId.values()).filter(
      (o) =>
        !data.some((p: any) =>
          (p.suborganisations_ids ?? []).includes(o.id)
        )
    );
  }, [data]);

  return (
    <div className="mx-auto max-w-3xl p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Organisations</h1>
        <button
          className="rounded bg-black px-4 py-2 text-white"
          onClick={() => setCreateOpen(true)}
        >
          Create organisation
        </button>
      </div>

      {/* CREATE / EDIT MODAL */}
      {(createOpen || editOpen) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
          onClick={() => {
            setCreateOpen(false);
            setEditOpen(false);
            setEditing(null);
          }}
        >
          <div
            className="w-full max-w-md rounded bg-white p-6 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="mb-4 text-lg font-semibold">
              {editOpen ? "Update organisation" : "Create organisation"}
            </h2>

            <div className="flex flex-col gap-3">
              {["name", "representativeName", "phone", "email", "address"].map(
                (k) => (
                  <input
                    key={k}
                    className="rounded border px-3 py-2"
                    placeholder={k}
                    value={(form as any)[k]}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, [k]: e.target.value }))
                    }
                  />
                )
              )}
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                className="rounded bg-gray-200 px-4 py-2"
                onClick={() => {
                  setCreateOpen(false);
                  setEditOpen(false);
                  setEditing(null);
                }}
              >
                Cancel
              </button>
              <button
                className="rounded bg-black px-4 py-2 text-white"
                onClick={() => {
                  editOpen && editing
                    ? update.mutate({ id: editing.id, data: form })
                    : create.mutate(form);
                }}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteOpen && deleting && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
          onClick={() => {
            setDeleteOpen(false);
            setDeleting(null);
          }}
        >
          <div
            className="w-full max-w-sm rounded bg-white p-6 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="mb-3 text-lg font-semibold text-red-600">
              Delete organisation
            </h2>

            <p className="mb-6 text-sm text-gray-700">
              This will permanently delete{" "}
              <strong>{deleting.name}</strong> and all related drivers,
              vehicles, assignments, fines, and tasks.
              <br />
              This action cannot be undone.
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
                onClick={() => remove.mutate(deleting.id)}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LIST */}
      <ul className="space-y-4">
        {organisations.map((o: any) => (
          <li key={o.id} className="rounded border p-4">
            <div className="flex items-center justify-between">
              <strong className="text-lg">{o.name}</strong>

              <div className="flex gap-2">
                <Link
                  className="rounded border px-3 py-1 text-sm"
                  href={`/organisation/${o.id}`}
                >
                  Details
                </Link>
                <button
                  className="rounded border px-3 py-1 text-sm"
                  onClick={() => {
                    setEditing(o);
                    setForm({
                      name: o.name ?? "",
                      representativeName: o.representativeName ?? "",
                      phone: o.phone ?? "",
                      email: o.email ?? "",
                      address: o.address ?? "",
                    });
                    setEditOpen(true);
                  }}
                >
                  Update
                </button>
                <button
                  className="rounded border px-3 py-1 text-sm text-red-600"
                  onClick={() => {
                    setDeleting(o);
                    setDeleteOpen(true);
                  }}
                >
                  Delete
                </button>
              </div>
            </div>

            {o.suborgs.length > 0 && (
              <ul className="mt-2 ml-4 list-disc space-y-1">
                {o.suborgs.map((s: any) => (
                  <li key={s.id} className="flex justify-between">
                    <span>{s.name}</span>
                    <Link
                      className="text-sm text-blue-600 underline"
                      href={`/organisation/${s.id}`}
                    >
                      Details
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
