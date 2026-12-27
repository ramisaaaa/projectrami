from email import policy
from email.parser import BytesParser
from io import BytesIO

from PIL import Image, ImageOps


def read_brief(content_type, body, styles, *, layout=False):
    header = f"Content-Type: {content_type}\r\n\r\n".encode("latin1")
    message = BytesParser(policy=policy.default).parsebytes(header + body)
    fields = {}
    for part in message.iter_parts():
        name = part.get_param("name", header="content-disposition")
        if part.is_multipart() or name in fields:
            raise ValueError("Invalid form field.")
        fields[name] = part.get_payload(decode=True)
    required = {"photo", "width", "depth", "height", "style", "instructions"}
    matched = layout and "source" in fields
    if layout:
        required.add("depth_map")
    if matched:
        required.update(["source", "relative", "surfaces", "silhouette", "restyle"])
    if message.defects or set(fields) != required:
        raise ValueError("Send a complete design brief.")

    try:
        dimensions = {key: float(fields[key]) for key in ("width", "depth", "height")}
        style = fields["style"].decode()
        instructions = fields["instructions"].decode()
    except ValueError:
        raise ValueError("Check the dimensions and text fields.") from None
    for key, value in dimensions.items():
        maximum = 4 if key == "height" else 8
        if not 2 <= value <= maximum:
            raise ValueError(f"Enter a {key} between 2 and {maximum} metres.")
    if style not in styles:
        raise ValueError("Choose a supported bedroom style.")

    if len(fields["photo"]) > 10 * 1024 * 1024:
        raise ValueError("Choose a photo up to 10 MiB.")
    try:
        with Image.open(BytesIO(fields["photo"]), formats=["JPEG", "PNG"]) as photo:
            if photo.width * photo.height > 20_000_000:
                raise ValueError("Choose a photo up to 20 megapixels.")
            rgb = ImageOps.exif_transpose(photo).convert("RGB")
    except (OSError, SyntaxError, Image.DecompressionBombError):
        raise ValueError("Choose a readable JPEG or PNG.") from None

    brief = {**dimensions, "style": style, "instructions": instructions, "photo_pixels": rgb.size}
    if not layout:
        return brief, rgb
    if any(n % 8 or not 128 <= n <= 640 for n in rgb.size):
        raise ValueError("Invalid render resolution.")
    try:
        with Image.open(BytesIO(fields["depth_map"]), formats=["PNG"]) as depth:
            if depth.size != rgb.size:
                raise ValueError("Colour and depth images must have the same dimensions.")
            mask = depth.convert("L")
    except (OSError, SyntaxError, Image.DecompressionBombError):
        raise ValueError("Invalid depth image.") from None
    low, high = mask.getextrema()
    if high - low < 2:
        raise ValueError("No depth variation. Point the camera at the room.")
    result = (brief, rgb, mask.convert("RGB"))
    if not matched:
        return result
    extras = []
    try:
        for key in ("source", "relative", "surfaces", "silhouette"):
            if key == "source":
                with Image.open(BytesIO(fields[key]), formats=["JPEG","PNG"]) as original:
                    if original.width*original.height > 20_000_000:
                        raise ValueError("Choose a photo up to 20 megapixels.")
                    full = ImageOps.exif_transpose(original).convert("RGB")
                    if abs(full.width/full.height / (rgb.width/rgb.height)-1) > .04:
                        raise ValueError("Original and preview camera angles differ.")
                    full.thumbnail((2048,2048),Image.Resampling.LANCZOS)
                    extras.append(full)
                continue
            with Image.open(BytesIO(fields[key]), formats=["PNG"]) as layer:
                if layer.size != rgb.size:
                    raise ValueError("All photo layers must match the render size.")
                extras.append(layer.convert("RGB" if key == "source" else "L"))
    except (OSError, SyntaxError, Image.DecompressionBombError):
        raise ValueError("Unreadable camera layer.") from None
    return (*result, *extras, fields["restyle"] == b"yes")
