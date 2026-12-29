# Turns the guides of docs/site/ into the block markup of digihold.me/docs/digiblocks/, as JSON for site-docs.php:
#   python3 docs/tools/site-docs.py > /tmp/blocks-docs.json
#   scp /tmp/blocks-docs.json docs/tools/site-docs.php root@217.216.67.67:/tmp/
#   sudo -u digihold wp --path=/var/www/digihold/public_html eval-file /tmp/site-docs.php /tmp/blocks-docs.json
# Then run docs-links.php of the DigiHold repository, which adds the links these pages lose at each publish.
import html, json, pathlib, re, sys

SITE = pathlib.Path(__file__).resolve().parent.parent / 'site'
BASE = 'https://digihold.me/docs/digiblocks/'
GUIDES = ['ai-agent', 'ai-keys-connectors', 'connect-ai-apps-mcp']
# Pages the index already lists under other headings.
OTHERS = ['installing-digiblocks', 'digiblocks-pro-installation-and-activation', 'ai-image-block', 'pro-license-management', 'block-manager', 'layout-settings', 'google-fonts-settings', 'image-api-setup', 'schema-markup-settings', 'assets-management']


def escape(text):
    # Brackets are escaped so WordPress never takes them for a shortcode.
    return html.escape(text, quote=False).replace('[', '&#91;').replace(']', '&#93;')


def inline(text):
    out = []
    for piece in re.split(r'(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))', text):
        if piece.startswith('`'):
            out.append('<code>%s</code>' % escape(piece[1:-1]))
        elif piece.startswith('**'):
            out.append('<strong>%s</strong>' % escape(piece[2:-2]))
        elif link := re.fullmatch(r'\[([^\]]+)\]\(([^)]+)\)', piece):
            out.append('<a href="%s">%s</a>' % (re.sub(r'^\.\./', BASE, link[2]), escape(link[1])))
        else:
            out.append(escape(piece))
    return ''.join(out)


def block(name, markup, attrs=''):
    return '<!-- wp:%s%s -->\n%s\n<!-- /wp:%s -->' % (name, attrs, markup, name)


def items(lines, ordered):
    rows = '\n'.join(block('list-item', '<li>%s</li>' % inline(re.sub(r'^(- |\d+\. )', '', line))) for line in lines)
    tag = 'ol' if ordered else 'ul'
    return block('list', '<%s class="wp-block-list">%s</%s>' % (tag, rows, tag), ' {"ordered":true}' if ordered else '')


def blocks(text):
    out = []
    for i, piece in enumerate(re.split(r'^```\n(.*?)\n```$', text, flags=re.S | re.M)):
        if i % 2:
            out.append(block('code', '<pre class="wp-block-code"><code>%s</code></pre>' % escape(piece)))
            continue
        for para in filter(None, (p.strip() for p in piece.split('\n\n'))):
            lines = para.split('\n')
            # ![alt](address "media id")
            if image := re.fullmatch(r'!\[([^\]]+)\]\((\S+) "(\d+)"\)', para):
                out.append(block('image', '<figure class="wp-block-image size-full"><img src="%s" alt="%s" class="wp-image-%s"/></figure>' % (image[2], html.escape(image[1]), image[3]), ' {"id":%s,"sizeSlug":"full","linkDestination":"none"}' % image[3]))
                continue
            if heading := re.fullmatch(r'(##+) (.+)', para):
                level = len(heading[1])
                out.append(block('heading', '<h%d class="wp-block-heading">%s</h%d>' % (level, inline(heading[2]), level), '' if level == 2 else ' {"level":%d}' % level))
            elif all(line.startswith('- ') for line in lines):
                out.append(items(lines, False))
            elif all(re.match(r'\d+\. ', line) for line in lines):
                out.append(items(lines, True))
            else:
                out.append(block('paragraph', '<p>%s</p>' % inline(' '.join(lines))))
    return '\n\n'.join(out)


pages = []
for slug in GUIDES + OTHERS:
    title, body = (SITE / (slug + '.md')).read_text(encoding='utf-8').split('\n', 1)
    pages.append({'slug': slug, 'title': title.lstrip('# '), 'content': blocks(body)})
links = '\n'.join(block('list-item', '<li><a href="%s%s/">%s</a></li>' % (BASE, p['slug'], escape(p['title']))) for p in pages if p['slug'] in GUIDES)
section = block('heading', '<h2 class="wp-block-heading">AI Agent</h2>') + '\n\n' + block('list', '<ul class="wp-block-list">%s</ul>' % links)
json.dump({'pages': pages, 'section': section}, sys.stdout, ensure_ascii=False)
