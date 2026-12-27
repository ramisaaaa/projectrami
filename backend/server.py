"""Local development API for the bedroom studio."""
import json
import logging
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

DATASET = Path(__file__).resolve().parents[1] / "Pinterest Interior Design Images and Metadata"
STYLES = ("boho", "industrial", "minimalist", "modern", "scandinavian")


def bedroom_inventory():
    counts = {}
    for style in STYLES:
        folder = DATASET / "bedroom" / style
        if not folder.is_dir():
            raise FileNotFoundError(style)
        counts[style] = sum(
            path.is_file() and path.suffix.lower() in {".jpg", ".jpeg", ".png"}
            for path in folder.iterdir()
        )
    return {"room_type": "bedroom", "raw_counts": counts, "total": sum(counts.values())}


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/api/photo-edit":
            from photo_edit import configured
            self.send_json(200, {"available": configured()})
            return
        if self.path != "/api/bedrooms":
            self.send_json(404, {"error": "Unknown endpoint"})
            return
        try:
            inventory = bedroom_inventory()
        except OSError:
            self.send_json(503, {"error": "Bedroom dataset unavailable"})
            return
        self.send_json(200, inventory)

    def receive_brief(self):
        from design_brief import read_brief

        if self.headers.get_content_type() != "multipart/form-data":
            self.send_json(415, {"error": "Send the brief as form data."})
            return
        try:
            size = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            size = 0
        layout = self.path == "/api/layout-render"
        if not 0 < size <= (16 if layout else 11) * 1024 * 1024:
            self.send_json(413 if size > 0 else 400, {"error": "Invalid design brief size."})
            return
        try:
            inputs = read_brief(self.headers["Content-Type"], self.rfile.read(size), STYLES, layout=layout)
        except ValueError as error:
            self.send_json(400, {"error": str(error)})
            return
        if layout or self.path == "/api/photo-edit":
            from photo_edit import EditorBusy, NoImage
            region = self.headers.get("X-Furniture-Box")
            if region is not None and not layout:
                from furniture_insert import configured, edit as operation
                inputs = (*inputs, region)
            elif layout:
                from layout_render import configured, render_image, matched_image
                operation = matched_image if len(inputs) > 3 else render_image
            else:
                from photo_edit import configured, edit_photo as operation
            if self.headers.get("X-Bedroom-Edit") != "confirmed":
                self.send_json(403, {"error": "Explicit photo submission required."})
            elif not configured():
                script = "download_renderer" if layout or region is not None else "download_editor"
                self.send_json(503, {"error": f"Local files missing. Run ml/{script}.py."})
            else:
                try:
                    image = operation(*inputs)
                except EditorBusy:
                    self.send_json(409, {"error": "Another photo is being edited. Try again shortly."})
                    return
                except NoImage as error:
                    self.send_json(422, {"error": str(error)})
                    return
                except Exception:
                    logging.exception("Local image editing failed")
                    self.send_json(500, {"error": "Local editing failed. Check the Python server log."})
                    return
                self.send_json(200, {"image": image})
            return
        brief, photo = inputs
        try:
            from furniture_detector import detect_furniture
            brief["furniture"] = detect_furniture(photo)
        except Exception:
            logging.exception("Furniture detection failed")
            brief["furniture"] = None
        try:
            from room_structure import segment_room
            brief["structure"] = segment_room(photo, brief)
        except Exception:
            logging.exception("Room segmentation failed")
            brief["structure"] = None
        self.send_json(200, brief)

    def receive_search(self):
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 32768:
                raise ValueError
            data = json.loads(self.rfile.read(size))
            if not isinstance(data, dict) or data.get("style") not in STYLES or not isinstance(data.get("instructions"), str):
                raise ValueError
        except ValueError:
            self.send_json(400, {"error": "Send a style and short written request."})
            return
        try:
            from inspiration import find_examples
            matches = find_examples(DATASET, data["style"], data["instructions"])
        except Exception:
            logging.exception("Inspiration search failed")
            self.send_json(503, {"error": "Local inspiration search is unavailable."})
            return
        self.send_json(200, {"matches": matches})

    def do_POST(self):
        if self.path == "/api/interpret":
            if self.headers.get_content_type() != "application/json":
                return self.send_json(415, {"error":"Expected JSON."})
            try:
                size=int(self.headers.get("Content-Length","0"))
                if not 0<size<=8192:
                    raise ValueError
                text=json.loads(self.rfile.read(size))["instructions"]
                if not isinstance(text,str) or not 0<len(text.strip())<=800:
                    raise ValueError
            except (ValueError,TypeError,KeyError):
                return self.send_json(400, {"error":"Enter a request of up to 800 characters."})
            try:
                from language import translate
                return self.send_json(200, {"commands":translate(text)})
            except Exception:
                logging.exception("Language parsing failed")
                return self.send_json(503, {"error":"Local language model unavailable."})
        if self.path == "/api/inspiration":
            self.receive_search()
            return
        if self.path in ("/api/design-brief", "/api/photo-edit", "/api/layout-render"):
            self.receive_brief()
            return
        if self.path != "/api/style":
            self.send_json(404, {"error": "Unknown endpoint"})
            return
        if self.headers.get_content_type() not in ("image/jpeg", "image/png"):
            self.send_json(415, {"error": "Send a JPEG or PNG as the request body."})
            return
        try:
            size = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            size = 0
        if size <= 0 or size > 10 * 1024 * 1024:
            self.send_json(413 if size > 0 else 400, {"error": "Send a photo up to 10 MiB."})
            return
        data = self.rfile.read(size)
        try:
            from style_predictor import InvalidPhoto, predict_style
            try:
                result = predict_style(data)
            except InvalidPhoto as error:
                self.send_json(400, {"error": str(error)})
                return
        except Exception:
            logging.exception("Style prediction failed")
            self.send_json(503, {"error": "Style model unavailable. Check the server log."})
            return
        self.send_json(200, result)

    def send_json(self, status, data):
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 8000), Handler) as server:
        print("Bedroom inventory at http://127.0.0.1:8000/api/bedrooms", flush=True)
        server.serve_forever()
