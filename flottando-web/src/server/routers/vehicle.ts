// src/server/routers/vehicle.ts
import { z } from "zod";
import { router, publicProcedure } from "../trpc";

const API = "http://127.0.0.1:8000";

export const vehicleRouter = router({
 

  listAll: publicProcedure.query(async () => {
    const res = await fetch(`${API}/vehicle/list/all`);
    return res.json();
  }),
  

  create: publicProcedure
    .input(
      z.object({
        licensePlate: z.string(),
        brand: z.string().optional(),
        Mileage: z.number().optional(),
        dateVehicleFirstRegistered: z.string().optional(),
        freeMilleageAllowance: z.number().optional(),
        reimbursedMilleage: z.number().optional(),
        status: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const res = await fetch(`${API}/vehicle/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      return res.json();
    }),

  update: publicProcedure
    .input(z.object({ id: z.number(), data: z.record(z.string(), z.unknown()) }))
    .mutation(async ({ input }) => {
      const res = await fetch(`${API}/vehicle/update/${input.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input.data),
      });
      return res.json();
    }),

  remove: publicProcedure.input(z.number()).mutation(async ({ input }) => {
    const res = await fetch(`${API}/vehicle/delete/${input}`, { method: "DELETE" });
    return res.json();
  }),

  addToOrganisation: publicProcedure
    .input(z.object({ organisationId: z.number(), vehicleId: z.number() }))
    .mutation(async ({ input }) => {
      const res = await fetch(
        `${API}/organisation/${input.organisationId}/vehicle/add/${input.vehicleId}`,
        { method: "POST" }
      );
      return res.json();
    }),

  removeFromOrganisation: publicProcedure
    .input(z.object({ organisationId: z.number(), vehicleId: z.number() }))
    .mutation(async ({ input }) => {
      const res = await fetch(
        `${API}/organisation/${input.organisationId}/vehicle/remove/${input.vehicleId}`,
        { method: "POST" }
      );
      return res.json();
    }),

  byIds: publicProcedure
    .input(z.array(z.number()))
    .query(async ({ input }) => {
      const res = await fetch(`${API}/vehicle/list/by-ids`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: input }),
      });
      return res.json();
    }),
});
