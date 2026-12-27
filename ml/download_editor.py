"""Fetch only the pinned half-precision pipeline files. No photos are sent."""
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
from pathlib import Path
import subprocess
import shutil

REPO = 'timbrooks/instruct-pix2pix'
REV = '31519b5cb02a7fd89b906d88731cd4d6a7bbf88d'
DEST = Path(__file__).resolve().parent / '.cache' / 'instruct-pix2pix'
CURL = ['curl', '--fail', '--silent', '--show-error', '--location', '--retry', '3']


CHUNK = 16 * 1024 * 1024


def fetch_range(task):
    name, start, end = task
    target = DEST / name
    chunk = target.with_suffix(f'.{start}.chunk')
    length = end - start + 1
    if not chunk.exists() or chunk.stat().st_size != length:
        subprocess.run([*CURL, '--retry-all-errors', '--range', f'{start}-{end}',
                        f'https://huggingface.co/{REPO}/resolve/{REV}/{name}?download=true',
                        '-o', str(chunk)], check=True)
    if chunk.stat().st_size != length:
        raise ValueError(f'Incomplete chunk: {name} at {start}')
    return chunk


def verify(path, entry):
    if path.stat().st_size != entry['size']:
        raise ValueError(f'Incomplete file: {path}')
    if 'lfs' in entry:
        with path.open('rb') as f:
            if hashlib.file_digest(f, 'sha256').hexdigest() != entry['lfs']['sha256']:
                raise ValueError(f'Checksum failed: {path}')


def download(entry, pool):
    name = entry['rfilename']
    if not name.endswith(('.json', '.txt', '.fp16.safetensors')):
        return
    target = DEST / name
    target.parent.mkdir(parents=True, exist_ok=True)
    if not target.exists():
        part = target.with_suffix(target.suffix + '.part')
        offset = part.stat().st_size if part.exists() else 0
        size = entry['size']
        tasks = [(name, i, min(i + CHUNK, size) - 1) for i in range(offset, size, CHUNK)]
        with part.open('ab') as output:
            for chunk in pool.map(fetch_range, tasks):
                with chunk.open('rb') as source:
                    shutil.copyfileobj(source, output)
                output.flush()
                chunk.unlink()
        verify(part, entry)
        part.replace(target)
    else:
        verify(target, entry)
    print(name, flush=True)


if __name__ == '__main__':
    api = f'https://huggingface.co/api/models/{REPO}/revision/{REV}?blobs=true'
    entries = json.loads(subprocess.check_output([*CURL, api]))['siblings']
    with ThreadPoolExecutor(max_workers=8) as pool:
        for entry in entries:
            download(entry, pool)
