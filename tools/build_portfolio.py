"""Rebuilds portfolio.html, and the photo counts and collection covers in index.html.

Run from anywhere:  python tools/build_portfolio.py

photos.json lists every photo as [group, number, width, height], in page order.
Each one needs gallery/<group>/<number>.webp (large) and <number>-s.webp (440px high).
To remove a photo, delete its line and its two files. To add one, add both. Then run this.
Also run it after changing css or js, so browsers fetch the new version.
"""
import json,re,os,collections
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
r=json.load(open("tools/photos.json")); src=open("index.html",encoding="utf-8").read()
by=collections.defaultdict(list)
for g,n,w,h in r: by[g].append((n,w,h))
# Same order and nesting as the photo folder. (id, name, [(subfolder, title, alt)], cover, cover position)
C=[("bw","Black and white",[("bw-portraits","Portraits","Black and white portrait"),("bw-still-life","Still life","Black and white still life")],("bw-portraits",28),"50% 30%"),
("event","Events",[("event-engagements","Engagements","Engagement session")],("event-engagements",237),"50% 40%"),
("food","Food",[("food","","Food photograph")],("food",38),"60% 50%"),
("landscapes","Landscapes",[("landscapes","","Landscape and nature photograph")],("landscapes",79),"60% 50%"),
("portraits","Portraits",[("portraits-photoshoot","Photoshoots","Portrait"),("portraits-series","Café and Christmas series","Portrait from the café and Christmas series"),("portraits-graduation","Graduation","Graduation portrait"),("portraits-silhouette","Silhouettes","Silhouette portrait")],("portraits-series",86),"50% 30%"),
("product","Product",[("product","","Product photograph")],("product",9),"50% 60%")]
for c in C: assert any(n==c[3][1] for n,*_ in by[c[3][0]]),("cover was removed",c[3])
for g,n,w,h in r:
    for e in ("","-s"): assert os.path.exists(f"gallery/{g}/{n:03d}{e}.webp"),f"missing gallery/{g}/{n:03d}{e}.webp"
total=len(r); f=lambda n:f"{n:,}"
def grid(g,alt):
    return '<ul class="shots">'+"".join(f'<li style="--r:{w/h:.3f}"><a href="gallery/{g}/{n:03d}.webp"><img src="gallery/{g}/{n:03d}-s.webp" width="{round(w*440/h)}" height="440" alt="{alt} {n}" loading="lazy" decoding="async"></a></li>\n' for n,w,h in by[g])+'</ul>'
covers=tabs=secs=""
for id,name,subs,(cg,cn),pos in C:
    k=sum(len(by[s[0]]) for s in subs)
    covers+=f'<li><a href="#{id}" data-show="{id}"><img src="gallery/{cg}/{cn:03d}-s.webp" srcset="gallery/{cg}/{cn:03d}-s.webp 440w, gallery/{cg}/{cn:03d}.webp 1200w" sizes="(max-width: 700px) 46vw, (max-width: 1180px) 31vw, 16vw" style="object-position:{pos}" alt=""><span><b>{name}</b><small>{f(k)} photos</small></span></a></li>\n'
    tabs+=f'<li><a href="#{id}" data-show="{id}">{name}</a></li>'
    multi=len(subs)>1
    jump='<p class="jump">'+"".join(f'<a href="#{g}">{t} <small>{len(by[g])}</small></a>' for g,t,_ in subs)+'</p>' if multi else f'<p>{subs[0][1]+", " if subs[0][1] else ""}{f(k)} photos</p>'
    body="".join((f'<h3 id="{g}">{t}</h3>\n' if multi else "")+grid(g,a)+"\n" for g,t,a in subs)
    secs+=f'<section class="folder" id="{id}">\n<div class="folder-head"><h2>{name}</h2>{jump}</div>\n{body}</section>\n'
