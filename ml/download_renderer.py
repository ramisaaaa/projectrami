"""Install the SD 1.5 and ControlNet depth components using the resumable downloader."""
import json
import subprocess
from concurrent.futures import ThreadPoolExecutor
import download_editor as downloader

SOURCES = [
    ('depth-control', 'lllyasviel/control_v11f1p_sd15_depth', '539f99181d33db39cf1af2e517cd8056785f0a87'),
    ('sd15', 'stable-diffusion-v1-5/stable-diffusion-v1-5', '451f4fe16113bff5a5d2269ed5ad43b0592e9a14'),
]


def install():
    editor = downloader.DEST
    for folder, repo, revision in SOURCES:
        downloader.REPO, downloader.REV = repo, revision
        downloader.DEST = editor.parent / folder
        url = f'https://huggingface.co/api/models/{repo}/revision/{revision}?blobs=true'
        entries = json.loads(subprocess.check_output([*downloader.CURL, url]))['siblings']
        with ThreadPoolExecutor(max_workers=8) as pool:
            for entry in entries:
                name = entry['rfilename']
                target = downloader.DEST / name
                if name.endswith('.fp16.safetensors') and (editor / name).exists() and not target.exists():
                    try:
                        downloader.verify(editor / name, entry)
                    except ValueError:
                        pass
                    else:
                        target.parent.mkdir(exist_ok=True, parents=True)
                        target.hardlink_to(editor / name)
                downloader.download(entry, pool)


if __name__ == '__main__':
    install()
