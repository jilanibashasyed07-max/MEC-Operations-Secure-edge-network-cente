import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import desc
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.models.models import SimulationExperiment, BenchmarkExperiment, User
from app.schemas.schemas import SimulatorRequest, BenchmarkRequest
from app.api.auth import get_current_user, require_admin
from app.services.experiments import run_simulation, benchmark

router=APIRouter(tags=["advanced"])

@router.post("/api/simulator/start")
def simulator_start(payload: SimulatorRequest, db:Session=Depends(get_db), admin:User=Depends(require_admin)):
    config=payload.model_dump()
    experiment=SimulationExperiment(name=payload.name,scenario=payload.scenario,status="RUNNING",
                                    config_json=json.dumps(config),created_by=admin.id)
    db.add(experiment); db.flush()
    experiment.results_json=json.dumps(run_simulation(config))
    experiment.status="COMPLETED"
    db.commit()
    db.refresh(experiment)
    return {"id":experiment.id,"status":experiment.status,"results":json.loads(experiment.results_json)}

@router.get("/api/simulator/{experiment_id}")
def simulator_get(experiment_id:int, db:Session=Depends(get_db), admin:User=Depends(require_admin)):
    experiment=db.get(SimulationExperiment,experiment_id)
    if not experiment: raise HTTPException(404,"Simulation experiment not found")
    return {"id":experiment.id,"name":experiment.name,"scenario":experiment.scenario,"status":experiment.status,
            "config":json.loads(experiment.config_json),"results":json.loads(experiment.results_json or "{}")}

@router.post("/api/simulator/{experiment_id}/pause")
def simulator_pause(experiment_id:int, db:Session=Depends(get_db), admin:User=Depends(require_admin)):
    experiment=db.get(SimulationExperiment,experiment_id)
    if not experiment: raise HTTPException(404,"Simulation experiment not found")
    if experiment.status != "RUNNING":
        raise HTTPException(409,"Only a running simulation can be paused")
    experiment.status="PAUSED"; db.commit(); return {"id":experiment.id,"status":experiment.status}

@router.post("/api/simulator/{experiment_id}/reset")
def simulator_reset(experiment_id:int, db:Session=Depends(get_db), admin:User=Depends(require_admin)):
    experiment=db.get(SimulationExperiment,experiment_id)
    if not experiment: raise HTTPException(404,"Simulation experiment not found")
    config=json.loads(experiment.config_json)
    results=run_simulation(config)
    experiment.status="COMPLETED"; experiment.results_json=json.dumps(results); db.commit()
    return {"id":experiment.id,"status":experiment.status,"results":json.loads(experiment.results_json)}

@router.get("/api/simulator/{experiment_id}/results")
def simulator_results(experiment_id:int, db:Session=Depends(get_db), admin:User=Depends(require_admin)):
    experiment=db.get(SimulationExperiment,experiment_id)
    if not experiment: raise HTTPException(404,"Simulation experiment not found")
    return json.loads(experiment.results_json or "{}")

@router.post("/api/benchmark/run")
def benchmark_run(payload:BenchmarkRequest, db:Session=Depends(get_db), admin:User=Depends(require_admin)):
    config=payload.model_dump()
    results=benchmark(config)
    experiment=BenchmarkExperiment(name=payload.name,workload_json=json.dumps(config),
                                   results_json=json.dumps(results),seed=payload.seed,created_by=admin.id)
    db.add(experiment); db.commit(); db.refresh(experiment)
    return {"id":experiment.id,"name":experiment.name,"workload":json.loads(experiment.workload_json),
            "results":results}

@router.get("/api/benchmark/results")
def benchmark_results(db:Session=Depends(get_db), admin:User=Depends(require_admin)):
    rows=db.query(BenchmarkExperiment).order_by(desc(BenchmarkExperiment.created_at)).limit(100).all()
    return [{"id":r.id,"name":r.name,"seed":r.seed,"workload":json.loads(r.workload_json),
             "results":json.loads(r.results_json),"created_at":r.created_at} for r in rows]

@router.get("/api/benchmark/history")
def benchmark_history(db:Session=Depends(get_db), admin:User=Depends(require_admin)):
    return benchmark_results(db=db,admin=admin)

@router.get("/api/benchmark/{experiment_id}")
def benchmark_get(experiment_id:int, db:Session=Depends(get_db), admin:User=Depends(require_admin)):
    experiment=db.get(BenchmarkExperiment,experiment_id)
    if not experiment: raise HTTPException(404,"Benchmark experiment not found")
    return {"id":experiment.id,"name":experiment.name,"seed":experiment.seed,
            "workload":json.loads(experiment.workload_json),"results":json.loads(experiment.results_json),
            "created_at":experiment.created_at}
