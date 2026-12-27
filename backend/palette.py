"""Extract representative RGB colours, then assign room roles by brightness."""
import numpy as np



def room_palette(image):
    sample = image.convert("RGB")
    sample.thumbnail((80, 80))
    pixels = np.asarray(sample).reshape(-1, 3)
    count = min(4, len(np.unique(pixels, axis=0)))
    pixels = pixels.astype(float)
    # Start with the mean and spread the remaining centres across the palette.
    centers = [pixels.mean(axis=0)]
    for _ in range(count - 1):
        distances = ((pixels[:, None] - centers) ** 2).sum(axis=2)
        centers.append(pixels[distances.min(axis=1).argmax()])
    centers = np.array(centers)
    for _ in range(30):
        # K-Means alternates nearest-centre assignment and averaging.
        labels = ((pixels[:, None] - centers) ** 2).sum(axis=2).argmin(axis=1)
        updated = centers.copy()
        for i in range(count):
            group = pixels[labels == i]
            if len(group):
                updated[i] = group.mean(axis=0)
        if np.allclose(updated, centers):
            break
        centers = updated
    brightness = centers @ [0.2126, 0.7152, 0.0722]
    ordered = centers[np.argsort(-brightness)]
    # Repeat the nearest shade if the picture has fewer than four colours.
    indices = np.linspace(0, count - 1, 4).round().astype(int)
    roles = ("walls", "bedding", "wood", "accent")
    return {role: "#%02x%02x%02x" % tuple(rgb.round().clip(0, 255).astype(int))
            for role, rgb in zip(roles, ordered[indices])}
