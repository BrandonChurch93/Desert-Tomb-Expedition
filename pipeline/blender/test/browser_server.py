"""A local web server for browser_check.sh: serves one folder and takes the page's answer
as a POST to /result, which it writes to the file given. Standard library only.

Run:  python3 browser_server.py <folder> <port> <result.json>
"""
import functools
import http.server
import sys

folder, port, result = sys.argv[1], int(sys.argv[2]), sys.argv[3]


class H(http.server.SimpleHTTPRequestHandler):
    def do_POST(self):
        body = self.rfile.read(int(self.headers.get("Content-Length", 0)))
        if self.path == "/result":
            with open(result, "wb") as f:
                f.write(body)
        self.send_response(200)
        self.end_headers()

    def log_message(self, *a):
        pass


http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(H, directory=folder)).serve_forever()
