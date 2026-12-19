"""Announce published guides through GroupMe and record delivery in guides.json."""
import json
import os
import subprocess
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

INDEX = Path("guides.json")
SITE = "https://cmkrause.github.io/NC-Young-Professionals/"
API = "https://api.groupme.com/v3"


def git(*args):
    return subprocess.check_output(["git", *args], text=True).strip()


def guides_at(commit):
    return json.loads(git("show", f"{commit}:guides.json"))["guides"]


def newly_published(before, after):
    previous = {guide["id"]: guide.get("published") for guide in before}
    return [guide["id"] for guide in after
            if previous.get(guide["id"]) is False and guide.get("published") is True]


def save_index(data, message):
    INDEX.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    git("add", str(INDEX))
    git("commit", "-m", message)
    git("push", "origin", "HEAD:main")


def request_json(url, token=None, payload=None):
    headers = {"User-Agent": "NC-Young-Professionals-notifications"}
    if token:
        headers["X-Access-Token"] = token
    if payload is not None:
        headers["Content-Type"] = "application/json"
    request = Request(url, headers=headers, data=None if payload is None else
                      json.dumps(payload).encode("utf-8"))
    with urlopen(request, timeout=20) as response:
        return response.status, json.load(response)


def wait_until_live(guide_id):
    for _ in range(30):
        try:
            _, data = request_json(SITE + "guides.json?" + urlencode({"check": time.time_ns()}))
            if any(g["id"] == guide_id and g.get("published") is True for g in data["guides"]):
                return
        except (HTTPError, URLError, TimeoutError, ValueError):
            pass
        time.sleep(15)
    raise RuntimeError("Guide is not published on the live site yet. Rerun after deployment.")


def record_message(data, guide, posted):
    if not posted.get("id"):
        raise RuntimeError("GroupMe response did not include a message ID.")
    guide["notification_sent_at"] = datetime.fromtimestamp(
        posted.get("created_at") or time.time(), timezone.utc
    ).isoformat()
    guide["groupme_message_id"] = str(posted["id"])
    guide.pop("notification_attempt_id", None)
    save_index(data, f"Record GroupMe notification for {guide['id']}")
    print(f"Recorded notification for {guide['id']}.")


def announce(data, guide, test):
    if guide.get("notification_sent_at") or guide.get("groupme_message_id"):
        print(f"Skipping {guide['id']}: notification already recorded.")
        return
    token = os.environ["GROUPME_ACCESS_TOKEN"]
    topic = os.environ["GROUPME_TOPIC_ID"]
    if not token or not topic.isascii() or not topic.isdecimal():
        raise RuntimeError("Missing GroupMe credentials or invalid Topic ID.")
    url = f"{API}/groups/{topic}/messages"
    attempt = guide.get("notification_attempt_id")
    if attempt:
        # A previous send may have succeeded before recording it in Git.
        _, result = request_json(url + "?limit=100", token)
        for posted in result["response"]["messages"]:
            if posted.get("source_guid") == attempt:
                record_message(data, guide, posted)
                return
        raise RuntimeError("Prior delivery is uncertain. Check the Topic before clearing the attempt ID.")
    if not test:
        wait_until_live(guide["id"])
    attempt = str(uuid.uuid4())
    guide["notification_attempt_id"] = attempt
    save_index(data, f"Record GroupMe notification attempt for {guide['id']}")
    heading = "TEST: New sermon discussion guide" if test else "New sermon discussion guide"
    text = f"{heading}\n{guide['title']}\n{SITE}?week={guide['id']}"
    status, result = request_json(url, token, {"message": {"source_guid": attempt, "text": text}})
    if status != 201:
        raise RuntimeError(f"Unexpected GroupMe status: {status}")
    record_message(data, guide, result["response"]["message"])


def main():
    event = json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text(encoding="utf-8"))
    test = os.environ["GITHUB_EVENT_NAME"] == "workflow_dispatch"
    if test:
        ids = [event["inputs"]["guide_id"]]
    else:
        ids = newly_published(guides_at(event["before"]), guides_at(event["after"]))
    data = json.loads(INDEX.read_text(encoding="utf-8"))
    for guide_id in ids:
        guide = next((g for g in data["guides"] if g["id"] == guide_id), None)
        if guide is None or guide.get("published") is not (not test):
            print(f"Skipping {guide_id}: publication state does not match requested mode.")
            continue
        announce(data, guide, test)
    if not ids:
        print("No unpublished-to-published transitions.")


if __name__ == "__main__":
    try:
        main()
    except HTTPError as error:
        raise SystemExit(f"HTTP error {error.code}. Check the Topic and workflow credentials.") from None
    except (URLError, TimeoutError):
        raise SystemExit("Network error. Check the Topic before retrying.") from None
