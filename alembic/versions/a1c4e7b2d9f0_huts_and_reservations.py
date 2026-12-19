"""huts and reservations

Revision ID: a1c4e7b2d9f0
Revises: 5337686b466e
Create Date: 2026-12-19 00:00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a1c4e7b2d9f0'
down_revision: Union[str, Sequence[str], None] = '5337686b466e'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _flag(name: str) -> sa.Column:
    return sa.Column(name, sa.Boolean(), server_default='false', nullable=False)


def upgrade() -> None:
    """Upgrade schema: samo nove tabele, obstoječi podatki ostanejo nespremenjeni."""
    op.create_table('huts',
    sa.Column('id', sa.String(length=255), nullable=False),
    sa.Column('name', sa.String(length=255), nullable=False),
    sa.Column('description', sa.Text(), nullable=False),
    sa.Column('mountain_group', sa.String(length=150), nullable=True),
    sa.Column('mountain_id', sa.String(length=255), nullable=True),
    sa.Column('elevation_m', sa.Integer(), nullable=False),
    sa.Column('latitude', sa.Float(), nullable=True),
    sa.Column('longitude', sa.Float(), nullable=True),
    sa.Column('access_description', sa.Text(), nullable=True),
    sa.Column('capacity', sa.Integer(), nullable=False),
    sa.Column('price_per_night', sa.Numeric(precision=8, scale=2), nullable=False),
    sa.Column('open_from_month', sa.Integer(), nullable=True),
    sa.Column('open_to_month', sa.Integer(), nullable=True),
    _flag('has_food'),
    _flag('has_water'),
    _flag('has_shower'),
    _flag('has_electricity'),
    _flag('has_wifi'),
    _flag('has_winter_room'),
    _flag('accepts_cards'),
    _flag('dogs_allowed'),
    sa.Column('phone', sa.String(length=50), nullable=True),
    sa.Column('email', sa.String(length=255), nullable=True),
    sa.Column('website', sa.String(length=255), nullable=True),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
    sa.CheckConstraint('capacity > 0', name='chk_huts_capacity'),
    sa.CheckConstraint('price_per_night >= 0', name='chk_huts_price'),
    sa.CheckConstraint('(open_from_month IS NULL AND open_to_month IS NULL) OR (open_from_month IS NOT NULL AND open_to_month IS NOT NULL AND open_from_month BETWEEN 1 AND 12 AND open_to_month BETWEEN 1 AND 12)', name='chk_huts_season'),
    sa.ForeignKeyConstraint(['mountain_id'], ['mountains.id'], ondelete='SET NULL'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index('idx_huts_mountain', 'huts', ['mountain_id'], unique=False)
    op.create_table('reservations',
    sa.Column('id', sa.String(length=255), nullable=False),
    sa.Column('code', sa.String(length=16), nullable=False),
    sa.Column('hut_id', sa.String(length=255), nullable=False),
    sa.Column('user_id', sa.String(length=255), nullable=False),
    sa.Column('check_in', sa.Date(), nullable=False),
    sa.Column('check_out', sa.Date(), nullable=False),
    sa.Column('guests', sa.Integer(), nullable=False),
    sa.Column('price_per_night', sa.Numeric(precision=8, scale=2), nullable=False),
    sa.Column('total_price', sa.Numeric(precision=10, scale=2), nullable=False),
    sa.Column('status', sa.Enum('confirmed', 'cancelled', name='reservation_status'), server_default='confirmed', nullable=False),
    sa.Column('note', sa.String(length=500), nullable=True),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
    sa.Column('cancelled_at', sa.DateTime(timezone=True), nullable=True),
    sa.CheckConstraint('check_out > check_in', name='chk_reservations_dates'),
    sa.CheckConstraint('guests > 0', name='chk_reservations_guests'),
    sa.ForeignKeyConstraint(['hut_id'], ['huts.id'], ondelete='RESTRICT'),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('code')
    )
    op.create_index('idx_reservations_hut_dates', 'reservations', ['hut_id', 'check_in', 'check_out'], unique=False)
    op.create_index('idx_reservations_user', 'reservations', ['user_id', 'check_in'], unique=False)


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index('idx_reservations_user', table_name='reservations')
    op.drop_index('idx_reservations_hut_dates', table_name='reservations')
    op.drop_table('reservations')
    op.drop_index('idx_huts_mountain', table_name='huts')
    op.drop_table('huts')
    sa.Enum(name='reservation_status').drop(op.get_bind(), checkfirst=True)
