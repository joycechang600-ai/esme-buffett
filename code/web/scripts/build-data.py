#!/usr/bin/env python3
# code/web/scripts/build-data.py
import json, re, shutil
from pathlib import Path

SCRIPT_DIR = Path(__file__).parent
WEB_DIR = SCRIPT_DIR.parent
ROOT = WEB_DIR.parent.parent
WIKI_DIR = ROOT / "wiki"
RAW_DIR = ROOT / "raw"
PUBLIC_DATA = WEB_DIR / "public" / "data"

def parse_frontmatter(text):
    if not text.startswith("---"):
        return {}, text
    parts = text.split("---", 2)
    if len(parts) < 3:
        return {}, text
    fm = {}
    for line in parts[1].strip().split("\n"):
        if ":" in line:
            k, _, v = line.partition(":")
            fm[k.strip()] = v.strip().strip('"')
    return fm, parts[2].strip()

def extract_links(text):
    return list(set(re.findall(r"\[\[([^\]|]+?)(?:\|[^\]]+)?\]\]", text)))

TYPE_TO_CAT = {
    "concept": "concepts", "company": "companies", "person": "people",
    "interview-summary": "interviews", "letter-summary": "letters",
    "insight": "insights", "index": "index",
}

def get_summary(body, n=200):
    for line in body.split("\n"):
        s = line.strip()
        if s and not s.startswith(("#", "-", ">", "|", "`")):
            return s[:n]
    return ""

def main():
    PUBLIC_DATA.mkdir(parents=True, exist_ok=True)
    pages_dir = PUBLIC_DATA / "pages"
    pages_dir.mkdir(exist_ok=True)

    wiki_index, graph_nodes, graph_edges, search_index = [], [], [], []
    node_set, edge_set = set(), set()

    for md_file in WIKI_DIR.rglob("*.md"):
        if md_file.name in ("SCHEMA.md", "README.md", "index.md", "log.md"):
            continue
        text = md_file.read_text(encoding="utf-8")
        fm, body = parse_frontmatter(text)
        if not fm:
            continue
        rel = md_file.relative_to(WIKI_DIR)
        slug = md_file.stem
        category = TYPE_TO_CAT.get(fm.get("type", ""), "other")
        links = extract_links(body)
        title = fm.get("title", slug)

        wiki_index.append({
            "title": title, "type": fm.get("type", ""), "date": fm.get("date", ""),
            "path": rel.as_posix(), "category": category,
            "summary": get_summary(body), "links": links, "tags": [],
            "slug": slug, "source": fm.get("source", ""),
        })
        search_index.append({
            "title": title, "path": rel.as_posix(),
            "category": category, "body": body[:500]
        })

        out_page = pages_dir / rel
        out_page.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(md_file, out_page)

        if slug not in node_set:
            node_set.add(slug)
            graph_nodes.append({"id": slug, "title": title,
                                 "type": fm.get("type", ""), "category": category,
                                 "path": rel.as_posix()})
        for link in links:
            link_slug = link.split("/")[-1]
            key = f"{slug}->{link_slug}"
            if key not in edge_set:
                edge_set.add(key)
                graph_edges.append({"source": slug, "target": link_slug})

    (PUBLIC_DATA / "wiki-index.json").write_text(
        json.dumps(wiki_index, ensure_ascii=False, indent=2), encoding="utf-8")
    (PUBLIC_DATA / "graph.json").write_text(
        json.dumps({"nodes": graph_nodes, "edges": graph_edges}, ensure_ascii=False, indent=2), encoding="utf-8")
    (PUBLIC_DATA / "search-index.json").write_text(
        json.dumps(search_index, ensure_ascii=False, indent=2), encoding="utf-8")

    raw_out = PUBLIC_DATA / "raw"
    for sub in ["letters", "interviews"]:
        src = RAW_DIR / sub
        dst = raw_out / sub
        if src.exists():
            if dst.exists():
                shutil.rmtree(dst)
            shutil.copytree(src, dst)

    print(f"Done: {len(wiki_index)} pages, {len(graph_nodes)} nodes, {len(graph_edges)} edges")

if __name__ == "__main__":
    main()
