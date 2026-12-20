"""route gear replaces route equipment

Stari seznam opreme (ime + obvezna/priporočena) se izbriše skupaj s podatki in
ga nadomesti ena vrstica tehnične opreme na smer (route_gear).

Revision ID: c7d1f4a9b302
Revises: a1c4e7b2d9f0
Create Date: 2026-12-20

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'c7d1f4a9b302'
down_revision: Union[str, Sequence[str], None] = 'a1c4e7b2d9f0'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.drop_index('idx_route_equipment_route', table_name='route_equipment')
    op.drop_table('route_equipment')

    op.create_table(
        'route_gear',
        sa.Column('route_id', sa.String(length=255), nullable=False),
        sa.Column('rope_type', sa.Enum('none', 'single', 'half', 'twin', name='rope_type'), nullable=True),
        sa.Column('rope_length_m', sa.Integer(), nullable=True),
        sa.Column('quickdraws', sa.Integer(), nullable=True),
        sa.Column('cam_size_min', sa.Float(), nullable=True),
        sa.Column('cam_size_max', sa.Float(), nullable=True),
        sa.Column('nut_sets', sa.Integer(), nullable=True),
        sa.Column('slings_60', sa.Integer(), nullable=True),
        sa.Column('slings_120', sa.Integer(), nullable=True),
        sa.Column('ice_screws', sa.Integer(), nullable=True),
        sa.Column('pitons_required', sa.Boolean(), nullable=True),
        sa.Column('protection', sa.Enum('bolted', 'partial', 'unprotected', name='route_protection'),
                  nullable=True),
        sa.Column('crampons_axe_required', sa.Boolean(), nullable=True),
        sa.Column('note', sa.String(length=500), nullable=True),
        sa.CheckConstraint('cam_size_min <= cam_size_max', name='chk_gear_cams'),
        sa.ForeignKeyConstraint(['route_id'], ['routes.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('route_id'),
    )


def downgrade() -> None:
    op.drop_table('route_gear')
    sa.Enum(name='route_protection').drop(op.get_bind(), checkfirst=True)
    sa.Enum(name='rope_type').drop(op.get_bind(), checkfirst=True)

    op.create_table(
        'route_equipment',
        sa.Column('id', sa.String(length=255), nullable=False),
        sa.Column('route_id', sa.String(length=255), nullable=False),
        sa.Column('equipment_name', sa.String(length=100), nullable=False),
        sa.Column('is_mandatory', sa.Boolean(), server_default='true', nullable=False),
        sa.ForeignKeyConstraint(['route_id'], ['routes.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_route_equipment_route', 'route_equipment', ['route_id'], unique=False)
