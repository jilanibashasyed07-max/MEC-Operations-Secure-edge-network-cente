import random
import math
from app.services.allocation import WEIGHTS


def in_memory_nodes(config):
    nodes=[]
    scenario=config["scenario"]
    failed=set(config.get("failed_node_ids", []))
    if scenario=="node_failure" and not failed:
        failed.add(1)
    if scenario=="multiple_failures" and not failed:
        failed.update(range(1,min(config["node_count"],max(2,config["node_count"]//2))+1))
    traffic_multiplier=max(0.1,config.get("traffic_intensity",1))
    if scenario=="increased_traffic":
        traffic_multiplier=max(2,traffic_multiplier)
    for i in range(config["node_count"]):
        cpu_utilization=config["cpu_utilization"]
        memory_utilization=config["memory_utilization"]
        latency_ms=config["network_latency_ms"]
        bandwidth_mbps=config["bandwidth_mbps"]/(i+1)
        if scenario=="high_cpu":
            cpu_utilization=max(cpu_utilization,95)
        if scenario=="memory_overload":
            memory_utilization=max(memory_utilization,95)
        if scenario=="network_congestion":
            latency_ms*=1.4
            bandwidth_mbps*=0.5
        if scenario=="increased_traffic":
            bandwidth_mbps/=traffic_multiplier
        nodes.append({
            "id": i+1,
            "name": f"Sim Node {i+1}",
            "latitude": 12 + i * 2,
            "longitude": 70 + i * 3,
            "cpu_capacity": 16,
            "memory_capacity_mb": 32768,
            "cpu_utilization": cpu_utilization,
            "memory_utilization": memory_utilization,
            "latency_ms": latency_ms + i * 3,
            "bandwidth_mbps": bandwidth_mbps,
            "status": "Offline" if i+1 in failed else "Online",
            "enabled": i+1 not in failed,
        })
    if config.get("add_node") or scenario=="add_node":
        nodes.append({"id": len(nodes)+1,"name":"Sim New Node","latitude":20,"longitude":78,
                      "cpu_capacity":32,"memory_capacity_mb":65536,"cpu_utilization":20,
                      "memory_utilization":25,"latency_ms":8,"bandwidth_mbps":config["bandwidth_mbps"],
                      "status":"Online","enabled":True})
    return nodes


def run_simulation(config):
    nodes=in_memory_nodes(config)
    traffic_multiplier=max(0.1,config.get("traffic_intensity",1))
    if config["scenario"]=="increased_traffic":
        traffic_multiplier=max(2,traffic_multiplier)
    tasks=[{
        "id": i+1,
        "required_cpu": 1 + (i % 8),
        "required_memory_mb": 512 + (i % 12)*512,
        "required_bandwidth": (20 + (i % 5)*20)*traffic_multiplier,
        "max_latency_ms": 150,
        "task_size_mb": 50 + i % 100,
        "latitude": 15 + i % 10,
        "longitude": 73 + i % 8,
    } for i in range(config["task_count"])]

    allocated=0
    waiting=0
    latencies=[]
    for task in tasks:
        eligible=[]
        for node in nodes:
            available_cpu=node["cpu_capacity"]*(1-node["cpu_utilization"]/100)
            available_memory=node["memory_capacity_mb"]*(1-node["memory_utilization"]/100)
            if node["status"]=="Online" and node["enabled"] and available_cpu>=task["required_cpu"] and available_memory>=task["required_memory_mb"] and node["bandwidth_mbps"]>=task["required_bandwidth"] and node["latency_ms"]<=task["max_latency_ms"]:
                eligible.append(node)
        if not eligible:
            waiting+=1
            continue
        selected=min(eligible,key=lambda n:n["latency_ms"])
        latency=selected["latency_ms"]+task["task_size_mb"]/max(selected["bandwidth_mbps"],1)*8
        latencies.append(round(latency,2))
        allocated+=1
        selected["cpu_utilization"]=min(100,selected["cpu_utilization"]+task["required_cpu"]/selected["cpu_capacity"]*100)
        selected["memory_utilization"]=min(100,selected["memory_utilization"]+task["required_memory_mb"]/selected["memory_capacity_mb"]*100)

    return {
        "initial": {"node_count": config["node_count"], "cpu_utilization": config["cpu_utilization"], "memory_utilization": config["memory_utilization"], "latency_ms": config["network_latency_ms"], "bandwidth_mbps": config["bandwidth_mbps"]},
        "modified": {
            "node_count": len(nodes),
            "cpu_utilization": round(sum(n["cpu_utilization"] for n in nodes)/len(nodes),2),
            "memory_utilization": round(sum(n["memory_utilization"] for n in nodes)/len(nodes),2),
            "latency_ms": round(sum(n["latency_ms"] for n in nodes)/len(nodes),2),
            "bandwidth_mbps": round(sum(n["bandwidth_mbps"] for n in nodes)/len(nodes),2),
        },
        "total_tasks": config["task_count"],
        "allocated_tasks": allocated,
        "waiting_tasks": waiting,
        "failed_allocations": 0,
        "average_latency": round(sum(latencies)/len(latencies),2) if latencies else 0,
        "average_cpu": round(sum(n["cpu_utilization"] for n in nodes)/len(nodes),2),
        "average_memory": round(sum(n["memory_utilization"] for n in nodes)/len(nodes),2),
        "failover_success_rate": round(allocated/max(config["task_count"],1)*100,2),
        "scenario": config["scenario"],
    }


def haversine(lat1,lon1,lat2,lon2):
    radius=6371
    p1,p2=math.radians(lat1),math.radians(lat2)
    dp=math.radians(lat2-lat1)
    dl=math.radians(lon2-lon1)
    a=math.sin(dp/2)**2+math.cos(p1)*math.cos(p2)*math.sin(dl/2)**2
    return 2*radius*math.atan2(math.sqrt(a),math.sqrt(1-a))


def benchmark(config):
    random.seed(config["seed"])
    nodes=[]
    for i in range(config["node_count"]):
        nodes.append({"id":i+1,"name":f"Bench Node {i+1}","cpu_capacity":random.choice([8,12,16,24]),
                      "memory_capacity_mb":random.choice([16384,32768,65536]),
                      "cpu_utilization":random.uniform(15,75),"memory_utilization":random.uniform(15,70),
                      "latency_ms":random.uniform(8,55),"bandwidth_mbps":random.choice([500,800,1000,1500]),
                      "latitude":10+i*3,"longitude":70+i*2,"status":"Online","enabled":True})
    tasks=[{"id":i+1,"required_cpu":random.randint(1,8),"required_memory_mb":random.randint(512,8192),
            "required_bandwidth":random.choice([25,50,100,200]),
            "max_latency_ms":random.choice([40,60,90,120]),"task_size_mb":random.randint(20,500),
            "latitude":15+i%8,"longitude":74+i%6} for i in range(config["task_count"])]

    strategies=("random","nearest","multi_factor")
    results={}
    for strategy in strategies:
        local=[dict(n) for n in nodes]
        success=failed=waiting=0
        latencies=[]
        loads={n["id"]:0 for n in local}
        cpu_total=memory_total=bandwidth_total=0
        for task in tasks:
            eligible=[]
            for node in local:
                available_cpu=node["cpu_capacity"]*(1-node["cpu_utilization"]/100)
                available_memory=node["memory_capacity_mb"]*(1-node["memory_utilization"]/100)
                if available_cpu>=task["required_cpu"] and available_memory>=task["required_memory_mb"] and node["bandwidth_mbps"]>=task["required_bandwidth"] and node["latency_ms"]<=task["max_latency_ms"]:
                    eligible.append(node)
            if not eligible:
                waiting+=1
                continue
            if strategy=="random":
                selected=random.choice(eligible)
            elif strategy=="nearest":
                selected=min(eligible,key=lambda n:haversine(task["latitude"],task["longitude"],n["latitude"],n["longitude"]))
            else:
                scored=[]
                for node in eligible:
                    available_cpu=node["cpu_capacity"]*(1-node["cpu_utilization"]/100)
                    available_memory=node["memory_capacity_mb"]*(1-node["memory_utilization"]/100)
                    distance=haversine(task["latitude"],task["longitude"],node["latitude"],node["longitude"])
                    latency_score=max(0,100-node["latency_ms"]*2)
                    distance_score=max(0,100-distance/20)
                    cpu_score=min(100,available_cpu/node["cpu_capacity"]*100)
                    memory_score=min(100,available_memory/node["memory_capacity_mb"]*100)
                    bandwidth_score=min(100,node["bandwidth_mbps"]/task["required_bandwidth"]*100)
                    score=.35*latency_score+.15*distance_score+.20*cpu_score+.15*memory_score+.15*bandwidth_score
                    scored.append((score,node))
                selected=max(scored,key=lambda item:item[0])[1]
            estimated=selected["latency_ms"]+task["task_size_mb"]/selected["bandwidth_mbps"]*8
            latencies.append(estimated)
            loads[selected["id"]]+=1
            success+=1
            selected["cpu_utilization"]=min(100,selected["cpu_utilization"]+task["required_cpu"]/selected["cpu_capacity"]*100)
            selected["memory_utilization"]=min(100,selected["memory_utilization"]+task["required_memory_mb"]/selected["memory_capacity_mb"]*100)
            cpu_total+=selected["cpu_utilization"]
            memory_total+=selected["memory_utilization"]
            bandwidth_total+=task["required_bandwidth"]
        results[strategy]={
            "average_allocation_latency_ms":round(sum(latencies)/len(latencies),2) if latencies else 0,
            "average_simulated_processing_ms":round(sum(latencies)/len(latencies)*1.5,2) if latencies else 0,
            "successful_allocations":success,
            "failed_allocations":0,
            "waiting_tasks":waiting,
            "allocation_success_rate":round(success/config["task_count"]*100,2),
            "average_cpu_utilization":round(cpu_total/max(success,1),2),
            "average_memory_utilization":round(memory_total/max(success,1),2),
            "bandwidth_utilization_mbps":round(bandwidth_total,2),
            "node_load_distribution":loads,
            "task_completion_rate":round(success/config["task_count"]*100,2),
        }
    best_latency=min(results,key=lambda k:results[k]["average_allocation_latency_ms"])
    best_success=max(results,key=lambda k:results[k]["allocation_success_rate"])
    return {"strategies":results,"best":{"average_latency":best_latency,"allocation_success":best_success},"workload":{"task_count":config["task_count"],"node_count":config["node_count"],"seed":config["seed"]}}
