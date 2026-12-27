"""Fetch the pinned Apache-2.0 Depth Anything V2 Small weights."""
import json
import subprocess
from concurrent.futures import ThreadPoolExecutor
import download_editor as fetch

if __name__ == '__main__':
    fetch.REPO = 'depth-anything/Depth-Anything-V2-Small-hf'
    fetch.REV = '5426e4f0f36572d16453bbda7a8389317b1bef99'
    fetch.DEST = fetch.DEST.parent / 'depth-small'
    url = f'https://huggingface.co/api/models/{fetch.REPO}/revision/{fetch.REV}?blobs=true'
    with ThreadPoolExecutor(max_workers=5) as pool:
        for entry in json.loads(subprocess.check_output([*fetch.CURL, url]))['siblings']:
            if entry['rfilename'] == 'model.safetensors':
                path = fetch.DEST / 'model.safetensors'
                path.parent.mkdir(exist_ok=True, parents=True)
                if not path.exists():
                    with path.with_suffix('.part').open('wb') as output:
                        for start in range(0, entry['size'], fetch.CHUNK):
                            chunk = fetch.fetch_range(('model.safetensors', start,
                                                       min(start + fetch.CHUNK, entry['size']) - 1))
                            output.write(chunk.read_bytes())
                            chunk.unlink()
                    fetch.verify(path.with_suffix('.part'), entry)
                    path.with_suffix('.part').replace(path)
                fetch.verify(path, entry)
            else:
                fetch.download(entry, pool)
