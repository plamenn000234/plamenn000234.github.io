"""Upload a signed app bundle to a Google Play testing track.

Run by .github/workflows/play-upload.yml. Reads:
  PLAY_SERVICE_ACCOUNT_JSON  service account key (JSON text), from repo secrets
  VERSION_CODE               optional; default = versionCode in android/app/build.gradle
  TRACK                      internal | alpha (production is refused)
  STATUS                     draft | completed
  NOTES                      optional en-US release notes
  ALREADY_UPLOADED           "true": VERSION_CODE is already in Play; only put it on TRACK (no upload)
  AAB_PATH                   optional; a bundle file to upload instead of release/chefsheet-v<code>.aab
"""
import json
import os
import re
import sys
from pathlib import Path

PACKAGE = "app.chefsheet"
ALLOWED_TRACKS = {"internal", "alpha"}
ROOT = Path(__file__).resolve().parent.parent


def fail(msg: str) -> None:
    print(f"::error::{msg}")
    sys.exit(1)


def main() -> None:
    key = os.environ.get("PLAY_SERVICE_ACCOUNT_JSON", "").strip()
    if not key:
        fail("Secret PLAY_SERVICE_ACCOUNT_JSON is not set. See store/play-api-setup.md.")

    track = os.environ.get("TRACK", "alpha").strip() or "alpha"
    if track not in ALLOWED_TRACKS:
        fail(f"Track '{track}' is not allowed here. Only {sorted(ALLOWED_TRACKS)}.")
    status = os.environ.get("STATUS", "draft").strip() or "draft"
    if status not in {"draft", "completed"}:
        fail(f"Unknown status '{status}'.")

    code = os.environ.get("VERSION_CODE", "").strip()
    if not code:
        gradle = (ROOT / "android/app/build.gradle").read_text()
        m = re.search(r"versionCode\s+(\d+)", gradle)
        if not m:
            fail("versionCode not found in android/app/build.gradle")
        code = m.group(1)
    if not code.isdigit():
        fail(f"version_code must be a number, got '{code}'")
    reuse = os.environ.get("ALREADY_UPLOADED", "").strip().lower() == "true"
    if reuse and not os.environ.get("VERSION_CODE", "").strip():
        fail("already_uploaded needs version_code.")
    aab = None if reuse else ROOT / f"release/chefsheet-v{code}.aab"
    if not reuse and os.environ.get("AAB_PATH", "").strip():
        aab = ROOT / os.environ["AAB_PATH"].strip()
    if aab is not None and not aab.is_file():
        fail(f"{aab} not found. Run the 'Android app' workflow first.")

    from google.oauth2 import service_account
    from googleapiclient.discovery import build
    from googleapiclient.http import MediaFileUpload

    creds = service_account.Credentials.from_service_account_info(
        json.loads(key), scopes=["https://www.googleapis.com/auth/androidpublisher"]
    )
    api = build("androidpublisher", "v3", credentials=creds, cache_discovery=False)
    edits = api.edits()

    edit_id = edits.insert(packageName=PACKAGE, body={}).execute()["id"]
    if aab is None:
        uploaded = int(code)
        print(f"Edit {edit_id}: versionCode {uploaded} is already in Play, no upload")
    else:
        print(f"Edit {edit_id}: uploading {aab.name} ({aab.stat().st_size // 1024} KB)")
        bundle = edits.bundles().upload(
            packageName=PACKAGE,
            editId=edit_id,
            media_body=MediaFileUpload(str(aab), mimetype="application/octet-stream", resumable=True),
        ).execute()
        uploaded = bundle["versionCode"]
        print(f"Uploaded versionCode {uploaded}")

    release = {"versionCodes": [str(uploaded)], "status": status}
    notes = os.environ.get("NOTES", "").strip()
    if notes:
        release["releaseNotes"] = [{"language": "en-US", "text": notes[:500]}]
    edits.tracks().update(
        packageName=PACKAGE, editId=edit_id, track=track,
        body={"track": track, "releases": [release]},
    ).execute()

    edits.commit(packageName=PACKAGE, editId=edit_id).execute()
    print(f"Done: versionCode {uploaded} on track '{track}' as {status}.")
    if status == "draft":
        print("Open Play Console -> Publishing overview to send it for review.")


if __name__ == "__main__":
    main()
