"""Build standalone atlas pages from the curated database."""

import json
import sqlite3


ATLAS_TABLES = (
    'audit', 'studies', 'genes', 'cells', 'panglao', 'screened', 'links',
    'staining', 'drivers', 'resources', 'bibliography', 'figures', 'guide',
    'pathways', 'panel_notes', 'review_07', 'advisor_methods', 'advisor_context',
    'advisor_benchmarks',
)

ENTRY_POINTS = {
    'Explore.html': ('Marker explorer', "location.hash === '#subtypes' ? 4 : 0"),
    'Subtypes.html': ('Subtype atlas', '4'),
    'Studies.html': ('Study library', '2'),
    'Biology.html': ('Cell connections', '6'),
    'Annotate.html': ('Annotate clusters', '5'),
    'Advisor.html': ('Workflow advisor', '7'),
    'Visualize.html': ('Cell and marker maps', '8'),
}


def render(db, source, output):
    db.row_factory = sqlite3.Row
    data = {
        table: [dict(row) for row in db.execute('SELECT * FROM ' + table)]
        for table in ATLAS_TABLES
    }
    examples = source.parents[1] / 'examples'
    recipes = examples / 'recipes'
    data['mapdemo'] = json.loads((examples / 'demo-map.json').read_text(encoding='utf-8'))
    data['profiledemo'] = (examples / 'demo-profiles.csv').read_text(encoding='utf-8')
    data['advisor_code'] = {
        file.stem: [file.suffix[1:], file.read_text(encoding='utf-8')]
        for file in sorted(recipes.iterdir())
        if file.suffix in {'.R', '.py'}
    }
    # Prevent text from the database from closing the inline script element.
    embedded_data = json.dumps(data, ensure_ascii=False).replace('<', r'\u003c')
    styles = '\n'.join((source / name).read_text(encoding='utf-8') for name in (
        'style.css', 'biology.css', 'advisor.css', 'run.css', 'chat.css', 'visual.css',
    ))
    scripts = '\n;\n'.join((source / name).read_text(encoding='utf-8') for name in (
        'art.js', 'biology.js', 'subtypes.js', 'decision.js', 'annotate.js',
        'consensus.js', 'run.js', 'hybrid.js', 'advisor.js', 'styles11.js',
        'paint11.js', 'visual.js', 'app.js', 'chat.js',
    ))
    umap = source.parent / 'vendor' / 'umap-js' / 'umap-js.min.js'
    scripts = umap.read_text(encoding='utf-8') + '\n;\n' + scripts
    template = (source / 'template.html').read_text(encoding='utf-8')
    output.mkdir(parents=True, exist_ok=True)

    for filename, (title, section) in ENTRY_POINTS.items():
        page = (template.replace('/*CSS*/', styles)
                .replace('/*JS*/', scripts)
                .replace('/*STARTUP*/', f'restorePlan09(); go({section}); art();')
                .replace('/*DATA*/', embedded_data)
                .replace('ANNE-sc · Skin atlas</title>', f'ANNE-sc · {title}</title>'))
        (output / filename).write_text(page, encoding='utf-8', newline='\n')
