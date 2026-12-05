"""Launch both Panda sessions in the same temporary checkout during the VHS take."""
import json
import os
from pathlib import Path
import shutil
import sqlite3
import subprocess
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


RUBY_TEST = ["/usr/bin/ruby", "--disable-gems", "test_pricing.rb"]


class Model(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def do_POST(self):
        request = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        messages = request["messages"]
        start = max(i for i, message in enumerate(messages) if message["role"] == "user")
        results = [m for m in messages[start:] if m["role"] == "tool"]
        coding = "regression" in str(messages[start]["content"]).lower()
        calls = [("edit", {"path": "pricing.rb", "old": "subtotal <", "new": "subtotal >="}),
                 ("shell", {"command": " ".join(RUBY_TEST)})] if coding else [("read", {"path": "pricing.rb"})]
        if len(results) < len(calls):
            name, args = calls[len(results)]
            delta = {"tool_calls": [{"index": 0, "id": name, "type": "function",
                     "function": {"name": name, "arguments": json.dumps(args)}}]}
            reason = "tool_calls"
        else:
            if coding:
                passed = "PASS: 6000p" in str(results[-1])
                reply = "All four delivery checks passed." if passed else "Check the tool result before continuing."
            else:
                reply = "Delivery is free below £50. Reverse the comparison and test both sides of the threshold."
            delta, reason = {"content": reply}, "stop"
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream")
        self.end_headers()
        packet = {"choices": [{"index": 0, "delta": delta, "finish_reason": reason}]}
        self.wfile.write(("data: " + json.dumps(packet) + "\n\ndata: [DONE]\n\n").encode())


def main():
    tmp = Path(__file__).resolve().parent / "run"
    tmp.mkdir()
    with ThreadingHTTPServer(("127.0.0.1", 0), Model) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        repo = shutil.copytree(Path(__file__).parent / "checkout", Path(tmp) / "checkout")
        state = Path(tmp) / "state"
        state.mkdir(mode=0o700)
        provider = {"apiKey": "PANDA_DEMO_KEY", "baseUrl": f"http://127.0.0.1:{server.server_port}/v1", "models": [
            {"id": "demo", "contextWindow": 32768, "maxTokens": 2048, "input": ["text"]}]}
        (state / "models.json").write_text(json.dumps({"providers": {"local": provider}}))
        (state / "model.json").write_text('["local","demo"]')
        env = {"PATH": os.environ["PATH"], "HOME": str(tmp), "PANDA_HOME": str(state),
               "PANDA_DEMO_KEY": "fixture", "TERM": "xterm-256color", "LANG": "en_US.UTF-8"}
        subprocess.run(["git", "init", "-q", "-b", "main"], cwd=repo, env=env, check=True)
        for _ in range(2):
            subprocess.run(["panda"], cwd=repo, env=env, check=True)


def verify(root):
    state = root / "run/state/sessions.sqlite3"
    if not state.is_file():
        sys.exit("Panda never created its demo database.")
    with sqlite3.connect(f"{state.as_uri()}?mode=ro", uri=True) as db:
        transcripts = [json.loads(row[0])["history"] for row in db.execute("select data from sessions")]
        for turns in transcripts:
            results = [turn["Result"] for turn in turns if "Result" in turn]
            if ([result["id"] for result in results] == ["read", "edit", "shell"]
                    and all(not result.get("isError") for result in results)
                    and "PASS: 6000p" in results[-1]["text"]):
                subprocess.run(RUBY_TEST, cwd=root / "run/checkout", check=True)
                return
        for turns in transcripts:
            for turn in turns:
                if "Result" in turn or "User" in turn:
                    print(json.dumps(turn, ensure_ascii=False), file=sys.stderr)
        sys.exit("Expected successful read, edit and shell results in the same Panda session.")


if __name__ == "__main__":
    if sys.argv[1:] == ["--verify"]:
        verify(Path(__file__).resolve().parent)
    else:
        main()
