from datetime import date
from enum import Enum
from fastapi import FastAPI, HTTPException
from sqlalchemy import (
    create_engine, MetaData, Table, Column, Integer, String, Date, Float,
    ForeignKey, Enum as SAEnum, JSON
)
from sqlalchemy import select, insert, update, delete

DATABASE_URL = "sqlite:///./app.db"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
metadata = MetaData()

class VehicleStatus(str, Enum):
    operational = "Operational"
    maintenance = "Maintenance Due"
    out = "Out of Service"

class FineStatus(str, Enum):
    not_paid = "Not Paid"
    paid = "Paid"
    closed = "Closed"
    forwarded = "Forwarded"

class TaskStatus(str, Enum):
    open = "Open"
    closed = "Closed"

class AssignmentStatus(str, Enum):
    open = "Open"
    closed = "Closed"

documents = Table(
    "documents", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("title", String, nullable=False),
    Column("documentPath", String, nullable=False),
)

organisations = Table(
    "organisations", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("name", String, nullable=False),
    Column("representativeName", String),
    Column("phone", String),
    Column("email", String),
    Column("address", String),
    Column("vehicles_ids", JSON),
    Column("drivers_ids", JSON),
    Column("suborganisations_ids", JSON),
)

vehicles = Table(
    "vehicles", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("brand", String),
    Column("licensePlate", String, unique=True),
    Column("Mileage", Integer),
    Column("dateVehicleFirstRegistered", Date),
    Column("freeMilleageAllowance", Integer),
    Column("reimbursedMilleage", Integer),
    Column("status", SAEnum(VehicleStatus)),
    Column("documents_ids", JSON),
    Column("tasks_ids", JSON),
    Column("fines_ids", JSON),
)

drivers = Table(
    "drivers", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("name", String),
    Column("region", String),
    Column("phone", String),
    Column("experienceYears", Integer),
    Column("startingDate", Date),
    Column("managerName", String),
    Column("managerPhone", String),
    Column("resume_id", Integer, ForeignKey("documents.id")),
    Column("contract_id", Integer, ForeignKey("documents.id")),
)

fines = Table(
    "fines", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("status", SAEnum(FineStatus)),
    Column("cost", Float),
    Column("incidentAddress", String),
    Column("vehicle_id", Integer, ForeignKey("vehicles.id")),
    Column("driver_id", Integer, ForeignKey("drivers.id")),
    Column("fineScan_id", Integer, ForeignKey("documents.id")),
)

tasks = Table(
    "tasks", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("status", SAEnum(TaskStatus)),
    Column("dateOpened", Date),
    Column("dateToBeDone", Date),
    Column("contractType", String),
    Column("contractInfo", String),
    Column("detailsType", String),
    Column("detailsInfo", String),
    Column("projectedCost", Float),
    Column("realCost", Float),
)

assignments = Table(
    "assignments", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("driver_id", Integer, ForeignKey("drivers.id")),
    Column("vehicle_id", Integer, ForeignKey("vehicles.id")),
    Column("details", String),
    Column("assignmentDate", Date),
    Column("status", SAEnum(AssignmentStatus)),
)

metadata.create_all(engine)

app = FastAPI()

def parse_date(v):
    if v is None or v == "":
        return None
    if isinstance(v, date):
        return v
    return date.fromisoformat(v)

@app.get("/")
def health():
    return {"status": "ok"}

# Organisations route : create
@app.post("/organisation/create")
def create_organisation(payload: dict):
    if "name" not in payload:
        raise HTTPException(status_code=400, detail="name is required")

    with engine.begin() as conn:
        result = conn.execute(
            insert(organisations).values(
                name=payload["name"],
                representativeName=payload.get("representativeName"),
                phone=payload.get("phone"),
                email=payload.get("email"),
                address=payload.get("address"),
                vehicles_ids=payload.get("vehicles_ids"),
                drivers_ids=payload.get("drivers_ids"),
                suborganisations_ids=payload.get("suborganisations_ids"),
            )
        )
        org_id = result.lastrowid

    return {"id": org_id}

## ORGANISATION
# Organisations route : list all
@app.get("/organisation/list/all")
def list_organisations_alias():
    with engine.connect() as conn:
        return conn.execute(select(organisations)).mappings().all()

