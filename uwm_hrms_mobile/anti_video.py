"""Video / screen check on the attendance live scan with two free models – 15 Dec 2026.

  uniface    MiniFASNet V2 + V1SE (Apache-2.0)          photo / screen texture
  Faceplugin MobileNetV2 liveness model (MIT-0, TensorFlow)

Both run in the separate liveness services on this server (127.0.0.1:8766 main, 127.0.0.1:8767 TensorFlow,
/home/frappe/liveness_lab/lab_service.py, supervisor programs jew-liveness-lab-main / -tf) so the HRMS Python
environment gets no new packages. They were tried first in the Liveness Lab test pages.

Switched per Company / Project / Employee in the HR Rules Center: rule "a.video_models"
  Off                      nothing is sent, no extra time (default for everyone)
  Flag only                both models run, the result is only written to logs/uwm_hrms_liveness.log
  Block if both say fake   the punch is refused when uniface AND Faceplugin both call the scan fake
  Block if any says fake   the punch is refused when either model calls it fake (stricter, more false refusals)

FAILS OPEN: a stopped service, a timeout or any error never blocks a punch (it is logged as "error").
SPEED: the whole check has a hard budget of BUDGET seconds (2 s). Normally both models answer in ~0.6 s; whatever has
not answered by then is dropped ("timeout") and the punch carries on – it never waits longer than the budget.
Called from liveness_active.verify_active after the live scan (blink / head turn / face swap / flash) has passed.
"""
import json
import time
from concurrent.futures import ThreadPoolExecutor, wait

import frappe

RULE = "a.video_models"
MODES = ["Off", "Flag only", "Block if both say fake", "Block if any says fake"]
TOKEN_FILE = "/home/frappe/liveness_lab/token"
ENGINES = (("uniface", 8766), ("faceplugin", 8767))
BUDGET = 2.0      # seconds: hard limit for the whole check (15 Dec 2026: "1-2 second ka farak, zyada nahi")
CONNECT = 0.5     # seconds to reach a model service
MAX_FRAMES = 6    # frames sent to each model (spread over the scan)


def mode_for(employee):
	"""UWM (17 Dec 2026): the HR Rules Center is not live on this site, so site_config "uwm_hrms_video_models" switches the
	check: {"default": "Off", "employees": {"HR-EMP-00012": "Block if both say fake", "*": "..."}} ("*" = everybody).
	The check only runs after the live scan, so the employee also needs the live face check (Employee.custom_live_face_check)."""
	conf = frappe.conf.get("uwm_hrms_video_models")
	if isinstance(conf, dict):
		emps = conf.get("employees") or {}
		m = str(emps.get(employee) or emps.get("*") or conf.get("default") or "Off")
		return m if m in MODES else "Off"
	try:
		from uwm_hrms_mobile import rules
		m = str(rules.live(RULE, "Off", employee=employee) or "Off")
		return m if m in MODES else "Off"
	except Exception:
		return "Off"


def _pick(frames, n=MAX_FRAMES):
	frames = [f for f in frames if f]
	if len(frames) <= n:
		return frames
	step = (len(frames) - 1) / float(n - 1)
	return [frames[int(round(i * step))] for i in range(n)]


def _ask(engine, port, employee, payload, token):
	import requests
	t = time.perf_counter()
	try:
		r = requests.post(f"http://127.0.0.1:{port}/check", timeout=(CONNECT, BUDGET),
			data=json.dumps({"user": employee, "engine": engine, "steps": [], "frames": payload}),
			headers={"X-Lab-Token": token, "Content-Type": "application/json"})
		res = r.json() if r.status_code == 200 else {"verdict": "error", "reason": f"http {r.status_code}"}
	except Exception as e:
		res = {"verdict": "error", "reason": type(e).__name__}
	res["engine"] = engine
	res["ms"] = int((time.perf_counter() - t) * 1000)
	return res


def check(employee, frames):
	"""frames: the scan's base64 JPEG frames. -> None when the rule is Off, else
	{"mode", "block", "fake": n, "results": {engine: {verdict, score, ms}}, "ms"}. Never raises."""
	mode = mode_for(employee)
	if mode == "Off":
		return None
	started = time.perf_counter()
	out = {"mode": mode, "block": False, "fake": 0, "results": {}}
	try:
		with open(TOKEN_FILE) as fh:
			token = fh.read().strip()
		payload = [{"f": f, "p": 0} for f in _pick(list(frames or []))]
		if len(payload) < 3:
			out["results"] = {"all": {"verdict": "error", "reason": "too few frames"}}
		else:
			# hard budget: return after BUDGET seconds at the latest, even if a model is still busy (its thread ends on its own)
			ex = ThreadPoolExecutor(max_workers=len(ENGINES))
			futs = {ex.submit(_ask, e[0], e[1], employee, payload, token): e[0] for e in ENGINES}
			wait(futs, timeout=max(0.1, BUDGET - (time.perf_counter() - started)))
			ex.shutdown(wait=False, cancel_futures=True)
			res = [f.result() if f.done() and not f.cancelled() else {"engine": name, "verdict": "error", "reason": "timeout", "ms": int(BUDGET * 1000)}
			       for f, name in futs.items()]
			out["results"] = {r["engine"]: {"verdict": r.get("verdict"), "score": r.get("score"), "ms": r.get("ms")} for r in res}
			n_fake = sum(1 for r in res if r.get("verdict") == "fake")
			out["fake"] = n_fake
			if mode == "Block if both say fake":
				out["block"] = n_fake == len(ENGINES)
			elif mode == "Block if any says fake":
				out["block"] = n_fake >= 1
	except Exception as e:
		out["results"] = {"all": {"verdict": "error", "reason": type(e).__name__}}
		out["block"] = False
	out["ms"] = int((time.perf_counter() - started) * 1000)
	try:
		from uwm_hrms_mobile import liveness_service as base
		base._log().info("site=%s emp=%s VIDEO %s", getattr(frappe.local, "site", "?"), employee, frappe.as_json(out, indent=None))
	except Exception:
		pass
	return out
