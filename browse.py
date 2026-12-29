"""Build standalone atlas pages from the curated database."""

import json
import sqlite3
from pathlib import Path


ATLAS_TABLES = (
    'audit', 'studies', 'genes', 'cells', 'panglao', 'screened', 'links',
    'staining', 'drivers', 'resources', 'bibliography', 'figures', 'guide',
    'pathways', 'panel_notes', 'review_07',
)

ENTRY_POINTS = {
    'Explore.html': ('Marker explorer', "location.hash === '#subtypes' ? 4 : 0"),
    'Subtypes.html': ('Subtype atlas', '4'),
    'Studies.html': ('Study library', '2'),
    'Biology.html': ('Cell connections', '6'),
}


def render(db):
    db.row_factory = sqlite3.Row
    data = {
        table: [dict(row) for row in db.execute('SELECT * FROM ' + table)]
        for table in ATLAS_TABLES
    }
    # Prevent text from the database from closing the inline script element.
    embedded_data = json.dumps(data, ensure_ascii=False).replace('<', r'\u003c')
    styles = '\n'.join(Path(name).read_text(encoding='utf-8') for name in (
        'style.css', 'biology.css',
    ))
    scripts = '\n;\n'.join(Path(name).read_text(encoding='utf-8') for name in (
        'art.js', 'biology.js', 'subtypes.js', 'app.js',
    ))
    template = Path('template.html').read_text(encoding='utf-8')

    for filename, (title, section) in ENTRY_POINTS.items():
        page = (template.replace('/*CSS*/', styles)
                .replace('/*JS*/', scripts)
                .replace('/*STARTUP*/', f'go({section}); art();')
                .replace('/*DATA*/', embedded_data)
                .replace('ANNE-sc · Skin atlas</title>', f'ANNE-sc · {title}</title>'))
        Path(filename).write_text(page, encoding='utf-8', newline='\n')
