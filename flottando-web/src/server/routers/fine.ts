import { z } from "zod";
import { router, publicProcedure } from "../trpc";

const API = "http://127.0.0.1:8000";

export const fineRouter = router({
  listByVehicle: publicProcedure
    .input(z.number())
    .query(async ({ input }) =>
      fetch(`${API}/vehicle/${input}/fines`).then(r => r.json())
    ),

    create: publicProcedure
    .input(z.record(z.string(), z.any()))
    .mutation(async ({ input }) =>
      fetch(`${API}/fine/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      }).then(r => r.json())
    ),
  
  update: publicProcedure
    .input(
      z.object({
        id: z.number(),
        data: z.record(z.string(), z.any()),
      })
    )
    .mutation(async ({ input }) =>
      fetch(`${API}/fine/update/${input.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input.data),
      }).then(r => r.json())
    ),
  

  remove: publicProcedure
    .input(z.object({ vehicleId: z.number(), fineId: z.number() }))
    .mutation(async ({ input }) =>
      fetch(`${API}/vehicle/${input.vehicleId}/fine/${input.fineId}`, {
        method: "DELETE",
      }).then(r => r.json())
    ),
});