head=src[:src.index("<body>")]
head=head.replace("<title>Shutter Whisper Photography</title>","<title>Portfolio | Shutter Whisper Photography</title>")
head=re.sub(r'(<meta name="description" content=")[^"]*',rf'\g<1>The full Shutter Whisper portfolio: {f(total)} photographs of people, engagements, food, landscapes and products.',head)
head=re.sub(r"  <script>.*?</script>\n",'  <script>document.documentElement.classList.add("js");</script>\n',head,flags=re.S)
hdr=src[src.index('<header class="header">'):src.index("<main>")]
foot=src[src.index('<footer class="footer">'):src.index('  <a class="top"')]
fix=lambda s:re.sub(r'href="#(\w+)"',r'href="index.html#\1"',s).replace('href="index.html#home"','href="index.html"')
hdr=fix(hdr).replace('href="index.html#portfolio"','href="portfolio.html" class="on" aria-current="page"'); foot=fix(foot)
top=src[src.index('  <a class="top"'):src.index('  <script src="https://cdn')].replace('href="#home"','href="#top"')
page=head+f'''<body class="gallery-page" id="top">
  <a class="skip" href="#gallery">Skip to photos</a>

  {hdr}<main>
    <section class="gallery-hero">
      <h1>Portfolio</h1>
      <p>{f(total)} photographs in six collections.<br>Pick one, or keep scrolling to see them all.</p>
      <ul class="covers">
{covers}      </ul>
    </section>
    <div id="gallery">
      <nav class="tabs" aria-label="Collections"><ul><li><a href="#gallery" data-show="all" class="on" aria-current="true">All</a></li>{tabs}</ul></nav>
{secs}    </div>
    <section class="gallery-end"><h2>Like what you see?</h2><a class="btn" href="index.html#contact">Book a session</a></section>
  </main>

  {foot}{top}  <script src="js/portfolio.js"></script>
</body>
</html>
'''
open("portfolio.html","w",encoding="utf-8",newline="\n").write(page)
# Homepage links
home=f"""    <section class="section collections" id="collections">
      <div class="collections-head">
        <h2>Browse every photo</h2>
        <p data-rise="self">{f(total)} photographs in six collections. Pick a collection, or open them all.</p>
        <a class="btn solid" href="portfolio.html">Open the full portfolio</a>
      </div>
      <ul class="covers" data-rise>
{re.sub(r'href="#(\w+)" data-show="[^"]*"',r'href="portfolio.html#\1"',covers).replace('<img ','<img loading="lazy" decoding="async" ')}      </ul>
    </section>

"""
src=re.sub(r'    <section class="section collections".*?</section>\n\n',"",src,flags=re.S)
src=src.replace('    <section class="section" id="services">',home+'    <section class="section" id="services">',1)
src=src.replace('href="#portfolio">See the portfolio','href="portfolio.html">See the full portfolio')
src=src.replace('<p>Pick up any print to see it closer.</p>\n        <a class="btn" href="#contact">Book a session</a>',f'<p>Pick up any print to see it closer.</p>\n        <a class="btn" href="portfolio.html">See all {f(total)} photos</a>')
for t,i in(("Couple or event","event"),("Portrait","portraits"),("Food or product","food"),("Something else","landscapes")):
    src=re.sub(rf'(<a class="genre[^"]*" )href="#contact" data-type="{t}"',rf'\1href="portfolio.html#{i}"',src)
src=re.sub(r"See all [\d,]+ photos",f"See all {f(total)} photos",src)
# A new version number whenever a file changes, so browsers never mix old styles with a new page
import hashlib
def stamp(t): return re.sub(r'(href|src)="((?:css|js)/[\w.]+)(?:\?v=\w+)?"',lambda m:f'{m[1]}="{m[2]}?v={hashlib.md5(open(m[2],"rb").read().replace(bytes([13]),b"")).hexdigest()[:8]}"',t)
src=stamp(src); open("portfolio.html","w",encoding="utf-8",newline="\n").write(stamp(page))
open("index.html","w",encoding="utf-8",newline="\n").write(src)
print(len(page)//1024,"KB",page.count("<li style="),"photos")
