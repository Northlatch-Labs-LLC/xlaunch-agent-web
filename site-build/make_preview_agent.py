"""Build the hosted-preview copy of agent/ in ../art-agent.
The real site uses root paths (/signin, /css/xl.css) served by nginx; the
preview is served from a sub-path, so paths become relative, page routes
become their .html files, and index.html loses its document wrapper. The
account cannot work in the preview (the Gateway only answers its own origin);
it shows its honest "could not be reached" state. ../agent is not changed."""
import pathlib, re, shutil
HERE = pathlib.Path(__file__).resolve().parent
SRC, ART = HERE.parent / "agent", HERE.parent / "art-agent"
shutil.rmtree(ART, ignore_errors=True)
shutil.copytree(SRC, ART, ignore=shutil.ignore_patterns("nginx.conf", "security-headers.conf", "README.md"))
PAGES = {"signin", "signup", "account"}
def fix(m):
    attr, path = m.group(1), m.group(2)
    if path == "/": return f'{attr}="index.html"'
    bare, q = (path[1:].split("?", 1) + [""])[:2]
    if bare in PAGES: return f'{attr}="{bare}.html' + (f"?{q}" if q else "") + '"'
    return f'{attr}="{path[1:]}"'
for page in ART.glob("*.html"):
    s = page.read_text()
    s = re.sub(r'(href|src)="(/[^"]*)"', fix, s)
    if page.name == "index.html":
        head = re.search(r"<head>(.*?)</head>", s, re.S).group(1)
        keep = [l for l in head.splitlines() if re.match(r'\s*<(title|link rel="(preload|stylesheet)"|script)', l)]
        body = re.search(r"<body[^>]*>(.*)</body>", s, re.S).group(1)
        s = "\n".join(keep) + '\n<div id="top"></div>\n' + body
    page.write_text(s)
for js in ART.glob("js/*.js"):
    s = js.read_text()
    for p in PAGES:
        s = s.replace(f'"/{p}', f'"{p}.html')
    s = s.replace('location.replace("/")', 'location.replace("index.html")')
    js.write_text(s)
left = [(p.name, m) for p in ART.glob("*.html") for m in re.findall(r'(?:href|src)="/[^"]*"', p.read_text())]
assert not left, left
print("preview built")
