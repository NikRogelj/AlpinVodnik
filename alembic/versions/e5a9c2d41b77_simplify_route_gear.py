"""simplify route gear

Namesto tipa vrvi, velikosti in števila kosov se shrani le dolžina vrvi (0 = ni
potrebna) in katera oprema za varovanje je potrebna. Že vneseni podatki se
pretvorijo.

Revision ID: e5a9c2d41b77
Revises: c7d1f4a9b302
Create Date: 2026-12-20

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'e5a9c2d41b77'
down_revision: Union[str, Sequence[str], None] = 'c7d1f4a9b302'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


FLAGS = (
    'needs_quickdraws', 'needs_cams', 'needs_nuts', 'needs_slings',
    'needs_pitons', 'needs_ice_screws', 'needs_crampons_axe',
)


def upgrade() -> None:
    for name in FLAGS:
        op.add_column('route_gear', sa.Column(name, sa.Boolean(), server_default='false', nullable=False))

    op.execute("""
        UPDATE route_gear SET
            needs_quickdraws = COALESCE(quickdraws, 0) > 0,
            needs_cams = cam_size_min IS NOT NULL,
            needs_nuts = COALESCE(nut_sets, 0) > 0,
            needs_slings = COALESCE(slings_60, 0) + COALESCE(slings_120, 0) > 0,
            needs_pitons = COALESCE(pitons_required, false),
            needs_ice_screws = COALESCE(ice_screws, 0) > 0,
            needs_crampons_axe = COALESCE(crampons_axe_required, false),
            rope_length_m = CASE WHEN rope_type = 'none' THEN 0 ELSE rope_length_m END
    """)

    op.drop_constraint('chk_gear_cams', 'route_gear', type_='check')
    for name in ('rope_type', 'quickdraws', 'cam_size_min', 'cam_size_max', 'nut_sets', 'slings_60',
                 'slings_120', 'ice_screws', 'pitons_required', 'crampons_axe_required'):
        op.drop_column('route_gear', name)
    sa.Enum(name='rope_type').drop(op.get_bind(), checkfirst=True)


def downgrade() -> None:
    """Stolpci se vrnejo prazni (števil in velikosti iz da/ne ni mogoče obnoviti)."""
    rope_type = sa.Enum('none', 'single', 'half', 'twin', name='rope_type')
    rope_type.create(op.get_bind(), checkfirst=True)
    op.add_column('route_gear', sa.Column('rope_type', rope_type, nullable=True))
    for name, column_type in (
        ('quickdraws', sa.Integer()), ('cam_size_min', sa.Float()), ('cam_size_max', sa.Float()),
        ('nut_sets', sa.Integer()), ('slings_60', sa.Integer()), ('slings_120', sa.Integer()),
        ('ice_screws', sa.Integer()), ('pitons_required', sa.Boolean()),
        ('crampons_axe_required', sa.Boolean()),
    ):
        op.add_column('route_gear', sa.Column(name, column_type, nullable=True))
    op.create_check_constraint('chk_gear_cams', 'route_gear', 'cam_size_min <= cam_size_max')
    for name in FLAGS:
        op.drop_column('route_gear', name)
