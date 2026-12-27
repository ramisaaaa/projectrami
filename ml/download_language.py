"""Download the pinned Apache-2.0 Qwen checkpoint for local instruction parsing."""
from pathlib import Path
import hashlib
import requests

model = 'https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct'
revision = '989aa7980e4cf806f80c7fef2b1adb7bc71aa306'
folder = Path(__file__).parent / '.cache' / 'qwen'
folder.mkdir(exist_ok=True, parents=True)
for name in ['LICENSE','config.json','generation_config.json','tokenizer.json','tokenizer_config.json','model.safetensors']:
    target = folder / name
    if target.exists():
        continue
    print(name,flush=True)
    temporary = folder / (name+'.part')
    with requests.get(f'{model}/resolve/{revision}/{name}',stream=True,timeout=90) as response:
        response.raise_for_status()
        digest = hashlib.sha256()
        with temporary.open('wb') as f:
            for chunk in response.iter_content(1024*1024):
                digest.update(chunk)
                f.write(chunk)
        if name.endswith('safetensors'):
            meta=requests.get(f'https://huggingface.co/api/models/Qwen/Qwen2.5-1.5B-Instruct/revision/{revision}?blobs=true',timeout=30)
            meta.raise_for_status()
            expected=next(item['lfs']['sha256'] for item in meta.json()['siblings'] if item['rfilename']==name)
            if digest.hexdigest()!=expected:
                raise ValueError('Incomplete model download')
        temporary.replace(target)
