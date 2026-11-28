import httpx, time

with httpx.Client(base_url="http://localhost:8000/") as c:
    for i in range(1, 9):
        r = c.get("/")
        print(r.status_code, "remaining:", r.headers.get("X-RateLimit-Remaining"), "retry-after:", r.headers.get("Retry-After"))
    time.sleep(3)
    r = c.get("/")
    print("after 3s:", r.status_code, r.text[:200])   # should be 200 again (1 token refilled)