# Organisations route : list by Id
@app.get("/organisation/list/{org_id}")
def get_organisation(org_id: int):
    with engine.connect() as conn:
        org = conn.execute(
            select(organisations).where(organisations.c.id == org_id)
        ).mappings().first()

    if not org:
        raise HTTPException(status_code=404, detail="Organisation not found")

    return org

# Organisations route : update by Id
@app.put("/organisation/update/{org_id}")
def update_organisation(org_id: int, payload: dict):
    if not payload:
        raise HTTPException(status_code=400, detail="No fields to update")

    with engine.begin() as conn:
        res = conn.execute(
            update(organisations)
            .where(organisations.c.id == org_id)
            .values(**payload)
        )
        if res.rowcount == 0:
            raise HTTPException(status_code=404, detail="Organisation not found")

    return {"status": "updated"}

## VEHICLES
# vehicles route : create

@app.post("/vehicle/create")
def create_vehicle(payload: dict):
    if "licensePlate" not in payload:
        raise HTTPException(status_code=400, detail="licensePlate is required")

    d = payload.get("dateVehicleFirstRegistered")
    if d:
        d = date.fromisoformat(d)

    with engine.begin() as conn:
        res = conn.execute(
            insert(vehicles).values(
                brand=payload.get("brand"),
                licensePlate=payload["licensePlate"],
                Mileage=payload.get("Mileage"),
                dateVehicleFirstRegistered=d,
                freeMilleageAllowance=payload.get("freeMilleageAllowance"),
                reimbursedMilleage=payload.get("reimbursedMilleage"),
                status=payload.get("status"),
                documents_ids=payload.get("documents_ids"),
                tasks_ids=payload.get("tasks_ids"),
                fines_ids=payload.get("fines_ids"),
            )
        )
        vehicle_id = res.lastrowid

    return {"id": vehicle_id}

# vehicles route : update by id
@app.put("/vehicle/update/{vehicle_id}")
def update_vehicle(vehicle_id: int, payload: dict):
    if not payload:
        raise HTTPException(status_code=400, detail="No fields to update")

    if "dateVehicleFirstRegistered" in payload:
        payload["dateVehicleFirstRegistered"] = parse_date(
            payload.get("dateVehicleFirstRegistered")
        )

    with engine.begin() as conn:
        res = conn.execute(
            update(vehicles)
            .where(vehicles.c.id == vehicle_id)
            .values(**payload)
        )
        if res.rowcount == 0:
            raise HTTPException(status_code=404, detail="Vehicle not found")

    return {"status": "updated"}



# vehicles route : delete by id
@app.delete("/vehicle/delete/{vehicle_id}")
def delete_vehicle(vehicle_id: int):
    with engine.begin() as conn:
        res = conn.execute(delete(vehicles).where(vehicles.c.id == vehicle_id))
        if res.rowcount == 0:
            raise HTTPException(status_code=404, detail="Vehicle not found")
    return {"status": "deleted"}

# vehicles route : list all
@app.post("/vehicle/list/by-ids")
def list_vehicles_by_ids(payload: dict):
    ids = payload.get("ids")
    if not isinstance(ids, list):
        raise HTTPException(status_code=400, detail="ids must be a list")

    if not ids:
        return []

    with engine.connect() as conn:
        return conn.execute(
            select(vehicles).where(vehicles.c.id.in_(ids))
        ).mappings().all()

# vehicles route : list all
@app.get("/vehicle/list/all")
def list_all_vehicles():
    with engine.connect() as conn:
        return conn.execute(select(vehicles)).mappings().all()


# organisation route : add vehicle to organisation
@app.post("/organisation/{org_id}/vehicle/add/{vehicle_id}")
def add_vehicle_to_organisation(org_id: int, vehicle_id: int):
    with engine.begin() as conn:
        org = conn.execute(
            select(organisations).where(organisations.c.id == org_id)
        ).mappings().first()
        if not org:
            raise HTTPException(status_code=404, detail="Organisation not found")

        v = conn.execute(
            select(vehicles.c.id).where(vehicles.c.id == vehicle_id)
        ).first()
        if not v:
            raise HTTPException(status_code=404, detail="Vehicle not found")

        current = org.get("vehicles_ids") or []
        if vehicle_id not in current:
            current.append(vehicle_id)

        conn.execute(
            update(organisations)
            .where(organisations.c.id == org_id)
            .values(vehicles_ids=current)
        )

    return {"status": "added"}

