import json
import urllib.request
import urllib.error
from getpass import getpass

BASE = "http://127.0.0.1:8000"

email = input("Enter existing test account email: ").strip()
password = getpass("Enter password: ")

def request(method, path, payload=None, token=None):
    headers = {"Content-Type": "application/json"}

    if token:
        headers["Authorization"] = f"Bearer {token}"

    body = (
        json.dumps(payload).encode()
        if payload is not None else None
    )

    req = urllib.request.Request(
        BASE + path,
        data=body,
        headers=headers,
        method=method,
    )

    try:
        with urllib.request.urlopen(req, timeout=15) as response:
            return response.status, json.loads(response.read())
    except urllib.error.HTTPError as exc:
        return exc.code, {}

print("\n" + "=" * 65)
print("AUTHENTICATED INTEGRATION REGRESSION")
print("=" * 65)

status, data = request(
    "POST",
    "/auth/login",
    {"email": email, "password": password}
)

del password

token = data.get("access_token")

if status != 200 or not token:
    print("[FAIL] Valid account login:", status)
    raise SystemExit(1)

print("[PASS] Valid account login")
print("[PASS] Access token received")

passed = 2
total = 2

status, progress = request(
    "GET", "/dashboard/progress", token=token
)

completed = progress.get("completed")

valid = (
    status == 200
    and isinstance(completed, list)
    and all(isinstance(item, str) for item in completed)
    and len(set(completed)) == len(completed)
    and len(completed) <= 7
)

total += 1
passed += int(valid)

print(
    f"[{'PASS' if valid else 'FAIL'}] "
    "Authenticated dashboard progress"
)

if valid:
    print("Modules explored:", len(completed), "/ 7")

tests = [
    ("Invalid token rejected",
     "GET", "/dashboard/progress",
     None, "invalid-token", 401),

    ("Invalid progress module",
     "POST", "/dashboard/progress",
     {"module": "invalid-module"}, token, 422),

    ("Empty coding request",
     "POST", "/coding/questions",
     {}, token, 422),

    ("Empty interview request",
     "POST", "/interview/questions",
     {}, token, 422),

    ("Invalid learning duration",
     "POST", "/learning/roadmap",
     {"skill": "Python", "level": "Beginner", "days": 0},
     token, 422),

    ("Empty company request",
     "POST", "/company/prepare",
     {}, token, 422),

    ("Empty aptitude request",
     "POST", "/aptitude/questions",
     {}, token, 422),

    ("Empty orchestrator request",
     "POST", "/orchestrator/run",
     {}, token, 422),

    ("Empty evaluator request",
     "POST", "/evaluate",
     {}, token, 422),

    ("Empty compiler request",
     "POST", "/run-code",
     {}, token, 422),
]

for name, method, path, payload, auth, expected in tests:
    actual, _ = request(method, path, payload, auth)

    success = actual == expected
    passed += int(success)
    total += 1

    print(
        f"[{'PASS' if success else 'FAIL'}] {name}: "
        f"Expected {expected}, Received {actual}"
    )

print("=" * 65)
print(f"Tests passed: {passed}/{total}")
print("STATUS:", "PASSED" if passed == total
      else "INVESTIGATION REQUIRED")
print("=" * 65)

raise SystemExit(0 if passed == total else 1)
