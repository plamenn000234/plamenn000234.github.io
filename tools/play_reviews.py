"""List Google Play reviews or reply to one. Run by .github/workflows/play-reviews.yml.

ACTION=list   prints one JSON line per review (prefix REVIEW ) and a table in the job summary.
              Only the last 7 days and only reviews with text: that is all the Play API returns.
ACTION=reply  REVIEW_ID + TEXT (<= 350 chars): sets the developer reply (replaces an older one).
Author names are left out on purpose: the repository and its Actions logs are public.
"""
import json
import os
import sys

PACKAGE = "app.chefsheet"


def fail(msg: str) -> None:
    print(f"::error::{msg}")
    sys.exit(1)


def api():
    key = os.environ.get("PLAY_SERVICE_ACCOUNT_JSON", "").strip()
    if not key:
        fail("Secret PLAY_SERVICE_ACCOUNT_JSON is not set.")
    from google.oauth2 import service_account
    from googleapiclient.discovery import build
    creds = service_account.Credentials.from_service_account_info(
        json.loads(key), scopes=["https://www.googleapis.com/auth/androidpublisher"])
    return build("androidpublisher", "v3", credentials=creds, cache_discovery=False).reviews()


def summary(lines):
    path = os.environ.get("GITHUB_STEP_SUMMARY")
    if path:
        with open(path, "a", encoding="utf-8") as f:
            f.write("\n".join(lines) + "\n")


def list_reviews(r) -> None:
    out, token = [], None
    while True:
        res = r.list(packageName=PACKAGE, maxResults=100, token=token, translationLanguage="en").execute() if token \
            else r.list(packageName=PACKAGE, maxResults=100, translationLanguage="en").execute()
        for rv in res.get("reviews", []):
            user = dev = None
            for c in rv.get("comments", []):
                user = c.get("userComment", user)
                dev = c.get("developerComment", dev)
            if not user:
                continue
            row = {
                "id": rv["reviewId"],
                "stars": user.get("starRating"),
                "lang": user.get("reviewerLanguage"),
                "when": user.get("lastModified", {}).get("seconds"),
                "text": (user.get("originalText") or user.get("text") or "").strip(),
                "text_en": (user.get("text") or "").strip(),
                "app": user.get("appVersionName"),
                "device": (user.get("deviceMetadata") or {}).get("productName"),
                "android": user.get("androidOsVersion"),
                "replied": bool(dev),
                "reply": (dev or {}).get("text", ""),
            }
            out.append(row)
            print("REVIEW " + json.dumps(row, ensure_ascii=False))
        token = (res.get("tokenPagination") or {}).get("nextPageToken")
        if not token:
            break
    print(f"TOTAL {len(out)} reviews with text in the last 7 days, {sum(not x['replied'] for x in out)} without reply")
    rows = ["| stars | lang | replied | text |", "|---|---|---|---|"]
    rows += [f"| {x['stars']} | {x['lang']} | {'yes' if x['replied'] else 'no'} | {x['text'][:200].replace('|', '/')} |" for x in out]
    summary([f"### {len(out)} reviews (last 7 days)", ""] + rows)


def reply(r) -> None:
    rid, text = os.environ.get("REVIEW_ID", "").strip(), os.environ.get("TEXT", "").strip()
    if not rid or not text:
        fail("reply needs review_id and text")
    if len(text) > 350:
        fail(f"reply is {len(text)} characters; Play allows 350")
    res = r.reply(packageName=PACKAGE, reviewId=rid, body={"replyText": text}).execute()
    print("REPLIED " + json.dumps({"id": rid, "at": (res.get("result") or {}).get("lastEdited", {}).get("seconds")}))
    summary([f"Replied to review {rid}."])


def main() -> None:
    action = os.environ.get("ACTION", "list").strip()
    r = api()
    if action == "list":
        list_reviews(r)
    elif action == "reply":
        reply(r)
    else:
        fail(f"unknown action {action}")


if __name__ == "__main__":
    main()
