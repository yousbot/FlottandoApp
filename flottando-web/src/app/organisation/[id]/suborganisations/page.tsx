"use client";

import { trpc } from "@/utils/trpc";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import Link from "next/link";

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
          <h3 className="text-lg font-semibold">{title}</h3>
          <button className="text-gray-500 hover:text-black" onClick={onClose}>
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function SuborganisationsPage() {
  const { id } = useParams();
  const orgId = Number(id);
  const utils = trpc.useUtils();

  const { data: organisation } = trpc.organisation.byId.useQuery(orgId, {
    enabled: !isNaN(orgId),
  });
  const { data: allOrgs } = trpc.organisation.listAll.useQuery();

  const suborgIds = useMemo(
    () => new Set<number>(organisation?.suborganisations_ids ?? []),
    [organisation]
  );

  const suborgs = useMemo(
    () => (allOrgs ?? []).filter((o: any) => suborgIds.has(o.id)),
    [allOrgs, suborgIds]
  );

  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const [form, setForm] = useState({
    name: "",
    representativeName: "",
    phone: "",
    email: "",
    address: "",
  });

  const createSuborg = trpc.organisation.createSuborganisation.useMutation({
    onSuccess: () => {
      utils.organisation.byId.invalidate(orgId);
      utils.organisation.listAll.invalidate();
      setCreateOpen(false);
      setForm({
        name: "",
        representativeName: "",
        phone: "",
        email: "",
        address: "",
      });
    },
  });

  const updateOrg = trpc.organisation.update.useMutation({
    onSuccess: () => {
      utils.organisation.listAll.invalidate();
      setEditOpen(false);
      setEditing(null);
    },
  });

  const removeSuborg = trpc.organisation.removeSuborganisation.useMutation({
    onSuccess: () => utils.organisation.byId.invalidate(orgId),
  });

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [toDelete, setToDelete] = useState<any>(null);


  
  return (
    <div className="mx-auto max-w-4xl p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Suborganisations</h1>
        <button
          className="rounded bg-black px-4 py-2 text-white"
          onClick={() => setCreateOpen(true)}
        >
          Create suborganisation
        </button>
      </div>

      {/* CREATE MODAL */}
      <Modal
        open={createOpen}
        title="Create suborganisation"
        onClose={() => setCreateOpen(false)}
      >
        <div className="flex flex-col gap-3">
          <input
            className="rounded border px-3 py-2"
            placeholder="Name"
            value={form.name}
            onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
          />
          <input
            className="rounded border px-3 py-2"
            placeholder="Representative"
            value={form.representativeName}
            onChange={(e) =>
              setForm((s) => ({ ...s, representativeName: e.target.value }))
            }
          />
          <input
            className="rounded border px-3 py-2"
            placeholder="Phone"
            value={form.phone}
            onChange={(e) => setForm((s) => ({ ...s, phone: e.target.value }))}
          />
          <input
            className="rounded border px-3 py-2"
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))}
          />
          <input
            className="rounded border px-3 py-2"
            placeholder="Address"
            value={form.address}
            onChange={(e) => setForm((s) => ({ ...s, address: e.target.value }))}
          />

          <div className="mt-4 flex justify-end gap-2">
            <button
              className="rounded bg-gray-200 px-4 py-2"
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </button>
            <button
              className="rounded bg-black px-4 py-2 text-white"
              onClick={() =>
                createSuborg.mutate({
                  organisationId: orgId,
                  data: form,
                })
              }
            >
              Create
            </button>
          </div>
        </div>
      </Modal>

      {/* UPDATE MODAL */}
      <Modal
        open={editOpen}
        title="Update suborganisation"
        onClose={() => {
          setEditOpen(false);
          setEditing(null);
        }}
      >
        <div className="flex flex-col gap-3">
          <input
            className="rounded border px-3 py-2"
            placeholder="Name"
            value={editing?.name ?? ""}
            onChange={(e) =>
              setEditing((s: any) => ({ ...s, name: e.target.value }))
            }
          />

          <input
            className="rounded border px-3 py-2"
            placeholder="Representative"
            value={editing?.representativeName ?? ""}
            onChange={(e) =>
              setEditing((s: any) => ({
                ...s,
                representativeName: e.target.value,
              }))
            }
          />

          <input
            className="rounded border px-3 py-2"
            placeholder="Phone"
            value={editing?.phone ?? ""}
            onChange={(e) =>
              setEditing((s: any) => ({ ...s, phone: e.target.value }))
            }
          />

          <input
            className="rounded border px-3 py-2"
            placeholder="Email"
            value={editing?.email ?? ""}
            onChange={(e) =>
              setEditing((s: any) => ({ ...s, email: e.target.value }))
            }
          />

          <input
            className="rounded border px-3 py-2"
            placeholder="Address"
            value={editing?.address ?? ""}
            onChange={(e) =>
              setEditing((s: any) => ({ ...s, address: e.target.value }))
            }
          />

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
              onClick={() =>
                editing &&
                updateOrg.mutate({
                  id: editing.id,
                  data: {
                    name: editing.name,
                    representativeName: editing.representativeName,
                    phone: editing.phone,
                    email: editing.email,
                    address: editing.address,
                  },
                })
              }
            >
              Update
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={confirmOpen && toDelete !== null}
        title="Confirm deletion"
        onClose={() => {
          setConfirmOpen(false);
          setToDelete(null);
        }}
      >
        <div className="space-y-4">
          <p>
            Are you sure you want to remove suborganisation{" "}
            <strong>{toDelete?.name}</strong>?
          </p>

          <div className="flex justify-end gap-2">
            <button
              className="rounded bg-gray-200 px-4 py-2"
              onClick={() => {
                setConfirmOpen(false);
                setToDelete(null);
              }}
            >
              Cancel
            </button>

            <button
              className="rounded bg-red-600 px-4 py-2 text-white"
              onClick={() => {
                if (!toDelete) return;
                removeSuborg.mutate({
                  organisationId: orgId,
                  suborgId: toDelete.id,
                });
                setConfirmOpen(false);
                setToDelete(null);
              }}
            >
              Delete
            </button>
          </div>
        </div>
      </Modal>



      {/* LIST */}
      <div className="space-y-3">
        {suborgs.map((o: any) => (
          <div
            key={o.id}
            className="flex items-center justify-between rounded border p-4"
          >
            <div className="font-medium">{o.name}</div>

            <div className="flex gap-2">
              <Link href={`/organisation/${o.id}`}>
                <button className="rounded border px-3 py-1">
                  Details
                </button>
              </Link>
              <button
                className="rounded border px-3 py-1"
                onClick={() => {
                  setEditing(o);
                  setEditOpen(true);
                }}
              >
                Update
              </button>
              <button
                className="rounded border px-3 py-1 text-red-600"
                onClick={() => {
                  setToDelete(o);
                  setConfirmOpen(true);
                }}
              >
                Remove
              </button>

            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