# organisation route : remove vehicle from organisation
@app.post("/organisation/{org_id}/vehicle/remove/{vehicle_id}")
def remove_vehicle_from_organisation(org_id: int, vehicle_id: int):
    with engine.begin() as conn:
        org = conn.execute(
            select(organisations).where(organisations.c.id == org_id)
        ).mappings().first()
        if not org:
            raise HTTPException(status_code=404, detail="Organisation not found")

        current = org.get("vehicles_ids") or []
        if vehicle_id in current:
            current = [x for x in current if x != vehicle_id]

        conn.execute(
            update(organisations)
            .where(organisations.c.id == org_id)
            .values(vehicles_ids=current)
        )

    return {"status": "removed"}

@app.delete("/organisation/delete/{org_id}")
def delete_organisation(org_id: int):
    with engine.begin() as conn:
        org = conn.execute(
            select(organisations).where(organisations.c.id == org_id)
        ).mappings().first()

        if not org:
            raise HTTPException(status_code=404, detail="Organisation not found")

        vehicle_ids = org.get("vehicles_ids") or []
        driver_ids = org.get("drivers_ids") or []

        # --- ASSIGNMENTS ---
        conn.execute(
            delete(assignments)
            .where(assignments.c.vehicle_id.in_(vehicle_ids))
        )
        conn.execute(
            delete(assignments)
            .where(assignments.c.driver_id.in_(driver_ids))
        )

        # --- VEHICLES: fines -> tasks -> vehicle ---
        for vid in vehicle_ids:
            vehicle = conn.execute(
                select(vehicles).where(vehicles.c.id == vid)
            ).mappings().first()

            if vehicle:
                conn.execute(
                    delete(fines).where(fines.c.id.in_(vehicle.get("fines_ids") or []))
                )
                conn.execute(
                    delete(tasks).where(tasks.c.id.in_(vehicle.get("tasks_ids") or []))
                )

        conn.execute(delete(vehicles).where(vehicles.c.id.in_(vehicle_ids)))

        # --- DRIVERS ---
        conn.execute(delete(drivers).where(drivers.c.id.in_(driver_ids)))

        # --- REMOVE FROM PARENTS (suborg cleanup) ---
        parents = conn.execute(select(organisations)).mappings().all()
        for p in parents:
            subs = p.get("suborganisations_ids") or []
            if org_id in subs:
                conn.execute(
                    update(organisations)
                    .where(organisations.c.id == p["id"])
                    .values(suborganisations_ids=[x for x in subs if x != org_id])
                )

        # --- ORGANISATION ---
        conn.execute(
            delete(organisations).where(organisations.c.id == org_id)
        )

    return {"status": "deleted"}


# DRIVERS 
@app.post("/driver/create")
def create_driver(payload: dict):
    if "name" not in payload:
        raise HTTPException(status_code=400, detail="name is required")

    starting_date = None
    if payload.get("startingDate"):
        starting_date = date.fromisoformat(payload["startingDate"])

    with engine.begin() as conn:
        res = conn.execute(
            insert(drivers).values(
                name=payload["name"],
                region=payload.get("region"),
                phone=payload.get("phone"),
                experienceYears=payload.get("experienceYears"),
                startingDate=starting_date,
                managerName=payload.get("managerName"),
                managerPhone=payload.get("managerPhone"),
                resume_id=payload.get("resume_id"),
                contract_id=payload.get("contract_id"),
            )
        )
        driver_id = res.lastrowid

    return {"id": driver_id}


@app.put("/driver/update/{driver_id}")
def update_driver(driver_id: int, payload: dict):
    if not payload:
        raise HTTPException(status_code=400, detail="No fields to update")

    if "startingDate" in payload:
        payload["startingDate"] = parse_date(payload.get("startingDate"))

    with engine.begin() as conn:
        res = conn.execute(
            update(drivers)
            .where(drivers.c.id == driver_id)
            .values(**payload)
        )
        if res.rowcount == 0:
            raise HTTPException(status_code=404, detail="Driver not found")

    return {"status": "updated"}



@app.get("/driver/{driver_id}")
def get_driver(driver_id: int):
    with engine.connect() as conn:
        driver = conn.execute(
            select(drivers).where(drivers.c.id == driver_id)
        ).mappings().first()

    if not driver:
        raise HTTPException(status_code=404, detail="Driver not found")

    return driver


