"""One active heavyweight model family, released after two minutes of inactivity."""
import gc
from functools import lru_cache, wraps
from threading import Lock, Timer

inference_lock = Lock()
_loaders = {}
_expiry = None


def _release_except(active):
    evicted = False
    for name, loaders in _loaders.items():
        if name != active:
            for cached in loaders:
                if cached.cache_info().currsize:
                    cached.cache_clear()
                    evicted = True
    if evicted:
        import torch
        gc.collect()
        if torch.backends.mps.is_available():
            torch.mps.empty_cache()


def _expire():
    from threading import current_thread
    with inference_lock:
        if _expiry is current_thread():
            _release_except(None)


def resident(family):
    def register(function):
        cached = lru_cache(maxsize=1)(function)
        _loaders.setdefault(family, []).append(cached)

        @wraps(function)
        def load():
            # All production calls run inside inference_lock. A timer that fires
            # during a render waits for it to finish before freeing any weights.
            global _expiry
            if _expiry:
                _expiry.cancel()
            _release_except(family)
            model = cached()
            _expiry = Timer(120, _expire)
            _expiry.daemon = True
            _expiry.start()
            return model
        return load
    return register
