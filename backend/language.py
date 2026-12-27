"""Local, bounded translation from prose to the existing bedroom commands."""
from model_memory import resident
from pathlib import Path
from model_memory import inference_lock as LOCK
import re

MODEL = Path(__file__).resolve().parents[1] / 'ml/.cache/qwen'

NOUNS = ('bed','bedside table','desk','wardrobe','chair','bench','plant','bookshelf',
         'floor lamp','rug','runner','wallpaper','striped wallpaper','woven rug','ottoman','sideboard')
SYSTEM = """Convert a bedroom request to short commands separated by semicolons. Output ONLY commands.
Use only these verbs: add, keep, remove, move, replace. Objects: """ + ', '.join(NOUNS) + """.
A workspace means add desk. Reading nook means add chair and floor lamp. Storage for books means bookshelf.
Omit objects the user does not mention. Respect negatives. No explanations. If unsupported, output none.
Example: I'd love a place to study near daylight but leave my bed alone. -> add desk by the window; keep bed
Example: I'd like a reading nook, skip the carpet. -> add chair; add floor lamp; remove rug
Example: Could you get rid of my closet and bring in greenery? -> remove wardrobe; add plant"""


def commands(text):
    result = []
    for line in re.split(r'[;,.\n]',text.lower()):
        line = re.sub(r'^[\s*\d)-]+','',line).strip()
        match = re.fullmatch(r'(add|keep|remove|replace|move) (?:(?:an?|the|my) )?([a-z ]+?)( (?:by|near) the window)?',line)
        if not match or match[2] not in NOUNS:
            continue
        verb, noun, location = match.groups()
        if location and noun != 'desk':
            location = ''
        cmd = f'{verb} {noun}{location or ""}'
        if cmd not in result:
            result.append(cmd)
    return result[:12]


@resident('language')
def load():
    import torch
    from transformers import AutoTokenizer, AutoModelForCausalLM
    device = 'mps' if torch.backends.mps.is_available() else 'cpu'
    tokenizer = AutoTokenizer.from_pretrained(MODEL,local_files_only=True)
    model = AutoModelForCausalLM.from_pretrained(MODEL,local_files_only=True,
            dtype=torch.float16 if device=='mps' else torch.float32).to(device).eval()
    return tokenizer, model


def translate(text):
    if not (MODEL/'model.safetensors').exists():
        raise FileNotFoundError('Language model unavailable')
    import torch
    with LOCK, torch.inference_mode():
        tokenizer, model = load()
        messages = [{'role':'system','content':SYSTEM},{'role':'user','content':text}]
        prompt = tokenizer.apply_chat_template(messages,tokenize=False,add_generation_prompt=True)
        inputs = tokenizer(prompt,return_tensors='pt',add_special_tokens=False).to(model.device)
        output = model.generate(**inputs,max_new_tokens=72,do_sample=False,
                                pad_token_id=tokenizer.eos_token_id)
        return commands(tokenizer.decode(output[0,inputs.input_ids.shape[1]:],skip_special_tokens=True))