@app.get("/organisation/{org_id}/drivers")
def list_drivers_by_organisation(org_id: int):
    with engine.connect() as conn:
        org = conn.execute(
            select(organisations).where(organisations.c.id == org_id)
        ).mappings().first()

        if not org:
            raise HTTPException(status_code=404, detail="Organisation not found")

        driver_ids = org.get("drivers_ids") or []
        if not driver_ids:
            return []

        result = conn.execute(
            select(drivers).where(drivers.c.id.in_(driver_ids))
        ).mappings().all()

    return result


@app.post("/organisation/{org_id}/driver/add/{driver_id}")
def add_driver_to_organisation(org_id: int, driver_id: int):
    with engine.begin() as conn:
        org = conn.execute(
            select(organisations).where(organisations.c.id == org_id)
        ).mappings().first()
        if not org:
            raise HTTPException(status_code=404, detail="Organisation not found")

        drv = conn.execute(
            select(drivers.c.id).where(drivers.c.id == driver_id)
        ).first()
        if not drv:
            raise HTTPException(status_code=404, detail="Driver not found")

        current = org.get("drivers_ids") or []
        if driver_id not in current:
            current.append(driver_id)

        conn.execute(
            update(organisations)
            .where(organisations.c.id == org_id)
            .values(drivers_ids=current)
        )

    return {"status": "added"}


@app.post("/organisation/{org_id}/driver/remove/{driver_id}")
def remove_driver_from_organisation(org_id: int, driver_id: int):
    with engine.begin() as conn:
        org = conn.execute(
            select(organisations).where(organisations.c.id == org_id)
        ).mappings().first()
        if not org:
            raise HTTPException(status_code=404, detail="Organisation not found")

        current = org.get("drivers_ids") or []
        current = [x for x in current if x != driver_id]

        conn.execute(
            update(organisations)
            .where(organisations.c.id == org_id)
            .values(drivers_ids=current)
        )

    return {"status": "removed"}


@app.delete("/driver/delete/{driver_id}")
def delete_driver(driver_id: int):
    with engine.begin() as conn:
        res = conn.execute(delete(drivers).where(drivers.c.id == driver_id))
        if res.rowcount == 0:
            raise HTTPException(status_code=404, detail="Driver not found")

    return {"status": "deleted"}

@app.get("/driver/list/all")
def list_all_drivers():
    with engine.connect() as conn:
        return conn.execute(select(drivers)).mappings().all()


@app.post("/fine/create")
def create_fine(payload: dict):
    if "vehicle_id" not in payload or "driver_id" not in payload:
        raise HTTPException(status_code=400, detail="vehicle_id and driver_id are required")

    with engine.begin() as conn:
        res = conn.execute(
            insert(fines).values(
                status=payload.get("status"),
                cost=payload.get("cost"),
                incidentAddress=payload.get("incidentAddress"),
                vehicle_id=payload["vehicle_id"],
                driver_id=payload["driver_id"],
                fineScan_id=payload.get("fineScan_id"),
            )
        )
        fine_id = res.lastrowid

        vehicle = conn.execute(
            select(vehicles).where(vehicles.c.id == payload["vehicle_id"])
        ).mappings().first()
        current = vehicle.get("fines_ids") or []
        current.append(fine_id)

        conn.execute(
            update(vehicles)
            .where(vehicles.c.id == payload["vehicle_id"])
            .values(fines_ids=current)
        )

    return {"id": fine_id}


@app.put("/fine/update/{fine_id}")
def update_fine(fine_id: int, payload: dict):
    with engine.begin() as conn:
        res = conn.execute(
            update(fines).where(fines.c.id == fine_id).values(**payload)
        )
        if res.rowcount == 0:
            raise HTTPException(status_code=404, detail="Fine not found")
    return {"status": "updated"}


@app.get("/fine/{fine_id}")
def get_fine(fine_id: int):
    with engine.connect() as conn:
        fine = conn.execute(
            select(fines).where(fines.c.id == fine_id)
        ).mappings().first()
    if not fine:
        raise HTTPException(status_code=404, detail="Fine not found")
    return fine


