// src/server/routers/organisation.ts
import { z } from "zod";
import { router, publicProcedure } from "../trpc";

const API = "http://127.0.0.1:8000";

export const organisationRouter = router({
  listAll: publicProcedure.query(async () => {
    const res = await fetch(`${API}/organisation/list/all`);
    return res.json();
  }),

  byId: publicProcedure.input(z.number()).query(async ({ input }) => {
    const res = await fetch(`${API}/organisation/list/${input}`);
    return res.json();
  }),

  create: publicProcedure
    .input(
      z.object({
        name: z.string(),
        representativeName: z.string().optional(),
        phone: z.string().optional(),
        email: z.string().optional(),
        address: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const res = await fetch(`${API}/organisation/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      return res.json();
    }),

  update: publicProcedure
    .input(z.object({ id: z.number(), data: z.record(z.string(), z.any()) }))
    .mutation(async ({ input }) => {
      const res = await fetch(`${API}/organisation/update/${input.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input.data),
      });
      return res.json();
    }),

  remove: publicProcedure
    .input(z.number())
    .mutation(async ({ input }) => {
      const res = await fetch(
        `${API}/organisation/delete/${input}`,
        { method: "DELETE" }
      );
      return res.json();
    }),


  createSuborganisation: publicProcedure
    .input(
      z.object({
        organisationId: z.number(),
        data: z.object({
          name: z.string(),
          representativeName: z.string().optional(),
          phone: z.string().optional(),
          email: z.string().optional(),
          address: z.string().optional(),
        }),
      })
    )
    .mutation(async ({ input }) => {
      const createRes = await fetch(`${API}/organisation/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input.data),
      });
      const { id } = await createRes.json();

      await fetch(
        `${API}/organisation/${input.organisationId}/suborganisation/add/${id}`,
        { method: "POST" }
      );

      return { id };
    }),

  removeSuborganisation: publicProcedure
    .input(z.object({ organisationId: z.number(), suborgId: z.number() }))
    .mutation(async ({ input }) => {
      const res = await fetch(
        `${API}/organisation/${input.organisationId}/suborganisation/remove/${input.suborgId}`,
        { method: "POST" }
      );
      return res.json();
    }),
});
