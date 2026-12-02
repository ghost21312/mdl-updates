"""Import the two IPAs from the last tested iOS release into the public update feed."""
import datetime
import json
import os
import pathlib
import plistlib
import subprocess
import tempfile
import zipfile

REPO = "ghost21312/-projeto-matador-de-loiras"
BASE = "https://raw.githubusercontent.com/ghost21312/mdl-updates/main/"
FEED = pathlib.Path("version.json")


def api(path):
    return json.loads(subprocess.check_output(["gh", "api", f"repos/{REPO}/{path}"]))


def info(path, complete):
    with zipfile.ZipFile(path) as ipa:
        app = plistlib.loads(ipa.read("Payload/MDL.app/Info.plist"))
        entries = ipa.namelist()
        has_widgets = "Payload/MDL.app/PlugIns/Widgets.appex/Widgets" in entries
        if has_widgets != complete or app["CFBundleIdentifier"] != "br.personal.mdl":
            raise ValueError("IPA inesperado")
        build = int(app["CFBundleVersion"])
        if int(app.get("MedellinReleaseBuild", build)) != build:
            raise ValueError("Metadados de build divergentes")
        return app["CFBundleShortVersionString"], build


def main():
    release = api("releases/tags/ipa-latest")
    sha = release["target_commitish"]
    runs = api(f"actions/workflows/ios.yml/runs?head_sha={sha}&status=success&per_page=10")
    run = next((r for r in runs["workflow_runs"] if r["event"] in ("push", "workflow_dispatch")
                and r["head_branch"] in ("main", "claude/intelligent-brahmagupta-78gld5")), None)
    previous = json.loads(FEED.read_text())
    if not run or run["run_number"] <= previous["build"]:
        return
    names = ["MDL-Scarlet.ipa", "MDL-sem-assinatura.ipa"]
    with tempfile.TemporaryDirectory() as tmp:
        paths = [pathlib.Path(tmp, name) for name in names]
        for path in paths:
            asset = next(a for a in release["assets"] if a["name"] == path.name)
            with path.open("wb") as out:
                subprocess.run(["gh", "api", "-H", "Accept: application/octet-stream",
                                f"repos/{REPO}/releases/assets/{asset['id']}"], stdout=out, check=True)
        version, build = info(paths[0], False)
        if (version, build) != info(paths[1], True) or build != run["run_number"]:
            raise ValueError("Build do manifesto e dos IPAs divergem")
        plain = f"ipa/MDL-{version}-{build}.ipa"
        full = f"ipa/MDL-{version}-{build}-completa.ipa"
        for path, dest in zip(paths, (plain, full)):
            pathlib.Path(dest).write_bytes(path.read_bytes())
    message = api("commits/" + sha)["commit"]["message"].splitlines()
    notes = [line[2:] for line in message if line.startswith("- ")]
    manifest = dict(build=build, version=version, ipa=BASE+plain, ipaPlain=BASE+plain, ipaFull=BASE+full,
                    page="https://medellin-iphone.vercel.app/", notes=notes[:6] or [message[0]],
                    mandatory=True, published=datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"))
    FEED.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