@app.get("/vehicle/{vehicle_id}/fines")
def list_fines_by_vehicle(vehicle_id: int):
    with engine.connect() as conn:
        vehicle = conn.execute(
            select(vehicles).where(vehicles.c.id == vehicle_id)
        ).mappings().first()
        if not vehicle:
            raise HTTPException(status_code=404, detail="Vehicle not found")

        ids = vehicle.get("fines_ids") or []
        if not ids:
            return []

        return conn.execute(
            select(fines).where(fines.c.id.in_(ids))
        ).mappings().all()


@app.get("/organisation/{org_id}/fines")
def list_fines_by_organisation(org_id: int):
    with engine.connect() as conn:
        org = conn.execute(
            select(organisations).where(organisations.c.id == org_id)
        ).mappings().first()
        if not org:
            raise HTTPException(status_code=404, detail="Organisation not found")

        vehicle_ids = org.get("vehicles_ids") or []
        if not vehicle_ids:
            return []

        return conn.execute(
            select(fines).where(fines.c.vehicle_id.in_(vehicle_ids))
        ).mappings().all()


@app.delete("/vehicle/{vehicle_id}/fine/{fine_id}")
def remove_fine_from_vehicle(vehicle_id: int, fine_id: int):
    with engine.begin() as conn:
        vehicle = conn.execute(
            select(vehicles).where(vehicles.c.id == vehicle_id)
        ).mappings().first()
        if not vehicle:
            raise HTTPException(status_code=404, detail="Vehicle not found")

        current = vehicle.get("fines_ids") or []
        current = [x for x in current if x != fine_id]

        conn.execute(
            update(vehicles)
            .where(vehicles.c.id == vehicle_id)
            .values(fines_ids=current)
        )

        conn.execute(delete(fines).where(fines.c.id == fine_id))

    return {"status": "removed"}

@app.post("/task/create")
def create_task(payload: dict):
    d_opened = parse_date(payload.get("dateOpened"))
    d_done = parse_date(payload.get("dateToBeDone"))

    with engine.begin() as conn:
        res = conn.execute(
            insert(tasks).values(
                status=payload.get("status"),
                dateOpened=d_opened,
                dateToBeDone=d_done,
                contractType=payload.get("contractType"),
                contractInfo=payload.get("contractInfo"),
                detailsType=payload.get("detailsType"),
                detailsInfo=payload.get("detailsInfo"),
                projectedCost=payload.get("projectedCost"),
                realCost=payload.get("realCost"),
            )
        )
        task_id = res.lastrowid

        if "vehicle_id" in payload:
            vehicle = conn.execute(
                select(vehicles).where(vehicles.c.id == payload["vehicle_id"])
            ).mappings().first()
            current = vehicle.get("tasks_ids") or []
            current.append(task_id)
            conn.execute(
                update(vehicles)
                .where(vehicles.c.id == payload["vehicle_id"])
                .values(tasks_ids=current)
            )

    return {"id": task_id}


@app.put("/task/update/{task_id}")
def update_task(task_id: int, payload: dict):
    payload.pop("vehicle_id", None)

    if "dateOpened" in payload:
        payload["dateOpened"] = parse_date(payload.get("dateOpened"))
    if "dateToBeDone" in payload:
        payload["dateToBeDone"] = parse_date(payload.get("dateToBeDone"))

    with engine.begin() as conn:
        res = conn.execute(
            update(tasks)
            .where(tasks.c.id == task_id)
            .values(**payload)
        )
        if res.rowcount == 0:
            raise HTTPException(status_code=404, detail="Task not found")

    return {"status": "updated"}



@app.get("/task/{task_id}")
def get_task(task_id: int):
    with engine.connect() as conn:
        task = conn.execute(
            select(tasks).where(tasks.c.id == task_id)
        ).mappings().first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@app.get("/vehicle/{vehicle_id}/tasks")
def list_tasks_by_vehicle(vehicle_id: int):
    with engine.connect() as conn:
        vehicle = conn.execute(
            select(vehicles).where(vehicles.c.id == vehicle_id)
        ).mappings().first()
        if not vehicle:
            raise HTTPException(status_code=404, detail="Vehicle not found")

        ids = vehicle.get("tasks_ids") or []
        if not ids:
            return []

        return conn.execute(
            select(tasks).where(tasks.c.id.in_(ids))
        ).mappings().all()


