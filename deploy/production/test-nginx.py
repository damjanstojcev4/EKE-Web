#!/usr/bin/env python3
"""Exercise production locations in native Nginx using only Unix sockets."""
import argparse
import http.client
from pathlib import Path
import re
import socket
import subprocess
import tempfile
import time


class UnixHTTPConnection(http.client.HTTPConnection):
    def __init__(self, path):
        super().__init__("ekebitola.org", timeout=3)
        self.path = str(path)

    def connect(self):
        self.sock = socket.socket(socket.AF_UNIX)
        self.sock.settimeout(self.timeout)
        self.sock.connect(self.path)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--nginx", required=True)
    args = parser.parse_args()
    templates = Path(__file__).resolve().parent
    with tempfile.TemporaryDirectory(prefix="eke-prod-nginx-") as tmp:
        work = Path(tmp)
        work.chmod(0o755)
        site = work / "site"
        for path in ["index.html", "404.html", "projects/details/index.html", "admin/index.html",
                     "projects/exported-project/index.html", "login/index.html",
                     "_next/static/asset.js", "release-id.txt"]:
            file = site / path
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_text(path)
        router = work / "router.sock"
        upstream = work / "upstream.sock"
        for name in ("routes", "proxy"):
            rendered = subprocess.check_output(["bash", str(templates / "render-api-routing.sh"), name], text=True)
            if name == "proxy":
                assert "proxy_pass http://127.0.0.1:18082;" in rendered
                rendered = rendered.replace("http://127.0.0.1:18082", "http://fixture")
            else:
                assert "proxy_ssl_verify on;" in rendered
                assert "proxy_set_header Cookie \"\";" in rendered
                rendered = re.sub(r"https://[^;]+/webhook/eke-mail", "http://fixture", rendered)
                rendered = re.sub(r"^\s*proxy_ssl_.*;\n", "\n", rendered, flags=re.MULTILINE)
            (work / f"eke-production-api-{name}.conf").write_text(
                rendered.replace("/etc/nginx/snippets/", str(work) + "/"))
        locations = (templates / "eke-production-application.conf").read_text()
        locations = locations.replace("/etc/nginx/snippets/", str(work) + "/")
        config = work / "nginx.conf"
        config.write_text(f"""
worker_processes 1;
pid {work}/nginx.pid;
error_log {work}/error.log;
events {{ worker_connections 64; }}
http {{
    access_log off;
    client_body_temp_path {work}/body;
    proxy_temp_path {work}/proxy;
    fastcgi_temp_path {work}/fastcgi;
    uwsgi_temp_path {work}/uwsgi;
    scgi_temp_path {work}/scgi;
    upstream fixture {{ server unix:{upstream}; }}
    server {{
        listen unix:{upstream};
        location / {{ return 200 "$request_method $request_uri $http_x_xsrf_token"; }}
    }}
    server {{
        listen unix:{router};
        server_name ekebitola.org;
        root {site};
        index index.html;
        {locations}
    }}
}}
""")
        command = [args.nginx, "-e", str(work / "startup.log"), "-p", str(work) + "/", "-c", str(config)]
        subprocess.run([*command, "-t"], check=True)
        with subprocess.Popen([*command, "-g", "daemon off;"]) as nginx:
            try:
                for _ in range(50):
                    if router.exists():
                        break
                    assert nginx.poll() is None, (work / "error.log").read_text()
                    time.sleep(0.1)

                def request(method, path, expected):
                    connection = UnixHTTPConnection(router)
                    try:
                        connection.request(method, path, headers={"X-XSRF-TOKEN": "fixture"})
                        response = connection.getresponse()
                        data = response.read().decode()
                        assert response.status == expected, (method, path, response.status, data)
                        return data, response.headers
                    finally:
                        connection.close()

                body, headers = request("GET", "/", 200)
                assert body == "index.html" and not headers.get("X-Robots-Tag")
                assert request("GET", "/projects/persisted-project/", 200)[0] == "projects/details/index.html"
                for path in ("/projects/exported-project", "/projects/exported-project/"):
                    assert request("GET", path, 200)[0] == "projects/exported-project/index.html"
                for path in ("/admin/", "/login/"):
                    assert request("GET", path, 200)[1]["X-Robots-Tag"] == "noindex, nofollow"
                assert request("GET", "/release-id.txt", 200)[1]["Cache-Control"] == "no-store"
                assert "immutable" in request("GET", "/_next/static/asset.js", 200)[1]["Cache-Control"]
                for path in ("/api/projects/", "/api/projects/slug/persisted-project", "/api/projects/Existing%20Title", "/api/news/homepage",
                             "/api/uploads/news/published.webp", "/api/uploads/pdf/report.pdf", "/api/auth/me",
                             "/api/opportunities/admin", "/api/training/admin"):
                    assert request("GET", path, 200)[0] == f"GET {path} fixture"
                assert request("POST", "/api/auth/authenticate", 200)[0] == "POST /api/auth/authenticate fixture"
                assert request("POST", "/api/enquiries", 200)[0].rstrip() == "POST /api/enquiries"
                request("POST", "/api/news/homepage", 403)
                request("GET", "/api/auth/authenticate", 403)
                for path in ("/api", "/api/h2-console/", "/api/messages", "/api/auth/register", "/unknown"):
                    request("GET", path, 404)
            finally:
                nginx.terminate()
                nginx.wait(timeout=10)
    print("Production Nginx public, admin, authentication, media, contact and API routing passed.")


if __name__ == "__main__":
    main()
