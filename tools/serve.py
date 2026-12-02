#!/usr/bin/env python3
"""Static server with Vercel-style clean URLs (extensionless paths)."""
from __future__ import annotations

import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]

STATIC_SUFFIXES = (
    ".html",
    ".css",
    ".js",
    ".mjs",
    ".json",
    ".xml",
    ".txt",
    ".webp",
    ".png",
    ".jpg",
    ".jpeg",
    ".gif",
    ".svg",
    ".ico",
    ".woff",
    ".woff2",
    ".mp4",
    ".webm",
    ".pdf",
    ".map",
    ".bin",
    ".hdr",
    ".obj",
    ".lottie",
)


def resolve_clean_url(url_path: str) -> str | None:
    url_path = url_path.rstrip("/") or "/"
    if url_path == "/":
        candidate = ROOT / "index.html"
    else:
        candidate = ROOT / f"{url_path.lstrip('/')}.html"
    if candidate.is_file():
        return str(candidate.relative_to(ROOT)).replace("\\", "/")
    return None


class CleanURLHandler(SimpleHTTPRequestHandler):
    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        url_path = parsed.path

        if url_path.endswith("/index.html"):
            self.send_error(404)
            return

        suffix = Path(url_path).suffix.lower()
        if suffix and suffix in STATIC_SUFFIXES:
            super().do_GET()
            return

        if suffix and suffix not in STATIC_SUFFIXES:
            super().do_GET()
            return

        if "." in Path(url_path).name:
            super().do_GET()
            return

        resolved = resolve_clean_url(url_path)
        if resolved:
            self.path = "/" + resolved
            if parsed.query:
                self.path += "?" + parsed.query
        super().do_GET()


def main() -> None:
    parser = argparse.ArgumentParser(description="Serve the portfolio with clean URLs.")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--host", default="127.0.0.1")
    args = parser.parse_args()

    handler = partial(CleanURLHandler, directory=str(ROOT))
    server = ThreadingHTTPServer((args.host, args.port), handler)
    print(f"Serving {ROOT} at http://{args.host}:{args.port}/ (clean URLs enabled)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")


if __name__ == "__main__":
    main()