@app.get("/organisation/{org_id}/tasks")
def list_tasks_by_organisation(org_id: int):
    with engine.connect() as conn:
        org = conn.execute(
            select(organisations).where(organisations.c.id == org_id)
        ).mappings().first()
        if not org:
            raise HTTPException(status_code=404, detail="Organisation not found")

        vehicle_ids = org.get("vehicles_ids") or []
        if not vehicle_ids:
            return []

        return conn.execute(
            select(tasks)
            .where(tasks.c.id.in_(
                select(vehicles.c.tasks_ids)
                .where(vehicles.c.id.in_(vehicle_ids))
            ))
        ).mappings().all()
        
        
@app.post("/assignment/create")
def create_assignment(payload: dict):
    if "driver_id" not in payload or "vehicle_id" not in payload:
        raise HTTPException(status_code=400, detail="driver_id and vehicle_id are required")

    assignment_date = payload.get("assignmentDate")
    if assignment_date:
        assignment_date = date.fromisoformat(assignment_date)

    with engine.begin() as conn:
        res = conn.execute(
            insert(assignments).values(
                driver_id=payload["driver_id"],
                vehicle_id=payload["vehicle_id"],
                details=payload.get("details"),
                assignmentDate=assignment_date,
                status=payload.get("status", "Open"),
            )
        )
        assignment_id = res.lastrowid

    return {"id": assignment_id}


@app.put("/assignment/update/{assignment_id}")
def update_assignment(assignment_id: int, payload: dict):
    if not payload:
        raise HTTPException(status_code=400, detail="No fields to update")

    if "assignmentDate" in payload and payload["assignmentDate"]:
        payload["assignmentDate"] = date.fromisoformat(payload["assignmentDate"])

    with engine.begin() as conn:
        res = conn.execute(
            update(assignments)
            .where(assignments.c.id == assignment_id)
            .values(**payload)
        )
        if res.rowcount == 0:
            raise HTTPException(status_code=404, detail="Assignment not found")

    return {"status": "updated"}


@app.get("/assignment/{assignment_id}")
def get_assignment(assignment_id: int):
    with engine.connect() as conn:
        assignment = conn.execute(
            select(assignments).where(assignments.c.id == assignment_id)
        ).mappings().first()

    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")

    return assignment


@app.get("/driver/{driver_id}/assignments")
def list_assignments_by_driver(driver_id: int):
    with engine.connect() as conn:
        return conn.execute(
            select(assignments).where(assignments.c.driver_id == driver_id)
        ).mappings().all()


@app.get("/vehicle/{vehicle_id}/assignments")
def list_assignments_by_vehicle(vehicle_id: int):
    with engine.connect() as conn:
        return conn.execute(
            select(assignments).where(assignments.c.vehicle_id == vehicle_id)
        ).mappings().all()


@app.delete("/assignment/delete/{assignment_id}")
def delete_assignment(assignment_id: int):
    with engine.begin() as conn:
        res = conn.execute(
            delete(assignments).where(assignments.c.id == assignment_id)
        )
        if res.rowcount == 0:
            raise HTTPException(status_code=404, detail="Assignment not found")

    return {"status": "deleted"}


@app.post("/organisation/{org_id}/suborganisation/add/{suborg_id}")
def add_suborganisation(org_id: int, suborg_id: int):
    with engine.begin() as conn:
        org = conn.execute(
            select(organisations).where(organisations.c.id == org_id)
        ).mappings().first()
        if not org:
            raise HTTPException(status_code=404, detail="Organisation not found")

        current = org.get("suborganisations_ids") or []
        if suborg_id not in current:
            current.append(suborg_id)

        conn.execute(
            update(organisations)
            .where(organisations.c.id == org_id)
            .values(suborganisations_ids=current)
        )

    return {"status": "added"}


@app.post("/organisation/{org_id}/suborganisation/remove/{suborg_id}")
def remove_suborganisation(org_id: int, suborg_id: int):
    with engine.begin() as conn:
        org = conn.execute(
            select(organisations).where(organisations.c.id == org_id)
        ).mappings().first()
        if not org:
            raise HTTPException(status_code=404, detail="Organisation not found")

        current = org.get("suborganisations_ids") or []
        current = [x for x in current if x != suborg_id]

        conn.execute(
            update(organisations)
            .where(organisations.c.id == org_id)
            .values(suborganisations_ids=current)
        )

    return {"status": "removed"}


@app.post("/document/create")
def create_document(payload: dict):
    if "title" not in payload or "documentPath" not in payload:
        raise HTTPException(status_code=400, detail="title and documentPath are required")

    with engine.begin() as conn:
        res = conn.execute(
            insert(documents).values(
                title=payload["title"],
                documentPath=payload["documentPath"],
            )
        )
        doc_id = res.lastrowid

    return {"id": doc_id}


@app.put("/document/update/{document_id}")
def update_document(document_id: int, payload: dict):
    if not payload:
        raise HTTPException(status_code=400, detail="No fields to update")

    with engine.begin() as conn:
        res = conn.execute(
            update(documents)
            .where(documents.c.id == document_id)
            .values(**payload)
        )
        if res.rowcount == 0:
            raise HTTPException(status_code=404, detail="Document not found")

    return {"status": "updated"}


@app.delete("/document/delete/{document_id}")
def delete_document(document_id: int):
    with engine.begin() as conn:
        res = conn.execute(
            delete(documents).where(documents.c.id == document_id)
        )
        if res.rowcount == 0:
            raise HTTPException(status_code=404, detail="Document not found")

    return {"status": "deleted"}


@app.get("/document/{document_id}")
def get_document(document_id: int):
    with engine.connect() as conn:
        doc = conn.execute(
            select(documents).where(documents.c.id == document_id)
        ).mappings().first()

    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    return doc


@app.post("/driver/{driver_id}/resume/{document_id}")
def set_driver_resume(driver_id: int, document_id: int):
    with engine.begin() as conn:
        res = conn.execute(
            update(drivers)
            .where(drivers.c.id == driver_id)
            .values(resume_id=document_id)
        )
        if res.rowcount == 0:
            raise HTTPException(status_code=404, detail="Driver not found")

    return {"status": "resume set"}


@app.post("/driver/{driver_id}/contract/{document_id}")
def set_driver_contract(driver_id: int, document_id: int):
    with engine.begin() as conn:
        res = conn.execute(
            update(drivers)
            .where(drivers.c.id == driver_id)
            .values(contract_id=document_id)
        )
        if res.rowcount == 0:
            raise HTTPException(status_code=404, detail="Driver not found")

    return {"status": "contract set"}


@app.post("/fine/{fine_id}/scan/{document_id}")
def set_fine_scan(fine_id: int, document_id: int):
    with engine.begin() as conn:
        res = conn.execute(
            update(fines)
            .where(fines.c.id == fine_id)
            .values(fineScan_id=document_id)
        )
        if res.rowcount == 0:
            raise HTTPException(status_code=404, detail="Fine not found")

    return {"status": "scan set"}


@app.post("/driver/{driver_id}/resume/clear")
def clear_driver_resume(driver_id: int):
    with engine.begin() as conn:
        conn.execute(
            update(drivers)
            .where(drivers.c.id == driver_id)
            .values(resume_id=None)
        )
    return {"status": "resume cleared"}


@app.post("/driver/{driver_id}/contract/clear")
def clear_driver_contract(driver_id: int):
    with engine.begin() as conn:
        conn.execute(
            update(drivers)
            .where(drivers.c.id == driver_id)
            .values(contract_id=None)
        )
    return {"status": "contract cleared"}


@app.post("/fine/{fine_id}/scan/clear")
def clear_fine_scan(fine_id: int):
    with engine.begin() as conn:
        conn.execute(
            update(fines)
            .where(fines.c.id == fine_id)
            .values(fineScan_id=None)
        )
    return {"status": "scan cleared"}

@app.get("/assignment/list/all")
def list_all_assignments():
    with engine.connect() as conn:
        return conn.execute(select(assignments)).mappings().all()


@app.delete("/task/delete/{task_id}")
def delete_task(task_id: int):
    with engine.begin() as conn:
        task = conn.execute(
            select(tasks).where(tasks.c.id == task_id)
        ).mappings().first()

        if not task:
            raise HTTPException(status_code=404, detail="Task not found")

        vehicles_with_task = conn.execute(
            select(vehicles)
        ).mappings().all()

        for v in vehicles_with_task:
            ids = v.get("tasks_ids") or []
            if task_id in ids:
                conn.execute(
                    update(vehicles)
                    .where(vehicles.c.id == v["id"])
                    .values(tasks_ids=[x for x in ids if x != task_id])
                )

        conn.execute(delete(tasks).where(tasks.c.id == task_id))

    return {"status": "deleted"}
